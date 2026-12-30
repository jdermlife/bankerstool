import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import FraudManagementPage from '../src/pages/admin/FraudManagementPage'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('flags, reviews and persists demo cases separately per admin', () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: data.get.bind(data), setItem: data.set.bind(data) })
  render(<FraudManagementPage userId="one" />)
  fireEvent.click(screen.getByText('Add Transaction'))
  for (const [label, value] of Object.entries({
    'Transaction ID': 'TX1', 'User ID': 'U1', 'Amount (USD)': '6000',
    Merchant: 'Example', 'IP Address': '192.0.2.1', Country: 'Brazil',
  })) fireEvent.change(screen.getByLabelText(label), { target: { value } })
  fireEvent.click(screen.getByText('Submit Transaction'))
  expect(screen.getByText(/Flagged · Risk score 80/)).toBeTruthy()
  fireEvent.click(screen.getByText('Block'))
  fireEvent.click(screen.getByText('Flagged'))
  expect(screen.getByText('No matching cases')).toBeTruthy()
  cleanup()
  render(<FraudManagementPage userId="one" />)
  expect(screen.getByText(/Blocked · High/)).toBeTruthy()
  cleanup()
  render(<FraudManagementPage userId="two" />)
  expect(screen.getByText('No transactions yet')).toBeTruthy()
})
