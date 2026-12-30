export const toolTitles = {
  'risk-heatmap': 'Risk Heatmap',
  'case-history': 'Case History',
  'investigation-templates': 'Investigation Templates',
  'workflow-automation': 'Workflow Automation',
  'batch-processing': 'Batch Processing',
  'behavioral-analysis': 'Behavioral Pattern Analysis',
  'entity-network': 'Entity Network Analysis',
  'rules-engine': 'Fraud Rules Engine',
  'risk-models': 'Risk Models',
  'thresholds': 'Threshold Configuration',
  'watchlists': 'Watchlists & Blacklists',
  'merchant-whitelists': 'Merchant Whitelists',
  'executive-briefings': 'Executive Briefings',
  'data-export': 'Data Export Center',
  'system-configuration': 'System Configuration',
  'api-integration': 'API Integration Hub',
  'retention': 'Data Retention Policies',
  'help': 'Help Center',
  'documentation': 'User Documentation',
  'training': 'Training Resources',
  'contact': 'Contact Support',
  'release-notes': 'Release Notes',
} as const

export type FraudTool = keyof typeof toolTitles

export function isFraudTool(page: string): page is FraudTool {
  return Object.prototype.hasOwnProperty.call(toolTitles, page)
}
