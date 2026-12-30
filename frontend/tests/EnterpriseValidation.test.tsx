import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import Validation from '../src/pages/dashboard/enterprise/Validation'
import { downloadCsv } from '../src/pages/admin/fraud/downloadCsv'

vi.mock('../src/pages/admin/fraud/downloadCsv', () => ({ downloadCsv: vi.fn() }))
afterEach(cleanup)

function upload(text: string, name = 'data.csv', size = text.length) {
  const read = vi.fn(async () => text)
  fireEvent.change(screen.getByLabelText('Prediction file'), { target: { files: [{ name, size, text: read }] } })
  return read
}

it('scores reordered predictions and exports pooled metrics with tie-aware AUC', async () => {
  render(<Validation />)
  upload('y_true,sample_id,y_pred\n1,A,0.8\n0,B,0.2\n1,C,0.5\n0,D,0.5\n0,E,0.1')
  expect(await screen.findByText('A')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Run K-Fold CV'))
  fireEvent.click(screen.getByText('Export comparison'))
  expect(downloadCsv).toHaveBeenCalledWith('validation-summary.csv', [
    ['Technique', 'Rows', 'Accuracy', 'Precision', 'Recall', 'F1', 'ROC AUC', 'Brier'],
    ['K-Fold CV', '5', '80.0%', '66.7%', '100.0%', '0.800', '0.917', '0.118'],
  ])
  fireEvent.change(screen.getByRole('slider'), { target: { value: '0.6' } })
  expect(screen.queryByText('Export comparison')).toBeNull()
})

it('runs all six techniques, shows group details and clears sensitive previews', () => {
  render(<Validation />)
  fireEvent.click(screen.getByText('Use example data'))
  fireEvent.click(screen.getByText('Run all checks'))
  expect(screen.getByText('6 of 6 completed')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Nested Cross-Validation' }))
  fireEvent.click(screen.getByText('Export groups'))
  const rows = vi.mocked(downloadCsv).mock.calls[0][1]
  expect(rows).toHaveLength(6)
  expect(rows.slice(1).every(row => row[2] === '2')).toBe(true)
  fireEvent.click(screen.getByText('Clear data'))
  expect(screen.queryByText('SAMPLE_1')).toBeNull()
  expect(screen.queryByText('Export groups')).toBeNull()
})

it.each([
  ['A,0,0.3', 'unique sample ID'],
  ['E,0,1.01', 'probability'],
  ['E,1,', 'probability'],
  ['E,2,0.2', 'y_true must be'],
])('rejects invalid records (%#)', async (last, reason) => {
  render(<Validation />)
  upload('sample_id,y_true,y_pred\nA,0,0.2\nB,1,0.9\nC,0,0.1\nD,1,0.8\n' + last)
  expect((await screen.findByRole('alert')).textContent).toContain(reason)
  expect(screen.queryByText('Export comparison')).toBeNull()
})

it('rejects oversized files before reading them', () => {
  render(<Validation />)
  expect(upload('data', 'input.csv', 2 * 1024 * 1024 + 1)).not.toHaveBeenCalled()
  expect(screen.getByRole('alert').textContent).toContain('2 MiB')
})

it('evaluates binary labels without a sample ID and exports a correctly oriented confusion matrix', async () => {
  render(<Validation page="metrics" />)
  upload('y_true,y_pred\n1,1\n1,0\n0,0\n0,0')
  fireEvent.click(await screen.findByText('Export confusion matrix'))
  expect(downloadCsv).toHaveBeenCalledWith('confusion-matrix.csv', [
    ['Outcome', 'Predicted positive', 'Predicted negative'],
    ['Actual positive', 1, 1], ['Actual negative', 0, 2],
  ])
})

it('computes regression errors and clears the data when switching prediction type', async () => {
  render(<Validation page="metrics" />)
  fireEvent.change(screen.getByLabelText('Prediction type'), { target: { value: 'regression' } })
  upload('y_true,y_pred\n-2,-1\n2,1')
  fireEvent.click(await screen.findByText('Export regression metrics'))
  expect(vi.mocked(downloadCsv).mock.calls[0][1].slice(1).map(row => row[1])).toEqual(['1.0000', '1.0000', '1.0000', '0.7500'])
  fireEvent.change(screen.getByLabelText('Prediction type'), { target: { value: 'classification' } })
  expect(screen.queryByText('Export regression metrics')).toBeNull()
})

it('uses probabilities for calibration and exports checklist evidence references', async () => {
  render(<Validation page="validation-practices" />)
  upload('y_true,y_pred,probabilities\n1,1,0.9\n0,0,0.1')
  expect(await screen.findByText('0.1054')).toBeTruthy()
  fireEvent.click(screen.getByText('Export calibration'))
  expect(vi.mocked(downloadCsv).mock.calls[0][1][1]).toEqual(['10–20%', 1, '0.1000', '0.0000', '0.1000'])
  fireEvent.click(screen.getByLabelText('Record random seeds'))
  fireEvent.change(screen.getByLabelText('Record random seeds evidence'), { target: { value: 'RUN-202' } })
  fireEvent.click(screen.getByText('Export checklist'))
  expect(vi.mocked(downloadCsv).mock.calls[1][1]).toContainEqual(['Record random seeds', 'Reviewed', 'RUN-202'])
})
