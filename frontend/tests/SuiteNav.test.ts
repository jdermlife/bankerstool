import { describe, expect, it } from 'vitest'
import { getSuiteMenus } from '../src/suiteMenus'

describe('suite navigation', () => {
  it('distinguishes missing integrations from restricted modules', () => {
    const menus = getSuiteMenus([])
    expect(menus).toHaveLength(12)
    expect(menus.filter(menu => !menu.configured).map(menu => menu.name))
      .toEqual(['Fraud Management', 'Collections', 'Treasury'])
    expect(menus.every(menu => !menu.pages.length)).toBe(true)
  })

  it('shows only supplied links in module order', () => {
    const loan = { id: 'loan-monitoring', label: 'Resource Optimizer' }
    const score = { id: 'lending-scorecard', label: 'Credit Health Score' }
    const menus = getSuiteMenus([loan, score, { id: 'admin-users', label: 'Users' }])
    expect(menus.filter(menu => menu.pages.length).map(menu => menu.name)).toEqual(['Consumer Lending'])
    expect(menus.flatMap(menu => menu.pages)).toEqual([score, loan])
  })
})
