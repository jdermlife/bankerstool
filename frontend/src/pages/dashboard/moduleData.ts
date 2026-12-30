type Overview = {
  description: string
  cards: [string, string, string][]
}

export const overviews: Record<string, Overview> = {
  Treasury: {
    description: 'Front, middle and back office operations, liquidity and capital management',
    cards: [
      ['Total Deal Volume (MTD)', '$12.5B', '1,847 deals · 428 due for settlement'],
      ['Liquidity Coverage Ratio', '125.4%', '30-day liquidity coverage'],
      ['CET1 Capital Ratio', '14.2%', 'Common equity tier 1'],
      ['Unreconciled Items', '23', 'Requires immediate attention'],
    ],
  },
  Collections: {
    description: 'Past-due balances, payment commitments and recovery activity',
    cards: [['Past Due', '$3.6M', 'Outstanding'], ['Open Cases', '418', 'Assigned accounts'], ['Recovered', '$820K', 'Month to date'], ['Broken Promises', '23', 'Follow-up required']],
  },
  'Core Banking': {
    description: 'Customer profiles, account activity and banking operations',
    cards: [['Accounts', '12,480', 'Active'], ['Deposits', '$84M', 'Total balance'], ['New Customers', '142', 'This month'], ['Reviews', '18', 'Pending profiles']],
  },
  'Robo Advisor': {
    description: 'Investment goals, allocation and financial decisions',
    cards: [['Portfolios', '1,204', 'Managed'], ['Assets', '$48M', 'Under advice'], ['On Track', '86%', 'Savings goals'], ['Rebalancing', '38', 'Portfolios to review']],
  },
  'Fraud Management': {
    description: 'Transaction monitoring, fraud alerts and case review',
    cards: [['High Risk', '14', 'Cases'], ['Flagged', '47', 'Transactions'], ['Approved', '1,842', 'Transactions'], ['Total', '2,356', 'Last 24 hours']],
  },
  'AML & KYC': {
    description: 'Identity verification and customer screening',
    cards: [['Screenings', '824', 'This month'], ['Pending', '46', 'Documents'], ['Verified', '96%', 'Completed checks'], ['Escalations', '12', 'Review queue']],
  },
  'Private Banking': {
    description: 'Client wealth, net worth and protection planning',
    cards: [['Clients', '312', 'Active'], ['Assets', '$1.2B', 'Under management'], ['Plans', '284', 'Current'], ['Reviews', '28', 'Due this quarter']],
  },
  'Governance & Compliance': {
    description: 'Control monitoring, compliance assessments and audit activity',
    cards: [['Controls', '520', 'In scope'], ['Reviews', '24', 'In progress'], ['Passed', '94%', 'Tested controls'], ['Findings', '9', 'Unresolved']],
  },
  'Consumer Lending': {
    description: 'Loan origination, credit health and portfolio monitoring',
    cards: [['Loan Book', '$125M', 'Outstanding'], ['Applications', '385', 'This month'], ['Approved', '264', 'Applications'], ['Past Due', '3.2%', 'Balance share']],
  },
  'Enterprise Risk': {
    description: 'Exposure analysis, risk limits and mitigation plans',
    cards: [['Exposure', '$48M', 'In scope'], ['Limits', '72', 'Monitored'], ['Mitigated', '38', 'Risks closed'], ['Breaches', '4', 'Open']],
  },
  'Customer Service': {
    description: 'Customer support, conversations and outbound communications',
    cards: [['Conversations', '842', 'Today'], ['Response Time', '2m 14s', 'Average'], ['Resolved', '92%', 'Today'], ['Escalations', '16', 'Open']],
  },
}

export const treasuryGroups = [
  ['Front Office', ['Deals & Trading', 'Money Market', 'FX Trading', 'Derivatives', 'Market Data']],
  ['Middle Office', ['Risk Management', 'Limit Monitoring', 'Trade Validation', 'Compliance', 'P&L Reporting']],
  ['Back Office', ['Settlements', 'Reconciliation', 'Confirmations', 'Payments', 'Accounting']],
  ['Capital Management', ['Liquidity Management', 'Asset Liability Management', 'Capital Ratios', 'Regulatory Reporting', 'Stress Testing']],
] as const

export const reports: Record<string, string[]> = {
  'Deals & Trading': ['FX Spot · USD/EUR · $5,000,000 · Executed', 'Interest Rate Swap · USD IRS 5Y · $50,000,000 · Pending confirmation', 'FX Forward · GBP/USD · $12,745,000 · Settled', 'Money market deposit · $8,000,000 · Booked'],
  'Money Market': ['Overnight deposits · $8M', 'Term funding · $24M'],
  'FX Trading': ['USD/EUR spot · 0.9245 · $5M', 'GBP/USD forward · 1.2745 · £10M'],
  Derivatives: ['USD IRS 5Y · $50M notional', 'Fixed rate · 4.25% · Pending confirmation'],
  'Market Data': ['EURIBOR 3M · 3.75%', 'USD/EUR · 0.9245', 'GBP/USD · 1.2745'],
  'Risk Management': ['FX value at risk · $2.5M', 'Interest rate risk · $3.2M', 'Credit exposure · $4.8M'],
  'Limit Monitoring': ['FX VaR · $2.5M / $5M · Within limit', 'Interest rate risk · $3.2M / $4M · Warning', 'Credit exposure · $4.8M / $5M · Near breach'],
  'Trade Validation': ['DEAL-08471 · Rate verified', 'DEAL-08472 · Confirmation outstanding'],
  Compliance: ['Counterparty checks · 3 pending', 'Limit exceptions · 1 under review'],
  'P&L Reporting': ['Realized · $1.4M', 'Unrealized · −$0.2M', 'Net · $1.2M'],
  Settlements: ['Total due · 428', 'Settled · 387 (90.4%)', 'Pending · 35 (8.2%)', 'Failed · 6 (1.4%)'],
  Reconciliation: ['General ledger · Matched', 'Counterparties · 18 pending', 'Custodians · 5 pending'],
  Confirmations: ['FX Spot · Confirmed', 'USD IRS 5Y · Awaiting counterparty'],
  Payments: ['USD · 28 pending', 'EUR · 7 pending'],
  Accounting: ['Interest accruals · $84K', 'Trading income · $1.4M'],
  'Liquidity Management': ['High-quality liquid assets · $25.4B', '30-day net outflows · $20.2B', 'LCR · 125.4%', 'Net stable funding ratio · 110.3%'],
  'Asset Liability Management': ['Available stable funding · $185.5B', 'Required stable funding · $168.2B'],
  'Capital Ratios': ['CET1 · 14.2%', 'Tier 1 · 16.8%', 'Total capital · 19.5%'],
  'Regulatory Reporting': ['Liquidity coverage · Draft', 'Capital adequacy · In review'],
  'Stress Testing': ['Base liquidity coverage · 125.4%', '20% outflow increase · 104.5%'],
  'Aging Summary': ['1–30 days · $1.8M', '31–60 days · $1.1M', '61+ days · $700K'],
  'Recovery Queue': ['COL-104 · Call scheduled', 'COL-105 · Payment overdue', 'COL-106 · Awaiting review'],
  'Payment Commitments': ['Due today · 42', 'Kept · 19', 'Missed · 23'],
}
