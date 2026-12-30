import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import AnalysisTools from '../src/pages/admin/fraud/AnalysisTools'
import { downloadCsv } from '../src/pages/admin/fraud/downloadCsv'
import type { Case } from '../src/pages/admin/fraudCases'

vi.mock('../src/pages/admin/fraud/downloadCsv', () => ({ downloadCsv: vi.fn() }))
afterEach(cleanup)

const initial: Case = {
  id: 'A', customer: 'Alice', merchant: 'Market', country: 'Canada', score: 30,
  time: Date.now() - 3600000, amount: 120, flags: [], status: 'Approved',
}
const cases: Case[] = [
  initial,
  { ...initial, id: 'B', customer: 'Bob', score: 77, amount: 30, status: 'Blocked' },
  { ...initial, id: 'C', merchant: 'Books', time: Date.now() - 120000, score: 80, amount: 480, status: 'False positive' },
]

it('aggregates heatmap cells, drills down and exports only supplied records', () => {
  render(<AnalysisTools userId="u1" page="risk-heatmap" cases={cases} />)
  fireEvent.change(screen.getByLabelText('Dimension X'), { target: { value: 'Merchant' } })
  fireEvent.click(screen.getByRole('button', { name: 'Canada, Books, 0%' }))
  expect(screen.getByText('False positive')).toBeTruthy()
  expect(screen.queryByText('Blocked')).toBeNull()
  fireEvent.change(screen.getByLabelText('Metric'), { target: { value: 'Total amount (USD)' } })
  fireEvent.click(screen.getByText('Export heatmap'))
  expect(downloadCsv).toHaveBeenCalledWith('risk-heatmap.csv', [
    ['Country', 'Merchant', 'Total amount (USD)', 'Cases'],
    ['Canada', 'Books', 480, 1], ['Canada', 'Market', 150, 2],
  ])
})

it('calculates behavior per customer and handles empty lookback windows', () => {
  render(<AnalysisTools userId="u1" page="behavioral-analysis" cases={[
    ...cases, { ...initial, customer: 'Old', id: 'D', time: Date.now() - 60 * 86400000 },
  ]} />)
  expect(screen.getByText(/4.00× the previous average/)).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Chart type'), { target: { value: 'Box plot' } })
  expect(screen.getByRole('img', { name: /Box plot/ })).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Customer'), { target: { value: 'Old' } })
  expect(screen.getByText('No activity in this period.')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Period'), { target: { value: '90' } })
  expect(screen.getByText(/No prior average available/)).toBeTruthy()
})

it('follows entity links and limits cluster exports to direct relationships', () => {
  render(<AnalysisTools userId="u1" page="entity-network" cases={cases} />)
  expect(screen.getByText(/4 entities · 3 distinct/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Inspect customer Bob' }))
  expect(screen.getByRole('heading', { name: 'Bob · Connected merchants' })).toBeTruthy()
  fireEvent.click(screen.getByText('Export connections'))
  expect(downloadCsv).toHaveBeenCalledWith('entity-connections.csv', [
    expect.any(Array), expect.arrayContaining(['Bob', 'Market', 'Blocked']),
  ])
})

it('identifies the fallback dataset and keeps untrusted merchant names as text', () => {
  const { rerender } = render(<AnalysisTools userId="u1" page="entity-network" cases={[]} />)
  expect(screen.getByText(/Illustrative sample/)).toBeTruthy()
  rerender(<AnalysisTools userId="u2" page="entity-network" cases={[{ ...initial, merchant: '<input autofocus>' }]} />)
  expect(screen.queryByText(/Illustrative sample/)).toBeNull()
  expect(document.querySelector('input[autofocus]')).toBeNull()
  expect(screen.getByRole('heading', { name: /<input autofocus>/ })).toBeTruthy()
})
