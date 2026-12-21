import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'

import LifeProtectPage from '../src/pages/scoring/LifeProtectPage'

const TOPICS = [
  { link: 'Protection', heading: 'Protection' },
  { link: 'Children Education', heading: "Children's Education" },
  { link: 'Retirement', heading: 'Retirement' },
  { link: 'Medium to Long-Term Goals', heading: 'Medium to Long-Term Goals' },
  { link: 'Savings for Critical Illness', heading: 'Savings Due to Critical Illness and Hospitalization' },
  { link: 'Estate Conservation', heading: 'Estate Conservation' },
  { link: 'Equalizer', heading: 'Equalizer' },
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

  it('calculates the children education shortfall', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LifeProtectPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Children Education' }))
    await user.type(screen.getByLabelText('University Choice'), 'Example University')
    await user.type(screen.getByLabelText("Child's Age"), '10')
    await user.type(screen.getByLabelText('Projected Tuition Fees and Related Costs'), '2500000')
    await user.type(screen.getByLabelText('Provision Made for Education'), '1000000')

    expect(screen.getByTestId('education-shortfall').textContent).toContain('1,500,000.00')
  })

  it('calculates the retirement need and shortfall', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LifeProtectPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Retirement' }))
    await user.type(screen.getByLabelText('Desired Retirement Age'), '60')
    await user.type(screen.getByLabelText('Desired Monthly Retirement Allowance'), '50000')
    await user.type(screen.getByLabelText('Period to Receive Retirement Allowance'), '20')
    await user.type(screen.getByLabelText('Provision Made for Retirement'), '5000000')

    expect(screen.getByTestId('retirement-need').textContent).toContain('12,000,000.00')
    expect(screen.getByTestId('retirement-shortfall').textContent).toContain('7,000,000.00')
  })

  it('calculates the medium to long-term goals shortfall', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LifeProtectPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Medium to Long-Term Goals' }))
    await user.type(screen.getByLabelText('Future Goal'), 'Build a family home')
    await user.type(screen.getByLabelText('Amount Required for Future Goal'), '5000000')
    await user.type(screen.getByLabelText('Provision Made for Medium to Long-Term Goals'), '2000000')

    expect(screen.getByTestId('goals-shortfall').textContent).toContain('3,000,000.00')
  })

  it('calculates the critical illness and hospitalization shortfall', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LifeProtectPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Savings for Critical Illness' }))
    await user.type(screen.getByLabelText('Approximate Amount Needed to Cover Critical Illness'), '3000000')
    await user.type(screen.getByLabelText('Provision Made for Critical Illness'), '500000')

    expect(screen.getByTestId('critical-illness-shortfall').textContent).toContain('2,500,000.00')
  })

  it('calculates the estimated estate tax and conservation shortfall', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LifeProtectPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Estate Conservation' }))
    await user.type(screen.getByLabelText('Approximate Future Value of the Net Estate'), '10000000')
    await user.type(screen.getByLabelText('Provision Made for Estate Conservation'), '200000')

    expect(screen.getByTestId('estimated-estate-tax').textContent).toContain('600,000.00')
    expect(screen.getByTestId('estate-conservation-shortfall').textContent).toContain('400,000.00')
  })
})