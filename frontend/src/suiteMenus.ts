import { Landmark, Bot, ShieldAlert, Scale, Briefcase, Gavel, Wallet, ChartPie, Coins, Vault, Headphones, Calculator, type LucideIcon } from 'lucide-react'


export type Page = { id: string; label: string }
type Module = [string, string, LucideIcon, string[]]

const modules: Module[] = [
  ['Core Banking', 'Operations', Landmark, ['dashboard', 'build-profile', 'profile-search']],
  ['Robo Advisor', 'Wealth', Bot, ['financial-decisions']],
  ['Fraud Management', 'Risk & compliance', ShieldAlert, ['fraud-management']],
  ['AML & KYC', 'Risk & compliance', Scale, ['aml-kyc-scoring']],
  ['Private Banking', 'Wealth', Briefcase, ['net-worth-positioning', 'life-protect']],
  ['Governance & Compliance', 'Risk & compliance', Gavel, ['compliance-ai', 'compliance', 'audit-trail']],
  ['Consumer Lending', 'Lending & recovery', Wallet, ['lending-scorecard', 'loan-monitoring', 'credit-health-multi-product', 'loan-repository-2', 'sme']],
  ['Enterprise Risk', 'Risk & compliance', ChartPie, ['risk-analysis', 'risk-management']],
  ['Collections', 'Lending & recovery', Coins, ['collections']],
  ['Treasury', 'Operations', Vault, ['treasury']],
  ['Customer Service', 'Customer experience', Headphones, ['chat-assistant', 'send-email']],
  ['Finance & Accounting', 'Operations', Calculator, ['finance', 'budget-expense-tracker', 'bill-reminder', 'reports-statements']],
]

export function getSuiteMenus(pages: Page[]) {
  const lookup = new Map(pages.map(page => [page.id, page]))
  return modules.map(([name, domain, Icon, ids]) => {
    const tools = ids.flatMap(id => lookup.get(id) ?? [])
    const standalone = ['treasury', 'collections', 'finance'].includes(ids[0])
    const overview = standalone ? ids[0] : 'modules/' + name.toLowerCase().replace(/ & | /g, '-')
    const home = ids[0] === 'fraud-management' ? ids[0] : overview
    return { name, domain, Icon, home, overview, pages: tools, configured: ids.length > 0 }
  })
}

export type SuiteModule = ReturnType<typeof getSuiteMenus>[number]

