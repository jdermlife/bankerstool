import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import FraudDashboard from '../src/pages/admin/FraudDashboard'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('opens the overview, searches sample transactions and exports risk counts', () => {
  render(<MemoryRouter initialEntries={['/fraud-management']}><FraudDashboard userId="1" /></MemoryRouter>)
  expect(screen.getByText('Real-time Alerts')).toBeTruthy()
  expect(decodeURIComponent(screen.getByText('Export').getAttribute('href')!)).toContain('High,14\nMedium,47\nLow,1842')
  fireEvent.click(screen.getByText('Advanced'))
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Gas Station' } })
  expect(screen.getByText('TXN-N4P6Q8')).toBeTruthy()
  expect(screen.queryByText('TXN-A7B9C2')).toBeNull()
})

it('opens a local alert in case management and returns to the dashboard', () => {
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify([{
    id: 'LOCAL', customer: 'C1', merchant: 'Example', score: 80, time: Date.now(),
    status: 'Flagged', flags: ['High value'], amount: 6000,
  }]) })
  render(<MemoryRouter initialEntries={['/fraud-management']}><FraudDashboard userId="1" /></MemoryRouter>)
  fireEvent.click(screen.getByRole('link', { name: 'Review' }))
  expect(screen.getByText(/Case details · LOCAL/)).toBeTruthy()
  fireEvent.click(screen.getByText(/Executive Dashboard/))
  expect(screen.getByText('System Health')).toBeTruthy()
  fireEvent.click(screen.getByText('Manage Cases'))
  expect(screen.getByText('Add Transaction')).toBeTruthy()
})
