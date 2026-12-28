import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import OverallBankProfilePage from '../src/pages/admin/OverallBankProfilePage'
import CorporateProfilePage from '../src/pages/admin/CorporateProfilePage'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('restores the saved company only for the same admin', () => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  })
  const name = () => screen.getByLabelText(/Registered corporate name/) as HTMLInputElement
  render(<CorporateProfilePage userId={1} />)
  fireEvent.change(name(), { target: { value: 'Example Corp' } })
  fireEvent.click(screen.getByText('Save profile'))
  expect(screen.getByRole('status').textContent).toContain('saved')
  cleanup()
  render(<CorporateProfilePage userId={2} />)
  expect(name().value).toBe('')
  cleanup()
  render(<CorporateProfilePage userId={1} />)
  expect(name().value).toBe('Example Corp')
  cleanup()
  const bank = () => screen.getByLabelText(/Registered bank name/) as HTMLInputElement
  render(<OverallBankProfilePage userId={1} />)
  expect(bank().value).toBe('')
  fireEvent.change(bank(), { target: { value: 'Example Bank' } })
  fireEvent.click(screen.getByText('Save profile'))
  cleanup()
  render(<OverallBankProfilePage userId={1} />)
  expect(bank().value).toBe('Example Bank')
  cleanup()
  render(<CorporateProfilePage userId={1} />)
  expect(name().value).toBe('Example Corp')
})
