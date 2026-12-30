import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import CaseTools from '../src/pages/admin/fraud/CaseTools'
import { downloadCsv } from '../src/pages/admin/fraud/downloadCsv'
import type { Case } from '../src/pages/admin/fraudCases'

vi.mock('../src/pages/admin/fraud/downloadCsv', () => ({ downloadCsv: vi.fn() }))
vi.mock('../src/pages/admin/fraud/useFraudDraft', async () => {
  const { useState } = await import('react')
  return { useFraudDraft: (_user: string, _key: string, initial: unknown) => useState(initial) }
})
afterEach(cleanup)

const cases: Case[] = [
  { id: 'X&1', customer: 'A', merchant: 'North', status: 'Flagged', amount: 7500, score: 95, time: 2000, flags: ['High value'] },
  { id: 'X2', customer: 'B', merchant: 'South', status: 'Approved', amount: 200, score: 10, time: 1000, flags: [] },
]

function openPage(page: string) {
  render(<MemoryRouter><CaseTools page={page} userId="15" cases={cases} /></MemoryRouter>)
}

function enter(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

it('restores saved case filters, exports matching rows and encodes case links', () => {
  openPage('case-history')
  enter('Minimum risk', '85')
  enter('Search name', 'Priority')
  fireEvent.click(screen.getByText('Save search'))
  fireEvent.click(screen.getByText('Reset'))
  expect(screen.getByText('X2')).toBeTruthy()
  fireEvent.click(screen.getByText('Run Priority'))
  expect(screen.queryByText('X2')).toBeNull()
  expect(screen.getByText('X&1').getAttribute('href')).toBe('/fraud-management?view=cases&id=X%261')
  fireEvent.click(screen.getByText('Export CSV'))
  expect(downloadCsv).toHaveBeenCalledWith('case-history.csv', [expect.any(Array), expect.arrayContaining(['X&1'])])
})

it('creates a checklist, requires a case and every step, then deletes only after confirmation', () => {
  openPage('investigation-templates')
  fireEvent.click(screen.getByText('Create template'))
  enter('Name', 'New checklist')
  enter('Investigation steps, one per line', 'Check evidence')
  enter('Status', 'Active')
  fireEvent.click(screen.getByText('Save template'))
  const card = within(screen.getByText('New checklist').closest('section')!)
  fireEvent.click(card.getByText('Preview'))
  expect(card.getByText('Complete investigation').hasAttribute('disabled')).toBe(true)
  enter('Investigation case', 'X2')
  fireEvent.click(card.getByLabelText('Check evidence'))
  fireEvent.click(card.getByText('Complete investigation'))
  expect(card.getByRole('status').textContent).toBe('Checklist completed')
  fireEvent.click(card.getByText('Delete'))
  fireEvent.click(card.getByText('Confirm deletion'))
  expect(screen.queryByRole('heading', { name: 'New checklist' })).toBeNull()
  expect(screen.getByText('New checklist')).toBeTruthy()
})

it('simulates matching and nonmatching triggers without changing a case', () => {
  openPage('workflow-automation')
  const card = within(screen.getByText('High-risk escalation').closest('section')!)
  fireEvent.click(card.getByText('Preview'))
  enter('Investigation case', 'X&1')
  fireEvent.click(card.getByText('Test run'))
  expect(card.getByRole('status').textContent).toContain('Matched')
  enter('Investigation case', 'X2')
  fireEvent.click(card.getByText('Test run'))
  expect(card.getByRole('status').textContent).toBe('Trigger did not match')
  expect(cases.map(c => c.status)).toEqual(['Flagged', 'Approved'])
  expect(card.getByText(/2 recent runs/)).toBeTruthy()
})
