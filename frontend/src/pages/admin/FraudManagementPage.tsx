import { useState, type FormEvent } from 'react'
import { BarChart3, Inbox, ListChecks, PlusCircle, ShieldCheck } from 'lucide-react'
import './FraudManagementPage.css'

const statuses = ['Flagged', 'Blocked', 'Approved', 'False positive'] as const
type Status = typeof statuses[number]
type Case = {
  id: string
  customer: string
  time: number
  amount: number
  merchant: string
  score: number
  flags: string[]
  status: Status
}

const countries = ['United States', 'Canada', 'United Kingdom', 'Australia', 'Germany', 'France',
  'Japan', 'China', 'Russia', 'Brazil', 'Nigeria', 'Thailand', 'Philippines']
const levels = ['High', 'Medium', 'Low']
const level = (item: Case) => item.score >= 70 ? 'High' : item.score >= 40 ? 'Medium' : 'Low'
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function evaluate(data: FormData, cases: Case[]): Case {
  const field = (name: string) => String(data.get(name)).trim()
  const customer = field('customer')
  const amount = Number(field('amount'))
  const merchant = field('merchant')
  const time = Date.now()
  const count = 1 + cases.filter(c => c.customer === customer && time - c.time < 3600000).length
  const flags: string[] = []
  let score = 0
  function flag(name: string, points: number) {
    flags.push(name)
    score += points
  }
  if (amount > 5000) flag('High value', amount > 20000 ? 50 : 30)
  if (count > 5) flag('Velocity check', count > 10 ? 50 : 30)
  if (['Russia', 'China', 'Brazil', 'Nigeria'].includes(field('country'))) flag('Location anomaly', 50)
  if (['unknown_store', 'suspicious_vendor', 'darkweb_market'].includes(merchant.toLowerCase())) {
    flag('Suspicious merchant', 30)
  }
  return { id: field('id'), customer, time, amount, merchant, flags,
    score: Math.min(score, 100), status: score > 70 ? 'Flagged' : 'Approved' }
}

export default function FraudManagementPage({ userId }: { userId: string }) {
  const key = 'fraudguard.demo.' + userId
  const [cases, setCases] = useState<Case[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]')
      return Array.isArray(saved) ? saved : []
    } catch { return [] }
  })
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [filter, setFilter] = useState('All')
  const [selected, select] = useState('')
  const active = cases.find(c => c.id === selected)
  const visible = cases.filter(c => filter === 'All' || c.status === filter)
  const counts = levels.map(name => cases.filter(c => level(c) === name).length)
  const stats = [
    ['High Risk Cases', counts[0], 'Requires immediate review'],
    ['Flagged Transactions', cases.filter(c => c.status === 'Flagged').length, 'Under investigation'],
    ['Approved Transactions', cases.filter(c => c.status === 'Approved').length, 'Approved by rule or review'],
    ['Total Transactions', cases.length, 'Stored in this browser'],
  ]

  function save(next: Case[]) {
    setCases(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setError('')
    } catch { setError('Browser storage unavailable. Changes will be lost when you leave.') }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const item = evaluate(new FormData(event.currentTarget), cases)
    if (cases.some(c => c.id === item.id)) {
      setError('Transaction ID already exists.')
      return
    }
    save([item, ...cases])
    setAdding(false)
    setFilter('All')
    select(item.id)
  }

  function review(status: Status) {
    save(cases.map(c => c.id === selected ? { ...c, status } : c))
    setFilter('All')
  }

  return <div className="fraud-guard">
    <div className="fg-banner">
      <ShieldCheck size={38} />
      <div><h1>FraudGuard Pro</h1>Enterprise Fraud Management System</div>
    </div>
    <p><strong>Demo only.</strong> Use fictional transactions. Decisions stay in this browser and do not affect payments.</p>
    {error && <p role="alert">{error}</p>}
    <div className="fg-stats">
      {stats.map(([title, value, description], i) => <section key={title} data-risk={levels[i]}>
        {title}<strong>{value}</strong><small>{description}</small>
      </section>)}
    </div>
    <div className="fg-columns">
      <section>
        <h2><PlusCircle /> New Transaction</h2>
        {!adding ? <button onClick={() => setAdding(true)}>Add Transaction</button> :
          <form onSubmit={submit}>
            <label>Transaction ID<input name="id" placeholder="TXN-XXXXX" required pattern=".*\S.*" /></label>
            <label>User ID<input name="customer" placeholder="USER-XXXXX" required pattern=".*\S.*" /></label>
            <label>Amount (USD)<input name="amount" type="number" min="0.01" step="0.01" required /></label>
            <label>Merchant<input name="merchant" required pattern=".*\S.*" /></label>
            <label>IP Address<input name="ip" placeholder="192.168.1.1" required pattern=".*\S.*" /></label>
            <label>Country<select name="country">{countries.map(name => <option key={name}>{name}</option>)}</select></label>
            <div><button>Submit Transaction</button> <button type="button" onClick={() => setAdding(false)}>Cancel</button></div>
          </form>}
        <h2><BarChart3 /> Risk Distribution</h2>
        <div className="fg-chart">
          {levels.map((name, i) => <div key={name} data-risk={name}>
            {counts[i]}<div style={{ height: 130 * counts[i] / Math.max(1, ...counts) }} />{name}
          </div>)}
        </div>
      </section>
      <section>
        <h2><ListChecks /> Active Cases</h2>
        <div className="fg-tabs">
          {['All', ...statuses].map(name => <button key={name} aria-pressed={filter === name}
            onClick={() => { setFilter(name); select('') }}>{name}</button>)}
        </div>
        {!visible.length && <div className="fg-empty"><Inbox size={42} />
          <p>{cases.length ? 'No matching cases' : 'No transactions yet'}</p>
          {!cases.length && 'Add a new transaction to get started'}
        </div>}
        <div className="fg-list">
          {visible.map(c => <button key={c.id} data-risk={level(c)} aria-pressed={selected === c.id} onClick={() => select(c.id)}>
            <strong>{c.id} · {c.merchant}</strong> {usd.format(c.amount)} · {c.status} · {level(c)} ({c.score})
          </button>)}
        </div>
        {active && <div aria-live="polite" data-risk={level(active)}>
          <h2>Case details · {active.id}</h2>
          <strong>{active.status} · Risk score {active.score}/100</strong>
          <p>{active.customer} · {active.merchant} · {usd.format(active.amount)}</p>
          <p>Flags: {active.flags.join(', ') || 'None'}</p>
          <div className="fg-actions">
            <button onClick={() => review('Approved')}>Approve</button>
            <button onClick={() => review('Blocked')}>Block</button>
            <button onClick={() => review('False positive')}>Mark false positive</button>
          </div>
        </div>}
      </section>
    </div>
  </div>
}
