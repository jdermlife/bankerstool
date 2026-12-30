import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import Development from '../src/pages/dashboard/enterprise/Development'
import { downloadCsv } from '../src/pages/admin/fraud/downloadCsv'
import { useAutosaveDraft } from '../src/autosave/useAutosaveDraft'

vi.mock('../src/pages/admin/fraud/downloadCsv', () => ({ downloadCsv: vi.fn() }))
vi.mock('../src/autosave/useAutosaveDraft', () => ({ useAutosaveDraft: vi.fn(() => ({ isHydrated: true })) }))

afterEach(cleanup)

function selectFile(name: string, text: string) {
  fireEvent.change(screen.getByLabelText('Loan portfolio'), {
    target: { files: [{ name, size: text.length, text: async () => text }] },
  })
}

it('autosaves review IDs only and exports a reversible local portfolio preview', async () => {
  render(<Development userId="42" />)
  fireEvent.change(screen.getByLabelText('Select governance framework files'), {
    target: { files: [new File(['Policy'], 'policy.pdf')] },
  })
  expect(screen.getByText(/policy.pdf/)).toBeTruthy()
  fireEvent.click(screen.getByLabelText(/Set governance/))
  expect(screen.getByText('20% complete')).toBeTruthy()
  fireEvent.click(screen.getByText('Download template'))
  const header = vi.mocked(downloadCsv).mock.calls[0][1][0]
  expect(header).toHaveLength(14)
  const line = 'L1,R1,Retail,12,Secured,"1,500",900,0,0,3,2026-01-01,2,750,Active'
  selectFile('sensitive.csv', [header.join(','), line, line].join('\n'))
  expect(await screen.findByText('All 14 required columns are present.')).toBeTruthy()
  expect(screen.getByText('40% complete')).toBeTruthy()
  expect(screen.getAllByText('L1')).toHaveLength(2)
  fireEvent.click(screen.getByText('Run all functions'))
  expect(screen.getAllByText('L1')).toHaveLength(1)
  fireEvent.click(screen.getByText('Download result'))
  const result = vi.mocked(downloadCsv).mock.calls[1][1]
  expect(result).toHaveLength(2)
  expect(result[1][5]).toBe('1500')
  fireEvent.click(screen.getByText('Reset preview'))
  expect(screen.getAllByText('1,500')).toHaveLength(2)
  expect(useAutosaveDraft).toHaveBeenLastCalledWith(expect.objectContaining({
    scope: 'enterprise-risk', entityKey: '42-development', value: [1],
  }))
  fireEvent.click(screen.getByText('Clear portfolio'))
  expect(screen.getByText('20% complete')).toBeTruthy()
  expect(screen.queryByText('L1')).toBeNull()
})

it('blocks exporting invalid data and clears the previous preview on a rejected file', async () => {
  render(<Development userId="42" />)
  selectFile('incomplete.csv', 'Loan No,Status\nL2,Active')
  expect(await screen.findByText(/Missing columns: Relationship No/)).toBeTruthy()
  expect(screen.getByText('Download result').hasAttribute('disabled')).toBe(true)
  selectFile('book.xlsx', 'not a csv')
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Save Excel'))
  expect(screen.queryByText('L2')).toBeNull()
})
