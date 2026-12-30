import { Activity, BarChart3, Briefcase, ClipboardCheck, Database, Gauge, Landmark, Layers, Settings, type LucideIcon } from 'lucide-react'
import type { Page } from '../../../suiteMenus'

type Entry = [label: string, destination: string]
type Group = [label: string, icon: LucideIcon, items: Entry[]]
export const home = '/modules/enterprise-risk'
export const url = (target: string) => target.startsWith('/') ? target : target === 'dashboard' ? home : home + '?page=' + target
export const development: Entry[] = [
  ['Data Gathering', 'development'], ['Probability of Default', 'pd'], ['Loss Given Default', 'lgd'],
  ['Exposure at Default', 'ead'], ['Macroeconomic Variables', 'macro'], ['Staging', 'staging'], ['Final ECL', 'ecl'],
]
export const validation: Entry[] = [
  ['Model Validation', 'validation'], ['Metrics Evaluation', 'metrics'], ['Validation Practices', 'validation-practices'],
]
const groups: Group[] = [
  ['Executive Dashboard', Briefcase, [
    ['Main Dashboard', 'dashboard'], ['Executive Summary', 'summary'], ['KPI Monitor', 'kpi'],
  ]],
  ['Risk Analytics', Activity, [
    ['Credit Risk', 'credit'], ['Market Risk', 'market'], ['Earnings at Risk', 'earnings'],
    ['Operational Risk', '/risk-management'], ['Liquidity Risk', '/treasury?report=Liquidity%20Management'],
    ['Counterparty Risk', 'counterparty'],
  ]],
  ['Periodic Computation', Gauge, [
    ['IFRS Provisioning', 'ecl'], ['ICAAP', 'icaap'], ['Application Scorecard', '/lending-scorecard'],
    ['Behavior Scoring', 'behavior'], ['Collection Scorecard', 'collections'],
  ]],
  ['Financial Modelling', BarChart3, [
    ['Scorecards', 'scorecards'], ['Stress Testing', '/treasury?report=Stress%20Testing'],
    ['Scenario Analysis', 'scenarios'], ['Value at Risk (VaR)', 'var'],
    ['Portfolio Optimization', 'portfolio'], ['Asset-Liability Management', '/treasury?report=Asset%20Liability%20Management'],
  ]],
  ['Model Management', Layers, [
    ['Model Inventory', 'inventory'], ...validation, ['Model Governance', 'governance'],
  ]],
  ['Credit Validation', ClipboardCheck, [
    ['Application Scorecard Validation', 'application-validation'], ['IFRS Provisioning Validation', 'ifrs-validation'],
    ['Behavior Scorecard Validation', 'behavior-validation'], ['Collection Scorecard Validation', 'collection-validation'],
  ]],
  ['Regulatory Compliance', Landmark, [
    ['Basel III/IV', 'basel'], ['IFRS 9', 'development'], ['CCAR/DFAST', 'ccar'],
    ['Regulatory Reporting', '/treasury?report=Regulatory%20Reporting'], ['Audit Trail', '/audit-trail'],
  ]],
  ['Data & Analytics', Database, [
    ['Data Quality', 'quality'], ['Reporting', 'reporting'], ['Analytics Workbench', '/risk-analysis'], ['Data Lineage', 'lineage'],
  ]],
  ['Administration', Settings, [
    ['User Management', '/admin-users'], ['System Settings', '/settings'], ['Security', '/admin-permissions'],
    ['Alerts & Notifications', 'alerts'], ['Help & Support', '/support'], ['AI Risk Assistant', '/chat-assistant'],
  ]],
]

export function riskMenu(pages: Page[]): Group[] {
  return groups.map(([name, icon, items]) => [name, icon, items.filter(([, to]) =>
    !to.startsWith('/') || to === '/settings' || to === '/support' ||
      pages.some(page => to.split('?')[0] === '/' + page.id))])
}

export function titleOf(page: string) {
  return [...groups.flatMap(([, , items]) => items), ...development].find(([, key]) => key === page)?.[0]
}
