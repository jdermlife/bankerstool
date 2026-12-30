import { Suspense } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProtectedRoute from '../src/components/auth/ProtectedRoute'
import FraudDashboard from '../src/pages/admin/FraudDashboard'
import { toolTitles } from '../src/pages/admin/fraud/routes'
import { encodeCsv } from '../src/pages/admin/fraud/downloadCsv'
import { autosaveDraftClient } from '../src/autosave/draftApi'

const user = vi.hoisted(() => ({ role: 'admin' }))
vi.mock('../src/api', () => ({
  getAuthToken: () => 'test',
  fetchCurrentUser: async () => user,
  checkBackendHealth: async () => true,
  api: {},
}))

beforeEach(() => {
  user.role = 'admin'
  vi.spyOn(autosaveDraftClient, 'get').mockResolvedValue(null)
  vi.spyOn(autosaveDraftClient, 'put').mockRejectedValue(new Error('Unexpected write'))
})
afterEach(cleanup)

function openTool(slug: string) {
  render(<MemoryRouter initialEntries={['/fraud-management/' + slug]}>
    <Suspense fallback={<p>Opening</p>}>
      <Routes>
        <Route path="/fraud-management/:tool?" element={<ProtectedRoute roles={['admin']}>
          <FraudDashboard userId="7" />
        </ProtectedRoute>} />
      </Routes>
    </Suspense>
  </MemoryRouter>)
}

it.each(Object.entries(toolTitles))('renders %s under the protected dashboard without external links', async (slug, label) => {
  openTool(slug)
  await waitFor(() => expect(document.querySelector('.fd-head h1')?.textContent).toBe(label), { timeout: 15000 })
  expect(document.querySelector('.fraud-tools')?.textContent?.length).toBeGreaterThan(30)
  const urls = Array.from(document.querySelectorAll('.fd-menu a'), link => link.getAttribute('href'))
  expect(urls.every(url => url?.startsWith('/') && !url.startsWith('//'))).toBe(true)
  expect(urls.filter(url => url?.startsWith('/fraud-management/'))).toHaveLength(22)
  expect(new Set(urls.filter(url => url?.startsWith('/fraud-management/'))).size).toBe(22)
  expect(urls).toContain('/fraud-management/' + slug)
  expect(document.querySelector('iframe')).toBeNull()
  if (slug === 'rules-engine') expect(autosaveDraftClient.get).toHaveBeenCalledWith('fraud-simulation', '7-rules')
})

it('denies non-admin deep links before loading private data', async () => {
  user.role = 'subscriber'
  openTool('rules-engine')
  expect(await screen.findByText('Access Denied')).toBeTruthy()
  expect(autosaveDraftClient.get).not.toHaveBeenCalled()
})

it('redirects unknown tools to the internal dashboard', async () => {
  openTool('constructor')
  expect(await screen.findByRole('heading', { name: 'FraudGuard Pro' })).toBeTruthy()
})

it('quotes CSV delimiters and neutralizes formula prefixes', () => {
  expect(encodeCsv([['a,"b"', '=1+2', '  @example', '+3', '-1', -2]])).toBe(
    '"a,""b""","\'=1+2","\'  @example","\'+3","\'-1","-2"')
})
