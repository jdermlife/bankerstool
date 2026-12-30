import { lazy, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Activity, ArrowLeftRight, BarChart3, Bell, ShieldCheck } from 'lucide-react'
import { loadCases } from './fraudCases'
import FraudManagementPage from './FraudManagementPage'
import FraudNavigation from './FraudNavigation'
import './FraudDashboard.css'

const FraudWorkspace = lazy(() => import('./fraud/FraudWorkspace'))

const samples = [
  ['14:28:15', 'TXN-A7B9C2', 'Luxury Watch Store', 24500, 92, 'Flagged'],
  ['14:15:33', 'TXN-D4E6F8', 'Shangri-La EDSA', 4850, 68, 'Flagged'],
  ['13:52:07', 'TXN-G1H3J5', 'Grocery Store Cebu', 127.85, 12, 'Approved'],
  ['13:41:22', 'TXN-K7L9M2', 'Online Electronics', 349.99, 28, 'Approved'],
  ['13:27:45', 'TXN-N4P6Q8', 'Gas Station Manila', 42.5, 8, 'Approved'],
] as const

const sampleAlerts = [
  ['High-Value Transaction', 'USER-78901 · $24,500 at Luxury Watch Store in Nigeria', '2 minutes ago', 'High'],
  ['Location Anomaly', 'USER-45678 · Multiple transactions in Bangkok after two years in Manila', '15 minutes ago', 'Medium'],
  ['Behavioral Shift', 'USER-12345 · Jewelry purchase at Shangri-La EDSA after regular grocery purchases in Cebu', '47 minutes ago', 'Info'],
  ['Card Testing Pattern', 'Multiple small transactions from the same IP in ten minutes', '1 hour ago', 'Medium'],
] as const

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const caseLink = (id: string) => '?view=cases&id=' + encodeURIComponent(id)
const time = (value: number) => new Date(value).toLocaleTimeString('en-GB')
const risk = (score: number) => score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low'

type Props = { userId: string; username?: string; onLogout?: () => void }

export default function FraudDashboard(props: Props) {
  const { userId } = props
  const [params] = useSearchParams()
  const { tool } = useParams()
  if (tool) return <FraudWorkspace {...props} key={tool} page={tool} />
  if (params.get('view') === 'cases') {
    return <>
      <Link className="fd-back" to="/fraud-management">← Executive Dashboard</Link>
      <FraudManagementPage userId={userId} initialId={params.get('id') ?? ''} />
    </>
  }
  return <Overview {...props} />
}

function Overview({ userId, username, onLogout }: Props) {
  const [cases, setCases] = useState(() => loadCases(userId))
  const [updated, setUpdated] = useState(Date.now)
  const [expanded, setExpanded] = useState(false)
  const [settings, setSettings] = useState(false)
  const [priority, setPriority] = useState(false)
  const [review, setReview] = useState('')
  const [advanced, setAdvanced] = useState(false)
  const [query, setQuery] = useState('')
  const [allRows, setAllRows] = useState(false)
  const [detail, setDetail] = useState('')
  const recent = cases.filter(c => c.time >= updated - 86400000)
  const distribution = ['High', 'Medium', 'Low'].map((name, i) => ({
    name, count: [14, 47, 1842][i] + recent.filter(c => risk(c.score) === name).length,
  }))
  const stats = [
    ['High Risk Cases', distribution[0].count, 'Requires immediate review', 'High'],
    ['Flagged Transactions', 47 + recent.filter(c => c.status === 'Flagged').length, 'Under investigation', 'Medium'],
    ['Approved Transactions', 1842 + recent.filter(c => c.status === 'Approved').length, 'Approved activity', 'Low'],
    ['Total Transactions', 2356 + recent.length, 'Last 24 hours', 'Info'],
  ]
  const alerts = [
    ...cases.filter(c => c.status === 'Flagged').map(c => ({
      title: c.id, description: c.merchant + ' · ' + money.format(c.amount), when: time(c.time), level: risk(c.score), link: caseLink(c.id),
    })),
    ...sampleAlerts.map(([title, description, when, level]) => ({ title, description, when, level, link: '' })),
  ].filter(a => !priority || a.level === 'High')
  const rows = [
    ...cases.map((c) => ({ ...c, clock: time(c.time), link: caseLink(c.id) })),
    ...samples.map(([clock, id, merchant, amount, score, status]) => ({ clock, id, merchant, amount, score, status, link: '' })),
  ].filter(row => [row.id, row.merchant, row.status].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const csv = ['Risk,Count', ...distribution.map(d => d.name + ',' + d.count)].join('\n')

  const [params] = useSearchParams()
  const section = params.get('section')
  useEffect(() => {
    if (section && ['executive', 'alerts', 'health', 'transactions', 'distribution'].includes(section)) showSection(section)
  }, [section])

  function showSection(section: string) {
    if (section === 'transactions') {
      setAdvanced(true)
      setAllRows(true)
    }
    if (section === 'alerts') setExpanded(true)
    requestAnimationFrame(() => {
      const panel = document.getElementById('fd-' + section)
      panel?.scrollIntoView?.({ block: 'start' })
      const target = panel?.querySelector<HTMLInputElement>('input[type=search]') ?? panel
      target?.focus({ preventScroll: true })
    })
  }

  return <div className="fd" id="fd-executive" tabIndex={-1}>
    <div className="fd-head">
      <ShieldCheck size={38} />
      <div><h1>FraudGuard Pro</h1>Enterprise Fraud Management System</div>
      <span>● All systems operational · Demo</span>
      <div className="fd-user">{username ?? 'Admin User'}<small>Environment: Demo</small></div>
      <Link to="?view=cases">Manage Cases</Link>
      <FraudNavigation alerts={alerts.length} activeCases={cases.filter(c => c.status === 'Flagged').length}
        onSection={showSection} onLogout={onLogout} />
    </div>
    <aside>
      <strong>Fraud Robo Agent Alert</strong> · In this demo, 98% of transactions over the last two weeks were regular.
      <ul>
        <li>A single PHP 2 million transaction at a bazaar in Nigeria.</li>
        <li>Repeated attempts to block a card in Bangkok.</li>
        <li>A jewelry purchase at Shangri-La EDSA after two years of grocery purchases in Cebu.</li>
      </ul>
    </aside>
    <div className="fd-stats">
      {stats.map(([name, count, note, tone]) => <article key={name} data-tone={tone}>
        {name}<strong>{count.toLocaleString('en-US')}</strong><small>{note}</small>
      </article>)}
    </div>
    <p>Sample dashboard with local demo cases · Last refreshed {time(updated)}</p>
    <div className="fd-grid">
      <div>
        <section id="fd-alerts" tabIndex={-1}>
          <div className="fd-title">
            <h2><Bell /> Real-time Alerts</h2>
            <button onClick={() => { setCases(loadCases(userId)); setUpdated(Date.now()) }}>Refresh</button>
            <button aria-expanded={settings} onClick={() => setSettings(!settings)}>Settings</button>
          </div>
          {settings && <label><input type="checkbox" checked={priority} onChange={() => setPriority(!priority)} /> High risk only</label>}
          {alerts.slice(0, expanded ? undefined : 4).map(a => <div className="fd-alert" data-tone={a.level} key={a.link || a.title}>
            <strong>{a.title}</strong>
            <p>{a.description}</p>
            <div><small>{a.when}</small>
              {a.link ? <Link to={a.link}>Review</Link> :
                <button aria-expanded={review === a.title} onClick={() => setReview(review === a.title ? '' : a.title)}>Review</button>}
            </div>
            {!a.link && (expanded || review === a.title) && <p>{a.level} priority · Sample alert · Read only</p>}
          </div>)}
          <button onClick={() => setExpanded(!expanded)}>{expanded ? 'Collapse Alerts' : 'View All Alerts'}</button>
        </section>
        <section id="fd-health" tabIndex={-1}>
          <h2><Activity /> System Health</h2>
          <div className="fd-health">
            <div>API Uptime<strong>99.98%</strong></div>
            <div>Response Time<strong>187ms</strong></div>
            <div>Active Users<strong>24</strong></div>
          </div>
          <svg viewBox="0 0 360 60" role="img" aria-label="Sample uptime trend over 24 hours">
            <path d="M0 26 L16 19 32 24 48 16 64 20 80 13 96 32 112 16 128 20 144 13 160 14 176 20 192 16 208 35 224 18 240 12 256 15 272 8 288 16 304 12 320 21 336 12 360 9 V60 H0Z" fill="#dcfce7" stroke="#059669" />
          </svg>
          <small>Sample uptime · Last 24 hours</small>
        </section>
      </div>
      <div>
        <section id="fd-distribution" tabIndex={-1}>
          <div className="fd-title">
            <h2><BarChart3 /> Risk Distribution</h2>
            <a download="risk-distribution.csv" href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}>Export</a>
          </div>
          <div className="fd-bars">
            {distribution.map(d => <div key={d.name} data-tone={d.name}>
              <strong>{d.count.toLocaleString('en-US')}</strong>
              <div style={{ height: 210 * d.count / Math.max(...distribution.map(item => item.count)) }} />
              {d.name} Risk
            </div>)}
          </div>
        </section>
        <section id="fd-transactions" tabIndex={-1}>
          <div className="fd-title">
            <h2><ArrowLeftRight /> Recent Transactions</h2>
            <button aria-expanded={advanced} onClick={() => { setAdvanced(!advanced); setQuery('') }}>Advanced</button>
          </div>
          {advanced && <input type="search" aria-label="Search transactions" placeholder="ID, merchant or status" value={query} onChange={e => setQuery(e.target.value)} />}
          <div className="fd-scroll">
            <table>
              <thead><tr>{['Time', 'Transaction ID', 'Merchant', 'Amount', 'Risk', 'Status'].map(h => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{rows.slice(0, allRows ? undefined : 5).map(row => <tr key={row.link || row.id}>
                <td>{row.clock}</td>
                <td>{row.link ? <Link to={row.link}>{row.id}</Link> :
                  <button onClick={() => setDetail(row.id)}>{row.id}</button>}</td>
                <td>{row.merchant}</td><td>{money.format(row.amount)}</td>
                <td data-tone={risk(row.score)}><strong>{row.score}</strong></td><td>{row.status}</td>
              </tr>)}</tbody>
            </table>
          </div>
          {!rows.length && <p>No matching transactions</p>}
          {detail && <p role="status">{detail} is a read-only sample. Use Manage Cases to add and review demo transactions.</p>}
          <button onClick={() => setAllRows(!allRows)}>{allRows ? 'Show Recent Transactions' : 'View All Transactions'}</button>
          {allRows && <p>Showing all {rows.length} available records, including sample rows. Summary totals include simulated activity.</p>}
        </section>
      </div>
    </div>
    <div className="fd-footer">
      <small>Quantech AI Architecture © 2026 · FraudGuard Pro v3.2.1</small>
      <Link to="/compliance">Compliance Documentation</Link>
      <button onClick={() => showSection('health')}>System Status</button>
    </div>
  </div>
}
