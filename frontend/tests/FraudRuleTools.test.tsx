import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import RuleTools from '../src/pages/admin/fraud/RuleTools'
import type { Case } from '../src/pages/admin/fraudCases'
import { downloadCsv } from '../src/pages/admin/fraud/downloadCsv'

vi.mock('../src/pages/admin/fraud/useFraudDraft', async () => {
  const { useState } = await import('react')
  return { useFraudDraft: (_user: string, _key: string, initial: unknown) => useState(initial) }
})
vi.mock('../src/pages/admin/fraud/downloadCsv', () => ({ downloadCsv: vi.fn() }))

afterEach(cleanup)

const tx: Case = {
  customer: 'A', id: 'T1', amount: 4500, merchant: 'Workshop', time: 1000,
  status: 'Approved', flags: [], score: 69,
}

it('creates, pauses, edits and removes a simulated rule without changing a decision', () => {
  render(<RuleTools page="rules-engine" cases={[tx]} userId="one" />)
  fireEvent.click(screen.getByText('Create new rule'))
  fireEvent.change(screen.getByLabelText('Rule name'), { target: { value: 'Test amount' } })
  fireEvent.change(screen.getByLabelText('Minimum inclusive'), { target: { value: '4500' } })
  expect(screen.getByText('Potential hits: 1 of 1')).toBeTruthy()
  fireEvent.click(screen.getByText('Save rule'))
  const row = within(screen.getByText('Test amount').closest('tr')!)
  fireEvent.click(row.getByText('Pause'))
  expect(row.getByText('Paused')).toBeTruthy()
  fireEvent.click(row.getByText('Enable'))
  fireEvent.click(row.getByText('Edit'))
  fireEvent.change(screen.getByLabelText('Minimum inclusive'), { target: { value: '4600' } })
  fireEvent.click(screen.getByText('Save rule'))
  expect(row.getByText('0')).toBeTruthy()
  fireEvent.click(row.getByText('Remove'))
  fireEvent.click(row.getByText('Confirm removal'))
  expect(screen.queryByText('Test amount')).toBeNull()
  expect(tx.status).toBe('Approved')
})

it('compares the two reference cutoffs and exports the simulated model result', () => {
  render(<RuleTools page="risk-models" cases={[tx]} userId="one" />)
  expect(screen.getByText('1 of 1 cases meet the selected criteria')).toBeTruthy()
  fireEvent.change(screen.getByLabelText(/Alert when/), { target: { value: 'Both' } })
  expect(screen.getByText('0 of 1 cases meet the selected criteria')).toBeTruthy()
  fireEvent.change(screen.getByLabelText(/Transaction velocity threshold/), { target: { value: '69' } })
  fireEvent.click(screen.getByText('Generate model report'))
  expect(downloadCsv).toHaveBeenCalledWith('model-simulation.csv', [
    expect.any(Array), ['T1', 69, 'true', 'true', 'true'],
  ])
})

it('orders customer events, excludes other customers and rejects unordered score tiers', () => {
  const later = { ...tx, id: 'T2', time: 90000 }
  const other = { ...tx, id: 'T3', customer: 'B', time: 92000 }
  render(<RuleTools page="thresholds" cases={[other, later, tx]} userId="one" />)
  expect(screen.getByText(/Velocity alerts: 1/)).toBeTruthy()
  fireEvent.change(screen.getByLabelText('High score'), { target: { value: '85' } })
  expect(screen.getByRole('alert')).toBeTruthy()
  expect((screen.getByText('Save thresholds') as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(screen.getByText('Discard edits'))
  fireEvent.change(screen.getByLabelText('Rapid gap (seconds)'), { target: { value: '89' } })
  fireEvent.click(screen.getByText('Save thresholds'))
  expect(screen.getByText(/Velocity alerts: 0/)).toBeTruthy()
})
