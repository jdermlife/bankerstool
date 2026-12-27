import {
  BadgeDollarSign,
  Bot,
  Building2,
  CircleAlert,
  ClipboardCheck,
  Coins,
  HandCoins,
  Headphones,
  Landmark,
  Scale,
  type LucideIcon,
} from 'lucide-react'

export type PlatformTool = {
  id: string
  name: string
  portalName: string
  description: string
  accent: string
  icon: LucideIcon
  launchPath: string
  launchLabel: string
  capabilities: readonly string[]
  metrics: readonly {
    label: string
    value: string
    detail: string
  }[]
}

export const platformTools: readonly PlatformTool[] = [
  {
    id: 'banking-agent',
    name: 'Banking Agent',
    portalName: 'Core Banking',
    description: 'Core banking system integration and transaction processing.',
    accent: '#1d4ed8',
    icon: Landmark,
    launchPath: '/financial-health-summary',
    launchLabel: 'Open core banking view',
    capabilities: ['Account overview', 'Transaction monitoring', 'Customer financial health'],
    metrics: [
      { label: 'Connected accounts', value: '24', detail: 'Across active portfolios' },
      { label: 'Transactions today', value: '1,248', detail: '98.7% straight-through' },
      { label: 'Service status', value: 'Online', detail: 'All core connectors healthy' },
    ],
  },
  {
    id: 'robo-advisor',
    name: 'Robo Advisor',
    portalName: 'Collateral & Portfolio',
    description: 'Collateral asset management and portfolio optimization.',
    accent: '#059669',
    icon: Bot,
    launchPath: '/collateral-monitoring',
    launchLabel: 'Open portfolio advisor',
    capabilities: ['Portfolio allocation', 'Collateral coverage', 'Optimization scenarios'],
    metrics: [
      { label: 'Assets monitored', value: '₱84.2M', detail: 'Current market value' },
      { label: 'Coverage ratio', value: '142%', detail: 'Across secured facilities' },
      { label: 'Recommendations', value: '7', detail: 'Ready for review' },
    ],
  },
  {
    id: 'fraud-detection-agent',
    name: 'Fraud Detection Agent',
    portalName: 'Fraud Management',
    description: 'Real-time fraud management with behavioral analytics.',
    accent: '#dc2626',
    icon: CircleAlert,
    launchPath: '/risk-analysis',
    launchLabel: 'Open fraud monitoring',
    capabilities: ['Behavioral analytics', 'Real-time alerts', 'Case prioritization'],
    metrics: [
      { label: 'Events screened', value: '18.4K', detail: 'In the last 24 hours' },
      { label: 'Open alerts', value: '12', detail: '3 high-priority cases' },
      { label: 'Detection rate', value: '99.2%', detail: 'Based on active rules' },
    ],
  },
  {
    id: 'amla-agent',
    name: 'AMLA Agent',
    portalName: 'AMLA Compliance',
    description: 'Anti-money laundering compliance and transaction monitoring.',
    accent: '#7c3aed',
    icon: Scale,
    launchPath: '/aml-kyc-scoring',
    launchLabel: 'Open AMLA review',
    capabilities: ['KYC scoring', 'Transaction screening', 'Compliance review'],
    metrics: [
      { label: 'Profiles screened', value: '326', detail: 'Current review cycle' },
      { label: 'Watchlist matches', value: '4', detail: 'Awaiting disposition' },
      { label: 'Compliance score', value: '94%', detail: 'Within policy target' },
    ],
  },
  {
    id: 'private-banker',
    name: 'Private Banker',
    portalName: 'Private Banking',
    description: 'Wealth management and private banking solutions suite.',
    accent: '#ea580c',
    icon: HandCoins,
    launchPath: '/net-worth-positioning',
    launchLabel: 'Open wealth workspace',
    capabilities: ['Client wealth view', 'Goal planning', 'Advisory recommendations'],
    metrics: [
      { label: 'Assets advised', value: '₱128M', detail: 'Across managed relationships' },
      { label: 'Client goals', value: '41', detail: '33 currently on track' },
      { label: 'Reviews due', value: '6', detail: 'Within the next 14 days' },
    ],
  },
  {
    id: 'governance-officer',
    name: 'Governance Officer',
    portalName: 'Governance, Risk & Compliance',
    description: 'Integrated governance, risk, and compliance framework.',
    accent: '#4f46e5',
    icon: ClipboardCheck,
    launchPath: '/compliance',
    launchLabel: 'Open GRC workspace',
    capabilities: ['Control oversight', 'Policy tracking', 'Risk and audit coordination'],
    metrics: [
      { label: 'Controls active', value: '86', detail: 'Across 12 policy domains' },
      { label: 'Actions due', value: '9', detail: '2 approaching deadline' },
      { label: 'Control health', value: '91%', detail: 'Stable this quarter' },
    ],
  },
  {
    id: 'consumer-lending-agent',
    name: 'Consumer Lending Agent',
    portalName: 'Consumer Lending',
    description: 'Retail lending with guided digital onboarding.',
    accent: '#0d9488',
    icon: Building2,
    launchPath: '/lending-scorecard',
    launchLabel: 'Open lending workspace',
    capabilities: ['Digital application', 'Affordability scoring', 'Credit decision support'],
    metrics: [
      { label: 'Applications', value: '38', detail: 'In the active pipeline' },
      { label: 'Approval rate', value: '72%', detail: 'Rolling 30-day average' },
      { label: 'Decision time', value: '11 min', detail: 'Median assisted review' },
    ],
  },
  {
    id: 'universal-risk-agent',
    name: 'Universal Risk Agent',
    portalName: 'Enterprise Risk',
    description: 'Enterprise risk modeling and analytical workbench.',
    accent: '#06b6d4',
    icon: CircleAlert,
    launchPath: '/risk-management',
    launchLabel: 'Open risk workbench',
    capabilities: ['Risk modeling', 'Scenario analysis', 'Portfolio exposure'],
    metrics: [
      { label: 'Risk models', value: '14', detail: '12 validated and active' },
      { label: 'Exposure', value: 'Moderate', detail: 'Within approved appetite' },
      { label: 'Scenarios', value: '5', detail: 'Updated this week' },
    ],
  },
  {
    id: 'collections-agent',
    name: 'Collections Agent',
    portalName: 'Collections & Recovery',
    description: 'Intelligent collections and recovery management.',
    accent: '#0891b2',
    icon: HandCoins,
    launchPath: '/loan-monitoring',
    launchLabel: 'Open collections view',
    capabilities: ['Delinquency queues', 'Recovery strategies', 'Promise-to-pay tracking'],
    metrics: [
      { label: 'Accounts queued', value: '57', detail: 'Prioritized for outreach' },
      { label: 'Promises active', value: '21', detail: '₱1.8M expected recovery' },
      { label: 'Recovery rate', value: '68%', detail: 'Current monthly result' },
    ],
  },
  {
    id: 'treasury-agent',
    name: 'Treasury Agent',
    portalName: 'Treasury Operations',
    description: 'Treasury operations and capital management platform.',
    accent: '#be123c',
    icon: Coins,
    launchPath: '/dashboard',
    launchLabel: 'Open treasury dashboard',
    capabilities: ['Liquidity position', 'Capital allocation', 'Cash-flow forecasting'],
    metrics: [
      { label: 'Liquidity', value: '₱42.6M', detail: 'Available operating position' },
      { label: '30-day forecast', value: '+₱3.4M', detail: 'Projected net movement' },
      { label: 'Capital buffer', value: '18.6%', detail: 'Above internal threshold' },
    ],
  },
  {
    id: 'customer-service-agent',
    name: 'Customer Service Agent',
    portalName: 'Customer Engagement',
    description: 'AI-powered customer engagement and support.',
    accent: '#2563eb',
    icon: Headphones,
    launchPath: '/chat-assistant',
    launchLabel: 'Open service assistant',
    capabilities: ['AI-assisted support', 'Request triage', 'Service history'],
    metrics: [
      { label: 'Open requests', value: '16', detail: '4 awaiting customer reply' },
      { label: 'First response', value: '2.4 min', detail: 'Average today' },
      { label: 'Satisfaction', value: '96%', detail: 'Rolling 30-day result' },
    ],
  },
  {
    id: 'agent-finance',
    name: 'Agent Finance',
    portalName: 'Finance & Management',
    description: 'Finance, accounting, and management information system.',
    accent: '#334155',
    icon: BadgeDollarSign,
    launchPath: '/reports-statements',
    launchLabel: 'Open finance reports',
    capabilities: ['Management reporting', 'Financial statements', 'Performance analysis'],
    metrics: [
      { label: 'Reporting period', value: 'Current', detail: 'All ledgers synchronized' },
      { label: 'Variance', value: '2.8%', detail: 'Against operating plan' },
      { label: 'Reports ready', value: '18', detail: 'For management review' },
    ],
  },
] as const

export function getPlatformTool(toolId: string | undefined) {
  return platformTools.find((tool) => tool.id === toolId)
}
