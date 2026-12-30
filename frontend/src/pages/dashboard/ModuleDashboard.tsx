import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Bot, ChartColumn, FileText, History, LayoutDashboard, LogOut, Menu, Settings, Users, X } from 'lucide-react'
import type { Page, SuiteModule } from '../../suiteMenus'
import { overviews, reports, treasuryGroups } from './moduleData'
import { governanceGroups } from './governanceMenu'
import './FinanceDashboard.css'
import './ModuleDashboard.css'

type Props = { menu: SuiteModule; pages: Page[]; username: string; onLogout: () => void }
const collections = ['Aging Summary', 'Recovery Queue', 'Payment Commitments']
const treasuryPanels = ['Deals & Trading', 'Limit Monitoring', 'Liquidity Management', 'Capital Ratios', 'Settlements', 'Market Data', 'Reconciliation']
const titles: Record<string, string> = {
  'Deals & Trading': 'Recent Deals', 'Limit Monitoring': 'Risk Limit Monitoring',
  'Liquidity Management': 'Liquidity Position', 'Capital Ratios': 'Capital Adequacy',
  Settlements: 'Settlement Status', Reconciliation: 'Reconciliation Summary',
}
const administration = [
  ['chat-assistant', 'AI Assistant', Bot], ['admin-users', 'User Management', Users], ['audit-trail', 'Audit Trail', History],
] as const
const reportUrl = (name: string) => '?report=' + encodeURIComponent(name)

export default function ModuleDashboard({ menu, pages, username, onLogout }: Props) {
  const drawer = useRef<HTMLDialogElement>(null)
  const [params] = useSearchParams()
  const [compact, setCompact] = useState(false)
  const { overview: home, name, Icon } = menu
  const treasury = home === 'treasury'
  const governance = home === 'modules/governance-compliance'
  const title = treasury ? 'Treasury Management' : name
  const { cards, description } = overviews[name]
  const tools = menu.pages.filter(page => page.id !== home)
  const panels = treasury ? treasuryPanels : home === 'collections' ? collections : []
  const groups = treasury ? treasuryGroups : home === 'collections' ? [['Recovery', collections] as const] : []
  const selected = params.get('report')
  const sample = governance && governanceGroups.flatMap(([, entries]) => entries)
    .find(([label]) => label === selected)?.[2]
  const report = groups.flatMap(([, items]) => [...items]).find(item => item === selected)
  const close = () => drawer.current?.close()
  const overview = '/' + home
  return <div className={'fin module-home' + (compact ? ' compact' : '')}>
    <div className="fin-top">
      <div>
        <Link to={overview}><Icon /> QUANTECH AI | {title}</Link>
        {treasury && <small>Basel III</small>}
        <em>{description}</em>
      </div>
      <span>● Demo environment</span>
      <button aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}><Menu size={16} /> Menu</button>
      <div>Welcome, {username}<em>Region: Global</em></div>
    </div>
    <dialog ref={drawer} className={governance ? 'fin-drawer grc-drawer' : 'fin-drawer'} aria-label={name + ' menu'}
      onClick={e => { if (e.target === e.currentTarget) close() }}>
      <div>
        <div className="fin-line"><h3>Navigation</h3><button aria-label="Close menu" onClick={close}><X /></button></div>
        {governance ? governanceGroups.map(([heading, entries]) => <div key={heading}>
          <h3>{heading}</h3>
          {entries.map(([label, Symbol, destination]) => {
            const to = typeof destination === 'string' ? destination : reportUrl(label)
            if (to.startsWith('/') && to !== overview && to !== '/support' &&
              !pages.some(page => '/' + page.id === to)) return null
            const current = to === overview ? !selected : to === reportUrl(selected ?? '')
            return <Link key={label} to={to} onClick={close} aria-current={current ? 'page' : undefined}>
              <Symbol />{label}
            </Link>
          })}
        </div>) : <>
        <h3>Dashboard</h3>
        <Link to={overview} onClick={close}><LayoutDashboard /> Main Dashboard</Link>
        <Link to="?report=Analytics" onClick={close}><ChartColumn /> Overview Analytics</Link>
        {groups.map(([group, items]) => <div key={group}>
          <h3>{group}</h3>
          {items.map(item => <Link key={item} to={reportUrl(item)} onClick={close}><FileText />{item}</Link>)}
        </div>)}
        {tools.length > 0 && <h3>{name}</h3>}
        {tools.map(tool => <Link key={tool.id} to={'/' + tool.id} onClick={close}><Icon />{tool.label}</Link>)}
        <h3>Administration</h3>
        {administration.map(([id, label, Symbol]) => pages.some(page => page.id === id) && !tools.some(tool => tool.id === id) &&
          <Link key={id} to={'/' + id} onClick={close}><Symbol />{label}</Link>)}
        <Link to="?report=Settings" onClick={close}><Settings /> System Settings</Link>
        </>}
        <button onClick={() => { close(); onLogout() }}><LogOut /> Logout</button>
        <small>Quantech AI Architecture · {name}</small>
      </div>
    </dialog>
    <div className="fin-body">
      <h1><Icon /> {title} Dashboard</h1>
      <p className="fin-desc">{description} · Sample data</p>
      {Array.isArray(sample) ? <section>
        <div className="fin-line"><h2>{selected}</h2><Link to={overview}>← Dashboard</Link></div>
        {sample.map(line => <article key={line}>{line}</article>)}
      </section> : report || selected === 'Analytics' || selected === 'Settings' ? <section>
        <div className="fin-line"><h2>{governance ? selected === 'Analytics' ? 'Executive Summary' : 'System Settings' : report || selected}</h2><Link to={overview}>← Dashboard</Link></div>
        {report ? <Report name={report} /> : selected === 'Settings' ?
          <label><input type="checkbox" checked={compact} onChange={e => setCompact(e.target.checked)} /> Compact dashboard cards</label> :
          cards.map(([label, value, detail]) => <article key={label}><b>{label} · {value}</b><div>{detail}</div></article>)}
      </section> : <>
        <div className="fin-cards">
          {cards.map(([label, value, note], index) => <article key={label} data-fin={['red', 'gold', 'green', 'red'][index]}>
            {label}<strong>{value}</strong><small>{note}</small>
          </article>)}
        </div>
        <div className="fin-note">
          <b>Global Bank {title}</b> · {menu.domain}
          <p>{treasury ? 'January 15, 2026 · 47 active traders · 2,847 open positions' :
            cards.map(([label, , note]) => label + ': ' + note).join(' · ')}</p>
        </div>
        {tools.length > 0 && <section>
          <div className="fin-line"><h2><Icon /> {name} tools</h2><Link to="?report=Analytics">Analytics</Link></div>
          <div className="module-tools">{tools.map(tool =>
            <Link key={tool.id} to={'/' + tool.id}><FileText />{tool.label}<ArrowRight /></Link>)}</div>
        </section>}
        <div className="module-panels">{panels.map(panel => <section key={panel}>
          <div className="fin-line"><h2><ChartColumn />{titles[panel] ?? panel}</h2>
            <Link to={reportUrl(panel)}>{panel === 'Deals & Trading' ? 'View All' : 'Details'}</Link>
          </div>
          <Report name={panel} preview />
        </section>)}</div>
      </>}
    </div>
  </div>
}

function Report({ name, preview = false }: { name: string; preview?: boolean }) {
  return <>{reports[name].slice(0, preview ? 3 : undefined).map((line, i) => {
    const [label, ...details] = line.split(' · ')
    const limit = name === 'Limit Monitoring' ? [50, 80, 96][i] : 0
    return <article key={line} data-fin={limit >= 90 ? 'red' : limit >= 80 ? 'gold' : 'green'}>
      <b>{label}</b><div>{details.join(' · ')}</div>
      {limit > 0 && <div className="module-limit"><progress aria-label={label} value={limit} max={100} /> {limit}%</div>}
    </article>
  })}</>
}
