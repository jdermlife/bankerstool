import { useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, Archive, Bell, BookOpen, Boxes, Briefcase, ChartColumn, ClipboardList,
  Download, ExternalLink, FileText, Gauge, GraduationCap, History, KeyRound,
  LayoutDashboard, LifeBuoy, ListChecks, LogOut, Map, Menu, Network, Newspaper,
  Presentation, Search, Settings, ShieldCheck, SlidersHorizontal, User, Users,
  Workflow, X, type LucideIcon,
} from 'lucide-react'

type Item = [string, LucideIcon, string]
type Group = [string, Item[]]
const groups: Group[] = [
  ['Monitoring & Analytics', [
    ['Executive Dashboard', LayoutDashboard, '#executive'],
    ['Real-time Alerts', Bell, '#alerts'],
    ['Risk Heatmap', Map, 'MonitoringAnalytics/riskheatmap.html'],
    ['System Health Monitor', Activity, '#health'],
  ]],
  ['Case Management', [
    ['Active Cases', Briefcase, '/fraud-management?view=cases'],
    ['Case History', History, 'CaseManagement/caseHistory.html'],
    ['Investigation Templates', ClipboardList, 'CaseManagement/templates.html'],
    ['Workflow Automation', Workflow, 'CaseManagement/automation.html'],
  ]],
  ['Transaction Analysis', [
    ['Advanced Transaction Search', Search, '#transactions'],
    ['Batch Processing', Boxes, 'TransactionAnalysis/batch.html'],
    ['Behavioral Pattern Analysis', ChartColumn, 'TransactionAnalysis/behavioral.html'],
    ['Entity Network Analysis', Network, 'TransactionAnalysis/network.html'],
  ]],
  ['Rules & Configuration', [
    ['Fraud Rules Engine', Settings, 'Configuration/rulesEngine.html'],
    ['Risk Models', Gauge, 'Configuration/riskModels.html'],
    ['Threshold Configuration', SlidersHorizontal, 'Configuration/thresholds.html'],
    ['Watchlists & Blacklists', ListChecks, 'Configuration/watchlists.html'],
    ['Merchant Whitelists', ShieldCheck, 'Configuration/whitelists.html'],
  ]],
  ['Reporting & Compliance', [
    ['Risk Reports', ChartColumn, '#distribution'],
    ['Audit Trail Logs', ClipboardList, '/audit-trail'],
    ['Regulatory Compliance', ShieldCheck, '/compliance'],
    ['Executive Briefings', Presentation, 'Reporting/briefings.html'],
    ['Data Export Center', Download, 'Reporting/export.html'],
  ]],
  ['Administration', [
    ['User Management', Users, '/admin-users'],
    ['Role-Based Permissions', KeyRound, '/admin-permissions'],
    ['System Configuration', Settings, 'Admin/system.html'],
    ['API Integration Hub', Network, 'Admin/api.html'],
    ['Data Retention Policies', Archive, 'Admin/retention.html'],
  ]],
  ['Support & Resources', [
    ['Help Center', LifeBuoy, 'Support/help.html'],
    ['User Documentation', BookOpen, 'Support/docs.html'],
    ['Training Resources', GraduationCap, 'Support/training.html'],
    ['Contact Support', FileText, 'Support/contact.html'],
    ['Release Notes', Newspaper, 'Support/releases.html'],
  ]],
  ['Account', [
    ['My Profile', User, '/settings'],
    ['Account Settings', Settings, '/settings'],
  ]],
]

type Props = {
  alerts: number
  activeCases: number
  onSection: (section: string) => void
  onLogout?: () => void
}

export default function FraudNavigation({ alerts, activeCases, onSection, onLogout }: Props) {
  const drawer = useRef<HTMLDialogElement>(null)
  const close = () => drawer.current?.close()
  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}><Menu size={16} /> Menu</button>
    <dialog ref={drawer} className="fd-menu" aria-label="FraudGuard Pro Navigation"
      onClick={e => { if (e.target === e.currentTarget) close() }}>
      <nav>
        <div className="fd-menu-title"><ShieldCheck size={20} /> FraudGuard Pro Navigation
          <button aria-label="Close fraud menu" onClick={close}><X size={19} /></button>
        </div>
        {groups.map(([name, items]) => <div key={name}>
          <h3>{name}</h3>
          {items.map(([label, Icon, target]) => {
            const content = <>
              <Icon size={17} />
              <div>{label}{target === '/compliance' && <small>FFIEC, PCI DSS, GDPR</small>}</div>
              {target === '#alerts' && <b>{alerts}</b>}
              {target.endsWith('?view=cases') && <b>{activeCases}</b>}
            </>
            if (target.startsWith('#')) return <button key={label} aria-current={target === '#executive' ? 'page' : undefined}
              onClick={() => { close(); onSection(target.slice(1)) }}>{content}</button>
            if (target.startsWith('/')) return <Link key={label} to={target} onClick={close}>{content}</Link>
            return <a key={label} href={'https://ai.quantech.international/frontend/' + target}
              onClick={close} target="_blank" rel="noopener noreferrer">{content}<ExternalLink aria-label="Opens Quantech in a new tab" size={13} /></a>
          })}
        </div>)}
        {onLogout && <button onClick={() => { close(); onLogout() }}><LogOut size={17} />Logout</button>}
      </nav>
    </dialog>
  </>
}
