import { useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Activity, Archive, Bell, BookOpen, Boxes, Briefcase, ChartColumn, ClipboardList,
  Download, FileText, Gauge, GraduationCap, History, KeyRound,
  LayoutDashboard, LifeBuoy, ListChecks, LogOut, Map, Menu, Network, Newspaper,
  Presentation, Search, Settings, ShieldCheck, SlidersHorizontal, User, Users,
  Workflow, X, type LucideIcon,
} from 'lucide-react'

import { toolTitles, type FraudTool } from './fraud/routes'

type Item = [string, LucideIcon, string]
type Group = [string, Item[]]
const tool = (slug: FraudTool, icon: LucideIcon): Item => [toolTitles[slug], icon, '/fraud-management/' + slug]
const groups: Group[] = [
  ['Monitoring & Analytics', [
    ['Executive Dashboard', LayoutDashboard, '#executive'],
    ['Real-time Alerts', Bell, '#alerts'],
    tool('risk-heatmap', Map),
    ['System Health Monitor', Activity, '#health'],
  ]],
  ['Case Management', [
    ['Active Cases', Briefcase, '/fraud-management?view=cases'],
    tool('case-history', History),
    tool('investigation-templates', ClipboardList),
    tool('workflow-automation', Workflow),
  ]],
  ['Transaction Analysis', [
    ['Advanced Transaction Search', Search, '#transactions'],
    tool('batch-processing', Boxes),
    tool('behavioral-analysis', ChartColumn),
    tool('entity-network', Network),
  ]],
  ['Rules & Configuration', [
    tool('rules-engine', Settings),
    tool('risk-models', Gauge),
    tool('thresholds', SlidersHorizontal),
    tool('watchlists', ListChecks),
    tool('merchant-whitelists', ShieldCheck),
  ]],
  ['Reporting & Compliance', [
    ['Risk Reports', ChartColumn, '#distribution'],
    ['Audit Trail Logs', ClipboardList, '/audit-trail'],
    ['Regulatory Compliance', ShieldCheck, '/compliance'],
    tool('executive-briefings', Presentation),
    tool('data-export', Download),
  ]],
  ['Administration', [
    ['User Management', Users, '/admin-users'],
    ['Role-Based Permissions', KeyRound, '/admin-permissions'],
    tool('system-configuration', Settings),
    tool('api-integration', Network),
    tool('retention', Archive),
  ]],
  ['Support & Resources', [
    tool('help', LifeBuoy),
    tool('documentation', BookOpen),
    tool('training', GraduationCap),
    tool('contact', FileText),
    tool('release-notes', Newspaper),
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
  const { pathname } = useLocation()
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
            if (target.startsWith('#')) return <button key={label} aria-current={target === '#executive' && pathname === '/fraud-management' ? 'page' : undefined}
              onClick={() => { close(); onSection(target.slice(1)) }}>{content}</button>
            return <Link key={label} to={target} onClick={close}
              aria-current={pathname === target ? 'page' : undefined}>{content}</Link>
          })}
        </div>)}
        {onLogout && <button onClick={() => { close(); onLogout() }}><LogOut size={17} />Logout</button>}
      </nav>
    </dialog>
  </>
}
