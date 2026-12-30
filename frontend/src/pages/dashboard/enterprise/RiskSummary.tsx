import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, ChartPie, ClipboardCheck, Download, Gauge, ShieldCheck } from 'lucide-react'
import { downloadCsv } from '../../admin/fraud/downloadCsv'
import { url } from './riskMenu'

const exposure = [
  ['Credit Risk', 35, '#b8860b'], ['Market Risk', 25, '#2d7d46'], ['Operational', 20, '#3b82f6'],
  ['Liquidity', 15, '#7e22ce'], ['Other', 5, '#c2410c'],
] as const
const measures = [
  ['Total Risk Exposure', '$45.2B', 'Within limits', 'red'],
  ['Capital Adequacy Ratio', '14.8%', 'Capital monitor', 'gold'],
  ['Model Alerts', '7', 'Requires review', 'red'],
  ['Validated Models', '198', 'Out of 247 total', 'green'],
]
const models = [
  ['Credit PD Model v3.2', 'Tier 1', '96.8%', '0.04', 'Validated'],
  ['Liquidity VaR Model v2.1', 'Tier 2', '92.5%', '0.08', 'Validated'],
  ['Fraud Detection ML v4.0', 'Tier 1', '88.3%', '0.15', 'Review required'],
]
const alerts = [
  ['Large provisioning detected', 'Account ending 1847 · $485,000', 'High'],
  ['Application scorecard anomaly', 'Global Trade Corp · Match score 94%', 'High'],
  ['Unusual collection pattern', '15 transfers to high-risk jurisdictions', 'Review'],
]
const exceptions = [
  ['VaR backtesting exception', 'Jan 15, 2026 · Market risk', 'High'],
  ['PD model drift detected', 'Jan 14, 2026 · Credit risk', 'Medium'],
  ['Model validation complete', 'Jan 13, 2026 · Governance', 'Passed'],
]
const indicators = [
  ['Basel III capital ratio', '14.8%'], ['Liquidity coverage ratio', '125%'],
  ['Net stable funding ratio', '112%'], ['IFRS 9 ECL coverage', '98.5%'], ['KYC completion rate', '96.8%'],
]

function Exposure() {
  return <section>
    <div className="fin-line"><h2><ChartPie />Risk Exposure by Category</h2>
      <button onClick={() => downloadCsv('risk-exposure.csv', [['Category', 'Share (%)', 'USD billions'],
        ...exposure.map(([label, part]) => [label, part, (45.2 * part / 100).toFixed(2)])])}><Download size={15} />Export</button>
    </div>
    <div className="er-exposure">
      <div className="er-ring" aria-hidden="true"><b>$45.2B</b></div>
      <div>{exposure.map(([label, percent, color]) => <div key={label} className="er-pair">
        <i style={{ background: color }} />{label}<b>{percent}%</b>
      </div>)}</div>
    </div>
  </section>
}

function Models({ full }: { full: boolean }) {
  const [query, setQuery] = useState('')
  const filtered = models.filter(row => row.join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <section>
    <div className="fin-line"><h2><Gauge />Model Performance Metrics</h2>
      {full ? <button onClick={() => downloadCsv('model-inventory.csv', [['Model', 'Tier', 'Accuracy', 'PSI', 'Status'], ...filtered])}>Export</button>
        : <Link to={url('inventory')}>View All</Link>}
    </div>
    {full && <label>Search sample models<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>}
    {!filtered.length && <p>No matching models.</p>}
    {filtered.map(([name, tier, accuracy, psi, status]) => <div key={name} className="er-item">
      <div><b>{name}</b><small>{tier} · Accuracy {accuracy} · PSI {psi}</small></div>
      <span data-state={status}>{status}</span>
    </div>)}
    {full && <p className="er-note">Three sample records are available from the reference inventory of 247 models.</p>}
  </section>
}

function Alerts({ full, history = false }: { full: boolean; history?: boolean }) {
  const [filter, setFilter] = useState('All')
  const list = history ? exceptions : alerts
  return <section>
    <div className="fin-line"><h2><Bell />{history ? 'Model Alerts & Exceptions' : 'Critical Model Alerts'}</h2>
      {full ? <select aria-label={history ? 'Exception status' : 'Alert priority'} value={filter} onChange={e => setFilter(e.target.value)}>
        {['All', ...new Set(list.map(row => row[2]))].map(level => <option key={level}>{level}</option>)}
      </select> : <Link to={url('alerts')}>View All</Link>}
    </div>
    {list.filter(row => filter === 'All' || row[2] === filter).map(([name, detail, priority]) =>
      <div key={name} className="er-item"><div><b>{name}</b><small>{detail}</small></div>
        <span data-state={priority}>{priority}</span></div>)}
  </section>
}

function Compliance() {
  return <section>
    <div className="fin-line"><h2><ClipboardCheck />Regulatory Compliance</h2><Link to={url('reporting')}>Reports</Link></div>
    {indicators.map(([name, value]) => <div className="er-pair" key={name}>{name}<b>{value}</b></div>)}
  </section>
}

export default function RiskSummary({ page }: { page: string }) {
  if (page === 'inventory') return <Models full />
  if (page === 'alerts') return <><Alerts full /><Alerts full history /><p>Six example events are listed. The dashboard count is a separate sample aggregate.</p></>
  if (page === 'reporting') return <>
    <section><div className="er-row">
      <button onClick={() => downloadCsv('risk-indicators.csv', [['Indicator', 'Value'], ...indicators])}>Export indicators</button>
      <button onClick={() => window.print()}>Print report</button>
    </div></section><Exposure /><Compliance /><Models full />
  </>
  return <>
    <div className="fin-cards">{measures.map(([label, amount, note, tone]) =>
      <article key={label} data-fin={tone}>{label}<strong>{amount}</strong><small>{note}</small></article>)}</div>
    <div className="fin-note"><b>Model validation</b> · January 10, 2026 &nbsp; | &nbsp; <b>Scheduled submission</b> · February 28, 2026
      <p>Historical example dates and figures. Use the modelling and validation workspaces to evaluate your own test data.</p>
    </div>
    <div className="er-grid"><Exposure /><Models full={false} />
      {page !== 'summary' && <Alerts full={false} />}<Compliance />
      {page !== 'kpi' && <Alerts full={false} history />}
    </div>
    <section><h2><ShieldCheck />Integrated Compliance Notice</h2>
      <p>Check validation dates, unresolved alerts and reporting deadlines against your institution’s approved policies. The sample dashboard does not certify compliance or submit reports.</p>
    </section>
  </>
}
