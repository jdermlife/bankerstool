import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { getSuiteMenus } from '../src/suiteMenus'
import { SuiteNav } from '../src/SuiteNav'
import ModuleDashboard from '../src/pages/dashboard/ModuleDashboard'
import { reports, treasuryGroups } from '../src/pages/dashboard/moduleData'

const pages = ['treasury', 'collections', 'dashboard', 'financial-decisions', 'fraud-management',
  'aml-kyc-scoring', 'life-protect', 'compliance', 'loan-monitoring', 'risk-management',
  'send-email', 'finance'].map(id => ({ id, label: id }))
const menus = getSuiteMenus(pages)
afterEach(cleanup)

it('shows only permitted modules and the active module’s permitted pages in the sidebar', () => {
  const allowed = ['finance', 'bill-reminder', 'treasury'].map(id => ({ id, label: id }))
  render(<MemoryRouter initialEntries={['/bill-reminder']}><SuiteNav pages={allowed} closeMenu={vi.fn()} /></MemoryRouter>)
  const rail = document.getElementById('suite-rail')!
  expect(rail.querySelector('a.selected')?.getAttribute('href')).toBe('/finance')
  expect(rail.querySelector('a[aria-current="page"]')?.getAttribute('href')).toBe('/bill-reminder')
  expect(rail.querySelector('a[href="/fraud-management"]')).toBeNull()
  expect(rail.querySelector('a[href="/reports-statements"]')).toBeNull()
})

it('links all twelve suite tiles to distinct dashboards', () => {
  render(<MemoryRouter><SuiteNav pages={pages} closeMenu={vi.fn()} /></MemoryRouter>)
  const links = Array.from(document.querySelectorAll('.suite-grid a'), a => a.getAttribute('href'))
  expect(new Set(links).size).toBe(12)
  expect(links).toEqual(menus.map(menu => '/' + menu.home))
  expect(links).toContain('/treasury')
  expect(links).toContain('/fraud-management')
  expect(menus.find(menu => menu.home === 'fraud-management')?.overview).toBe('modules/fraud-management')
  expect(links).toContain('/finance')
})

it.each(menus.filter(menu => menu.home !== 'finance'))('renders $name and keeps its existing tools', menu => {
  render(<MemoryRouter><ModuleDashboard menu={menu} pages={pages} username="Test" onLogout={vi.fn()} /></MemoryRouter>)
  expect(document.querySelectorAll('.fin-cards article')).toHaveLength(4)
  for (const tool of menu.pages.filter(p => p.id !== menu.overview)) {
    expect(document.querySelector('.module-tools a[href="/' + tool.id + '"]')).toBeTruthy()
  }
})

it.each(treasuryGroups.flatMap(([, items]) => [...items]))('opens %s and hides unavailable links', name => {
  const menu = menus.find(m => m.home === 'treasury')!
  render(<MemoryRouter initialEntries={['/treasury']}><ModuleDashboard menu={menu} pages={pages} username="Test" onLogout={vi.fn()} /></MemoryRouter>)
  const dialog = document.querySelector('dialog')!
  dialog.showModal = () => dialog.setAttribute('open', '')
  dialog.close = () => dialog.removeAttribute('open')
  fireEvent.click(screen.getByText('Menu'))
  expect(screen.queryByText('User Management')).toBeNull()
  fireEvent.click(screen.getByRole('link', { name }))
  expect(dialog.open).toBe(false)
  expect(screen.getByRole('heading', { name })).toBeTruthy()
  expect(document.querySelectorAll('section article')).toHaveLength(reports[name].length)
  fireEvent.click(screen.getByText('← Dashboard'))
  expect(screen.getByText('Recent Deals')).toBeTruthy()
})

it('shows each Governance & Compliance destination once across eight groups', () => {
  const admin = ['compliance', 'audit-trail', 'admin-users', 'risk-management', 'compliance-ai', 'aml-kyc-scoring']
    .map(id => ({ id, label: id }))
  const menu = getSuiteMenus(admin).find(m => m.name === 'Governance & Compliance')!
  const logout = vi.fn()
  render(<MemoryRouter initialEntries={['/' + menu.home]}><ModuleDashboard menu={menu} pages={admin} username="Test" onLogout={logout} /></MemoryRouter>)
  const dialog = document.querySelector('dialog')!
  dialog.showModal = () => dialog.setAttribute('open', '')
  dialog.close = () => dialog.removeAttribute('open')
  fireEvent.click(screen.getByText('Menu'))
  const links = Array.from(dialog.querySelectorAll('a'))
  expect(dialog.querySelectorAll('div > div:not(.fin-line) > h3')).toHaveLength(8)
  expect(new Set(links.map(link => link.textContent)).size).toBe(43)
  expect(new Set(links.map(link => link.href)).size).toBe(43)
  expect(links).toHaveLength(43)
  expect(dialog.querySelector('a[href="/audit-trail"]')?.textContent).toBe('Audit Trail')
  fireEvent.click(screen.getByText('Risk Register'))
  expect(dialog.open).toBe(false)
  expect(screen.getByText(/R-012/)).toBeTruthy()
  fireEvent.click(screen.getByText('Menu'))
  fireEvent.click(screen.getByText('Logout'))
  expect(logout).toHaveBeenCalledOnce()
})
