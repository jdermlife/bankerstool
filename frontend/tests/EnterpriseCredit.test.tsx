import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import CreditDashboard from '../src/pages/dashboard/enterprise/CreditDashboard'
import { downloadCsv } from '../src/pages/admin/fraud/downloadCsv'

vi.mock('../src/pages/admin/fraud/downloadCsv', () => ({ downloadCsv: vi.fn() }))
afterEach(cleanup)

it('respects the credit snapshot cutoff and hides unavailable tools and exports', () => {
  render(<MemoryRouter><CreditDashboard pages={[]} /></MemoryRouter>)
  expect(screen.queryByText('Risk Assistant')).toBeNull()
  expect(screen.getByText('$1,250,000,000')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Report Date'), { target: { value: '2024-01-14' } })
  expect(screen.getByText(/No sample snapshot/)).toBeTruthy()
  expect(screen.queryByText('Download CSV')).toBeNull()
  fireEvent.change(screen.getByLabelText('From'), { target: { value: '2024-02-01' } })
  expect(screen.getByRole('alert')).toBeTruthy()
  fireEvent.click(screen.getByText('Reset filters'))
  expect(screen.getByText('Global Logistics')).toBeTruthy()
})

it('keeps chart, CSV and Excel output aligned with the selected sector', () => {
  render(<MemoryRouter><CreditDashboard pages={[{ id: 'chat-assistant', label: 'Chat' }]} /></MemoryRouter>)
  expect(screen.getByText('Risk Assistant').getAttribute('href')).toBe('/chat-assistant')
  fireEvent.change(screen.getByLabelText('Sector'), { target: { value: 'Retail' } })
  fireEvent.change(screen.getByLabelText('Chart measure'), { target: { value: 'loss' } })
  expect(screen.getByRole('progressbar').getAttribute('value')).toBe('866250')
  expect(screen.queryByText('Global Logistics')).toBeNull()
  fireEvent.click(screen.getByText('Download CSV'))
  expect(downloadCsv).toHaveBeenCalledWith('sample-credit-exposures-2024-01-15.csv', [
    expect.any(Array), ['2024-01-15', 'XYZ Retail', 'Retail', 35000000, '5.5%', '45%', 866250],
  ])
  const url = screen.getByText('Download Excel XML').getAttribute('href')!
  const xml = new DOMParser().parseFromString(decodeURIComponent(url.slice(url.indexOf(',') + 1)), 'application/xml')
  expect(xml.querySelector('parsererror')).toBeNull()
  expect(xml.querySelectorAll('Row')).toHaveLength(2)
  expect(xml.documentElement.textContent).toContain('XYZ Retail')
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
  fireEvent.click(screen.getByText('Print / Save PDF'))
  expect(print).toHaveBeenCalledOnce()
})
