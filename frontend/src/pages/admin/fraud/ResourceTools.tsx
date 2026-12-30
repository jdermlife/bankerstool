import { useState } from 'react'
import { Link } from 'react-router-dom'
import { checkBackendHealth } from '../../../api'
import SupportPage from '../../legal/SupportPage'
import type { Case } from '../fraudCases'
import { useFraudDraft } from './useFraudDraft'
import { downloadCsv } from './downloadCsv'
import { toolTitles, type FraudTool } from './routes'

type Props = { cases: Case[]; userId: string; page: FraudTool }

function Report({ cases, briefing, userId }: { cases: Case[]; briefing: boolean; userId: string }) {
  const [settings] = useFraudDraft(userId, 'preferences', { defaultDays: 0 })
  const [override, setDays] = useState<number>()
  const days = override ?? settings.defaultDays
  const [status, setStatus] = useState('')
  const [includeNames, setIncludeNames] = useState(false)
  const cutoff = days ? Date.now() - days * 86400000 : 0
  const records = cases.filter(item => item.time >= cutoff && (!status || item.status === status))
  const summary = [
    ['Transactions', records.length],
    ['High risk', records.filter(c => c.score >= 70).length],
    ['Flagged', records.filter(c => c.status === 'Flagged').length],
    ['Blocked', records.filter(c => c.status === 'Blocked').length],
    ['Total USD', records.reduce((sum, c) => sum + c.amount, 0).toFixed(2)],
  ]
  function exportRows() {
    const rows = briefing ? [['Metric', 'Value'], ...summary] : [
      ['Transaction', 'Date (UTC)', 'Amount (USD)', 'Score', 'Status', 'Flags', ...(includeNames ? ['Customer', 'Merchant'] : [])],
      ...records.map(c => [c.id, new Date(c.time).toISOString(), c.amount, c.score, c.status, c.flags.join(' | '),
        ...(includeNames ? [c.customer, c.merchant] : [])]),
    ]
    downloadCsv(briefing ? 'fraud-briefing.csv' : 'fraud-cases.csv', rows)
  }
  return <section>
    <h2>{briefing ? 'Case portfolio briefing' : 'Export local cases'}</h2>
    <div className="ft-row">
      <label>Period<select value={days} onChange={e => setDays(Number(e.target.value))}>
        <option value={0}>All time</option><option value={1}>Last 24 hours</option>
        <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option>
      </select></label>
      <label>Status<select value={status} onChange={e => setStatus(e.target.value)}>
        <option value="">All statuses</option>
        {['Flagged', 'Approved', 'Blocked', 'False positive'].map(s => <option key={s}>{s}</option>)}
      </select></label>
    </div>
    <div className="ft-stats">{summary.map(([name, value]) => <div key={name}>{name}<strong>{value}</strong></div>)}</div>
    {!records.length && <p>No matching cases. <Link to="/fraud-management/batch-processing">Import demo transactions</Link></p>}
    {!briefing && <label><input type="checkbox" checked={includeNames} onChange={e => setIncludeNames(e.target.checked)} /> Include customer IDs and merchants</label>}
    <button disabled={!records.length} onClick={exportRows}>Download CSV</button>
    {briefing && <button onClick={() => window.print()}>Print briefing</button>}
  </section>
}

function Integration() {
  const [state, setState] = useState('Not checked')
  async function check() {
    setState('Checking…')
    try { setState(await checkBackendHealth() ? 'Backend reachable' : 'Backend unavailable') }
    catch { setState('Backend unavailable') }
  }
  return <section>
    <h2>Application services</h2>
    <p>Use the existing BANKERS TOOL connection to check backend availability. This check sends no transaction data.</p>
    <button disabled={state === 'Checking…'} onClick={check}>Check connection</button>
    <p role="status">{state}</p>
    <p>Configuration drafts use the authenticated autosave service. Live transaction ingestion is not connected.</p>
    <Link to="/fraud-management/batch-processing">Review a local batch</Link>
  </section>
}

function Guide({ page }: { page: string }) {
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState('')
  if (page === 'contact') return <SupportPage />
  if (page === 'release-notes') return <section><h2>FraudGuard in BANKERS TOOL</h2>
    <p>The dashboard now includes case investigation, batch validation, risk analysis and configuration simulations. Former external menu destinations open in this application.</p>
    <p>Rule and model changes are for evaluation only. They do not update production scoring.</p>
  </section>
  if (page === 'training') return <section>
    <h2>Practice an investigation</h2>
    <ol><li>Add a fictional transaction in <Link to="/fraud-management?view=cases">Manage Cases</Link>.</li>
      <li>Review its score and contributing flags in <Link to="/fraud-management/case-history">Case History</Link>.</li>
      <li>Test a threshold in <Link to="/fraud-management/thresholds">Threshold Configuration</Link>.</li></ol>
    <h2>Does testing a threshold change payment approvals?</h2>
    {['Yes', 'No'].map(choice => <button key={choice} onClick={() => setAnswer(choice)}>{choice}</button>)}
    {answer && <p role="status">{answer === 'No' ? 'Correct.' : 'Try again.'} Tests only simulate outcomes.</p>}
  </section>
  return <section>
    <h2>{page === 'help' ? 'Find a fraud tool' : 'Workflow guide'}</h2>
    {page === 'documentation' && <>
      <details open><summary>Import and review</summary><p>Use the batch template, correct validation errors and confirm the import. Open Manage Cases to review flags and record demo decisions.</p></details>
      <details><summary>Configure and compare</summary><p>Try rules against fictional transactions and compare thresholds. Draft changes are personal and never enable a production rule.</p></details>
      <details><summary>Export</summary><p>Filter the local cases by time and status. Customer IDs and merchants are excluded from the default case export.</p></details>
    </>}
    <label>Search tools<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
    <div className="ft-row">{Object.entries(toolTitles).filter(([slug, title]) =>
      slug !== page && title.toLowerCase().includes(query.toLowerCase())).map(([slug, title]) =>
      <Link key={slug} to={'/fraud-management/' + slug}>{title}</Link>)}</div>
  </section>
}

function Configuration({ userId }: { userId: string }) {
  const [settings, setSettings] = useFraudDraft(userId, 'preferences', { defaultDays: 0 })
  return <section>
    <h2>Reporting preferences</h2>
    <label>Default reporting period<select value={settings.defaultDays}
      onChange={event => setSettings({ defaultDays: Number(event.target.value) })}>
      <option value={0}>All time</option><option value={1}>Last 24 hours</option>
      <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option>
    </select></label>
    <Link to="/settings">Account settings</Link>
  </section>
}

export default function ResourceTools({ page, cases, userId }: Props) {
  switch (page) {
    case 'executive-briefings':
    case 'data-export': return <Report userId={userId} cases={cases} briefing={page === 'executive-briefings'} />
    case 'api-integration': return <Integration />
    case 'system-configuration': return <Configuration userId={userId} />
    case 'retention': return <section>
      <h2>Simulation data storage</h2>
      <p>{cases.length} local cases are stored under this account in this browser. They have no automatic expiration.</p>
      <p>Autosave drafts have a seven-day local lifetime and a 30-day server lifetime from the last save. These settings apply to drafts only.</p>
      <Link to="/support">Privacy and deletion requests</Link>
    </section>
    default: return <Guide page={page} />
  }
}
