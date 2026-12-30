import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { Case } from '../fraudCases'
import { downloadCsv } from './downloadCsv'
import { useFraudDraft } from './useFraudDraft'

type Props = { cases: Case[]; userId: string }
type Search = { query: string; status: string; from: string; to: string; min: string; max: string }
const blankSearch: Search = { query: '', status: '', from: '', to: '', min: '', max: '' }
const statuses = ['Flagged', 'Blocked', 'Approved', 'False positive']
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const caseUrl = (id: string) => '/fraud-management?view=cases&id=' + encodeURIComponent(id)

function CaseHistory({ cases, userId }: Props) {
  const [saved, save] = useFraudDraft<{ name: string; filters: Search }[]>(userId, 'case-searches', [])
  const [filters, setFilters] = useState(blankSearch)
  const [name, setName] = useState('')
  const [offset, setOffset] = useState(0)
  const [size, setSize] = useState(10)
  function apply(next: Search) {
    setFilters(next)
    setOffset(0)
  }
  const field = (key: keyof Search) => ({
    value: filters[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => apply({ ...filters, [key]: event.target.value }),
  })
  const matches = cases.filter(item => {
    const day = new Date(item.time - new Date(item.time).getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    return (!filters.status || filters.status === item.status) &&
      (!filters.from || day >= filters.from) && (!filters.to || day <= filters.to) &&
      item.score >= Number(filters.min || 0) && item.score <= Number(filters.max || 100) &&
      [item.id, item.merchant, item.customer, ...item.flags].join(' ').toLowerCase().includes(filters.query.trim().toLowerCase())
  }).sort((a, b) => b.time - a.time)
  const count = (status: string) => matches.filter(c => c.status === status).length
  const resolved = matches.length - count('Flagged')
  const flags = new Map<string, number>()
  for (const item of matches) for (const flag of item.flags) flags.set(flag, (flags.get(flag) ?? 0) + 1)
  const start = offset < matches.length ? offset : 0
  return <>
    <section>
      <h2>Case search &amp; filters</h2>
      <div className="ft-grid">
        <label>Case, customer, merchant or flag<input type="search" {...field('query')} /></label>
        <label>Outcome<select {...field('status')}><option value="">All outcomes</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>From<input type="date" max={filters.to} {...field('from')} /></label>
        <label>To<input type="date" min={filters.from} {...field('to')} /></label>
        <label>Minimum risk<input type="number" min="0" max="100" {...field('min')} /></label>
        <label>Maximum risk<input type="number" min="0" max="100" {...field('max')} /></label>
      </div>
      <div className="ft-row">
        <button onClick={() => apply(blankSearch)}>Reset</button>
        <label>Search name<input value={name} maxLength={60} onChange={event => setName(event.target.value)} /></label>
        <button disabled={!name.trim() || saved.some(item => item.name === name.trim())}
          onClick={() => { save([...saved, { name: name.trim(), filters }]); setName('') }}>Save search</button>
      </div>
      {saved.map(item => <div className="ft-row" key={item.name}>
        <button onClick={() => apply(item.filters)}>Run {item.name}</button>
        <button aria-label={'Remove ' + item.name} onClick={() => save(saved.filter(s => s !== item))}>Remove</button>
      </div>)}
    </section>
    <section>
      <h2>Historical cases</h2>
      <p>Transaction dates and latest outcomes for demo cases. Flagged transactions are pending review.</p>
      <div className="ft-stats">
        <div>Matching cases <strong>{matches.length}</strong></div>
        <div>Resolved <strong>{matches.length ? Math.round(100 * resolved / matches.length) + '%' : '—'}</strong></div>
        <div>False positives <strong>{resolved ? Math.round(100 * count('False positive') / resolved) + '%' : '—'}</strong></div>
        <div>Blocked amount <strong>{money.format(matches.filter(c => c.status === 'Blocked').reduce((sum, c) => sum + c.amount, 0))}</strong></div>
      </div>
      <div className="ft-row">
        <label>Rows per page<select value={size} onChange={event => { setSize(Number(event.target.value)); setOffset(0) }}>
          {[10, 25, 50, 100].map(n => <option key={n}>{n}</option>)}
        </select></label>
        <button disabled={!matches.length} onClick={() => downloadCsv('case-history.csv', [
          ['Transaction', 'Date', 'Customer', 'Merchant', 'Amount USD', 'Risk', 'Outcome', 'Flags'],
          ...matches.map(c => [c.id, new Date(c.time).toISOString(), c.customer, c.merchant, c.amount, c.score, c.status, c.flags.join('; ')]),
        ])}>Export CSV</button>
      </div>
      {!matches.length ? <p>No matching cases. <Link to="/fraud-management?view=cases">Open active cases</Link></p> :
        <div className="ft-table"><table>
          <thead><tr>{['Transaction', 'Date', 'Customer', 'Merchant', 'Amount', 'Risk', 'Outcome'].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{matches.slice(start, start + size).map(c => <tr key={c.id}>
            <td><Link to={caseUrl(c.id)}>{c.id}</Link></td><td>{new Date(c.time).toLocaleString()}</td>
            <td>{c.customer}</td><td>{c.merchant}</td><td>{money.format(c.amount)}</td><td>{c.score}</td><td>{c.status}</td>
          </tr>)}</tbody>
        </table></div>}
      {matches.length > size && <div className="ft-row">
        <button disabled={!start} onClick={() => setOffset(start - size)}>Previous</button>
        {start + 1}–{Math.min(start + size, matches.length)} of {matches.length}
        <button disabled={start + size >= matches.length} onClick={() => setOffset(start + size)}>Next</button>
      </div>}
    </section>
    <div className="ft-grid">
      <section><h2>Outcome distribution</h2>{statuses.map(s => <p key={s}>{s} · {count(s)}</p>)}</section>
      <section><h2>Flag patterns</h2>{flags.size ? [...flags].sort((a, b) => b[1] - a[1]).map(([flag, total]) => <p key={flag}>{flag} · {total}</p>) : 'No recorded flags'}</section>
    </div>
  </>
}

type Plan = {
  id: string
  name: string
  category: string
  status: string
  steps: string[]
  trigger: string
  threshold: number
  team: string
  priority: string
  sla: number
  updated: number
}
type Run = { plan: string; title: string; transaction: string; time: number; result: string; notes: string }
type Library = { plans: Plan[]; runs: Run[] }
const triggers = ['Risk score', 'Transaction amount', 'After hours', 'Location anomaly', 'Velocity check', 'False positive', 'Resolved']
const categories = ['Transaction Fraud', 'Account Takeover', 'Identity Theft', 'Merchant Fraud', 'Compliance Review', 'Alert Escalation', 'Custom']
const states = ['Active', 'Draft', 'Paused', 'Deprecated']
const makePlan = (name: string, category: string, steps: string[], trigger = triggers[0]): Plan => ({
  id: name, name, category, steps, trigger, threshold: 85, team: 'Senior fraud analysts', priority: 'High', sla: 15, status: 'Active', updated: 0,
})
const templates = [
  makePlan('High-value transaction', 'Transaction Fraud', ['Check amount and risk score', 'Verify location', 'Validate merchant', 'Document customer verification', 'Record decision']),
  makePlan('Account takeover', 'Account Takeover', ['Review login activity', 'Verify recognized devices', 'Document account recovery']),
  makePlan('Identity theft', 'Identity Theft', ['Check identity evidence', 'Review verification result', 'Document discrepancies']),
  makePlan('Merchant collusion', 'Merchant Fraud', ['Review chargebacks', 'Compare transaction velocity', 'Document related accounts']),
  makePlan('Card testing', 'Transaction Fraud', ['Review low-value attempts', 'Check velocity flags', 'Record review outcome']),
  makePlan('Compliance review', 'Compliance Review', ['Collect case records', 'Verify evidence references', 'Request analyst review']),
  makePlan('Geographic anomaly', 'Transaction Fraud', ['Check country and time', 'Review previous locations', 'Record explanation']),
  makePlan('Behavioral change', 'Custom', ['Compare spending history', 'Compare merchants', 'Review unusual patterns']),
]
const workflows = [
  makePlan('High-risk escalation', 'Transaction Fraud', ['Assign senior analyst', 'Escalate unacknowledged alerts to manager']),
  makePlan('After-hours alert routing', 'Alert Escalation', ['Assign on-call analyst', 'Prepare supervisor notification'], 'After hours'),
  makePlan('False positive review', 'Custom', ['Review merchant pattern', 'Recommend rule review'], 'False positive'),
  makePlan('Geographic anomaly review', 'Transaction Fraud', ['Check travel history', 'Recommend manual review'], 'Location anomaly'),
  makePlan('Evidence collection', 'Compliance Review', ['Compile case summary', 'Request evidence verification'], 'Resolved'),
  makePlan('Card testing response', 'Transaction Fraud', ['Review repeated attempts', 'Recommend escalation'], 'Velocity check'),
]

function triggered(plan: Plan, item: Case) {
  switch (plan.trigger) {
    case 'Risk score': return item.score > plan.threshold
    case 'Transaction amount': return item.amount > plan.threshold
    case 'After hours': {
      const hour = new Date(item.time).getHours()
      return hour >= 22 || hour < 6
    }
    case 'False positive': return item.status === 'False positive'
    case 'Resolved': return item.status !== 'Flagged'
    default: return item.flags.includes(plan.trigger)
  }
}

function Builder({ draft, workflow, save, cancel }: {
  draft: Plan; workflow: boolean; save: (plan: Plan) => void; cancel: () => void
}) {
  const [plan, setPlan] = useState(draft)
  const [undo, setUndo] = useState<string[][]>([])
  const [redo, setRedo] = useState<string[][]>([])
  function changeSteps(steps: string[]) {
    setUndo([...undo.slice(-29), plan.steps])
    setRedo([])
    setPlan({ ...plan, steps })
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    save({ ...plan, name: plan.name.trim(), steps: plan.steps.map(step => step.trim()), updated: Date.now() })
  }
  return <section>
    <h2>{workflow ? 'Workflow' : 'Template'} builder</h2>
    <form onSubmit={submit}>
      <div className="ft-grid">
        <label>Name<input required maxLength={100} value={plan.name} onChange={e => setPlan({ ...plan, name: e.target.value })} /></label>
        <label>Category<select value={plan.category} onChange={e => setPlan({ ...plan, category: e.target.value })}>
          {categories.map(option => <option key={option}>{option}</option>)}
        </select></label>
        <label>Status<select value={plan.status} onChange={e => setPlan({ ...plan, status: e.target.value })}>
          {states.map(option => <option key={option}>{option}</option>)}
        </select></label>
        {workflow && <>
          <label>Trigger<select value={plan.trigger} onChange={e => setPlan({ ...plan, trigger: e.target.value })}>
            {triggers.map(option => <option key={option}>{option}</option>)}
          </select></label>
          {triggers.slice(0, 2).includes(plan.trigger) && <label>Greater than<input type="number" min="0" required
            max={plan.trigger === 'Risk score' ? 100 : undefined} step="any" value={plan.threshold}
            onChange={e => setPlan({ ...plan, threshold: Number(e.target.value) })} /></label>}
          <label>Assigned team<input required maxLength={80} value={plan.team} onChange={e => setPlan({ ...plan, team: e.target.value })} /></label>
          <label>Priority<select value={plan.priority} onChange={e => setPlan({ ...plan, priority: e.target.value })}>
            {['Critical', 'High', 'Medium', 'Low'].map(option => <option key={option}>{option}</option>)}
          </select></label>
          <label>SLA (minutes)<input type="number" min="1" required value={plan.sla} onChange={e => setPlan({ ...plan, sla: Number(e.target.value) })} /></label>
        </>}
      </div>
      <label>Investigation steps, one per line<textarea rows={6} required maxLength={3000} value={plan.steps.join('\n')}
        onChange={e => changeSteps(e.target.value.split('\n'))} /></label>
      <div className="ft-row">
        <button type="button" disabled={!undo.length} onClick={() => {
          setRedo([...redo, plan.steps]); setPlan({ ...plan, steps: undo[undo.length - 1] }); setUndo(undo.slice(0, -1))
        }}>Undo steps</button>
        <button type="button" disabled={!redo.length} onClick={() => {
          setUndo([...undo, plan.steps]); setPlan({ ...plan, steps: redo[redo.length - 1] }); setRedo(redo.slice(0, -1))
        }}>Redo steps</button>
        <button type="submit" disabled={!plan.name.trim() || plan.steps.some(step => !step.trim())}>Save {workflow ? 'workflow' : 'template'}</button>
        <button type="button" onClick={cancel}>Cancel</button>
      </div>
    </form>
  </section>
}

function PlanLibrary({ userId, cases, workflow }: Props & { workflow: boolean }) {
  const noun = workflow ? 'workflow' : 'template'
  const [library, setLibrary] = useFraudDraft<Library>(userId, workflow ? 'case-workflows' : 'case-templates', {
    plans: workflow ? workflows : templates, runs: [],
  })
  const { plans, runs } = library
  const [editing, edit] = useState<Plan | null>(null)
  const [filter, setFilter] = useState({ text: '', category: '', status: '', order: 'Library order' })
  const [grid, setGrid] = useState(true)
  const [preview, setPreview] = useState('')
  const [remove, setRemove] = useState('')
  const [transaction, select] = useState('')
  const [notes, setNotes] = useState('')
  const [checked, setChecked] = useState<number[]>([])
  const [message, setMessage] = useState('')
  const selected = cases.find(c => c.id === transaction)
  const usage = (id: string) => runs.filter(run => run.plan === id).length
  const shown = plans.filter(p => (!filter.category || filter.category === p.category) && (!filter.status || p.status === filter.status)
    && [p.name, ...p.steps].join(' ').toLowerCase().includes(filter.text.toLowerCase()))
  if (filter.order === 'Name') shown.sort((a, b) => a.name.localeCompare(b.name))
  if (filter.order === 'Updated') shown.sort((a, b) => b.updated - a.updated)
  if (filter.order === 'Most used') shown.sort((a, b) => usage(b.id) - usage(a.id))
  function resetPreview(id: string) {
    setPreview(id); setChecked([]); setNotes(''); setMessage(''); setRemove('')
  }
  function save(plan: Plan) {
    const next = plan.id ? plans.map(p => p.id === plan.id ? plan : p) : [{ ...plan, id: crypto.randomUUID() }, ...plans]
    setLibrary({ ...library, plans: next })
    edit(null)
    resetPreview('')
    setFilter({ text: '', category: '', status: '', order: 'Library order' })
  }
  function run(plan: Plan) {
    if (!selected) return
    const result = !workflow ? 'Checklist completed' : triggered(plan, selected)
      ? 'Matched · ' + plan.priority + ' · ' + plan.team + ' · SLA ' + plan.sla + ' min · ' + plan.steps.join(' → ')
      : 'Trigger did not match'
    const entry = { plan: plan.id, title: plan.name, time: Date.now(), transaction, result, notes }
    setLibrary({ ...library, runs: [entry, ...runs].slice(0, 100) })
    setMessage(result)
    setNotes('')
    setChecked([])
  }
  return <>
    <section>
      <h2>{workflow ? 'Workflow management' : 'Investigation templates'}</h2>
      <p>{workflow ? 'Simulations only. Steps describe proposed actions. They never transmit data, alter accounts or change case decisions.' :
        'Use a checklist to record a demo investigation. Only use fictional case references in notes.'}</p>
      <div className="ft-stats">
        <div>Active <strong>{plans.filter(p => p.status === 'Active').length}</strong></div>
        <div>Drafts <strong>{plans.filter(p => p.status === 'Draft').length}</strong></div>
        <div>Recent runs <strong>{runs.length}</strong></div>
      </div>
      <div className="ft-row">
        <button disabled={!!editing} onClick={() => edit({ ...makePlan('', 'Custom', ['']), status: 'Draft' })}>Create {noun}</button>
        <a download={noun + 's.json'} href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(plans, null, 2))}>Export as JSON</a>
      </div>
    </section>
    {editing ? <Builder draft={editing} workflow={workflow} save={save} cancel={() => edit(null)} /> : <>
      <section>
        <h2>{workflow ? 'Workflow library' : 'Template library'}</h2>
        <div className="ft-grid">
          <label>Search {noun}s<input type="search" value={filter.text} onChange={e => setFilter({ ...filter, text: e.target.value })} /></label>
          <label>Category<select value={filter.category} onChange={e => setFilter({ ...filter, category: e.target.value })}>
            <option value="">All categories</option>{categories.map(option => <option key={option}>{option}</option>)}
          </select></label>
          <label>Status<select value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
            <option value="">All statuses</option>{states.map(option => <option key={option}>{option}</option>)}
          </select></label>
          <label>Sort by<select value={filter.order} onChange={e => setFilter({ ...filter, order: e.target.value })}>
            {['Library order', 'Name', 'Most used', 'Updated'].map(option => <option key={option}>{option}</option>)}
          </select></label>
        </div>
        <div className="ft-row">
          <label>Investigation case<select value={transaction} onChange={e => { select(e.target.value); resetPreview(preview) }}>
            <option value="">Choose a case</option>{cases.map(c => <option key={c.id} value={c.id}>{c.id} · {c.merchant} · {c.score}/100</option>)}
          </select></label>
          <Link to="/fraud-management?view=cases">Manage cases</Link>
          <button onClick={() => setGrid(!grid)}>{grid ? 'List view' : 'Grid view'}</button>
        </div>
        {!shown.length && <p>No matching {noun}s.</p>}
      </section>
      <div className={grid ? 'ft-grid' : ''}>{shown.map(plan => <section key={plan.id}>
        <h3>{plan.name}</h3>
        <p>{plan.category} · {plan.status} · {usage(plan.id)} recent runs</p>
        {workflow && <p>{plan.trigger}{triggers.slice(0, 2).includes(plan.trigger) && ' > ' + plan.threshold} · {plan.team} · {plan.priority} · {plan.sla} min</p>}
        <div className="ft-row">
          <button aria-expanded={preview === plan.id} onClick={() => resetPreview(preview === plan.id ? '' : plan.id)}>Preview</button>
          <button onClick={() => edit(plan)}>Edit</button>
          <button onClick={() => edit({ ...plan, id: '', name: plan.name + ' copy', status: 'Draft' })}>Duplicate</button>
          <button onClick={() => save({ ...plan, status: plan.status === 'Active' ? 'Paused' : 'Active', updated: Date.now() })}>{plan.status === 'Active' ? 'Pause' : 'Activate'}</button>
          <button onClick={() => setRemove(plan.id)}>Delete</button>
        </div>
        {remove === plan.id && <div className="ft-row">
          <button onClick={() => { setLibrary({ ...library, plans: plans.filter(p => p.id !== plan.id) }); resetPreview('') }}>Confirm deletion</button>
          <button onClick={() => setRemove('')}>Cancel</button>
        </div>}
        {preview === plan.id && <>
          <ol>{plan.steps.map((step, index) => <li key={index}>{workflow ? step :
            <label><input type="checkbox" checked={checked.includes(index)} onChange={e => setChecked(e.target.checked
              ? [...checked, index] : checked.filter(i => i !== index))} />{step}</label>}</li>)}</ol>
          {selected ? <p>Case {transaction} · {selected.status}</p> : <p>Choose an investigation case above.</p>}
          <label>Analyst notes<textarea maxLength={500} value={notes} onChange={e => setNotes(e.target.value)} /></label>
          <button disabled={!selected || plan.status !== 'Active' || (!workflow && checked.length !== plan.steps.length)}
            onClick={() => run(plan)}>{workflow ? 'Test run' : 'Complete investigation'}</button>
          {message && <p role="status">{message}</p>}
        </>}
      </section>)}</div>
    </>}
    <section>
      <h2>{workflow ? 'Workflow execution history' : 'Investigation history'}</h2>
      <p>Latest 100 demo runs. Usage counts reflect this history.</p>
      <button disabled={!runs.length} onClick={() => downloadCsv(noun + '-runs.csv', [
        ['Time', 'Name', 'Transaction', 'Result', 'Notes'], ...runs.map(r => [new Date(r.time).toISOString(), r.title, r.transaction, r.result, r.notes]),
      ])}>Export CSV</button>
      {runs.map((r, i) => <p key={i}><b>{r.title}</b> · {new Date(r.time).toLocaleString()} · <Link to={caseUrl(r.transaction)}>{r.transaction}</Link> · {r.result} {r.notes}</p>)}
    </section>
  </>
}

export default function CaseTools({ page, userId, cases }: Props & { page: string }) {
  if (page === 'case-history') return <CaseHistory key={userId} userId={userId} cases={cases} />
  return <PlanLibrary key={page + userId} userId={userId} cases={cases} workflow={page === 'workflow-automation'} />
}
