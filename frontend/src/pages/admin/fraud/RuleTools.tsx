import { useMemo, useState, type FormEvent } from 'react'
import type { Case } from '../fraudCases'
import { downloadCsv } from './downloadCsv'
import { useFraudDraft } from './useFraudDraft'

type Props = { page: string; cases: Case[]; userId: string }
const examples: Case[] = [
  { id: 'EX-101', customer: 'A', merchant: 'Grocery store', time: 0, amount: 128, score: 12, flags: [], status: 'Approved' },
  { id: 'EX-102', customer: 'A', merchant: 'Jewelry store', time: 60000, amount: 4850, score: 68, flags: ['Location anomaly'], status: 'Flagged' },
  { id: 'EX-103', customer: 'B', merchant: 'Watch store', time: 120000, amount: 24500, score: 92, flags: ['High value', 'Location anomaly'], status: 'Flagged' },
]

// Replay each customer's history in order. Window starts advance once per transaction.
function measurements(cases: Case[]) {
  const groups = new Map<string, { times: number[]; ten: number; hour: number; daily: number }>()
  return [...cases].sort((a, b) => a.time - b.time).map(c => {
    const group = groups.get(c.customer) ?? { times: [], ten: 0, hour: 0, daily: 0 }
    const times = group.times
    const prior = times[times.length - 1]
    if (Math.floor(prior / 86400000) !== Math.floor(c.time / 86400000)) group.daily = 0
    group.daily += c.amount
    times.push(c.time)
    while (times[group.ten] <= c.time - 600000) group.ten++
    while (times[group.hour] <= c.time - 3600000) group.hour++
    groups.set(c.customer, group)
    return {
      id: c.id, score: c.score, amount: c.amount, flags: c.flags.length,
      location: Number(c.flags.includes('Location anomaly')), daily: group.daily,
      ten: times.length - group.ten, hour: times.length - group.hour,
      gap: prior === undefined ? Infinity : (c.time - prior) / 1000,
    }
  })
}
type Row = ReturnType<typeof measurements>[number]
type ViewProps = { rows: Row[]; userId: string }

const signals = {
  amount: 'Amount (USD)', daily: 'Daily total (USD)', ten: 'Transactions in 10 minutes',
  hour: 'Transactions in one hour', score: 'Risk score', flags: 'Flag count', location: 'Location anomaly flag',
}
type Signal = keyof typeof signals
type Rule = { id: string; name: string; field: Signal; minimum: number; enabled: boolean }
const initialRules: Rule[] = [
  { id: 'R-VL-001', name: 'Velocity spike', field: 'ten', minimum: 6, enabled: true },
  { id: 'R-GEO-002', name: 'Location anomaly', field: 'location', minimum: 1, enabled: true },
  { id: 'R-BEH-001', name: 'Multiple risk signals', field: 'flags', minimum: 2, enabled: true },
]
const matches = (rule: Rule, row: Row) => row[rule.field] >= rule.minimum

function Rules({ rows, userId }: ViewProps) {
  const [rules, setRules] = useFraudDraft(userId, 'rules', initialRules)
  const [edit, setEdit] = useState<Rule | null>(null)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState('')
  const enabled = rules.filter(rule => rule.enabled)
  const hits = rows.map(row => ({ row, rules: enabled.filter(rule => matches(rule, row)) }))
  const overlap = hits.filter(hit => hit.rules.length > 1)
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!edit) return
    const name = edit.name.trim()
    if (!name || rules.some(r => r.id !== edit.id && r.name.toLowerCase() === name.toLowerCase())) {
      setError('Enter a unique rule name.')
      return
    }
    if (!Number.isFinite(edit.minimum) || edit.minimum < 0 ||
        (edit.field === 'score' && edit.minimum > 100) || (edit.field === 'location' && edit.minimum !== 1)) {
      setError('Check the minimum value. Location flags use 1 and scores range from 0 to 100.')
      return
    }
    const value = { ...edit, name, id: edit.id || 'R-' + Date.now() }
    setRules(edit.id ? rules.map(r => r.id === edit.id ? value : r) : [...rules, value])
    setEdit(null)
  }
  function open(rule: Rule) {
    setError('')
    setRemoving('')
    setEdit(rule)
  }
  return <>
    <section>
      <h2>Rule execution summary</h2>
      <div className="ft-stats">
        <div>Active rules <strong>{enabled.length}</strong></div>
        <div>Cases matched <strong>{hits.filter(h => h.rules.length).length}</strong></div>
        <div>Overlapping alerts <strong>{overlap.length}</strong></div>
      </div>
      <div className="ft-row">
        <button onClick={() => open({ id: '', name: '', field: 'amount', minimum: 5000, enabled: true })}>Create new rule</button>
        <button onClick={() => downloadCsv('simulated-rules.csv', [
          ['ID', 'Rule', 'Signal', 'Minimum', 'Enabled', 'Potential hits'],
          ...rules.map(r => [r.id, r.name, signals[r.field], r.minimum, String(r.enabled), rows.filter(row => matches(r, row)).length]),
        ])}>Export rules report</button>
      </div>
      {edit && <form onSubmit={save}>
        <h3>{edit.id ? 'Edit rule' : 'New rule'}</h3>
        <div className="ft-row">
          <label>Rule name<input required maxLength={80} value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} /></label>
          <label>Signal<select value={edit.field} onChange={e => setEdit({ ...edit, field: e.target.value as Signal, minimum: 1 })}>
            {Object.entries(signals).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select></label>
          <label>Minimum inclusive<input required type="number" min={0} step={['amount', 'daily'].includes(edit.field) ? 0.01 : 1}
            value={Number.isFinite(edit.minimum) ? edit.minimum : ''} onChange={e => setEdit({ ...edit, minimum: e.target.valueAsNumber })} /></label>
        </div>
        <p role="status">Potential hits: {rows.filter(row => matches(edit, row)).length} of {rows.length}</p>
        {error && <p role="alert">{error}</p>}
        <div className="ft-row"><button>Save rule</button><button type="button" onClick={() => setEdit(null)}>Cancel</button></div>
      </form>}
      <div className="ft-table"><table>
        <thead><tr><th>Rule</th><th>Condition</th><th>Hits</th><th>Actions</th></tr></thead>
        <tbody>{rules.map(rule => <tr key={rule.id}>
          <td>{rule.name}<div className="ft-muted">{rule.id}</div></td>
          <td>{signals[rule.field]} ≥ {rule.minimum}</td>
          <td>{rule.enabled ? rows.filter(row => matches(rule, row)).length : 'Paused'}</td>
          <td><div className="ft-row">
            <button disabled={!!edit} onClick={() => open(rule)}>Edit</button>
            <button disabled={!!edit} onClick={() => setRules(rules.map(r => r.id === rule.id ? { ...r, enabled: !r.enabled } : r))}>{rule.enabled ? 'Pause' : 'Enable'}</button>
            {removing === rule.id ? <>
              <button onClick={() => { setRules(rules.filter(r => r.id !== rule.id)); setRemoving('') }}>Confirm removal</button>
              <button onClick={() => setRemoving('')}>Cancel</button>
            </> : <button disabled={!!edit} onClick={() => setRemoving(rule.id)}>Remove</button>}
          </div></td>
        </tr>)}</tbody>
      </table></div>
    </section>
    <section><h2>Rule conflict and overlap analysis</h2>
      <p>Each case is counted once. Pause or adjust a rule to check how overlapping alerts change.</p>
      {!overlap.length && <p>No overlapping alerts.</p>}
      {overlap.slice(0, 25).map(h => <p key={h.row.id}>{h.row.id} · {h.rules.map(r => r.name).join(', ')}</p>)}
      {overlap.length > 25 && <p>Showing the first 25 matches.</p>}
    </section>
  </>
}

const modelCards = [
  { title: 'Transaction velocity', version: '2.4.1', threshold: 72, precision: 94.1, recall: 88.7, f1: 91.3, auc: 0.967,
    drift: 'Amount PSI 0.03 · Hourly velocity PSI 0.05 · Merchant category PSI 0.11' },
  { title: 'Behavioral anomaly', version: '1.8.3', threshold: 68, precision: 89.8, recall: 91.2, f1: 90.5, auc: 0.941,
    drift: 'Embedding shift 0.04 · Score distribution KS 0.08 · Alert rate variability 14.2%' },
]

function Models({ rows, userId }: ViewProps) {
  const [cutoffs, setCutoffs] = useFraudDraft(userId, 'model-cutoffs', modelCards.map(m => m.threshold))
  const [mode, setMode] = useState('Either')
  const flagged = (row: Row) => mode === 'Either' ? cutoffs.some(n => row.score >= n) : cutoffs.every(n => row.score >= n)
  return <>
    <section>
      <h2>Risk model monitoring</h2>
      <p>Reference performance and drift figures are illustrative. Both cutoffs are tested against existing case scores. No trained models run here.</p>
      <div className="ft-row">
        <label>Alert when<select value={mode} onChange={e => setMode(e.target.value)}><option>Either</option><option>Both</option></select></label>
        <strong role="status">{rows.filter(flagged).length} of {rows.length} cases meet the selected criteria</strong>
        <button onClick={() => downloadCsv('model-simulation.csv', [
          ['Case', 'Score', ...modelCards.map((m, i) => m.title + ' ≥ ' + cutoffs[i]), mode],
          ...rows.map(r => [r.id, r.score, ...cutoffs.map(n => String(r.score >= n)), String(flagged(r))]),
        ])}>Generate model report</button>
      </div>
    </section>
    <div className="ft-grid">{modelCards.map((model, index) => <section key={model.title}>
      <h2>{model.title} · v{model.version}</h2>
      <h3>Reference metrics · 30 days</h3>
      <p>Precision {model.precision}% · Recall {model.recall}% · F1 {model.f1}% · ROC-AUC {model.auc}</p>
      <h3>Feature drift</h3><p>{model.drift}</p>
      <label>{model.title} threshold ({cutoffs[index]}/100)
        <input type="range" min={0} max={100} value={cutoffs[index]}
          onChange={e => setCutoffs(cutoffs.map((n, i) => i === index ? e.target.valueAsNumber : n))} />
      </label>
      <p>Simulated alerts: {rows.filter(r => r.score >= cutoffs[index]).length}</p>
      <button onClick={() => setCutoffs(cutoffs.map((n, i) => i === index ? model.threshold : n))}>Restore reference threshold</button>
    </section>)}</div>
  </>
}

const limits = {
  amount: ['Single transaction (USD)', 5000], daily: ['Daily total per customer (USD)', 20000],
  ten: ['Transactions per 10 minutes', 5], hour: ['Transactions per hour', 20], gap: ['Rapid gap (seconds)', 90],
  medium: ['Medium score', 30], high: ['High score', 65], critical: ['Critical score', 85],
} as const
type Limit = keyof typeof limits
const limitKeys = Object.keys(limits) as Limit[]
const defaults = Object.fromEntries(limitKeys.map(key => [key, limits[key][1]])) as Record<Limit, number>

function Thresholds({ rows, userId }: ViewProps) {
  const [saved, setSaved] = useFraudDraft(userId, 'thresholds', defaults)
  const [draft, setDraft] = useState<typeof defaults | null>(null)
  const values = draft ?? saved
  const valid = limitKeys.every(key => Number.isFinite(values[key]) && values[key] > 0) &&
    values.medium < values.high && values.high < values.critical && values.critical <= 100
  const results = rows.map(row => ({
    id: row.id,
    amount: row.amount >= values.amount || row.daily >= values.daily,
    velocity: row.ten >= values.ten || row.hour >= values.hour || row.gap < values.gap,
    risk: row.score >= values.critical ? 'Critical' : row.score >= values.high ? 'High' : row.score >= values.medium ? 'Medium' : 'Low',
  }))
  return <section>
    <h2>Threshold calibration</h2>
    <p>Test amount, frequency and composite score limits. Daily totals reset at midnight UTC. The rapid gap compares consecutive transactions by the same customer.</p>
    <form onSubmit={e => { e.preventDefault(); if (valid) { setSaved(values); setDraft(null) } }}>
      <div className="ft-grid">{limitKeys.map(key => <label key={key}>{limits[key][0]}
        <input type="number" min={1} max={['medium', 'high', 'critical'].includes(key) ? 100 : undefined}
          required value={Number.isFinite(values[key]) ? values[key] : ''}
          onChange={e => setDraft({ ...values, [key]: e.target.valueAsNumber })} />
      </label>)}</div>
      {!valid && <p role="alert">Enter positive limits and keep medium below high, high below critical, and critical at most 100.</p>}
      <div className="ft-row">
        <button disabled={!draft || !valid}>Save thresholds</button>
        <button type="button" onClick={() => setDraft(null)}>Discard edits</button>
        <button type="button" onClick={() => setDraft(defaults)}>Preview defaults</button>
      </div>
    </form>
    {valid && <>
      <h3>{draft ? 'Unsaved preview' : 'Simulation results'}</h3>
      <p>Amount alerts: {results.filter(r => r.amount).length} · Velocity alerts: {results.filter(r => r.velocity).length} · Critical: {results.filter(r => r.risk === 'Critical').length}</p>
      <button onClick={() => downloadCsv('threshold-simulation.csv', [
        ['Case', 'Amount alert', 'Velocity alert', 'Risk tier'],
        ...results.map(r => [r.id, String(r.amount), String(r.velocity), r.risk]),
      ])}>Export threshold report</button>
      <div className="ft-table"><table>
        <thead><tr><th>Case</th><th>Amount</th><th>Velocity</th><th>Score tier</th></tr></thead>
        <tbody>{results.slice(0, 50).map(r => <tr key={r.id}>
          <td>{r.id}</td><td>{r.amount ? 'Alert' : 'Clear'}</td><td>{r.velocity ? 'Alert' : 'Clear'}</td><td>{r.risk}</td>
        </tr>)}</tbody>
      </table></div>
      {results.length > 50 && <p>Showing 50 rows. Export includes all cases.</p>}
    </>}
  </section>
}

export default function RuleTools({ page, cases, userId }: Props) {
  const rows = useMemo(() => measurements(cases.length ? cases : examples), [cases])
  const Tool = page === 'rules-engine' ? Rules : page === 'risk-models' ? Models : Thresholds
  return <>
    <p className="ft-muted">Simulation only · {cases.length ? cases.length + ' demo cases' : 'Three built-in examples'}. Changes do not affect scoring, production rules or case decisions.</p>
    <Tool key={userId} userId={userId} rows={rows} />
  </>
}
