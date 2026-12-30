import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { getSuiteMenus } from '../src/suiteMenus'
import EnterpriseRisk from '../src/pages/dashboard/enterprise/EnterpriseRisk'
import { development, home, riskMenu, url } from '../src/pages/dashboard/enterprise/riskMenu'
import { parseDelimited } from '../src/pages/dashboard/enterprise/parseDelimited'

vi.mock('../src/autosave/useAutosaveDraft', () => ({ useAutosaveDraft: () => ({ isHydrated: true }) }))
const pages = ['risk-analysis', 'risk-management', 'audit-trail', 'admin-users', 'admin-permissions', 'lending-scorecard',
  'loan-monitoring', 'collections', 'chat-assistant', 'treasury', 'fraud-management', 'compliance'].map(id => ({ id, label: id }))
const menu = getSuiteMenus(pages).find(item => item.name === 'Enterprise Risk')!
const destinations = riskMenu(pages).flatMap(([, , items]) => items.map(([, id]) => id))
function open(target: string) {
  return render(<MemoryRouter initialEntries={[url(target)]}>
    <EnterpriseRisk menu={menu} userId="7" pages={pages} username="Test" onLogout={vi.fn()} />
  </MemoryRouter>)
}
afterEach(cleanup)

it('retains the suite route and original links and deduplicates internal destinations', () => {
  expect('/' + menu.home).toBe(home)
  expect(new Set(destinations).size).toBe(destinations.length)
  const { container } = open('dashboard')
  expect(screen.getByText('Unified Risk & Compliance Dashboard')).toBeTruthy()
  expect(container.querySelectorAll('.fin-cards article')).toHaveLength(4)
  expect(container.querySelectorAll('.module-tools a')).toHaveLength(2)
  expect(container.querySelectorAll('a[href^=http],a[target],iframe')).toHaveLength(0)
  const dialog = container.querySelector('dialog')!
  dialog.showModal = () => dialog.setAttribute('open', '')
  dialog.close = () => dialog.removeAttribute('open')
  fireEvent.click(screen.getByText('Menu'))
  fireEvent.click(screen.getByRole('link', {name: 'Credit Risk'}))
  expect(dialog.open).toBe(false)
  expect(screen.getByText('Enterprise Credit Risk Dashboard')).toBeTruthy()
})

it('filters out unavailable operational and admin links', () => {
  const links = riskMenu([{id:'risk-analysis', label:'Risk Analysis'}]).flatMap(([, , items]) => items.map(([, id]) => id))
  expect(links.filter(link => link.startsWith('/'))).toEqual(['/risk-analysis', '/settings', '/support'])
})

it.each([...new Set([...destinations, ...development.map(([, id]) => id)])].filter(id => !id.startsWith('/')))('renders %s in the suite', id => {
  const { container } = open(id)
  expect(container.querySelector('.er-body h1')?.textContent).toBeTruthy()
  if (id !== 'dashboard') expect(container.querySelector('.er-body h1')?.textContent).not.toContain('Unified Risk')
  expect(container.querySelector('.er-body section')?.textContent?.length).toBeGreaterThan(15)
  expect(container.querySelector('iframe, a[target="_blank"]')).toBeNull()
})

it('handles quoted delimiters, CRLF, escaped quotes and empty final fields', () => {
  expect(parseDelimited('\uFEFFx;y;z\r\n"a;b";"x""y";\r\n')).toEqual([['x','y','z'],['a;b','x"y','']])
  expect(parseDelimited('a\tb\nc\td')).toEqual([['a','b'],['c','d']])
  expect(() => parseDelimited('a,b\n"unclosed')).toThrow()
  expect(() => parseDelimited('x'.repeat(2097153))).toThrow()
  expect(() => parseDelimited('a\n'.repeat(10002))).toThrow()
})
