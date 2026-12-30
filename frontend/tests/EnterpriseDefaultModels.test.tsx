import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import DefaultModels from '../src/pages/dashboard/enterprise/DefaultModels'
import { downloadCsv } from '../src/pages/admin/fraud/downloadCsv'

vi.mock('../src/pages/admin/fraud/downloadCsv', () => ({ downloadCsv: vi.fn() }))
afterEach(cleanup)

function upload(text: string) {
  fireEvent.change(screen.getByLabelText('Loan data'), {
    target: { files: [{ name: 'example.csv', size: text.length, text: async () => text }] },
  })
}

it('accepts the PD V3 headers, preserves zeroes, and derives stages and transitions from file rows', async () => {
  render(<DefaultModels page="pd" />)
  upload('Loan ID,Days Past Due,LTV,Credit Score,Next_DPD\nL1,0,0,700,40\nL2,91,90,550,120')
  expect(await screen.findByText('Local file · 2 loans')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Detailed results'), { target: { value: '4' } })
  fireEvent.click(screen.getByText('Run comparison'))
  expect(screen.getByText('Observed roll rates')).toBeTruthy()
  fireEvent.click(screen.getByText('Export all results'))
  const rows = vi.mocked(downloadCsv).mock.calls[0][1]
  expect(rows[1].slice(-2)).toEqual(['1.00%', 1])
  expect(rows[2].slice(-2)).toEqual(['25.00%', 3])
  fireEvent.change(screen.getByLabelText('Model parameters'), { target: { value: '{"Markov Chain":{"transitionMatrix":[1]}}' } })
  fireEvent.click(screen.getByText('Run comparison'))
  expect(screen.getByRole('alert').textContent).toContain('Invalid parameters')
  expect(screen.queryByText('Export all results')).toBeNull()
})

it('compares LGD recovery and haircut estimates and rejects zero default amounts', async () => {
  render(<DefaultModels page="lgd" />)
  fireEvent.click(screen.getByText('Run comparison'))
  fireEvent.click(screen.getByText('Export all results'))
  expect(vi.mocked(downloadCsv).mock.calls[0][1][1]).toEqual(['DEMO-1', '60.00%', '30.00%', '44.00%'])
  upload('Loan_ID,Recovery_Amount,Collateral_Value,Default_Amount\nX,1,2,0')
  expect((await screen.findByRole('alert')).textContent).toContain('Default amount must be positive')
})

it('checks EAD assumptions and invalidates the result after changing the factor', () => {
  render(<DefaultModels page="ead" />)
  fireEvent.click(screen.getByText('Run comparison'))
  fireEvent.click(screen.getByText('Export all results'))
  expect(vi.mocked(downloadCsv).mock.calls[0][1][1]).toEqual(['DEMO-1', '3000.00', '6500.00', '5100.00'])
  fireEvent.change(screen.getByLabelText('Credit conversion factor (%)'), { target: { value: '101' } })
  expect(screen.queryByText('Export all results')).toBeNull()
  expect(screen.getByText('Run comparison').hasAttribute('disabled')).toBe(true)
})
