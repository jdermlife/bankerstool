import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'

import LifeProtectPage from '../src/pages/scoring/LifeProtectPage'

const TOPICS = [
  { link: 'Protection', heading: 'Protection' },
  { link: 'Children Education', heading: "Children's Education" },
  { link: 'Retirement', heading: 'Retirement Protection' },
  { link: 'Medium to Long-Term Goals', heading: 'Protection for Medium to Long-Term Goals' },
  { link: 'Savings for Critical Illness', heading: 'Savings for Critical Illness' },
  { link: 'Estate Conversion', heading: 'Estate Conversion' },
]

afterEach(cleanup)

describe('LifeProtectPage protection topics', () => {
  it('opens each topic in a dialog and closes it', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LifeProtectPage />
      </MemoryRouter>,
    )

    for (const topic of TOPICS) {
      await user.click(screen.getByRole('button', { name: topic.link }))
      expect(screen.getByRole('dialog', { name: topic.heading })).toBeTruthy()
      await user.click(screen.getByRole('button', { name: 'Close protection topic' }))
      expect(screen.queryByRole('dialog')).toBeNull()
    }
  })

  it('closes the active topic with Escape', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LifeProtectPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Retirement' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('calculates the family protection need and shortfall', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LifeProtectPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Protection' }))
    await user.type(screen.getByLabelText('Monthly Budget'), '100000')
    await user.type(screen.getByLabelText('Years to Protect Income'), '5')
    await user.type(screen.getByLabelText('Provision Made for Family Protection'), '3000000')

    expect(screen.getByTestId('annual-budget').textContent).toContain('1,200,000.00')
    expect(screen.getByTestId('family-protection-need').textContent).toContain('6,000,000.00')
    expect(screen.getByTestId('protection-shortfall').textContent).toContain('3,000,000.00')
  })
})