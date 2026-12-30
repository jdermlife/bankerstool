import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BookOpen, Bot, Briefcase, CalendarDays, ChartColumn, ChartLine, ChartPie, Check,
  Download, Eye, FileText, Gauge, HandCoins, History, LogOut, Menu,
  Receipt, Scale, Settings, Users, X, type LucideIcon,
} from 'lucide-react'
import type { Page } from '../../suiteMenus'
import './FinanceDashboard.css'

const cards = [
  ['Total Assets', '$2.8B', '+8.5% vs Last Year', 'red'],
  ['Net Income (YTD)', '$145.2M', 'vs $132.8M last year (+9.3%)', 'gold'],
  ['Budget Variance', '2.3%', 'Within Target Range', 'green'],
  ['Pending Entries', '47', 'Requires Review', 'red'],
]
const metrics = [
  ['Return on Assets (ROA)', '2.85%', '2.5%', '2.7%', '↑ +0.5%', 'green'],
  ['Return on Equity (ROE)', '14.5%', '13.5%', '14.0%', '↑ +1.2%', 'green'],
  ['Cost-to-Income Ratio', '52.3%', '55.0%', '50.0%', '— 0.0%', 'gold'],
  ['Non-Performing Loans', '3.8%', '3.5%', '3.0%', '↑ +0.3%', 'red'],
]
const entries = [
  ['GL-1047', 'Cloud services', '$18,400', 'Pending'],
  ['GL-1046', 'Advisory fees', '$32,000', 'Posted'],
  ['GL-1045', 'Branch lease', '$12,500', 'Posted'],
  ['GL-1044', 'Equipment expense', '$8,200', 'Pending'],
  ['GL-1043', 'Interest income', '$64,100', 'Posted'],
]

type Item = [string, LucideIcon, string]
const groups: [string, Item[]][] = [
  ['AP/AR Management', [
    ['Accounts Payable', Receipt, 'Cloud services · $18,400 due Jan 20|Branch lease · $12,500 due Feb 1'],
    ['Accounts Receivable', HandCoins, 'Advisory fees · $32,000 outstanding|Service fees · $9,600 outstanding'],
    ['Vendor Management', Users, 'Cloud services · Net 30|Branch property services · Net 15'],
    ['Customer Invoices', FileText, 'INV-021 · Advisory fees · $32,000|INV-022 · Service fees · $9,600'],
  ]],
  ['Financial Reporting', [
    ['Balance Sheet', Scale, 'Assets · $2.8B|Liabilities · $1.8B|Equity · $1.0B'],
    ['Income Statement', FileText, 'Revenue · $328.4M|Expenses and taxes · $183.2M|Net income · $145.2M'],
    ['Cash Flow Statement', HandCoins, 'Operating · $168M|Investing · −$52M|Financing · −$21M|Net change · $95M'],
    ['Regulatory Reports', FileText, 'Capital adequacy · Draft|Liquidity coverage · Pending review'],
  ]],
  ['Budget Management', [
    ['Budget Planning', CalendarDays, 'Operations · $40M allocated|Technology · $25M allocated'],
    ['Budget Tracking', ChartLine, '/budget-expense-tracker'],
    ['Variance Analysis', ChartPie, 'Planned · $100M|Actual · $97.7M|Under budget · 2.3%'],
    ['Financial Forecasting', ChartColumn, 'Q2 projected income · $148M|Q3 projected income · $152M'],
  ]],
  ['Management Information', [
    ['MIS Reports', ChartColumn, '/reports-statements'],
    ['KPI Dashboard', Gauge, '/finance'],
    ['Performance Metrics', ChartLine, '/finance#finance-metrics'],
    ['Executive Reports', Briefcase, 'Total assets · $2.8B|Net income · $145.2M|Pending entries · 47'],
  ]],
  ['Administration', [
    ['AI Finance Assistant', Bot, '/chat-assistant'],
    ['User Management', Users, '/admin-users'],
    ['Audit Trail', History, '/audit-trail'],
    ['System Settings', Settings, 'settings'],
  ]],
]

const csv = [['Metric', 'Value', 'Industry average', 'Target'], ...metrics.map(row => row.slice(0, 4))]
  .map(row => row.join(',')).join('\n')

type Props = { username: string; pages: Page[]; onLogout: () => void }

export default function FinanceDashboard({ username, pages, onLogout }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [params] = useSearchParams()
  const [all, setAll] = useState(false)
  const [benchmarks, setBenchmarks] = useState(true)
  const available = (path: string) => pages.some(page => page.id === path.slice(1).split('#')[0])
  const selected = groups.flatMap(([, items]) => items)
    .find(([name, , target]) => name === params.get('section') && !target.startsWith('/'))
  const close = () => dialog.current?.close()

  return <div className="fin">
    <div className="fin-top">
      <div>
        <Link to="/finance"><ChartLine /> QUANTECH AI | Finance &amp; Accounting</Link>
        <small><Check size={15} /> IFRS/GAAP</small>
        <em>Global Bank Finance, Accounting &amp; Management Information System</em>
      </div>
      <span>● Demo environment</span>
      <button aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><Menu size={16} /> Menu</button>
      <div>Welcome, {username}<em>Region: Global</em></div>
    </div>
    <dialog ref={dialog} className="fin-drawer" aria-label="Finance menu"
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div>
        <div className="fin-line">
          <Link to="/finance" onClick={close}><ChartLine /> Dashboard</Link>
          <button aria-label="Close finance menu" onClick={close}><X size={18} /></button>
        </div>
        {groups.map(([name, items]) => <div key={name}>
          <h3>{name}</h3>
          {items.map(([label, Icon, target]) => {
            const route = target.startsWith('/')
            if (route && !available(target)) return null
            return <Link key={label} to={route ? target : '?section=' + encodeURIComponent(label)}
              onClick={() => {
                close()
                if (target.endsWith('#finance-metrics')) {
                  requestAnimationFrame(() => document.getElementById('finance-metrics')?.scrollIntoView())
                }
              }}><Icon />{label}</Link>
          })}
          {name === 'AP/AR Management' && available('/bill-reminder') &&
            <Link onClick={close} to="/bill-reminder"><CalendarDays />Bill Reminder</Link>}
        </div>)}
        <button onClick={() => { close(); onLogout() }}><LogOut /> Logout</button>
        <small>Quantech AI Architecture · Finance</small>
      </div>
    </dialog>
    <div className="fin-body">
      <h1><ChartLine /> {selected?.[0] ?? 'Finance & Accounting Dashboard'}</h1>
      {selected ? <section>
        {selected[2] === 'settings' ?
          <label><input type="checkbox" checked={benchmarks} onChange={e => setBenchmarks(e.target.checked)} /> Show industry averages and targets on this dashboard</label> :
          <><strong>Sample report · Q1 2026</strong>
            {selected[2].split('|').map(line => <p key={line}>{line}</p>)}</>}
        <p><Link to="/finance">← Back to Finance Dashboard</Link></p>
      </section> : <>
        <p className="fin-desc">Financial performance, accounting operations and management information</p>
        <div className="fin-cards">
          {cards.map(([label, value, note, tone]) => <article key={label} data-fin={tone}>
            {label}<strong>{value}</strong><small>{note}</small>
          </article>)}
        </div>
        <div className="fin-note">
          <b>Welcome to the Global Bank Finance, Accounting &amp; MIS System.</b> Use the menu to review financial reports, track budgets and manage accounting operations.
          <p>Sample data as of <b>January 15, 2026</b> | Fiscal period: <b>Q1 2026</b> | Reporting standard: <b>IFRS/GAAP</b></p>
        </div>
        <section id="finance-metrics">
          <div className="fin-line">
            <h2><ChartPie /> Key Financial Metrics</h2>
            <a download="finance-metrics.csv" href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}><Download size={15} /> Export</a>
          </div>
          {metrics.map(([name, value, avg, target, change, tone]) => <article data-fin={tone} key={name}>
            <div className="fin-line">{name}<span>{change}</span></div>
            <strong>{value}</strong>
            {benchmarks && <small>Industry avg: {avg} | Target: {target}</small>}
          </article>)}
        </section>
        <section>
          <div className="fin-line">
            <h2><BookOpen /> Recent GL Entries</h2>
            <button aria-expanded={all} onClick={() => setAll(!all)}><Eye size={15} /> {all ? 'Show Less' : 'View All'}</button>
          </div>
          <div className="fin-table"><table>
            <thead><tr>{['Entry', 'Description', 'Amount', 'Status'].map(label => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>{entries.slice(0, all ? undefined : 3).map(row => <tr key={row[0]}>{row.map(cell => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
          </table></div>
        </section>
      </>}
    </div>
  </div>
}
