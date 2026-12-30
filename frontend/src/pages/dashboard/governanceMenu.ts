import {
  Activity, AlertTriangle, Archive, ArrowLeftRight, BarChart3, Bell, BookOpen, Bot,
  Briefcase, Gauge, CalendarDays, ChartLine, CircleHelp, ClipboardCheck, ClipboardList,
  Clock, Compass, FileCheck, FileText, Folder, Globe, Handshake, History, Landmark,
  ListChecks, Network, Scale, Search, Settings, ShieldCheck, Users, type LucideIcon,
} from 'lucide-react'

type Entry = [label: string, icon: LucideIcon, destination: string | string[]]
export const governanceGroups: [string, Entry[]][] = [
  ['Executive Dashboard', [
    ['Main Dashboard', ChartLine, '/modules/governance-compliance'],
    ['Executive Summary', Briefcase, '?report=Analytics'],
    ['Board Reporting', Users, ['Quarterly control review · 520 controls in scope', 'Open findings · 9 awaiting resolution']],
    ['KYC CDD Workspace', ArrowLeftRight, '/aml-kyc-scoring'],
  ]],
  ['Governance', [
    ['Policy Management', FileText, ['Credit policy · Annual review', 'Data handling policy · Awaiting approval']],
    ['Procedure Library', BookOpen, ['Customer onboarding · Version 3', 'Incident escalation · Version 2']],
    ['Organization Structure', Network, ['Board · Risk Committee', 'Management · Compliance and Internal Controls']],
    ['Committee Management', Users, ['Risk Committee · Monthly', 'Audit Committee · Quarterly']],
    ['Decision Logs', ClipboardList, ['DEC-104 · Policy review approved', 'DEC-105 · Vendor review deferred']],
  ]],
  ['Risk Management', [
    ['Process Mapping', Network, ['Onboarding · Identity verification → Screening → Approval', 'Lending · Application → Assessment → Decision']],
    ['Risk Register', AlertTriangle, ['R-012 · Service disruption · High', 'R-014 · Incomplete records · Medium']],
    ['RCSA', ClipboardCheck, ['Customer onboarding · Control assessment pending', 'Payment operations · Assessment complete']],
    ['Key Risk Indicator', ChartLine, '/risk-management'],
    ['Loss Quant', Gauge, ['Operational losses · $12,500', 'Recoveries · $3,000']],
    ['InfoSec Data Privacy', Scale, ['Access reviews · 3 outstanding', 'Data inventory · Annual review']],
    ['Operational Resilience', Activity, ['Critical services · 8 monitored', 'Recovery exercises · 2 scheduled']],
    ['Business Continuity', ShieldCheck, ['Branch continuity plan · Approved', 'Recovery drill · Scheduled']],
    ['External Event Analysis', Archive, ['Regional outage · Impact assessed', 'Supplier disruption · Monitoring']],
    ['Product Risk Assessment', Clock, ['Consumer loans · Moderate', 'Digital payments · Elevated']],
    ['Risk Heat Map', Bell, ['High impact / high likelihood · 3', 'High impact / low likelihood · 7', 'Low impact / high likelihood · 5', 'Low impact / low likelihood · 12']],
  ]],
  ['Compliance', [
    ['Regulatory Mapping', Globe, '/compliance'],
    ['Compliance Testing', ClipboardCheck, ['Completed tests · 47', 'Exceptions · 3']],
    ['Obligations Register', ClipboardList, ['Monthly reporting · Finance', 'Quarterly attestations · Compliance']],
    ['Breach Management', AlertTriangle, ['BR-012 · Investigation open', 'BR-013 · Remediation underway']],
    ['Licensing & Permits', FileCheck, ['Operating licenses · 8 active', 'Renewals · 2 pending']],
  ]],
  ['Audit Management', [
    ['Audit Plan', CalendarDays, ['Q1 · Lending operations', 'Q2 · Third-party controls']],
    ['Audit Findings', Search, ['High priority · 3', 'Medium priority · 6']],
    ['Remediation Tracking', ListChecks, ['Action plans · 7 in progress', 'Overdue actions · 2']],
    ['Internal Audit', ClipboardCheck, ['Branch controls · Fieldwork', 'Payments review · Planning']],
    ['External Audit', Landmark, ['Evidence requests · 12', 'Provided · 9']],
  ]],
  ['Third Party Risk', [
    ['Vendor Management', Handshake, ['Active vendors · 42', 'Critical vendors · 6']],
    ['Due Diligence', Search, ['Background checks · 4 pending', 'Financial reviews · 2 pending']],
    ['Vendor Risk Assessment', ShieldCheck, ['Cloud hosting · High impact', 'Office supplies · Low impact']],
    ['Contract Management', Folder, ['Active agreements · 38', 'Renewals this quarter · 5']],
  ]],
  ['Reporting & Analytics', [
    ['GRC Reports', FileText, ['Control effectiveness · 94%', 'Unresolved findings · 9']],
    ['Custom Dashboards', Compass, ['Board view · Risk and compliance', 'Operations view · Controls and issues']],
    ['Advanced Analytics', BarChart3, ['Prior quarter control pass rate · 91%', 'Current quarter · 94%']],
    ['Regulatory Submissions', FileCheck, ['Monthly return · Submitted', 'Quarterly return · In preparation']],
  ]],
  ['Administration', [
    ['AI GRC Assistant', Bot, '/compliance-ai'],
    ['User Management', Users, '/admin-users'],
    ['System Settings', Settings, '?report=Settings'],
    ['Audit Trail', History, '/audit-trail'],
    ['Help & Support', CircleHelp, '/support'],
  ]],
]
