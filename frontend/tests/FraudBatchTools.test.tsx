import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import BatchTools from '../src/pages/admin/fraud/BatchTools'
import type { Case } from '../src/pages/admin/fraudCases'

afterEach(cleanup)
const transaction = { txn_id: 'TX1', user_id: 'C', merchant: 'Market', amount: 6000, country: 'NG' }
function start(cases: Case[] = []) {
  const onImport = vi.fn(() => true)
  render(<MemoryRouter><BatchTools cases={cases} onImport={onImport} /></MemoryRouter>)
  return onImport
}
function upload(name: string, text: string, size = text.length) {
  fireEvent.change(screen.getByLabelText('Transaction file'), { target: { files: [{ name, size, text: async () => text }] } })
}
function payload(rows: unknown) {
  fireEvent.click(screen.getByText('JSON Payload'))
  fireEvent.change(screen.getByLabelText('Transactions JSON'), { target: { value: JSON.stringify(rows) } })
  fireEvent.click(screen.getByText('Validate Payload'))
}

it('previews quoted CSV, then submits the scored cases on explicit confirmation', async () => {
  const onImport = start()
  upload('test.csv', 'txn_id,user_id,merchant,amount,country\r\nTX1,C,"Market, Inc.",6000,NG')
  expect(await screen.findByText('Market, Inc.')).toBeTruthy()
  expect(onImport).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('Confirm import'))
  expect(onImport).toHaveBeenCalledWith([expect.objectContaining({ id: 'TX1', country: 'Nigeria', status: 'Flagged', score: 80 })])
  expect(screen.queryByText('Confirm import')).toBeNull()
  expect(screen.getByText('Export CSV')).toBeTruthy()
})

it.each([
  [[transaction, transaction], 'Duplicate transaction ID'],
  [[{ ...transaction, amount: '0.001' }], 'positive amount'],
  [[{ ...transaction, currency: 'EUR' }], 'Only USD'],
  [[{ ...transaction, user_id: ' ' }], 'Check user_id'],
  [Array(501).fill(transaction), '1 to 500'],
] as const)('rejects invalid batches before import (%#)', (rows, reason) => {
  const onImport = start()
  payload(rows)
  expect(screen.getByRole('alert').textContent).toContain(reason)
  expect(screen.queryByText('Confirm import')).toBeNull()
  expect(onImport).not.toHaveBeenCalled()
})

it('rejects the entire upload if a single transaction already exists', () => {
  start([{ id: 'TX1', time: 0, customer: 'C', merchant: 'Market', score: 80, amount: 6000, flags: [], status: 'Flagged' }])
  payload([{ ...transaction, txn_id: 'TX2' }, transaction])
  expect(screen.getByRole('alert').textContent).toContain('Record 2')
  expect(screen.queryByText('Confirm import')).toBeNull()
})

it('applies velocity rules across pending records and keeps failed saves available for review', () => {
  const onImport = start()
  onImport.mockReturnValue(false)
  payload({ transactions: Array.from({ length: 6 }, (_, i) => ({ ...transaction, txn_id: 'T' + i })) })
  expect(screen.getByText('100')).toBeTruthy()
  fireEvent.click(screen.getByText('Confirm import'))
  expect(screen.getByRole('alert').textContent).toContain('Import failed')
  expect(screen.queryByText('Export CSV')).toBeNull()
})

it('previews XML and rejects DTDs, invalidated previews and oversized uploads', async () => {
  start()
  const fields = Object.entries(transaction).map(([key, value]) => '<' + key + '>' + value + '</' + key + '>').join('')
  upload('transactions.xml', '<transactions><transaction>' + fields + '</transaction></transactions>')
  expect(await screen.findByText('Confirm import')).toBeTruthy()
  upload('transactions.xml', '<!DOCTYPE transactions><transactions/>')
  expect((await screen.findByRole('alert')).textContent).toContain('entities')
  expect(screen.queryByText('Confirm import')).toBeNull()
  upload('large.json', '[]', 1024 * 1024 + 1)
  expect(screen.getByRole('alert').textContent).toContain('1 MiB')
})

it('clears manually staged transactions without saving', () => {
  const onImport = start()
  fireEvent.click(screen.getByText('Manual Entry'))
  for (const [label, value] of Object.entries({ 'Transaction ID': 'T', 'User ID': 'C', Merchant: 'Market', 'Amount (USD)': '42' })) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
  fireEvent.click(screen.getByText('Add Row'))
  expect(screen.getByText('Confirm import')).toBeTruthy()
  fireEvent.click(screen.getByText('Clear batch'))
  expect(screen.queryByText('Confirm import')).toBeNull()
  expect(onImport).not.toHaveBeenCalled()
})
