import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import FinanceDashboard from '../src/pages/dashboard/FinanceDashboard'
import { getSuiteMenus } from '../src/suiteMenus'

afterEach(cleanup)
const pages = ['budget-expense-tracker', 'finance', 'reports-statements', 'bill-reminder'].map(id => ({ id, label: id }))

it('opens Finance on its dashboard and retains existing tools', () => {
  const finance = getSuiteMenus(pages).find(menu => menu.name === 'Finance & Accounting')
  expect(finance?.pages.map(page => page.id)).toEqual(['finance', 'budget-expense-tracker', 'bill-reminder', 'reports-statements'])
})

it('opens grouped reports, respects permissions and expands the ledger', () => {
  render(<MemoryRouter initialEntries={['/finance']}><FinanceDashboard pages={pages} username="demo" onLogout={vi.fn()} /></MemoryRouter>)
  const dialog = document.querySelector('dialog')!
  dialog.showModal = () => dialog.setAttribute('open', '')
  dialog.close = () => dialog.removeAttribute('open')
  fireEvent.click(screen.getByText('Menu'))
  expect(screen.getByText('Budget Tracking').getAttribute('href')).toBe('/budget-expense-tracker')
  expect(screen.queryByText('User Management')).toBeNull()
  fireEvent.click(screen.getByText('Balance Sheet'))
  expect(dialog.open).toBe(false)
  expect(screen.getByText('Assets · $2.8B')).toBeTruthy()
  fireEvent.click(screen.getByText(/Back to Finance Dashboard/))
  fireEvent.click(screen.getByText('View All'))
  expect(screen.getByText('GL-1043')).toBeTruthy()
})
