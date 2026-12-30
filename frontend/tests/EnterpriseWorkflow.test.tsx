import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import Workflow from '../src/pages/dashboard/enterprise/Workflow'
import { downloadCsv } from '../src/pages/admin/fraud/downloadCsv'
import { useAutosaveDraft } from '../src/autosave/useAutosaveDraft'

vi.mock('../src/pages/admin/fraud/downloadCsv', () => ({ downloadCsv: vi.fn() }))
vi.mock('../src/autosave/useAutosaveDraft', () => ({ useAutosaveDraft: vi.fn(() => ({ isHydrated: true })) }))
afterEach(cleanup)

function upload(text: string) {
  fireEvent.change(screen.getByLabelText('Local data file'), {
    target: { files: [{ name: 'sample.csv', size: text.length, text: async () => text }] },
  })
}

it('handles ties and constant indicators in local correlation data', async () => {
  render(<Workflow page="macro" userId="1" />)
  upload('Year,ECL,Inverse,Constant\n2023,5,1,2\n2021,1,5,2\n2022,1,5,2')
  await screen.findByText('Local data · 3 records')
  const result = within(screen.getByRole('table', { name: 'Indicator correlations' }))
  expect(result.getAllByText('-1.0000')).toHaveLength(3)
  expect(result.getAllByText('Undefined')).toHaveLength(3)
})

it('exports the five classifications including the exact delinquency and PD cutoffs', async () => {
  render(<Workflow page="staging" userId="1" />)
  upload('Loan_ID,DPD,Current_PD,Original_PD,Credit_Limit\nA,30,0.02,0.01,200\nB,90,0.10,0.10,500')
  await screen.findByText('Local data · 2 records')
  fireEvent.click(screen.getByText('Download all classifications'))
  expect(downloadCsv).toHaveBeenCalledWith('loan-stages.csv', [expect.any(Array), ['A', 2, 1, 2, 2, 2], ['B', 3, 3, 3, 3, 3]])
  upload('Loan_ID,DPD,Current_PD,Original_PD,Credit_Limit\nA,30,20,0.01,200')
  expect((await screen.findByRole('alert')).textContent).toContain('Invalid Current_PD')
  expect(screen.queryByText('Download all classifications')).toBeNull()
})

it('weights loan losses with a cap, applies the overlay and persists only check IDs', async () => {
  render(<Workflow page="ecl" userId="42" />)
  upload('Loan_ID,Default_Status,DPD,PD,LGD,EAD,GDP,Unemployment_Rate,Interest_Rate\nXYZ,1,90,1,0.5,100,3,4,5')
  await screen.findByText('Local data · 1 records')
  fireEvent.change(screen.getByLabelText('Management overlay (%)'), { target: { value: '10' } })
  expect(screen.getByText('48.50')).toBeTruthy()
  expect(screen.getByText('53.35')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Review modelling approach'))
  expect(useAutosaveDraft).toHaveBeenLastCalledWith(expect.objectContaining({
    scope: 'enterprise-risk', entityKey: '42-workflow', value: [0],
  }))
})
