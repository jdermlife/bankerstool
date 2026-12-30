import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import ListTools from '../src/pages/admin/fraud/ListTools'
import type { Case } from '../src/pages/admin/fraudCases'

vi.mock('../src/pages/admin/fraud/useFraudDraft', async () => {
  const { useState } = await import('react')
  return { useFraudDraft: (_id: string, _key: string, initial: unknown) => useState(initial) }
})

const transaction: Case = {
  id: 'TX/42', customer: 'USER-78901', time: Date.now(), merchant: 'Luxury Watch Store',
  country: 'PH', status: 'Flagged', score: 92, amount: 700, flags: [],
}
afterEach(cleanup)
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

it('screens active entries, opens the existing review path and stops screening inactive lists', () => {
  render(<MemoryRouter><ListTools page="watchlists" cases={[transaction]} userId="1" /></MemoryRouter>)
  change('Search lists', 'sanctions')
  click('Open Sanctions screening')
  expect(screen.getByText('Review TX/42').getAttribute('href')).toBe('/fraud-management?view=cases&id=TX%2F42')
  expect(screen.getByText('PH (1)')).toBeTruthy()
  click('Edit list')
  change('List status', 'Inactive')
  click('Save list')
  expect(screen.queryByText('Review TX/42')).toBeNull()
  expect(screen.getByText('Only active lists are screened.')).toBeTruthy()
})

it('creates a list, accepts quoted CSV and rejects duplicate bulk changes atomically', () => {
  render(<MemoryRouter><ListTools page="merchant-whitelists" cases={[transaction]} userId="1" /></MemoryRouter>)
  click('Create Whitelist')
  change('List name', 'Retail')
  change('List status', 'Active')
  click('Save list')
  fireEvent.click(screen.getByText('Bulk import CSV or JSON'))
  change('Import data', '"name","type","score"\r\n"Luxury Watch Store","Jewelry & Luxury","18"')
  click('Import entries')
  expect(screen.getByText('18 · Review')).toBeTruthy()
  expect(screen.getByText('Review TX/42')).toBeTruthy()
  change('Import data', JSON.stringify([
    { name: 'New store', type: 'Other', score: 4 },
    { name: ' luxury WATCH Store ', type: 'Other', score: 5 },
  ]))
  click('Import entries')
  expect(screen.getByText(/Duplicate entry/)).toBeTruthy()
  expect(screen.queryByText('New store')).toBeNull()
  click('Delete list')
  click('Confirm deletion')
  expect(screen.queryByRole('button', { name: 'Open Retail' })).toBeNull()
})
