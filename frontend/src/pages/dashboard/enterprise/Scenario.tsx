import { useState } from 'react'
import { Link } from 'react-router-dom'
import { downloadCsv } from '../../admin/fraud/downloadCsv'
import { url } from './riskMenu'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
const initial = '-2.1, -1.3, 0.6, -0.4, 0.8, 1.1, -0.1, 0.3, -0.7, -1.2, -3.5, 0.2, 1.2, -0.4, 0.1, 0.9, -0.8, 0.4, 1.5, 0.2'

function Market({ earnings }: { earnings: boolean }) {
  const [amount, setAmount] = useState('1000000')
  const [input, setInput] = useState(initial)
  const [confidence, setConfidence] = useState(95)
  const changes = input.trim().split(/[\s,;]+/).map(Number)
  const valid = changes.length >= 10 && changes.every(n => Number.isFinite(n) && Math.abs(n) <= 100)
    && Number(amount) > 0 && Number(amount) <= 1e14
  const losses = changes.map(change => -Number(amount) * change / 100).sort((a, b) => a - b)
  const cutoff = losses[Math.ceil(losses.length * confidence / 100) - 1]
  const tail = losses.filter(n => n >= cutoff)
  return <section>
    <h2>{earnings ? 'Earnings sensitivity' : 'Historical loss distribution'}</h2>
    <div className="er-row">
      <label>{earnings ? 'Baseline earnings' : 'Position value'} (USD)<input type="number" min="0" value={amount} onChange={e => setAmount(e.target.value)} /></label>
      <label>Confidence<select value={confidence} onChange={e => setConfidence(Number(e.target.value))}>
        {[90, 95, 99].map(n => <option key={n} value={n}>{n}%</option>)}
      </select></label>
    </div>
    <label>{earnings ? 'Earnings changes' : 'Portfolio returns'} per period (%)<textarea maxLength={20000} rows={3} value={input} onChange={e => setInput(e.target.value)} /></label>
    {!valid ? <p role="alert">Enter a positive amount and at least ten percentage changes between −100 and 100.</p> :
      <><div className="er-stats">
        <div>Observations<strong>{changes.length}</strong></div>
        <div>{earnings ? 'Earnings at risk' : 'Value at risk'}<strong>{usd.format(Math.max(0, cutoff))}</strong></div>
        <div>Mean tail loss<strong>{usd.format(Math.max(0, tail.reduce((s, n) => s + n, 0) / tail.length))}</strong></div>
      </div>
      <p>Uses the nearest-rank loss percentile and averages all losses at or above that cutoff. Gains are floored at zero in the displayed loss figures. Short example series give coarse estimates.</p>
      <button onClick={() => downloadCsv('loss-scenarios.csv', [['Change (%)', 'Loss (USD)'], ...changes.map(n => [n, -Number(amount) * n / 100])])}>Export scenarios</button></>}
  </section>
}

function Allocation() {
  const [limit, setLimit] = useState(10)
  const options = Array.from({length: 101}, (_, share) => {
    const a = share / 100
    return { share, risk: Math.hypot(a * 18, (1 - a) * 6), gain: a * 9 + (1 - a) * 4 }
  })
  const choice = options.filter(row => row.risk <= limit).pop()
  return <section>
    <h2>Two-asset allocation</h2>
    <p>Compares whole percentage weights for two uncorrelated sample assets. Asset A assumes 9% return and 18% volatility. Asset B assumes 4% and 6%.</p>
    <label>Maximum volatility · {limit}%<input type="range" min={4} max={18} value={limit} onChange={e => setLimit(Number(e.target.value))} /></label>
    {choice ? <div className="er-stats">
      <div>Highest eligible return<strong>{choice.gain.toFixed(2)}%</strong></div>
      <div>Volatility<strong>{choice.risk.toFixed(2)}%</strong></div>
      <div>Weight A / B<strong>{choice.share}% / {100 - choice.share}%</strong></div>
    </div> : <p>No sample allocation meets the selected limit.</p>}
  </section>
}

const scenarios: Record<string, [string, string, string, number, number]> = {
  counterparty: ['Counterparty exposure', 'Replacement cost', 'Collateral held', 4000000, 2900000],
  scenarios: ['Balance sheet shock', 'Initial assets', 'Liabilities', 25000000, 18000000],
  icaap: ['Internal capital assessment', 'Available capital', 'Internal capital target', 14800000, 12000000],
  basel: ['Capital adequacy', 'Eligible capital', 'Risk-weighted assets', 14800000, 100000000],
  ccar: ['Capital stress scenario', 'Starting capital', 'Projected losses', 14800000, 2500000],
}
export default function Scenario({ page }: { page: string }) {
  const [shock, setShock] = useState(0)
  if (page === 'var' || page === 'earnings') return <Market earnings={page === 'earnings'} />
  if (page === 'portfolio') return <Allocation />
  const [title, first, second, base, compare] = scenarios[page]
  const stressed = base * (1 - shock / 100)
  const delta = stressed - compare
  return <section>
    <h2>{title}</h2>
    <div className="er-stats"><div>{first}<strong>{usd.format(base)}</strong></div><div>{second}<strong>{usd.format(compare)}</strong></div></div>
    <label>Reduction in {first.toLowerCase()} · {shock}%<input type="range" min={0} max={100} value={shock} onChange={e => setShock(Number(e.target.value))} /></label>
    <div className="er-stats" aria-live="polite">
      <div>Adjusted {first.toLowerCase()}<strong>{usd.format(stressed)}</strong></div>
      <div>{page === 'basel' ? 'Capital ratio' : page === 'counterparty' ? 'Unsecured exposure' : 'Remaining balance'}
        <strong>{page === 'basel' ? (100 * stressed / compare).toFixed(2) + '%' : usd.format(page === 'counterparty' ? Math.max(0, delta) : delta)}</strong>
      </div>
    </div>
    <p className="er-note">Illustrative single-factor sensitivity. This does not calculate mandatory capital requirements or make regulatory determinations.</p>
    <Link to={url('reporting')}>Open reporting</Link>
  </section>
}
