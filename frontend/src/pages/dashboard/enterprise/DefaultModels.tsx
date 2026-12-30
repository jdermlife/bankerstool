import { useState } from 'react'
import { downloadCsv } from '../../admin/fraud/downloadCsv'
import { parseDelimited } from './parseDelimited'

type Kind = 'pd' | 'lgd' | 'ead'
type Loan = { id: string; values: number[] }
const headers = {
  pd: ['Loan_ID', 'DPD', 'LTV', 'Credit_Score', 'Default_Status', 'Next_DPD'],
  lgd: ['Loan_ID', 'Recovery_Amount', 'Collateral_Value', 'Default_Amount'],
  ead: ['Loan_ID', 'Outstanding_Balance', 'Credit_Limit', 'Utilization_Rate'],
}
const samples = {
  pd: [[0, 45, 710, 0, 0], [20, 55, 650, 0, 45], [60, 78, 620, 0, 10], [115, 95, 560, 1, 145]],
  lgd: [[4000, 7000, 10000], [3500, 2000, 5000], [750, 1200, 1000]],
  ead: [[3000, 10000, 30], [2500, 5000, 50], [600, 1000, 60]],
}
const methods = {
  pd: ['Logistic Regression', 'Random Forest', 'XGBoost', 'Neural Network', 'Markov Chain'],
  lgd: ['Recovery Rate', 'Collateral Based', 'Collateral Haircut'],
  ead: ['Outstanding Balance', 'Credit Conversion Factor', 'Utilization Scenario'],
}
const names = { pd: 'Probability of Default', lgd: 'Loss Given Default', ead: 'Exposure at Default' }
const defaults = {
  'Logistic Regression': { intercept: -4.5, coeffs: { dpd: 0.05, ltv: 0.03, score: -0.01 } },
  'Random Forest': { baseRisk: 0.05, volatility: 0.15 },
  XGBoost: { baseRisk: 0.04, boostFactor: 1.2 },
  'Neural Network': { layers: [0.1, 0.05, 0.02] },
  'Markov Chain': { transitionMatrix: [0.01, 0.08, 0.25] },
}

function parseParameters(raw: string) {
  const input = JSON.parse(raw)
  // Walk only the known parameter schema, never accepting arbitrary properties.
  function validated(base: unknown, value: unknown): unknown {
    if (typeof base === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 100) throw new Error()
      return value
    }
    if (!value || typeof value !== 'object' || Array.isArray(base) !== Array.isArray(value)) throw new Error()
    if (Array.isArray(base) && Array.isArray(value)) {
      if (base.length !== value.length) throw new Error()
      return base.map((n, i) => validated(n, value[i]))
    }
    const record = base as Record<string, unknown>
    if (Object.keys(value).some(key => !Object.prototype.hasOwnProperty.call(record, key))) throw new Error()
    return Object.fromEntries(Object.entries(record).map(([key, def]) => [key,
      Object.prototype.hasOwnProperty.call(value, key) ? validated(def, (value as Record<string, unknown>)[key]) : def]))
  }
  const params = validated(defaults, input) as typeof defaults
  if (params.XGBoost.boostFactor <= 0 || params['Random Forest'].volatility < 0 ||
    [...params['Markov Chain'].transitionMatrix, params.XGBoost.baseRisk, params['Random Forest'].baseRisk]
      .some(rate => rate < 0 || rate > 1)) throw new Error()
  return params
}

function parseLoans(kind: Kind, text: string): Loan[] {
  const [header, ...rows] = parseDelimited(text)
  if (!rows.length) throw new Error('Include a header and at least one loan.')
  const names = header.map(cell => cell.toLowerCase().trim().replace(/[ _]+/g, '_')
    .replace(/^days_past_due$/, 'dpd').replace(/^bureau_score$/, 'credit_score'))
  if (new Set(names).size !== names.length) throw new Error('Use unique column names.')
  const positions = headers[kind].map(name => names.indexOf(name.toLowerCase()))
  const optional = (i: number) => kind === 'pd' && i >= 2
  const missing = headers[kind].filter((_, i) => positions[i] < 0 && !optional(i))
  if (missing.length) throw new Error('Missing columns: ' + missing.join(', '))
  const ids = new Set<string>()
  return rows.map((row, index) => {
    const prefix = 'Row ' + (index + 2) + ' · '
    const id = row[positions[0]]?.trim()
    if (row.length !== header.length || !id || id.length > 128 || ids.has(id)) {
      throw new Error(prefix + 'Check the field count and use a unique Loan_ID.')
    }
    ids.add(id)
    const values = positions.slice(1).map((column, i) => {
      if (column < 0) return [0, 50, 650, -1, -1][i]
      const field = row[column].trim()
      if (!/^(?:\d+\.?\d*|\.\d+)$/.test(field) || Number(field) > 1e12) {
        throw new Error(prefix + 'Invalid ' + headers[kind][i + 1])
      }
      return Number(field)
    })
    const [a, b, c, outcome, next] = values
    if (kind === 'pd' && (!Number.isInteger(a) || !Number.isInteger(next) ||
      ![-1, 0, 1].includes(outcome) || c > 1000 || b > 1000)) throw new Error(prefix + 'Check DPD, score, LTV and binary outcome.')
    if (kind === 'lgd' && c <= 0) throw new Error(prefix + 'Default amount must be positive.')
    if (kind === 'ead' && (a > b || c > 100)) throw new Error(prefix + 'Check credit limit and utilization percent.')
    return { id, values }
  })
}

function simulate(kind: Kind, [a, b, c]: number[], params: typeof defaults, pct: number): number[] {
  if (kind === 'ead') return [a, a + (b - a) * pct / 100, a + (b - a) * c / 100]
  if (kind === 'lgd') return [a, b, b * (1 - pct / 100)].map(amount => Math.max(0, 1 - amount / c))
  // Demonstration heuristics from the supplied PD V3 page, not fitted estimators.
  const logit = params['Logistic Regression']
  const forest = params['Random Forest']
  const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))
  const risk = (a > 30 ? .2 : 0) + (a > 90 ? .3 : 0) + (b > 80 ? .15 : 0) + (c < 600 ? .25 : 0)
  const grad = Math.log1p(a) * .1 + Math.max(700 - c, 0) * .002
  const [first, second] = params['Neural Network'].layers
  return [
    sigmoid(logit.intercept + logit.coeffs.dpd * a + logit.coeffs.ltv * b + logit.coeffs.score * c),
    Math.min(.99, forest.baseRisk + risk * forest.volatility),
    Math.min(.99, params.XGBoost.baseRisk * params.XGBoost.boostFactor ** (grad / 5)),
    sigmoid(sigmoid((a / 100 + b / 100 + (1000 - c) / 1000) * first) * second),
    params['Markov Chain'].transitionMatrix[a > 90 ? 2 : a > 30 ? 1 : 0],
  ].map(n => Number(n.toFixed(4)))
}

function RollRates({ loans }: { loans: Loan[] }) {
  const labels = ['0–30', '31–90', '91+']
  const bucket = (dpd: number) => dpd > 90 ? 2 : dpd > 30 ? 1 : 0
  const matrix = labels.map(() => [0, 0, 0])
  for (const { values } of loans) matrix[bucket(values[0])][bucket(values[4])]++
  return <section><h2>Observed roll rates</h2>
    <p>Rows show current days past due. Columns show the next period.</p>
    <table><thead><tr><th>DPD</th>{labels.map(label => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{matrix.map((counts, i) => {
        const total = counts.reduce((sum, n) => sum + n, 0)
        return <tr key={i}><th>{labels[i]}</th>{counts.map((count, j) =>
          <td key={j}>{total ? (count * 100 / total).toFixed(1) + '%' : '—'}</td>)}</tr>
      })}</tbody>
    </table>
  </section>
}

function Workbench({ kind }: { kind: Kind }) {
  const [data, setData] = useState<Loan[]>()
  const [method, setMethod] = useState(0)
  const [pct, setPct] = useState(kind === 'lgd' ? '20' : '50')
  const [json, setJson] = useState(JSON.stringify(defaults, null, 2))
  const [results, setResults] = useState<number[][]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const loans = data ?? samples[kind].map((values, i) => ({ id: 'DEMO-' + (i + 1), values }))
  const pd = kind === 'pd'
  const format = (value: number) => kind === 'ead' ? value.toFixed(2) : (value * 100).toFixed(2) + '%'
  const averages = methods[kind].map((_, i) => results ? results.reduce((sum, row) => sum + row[i], 0) / results.length : 0)
  const stage = (i: number) => {
    const score = results[i][method]
    const dpd = loans[i].values[0]
    return dpd > 90 || score > .5 ? 3 : dpd > 30 || score > .2 ? 2 : 1
  }

  async function read(file?: File) {
    if (!file || busy) return
    setError('')
    setBusy(true)
    setResults(undefined)
    try {
      if (!/\.(csv|tsv|txt)$/i.test(file.name) || file.size > 2097152) throw new Error('Select a CSV, TSV or TXT file up to 2 MiB.')
      setData(parseLoans(kind, await file.text()))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read file.')
    } finally { setBusy(false) }
  }

  function run() {
    setError('')
    try {
      const params = pd ? parseParameters(json) : defaults
      setResults(loans.map(item => simulate(kind, item.values, params, Number(pct))))
    } catch {
      setError('Invalid parameters. Use the original JSON keys, numeric coefficients and probabilities between 0 and 1.')
    }
  }

  return <>
    <section>
      <h2>{names[kind]} ({kind.toUpperCase()})</h2>
      <p className="er-note">Local simulation using fictional or de-identified data. No model training, credit decisions or automated posting. Files stay in this view.</p>
      <div className="er-row" onDragOver={event => event.preventDefault()} onDrop={event => {
        event.preventDefault()
        void read(event.dataTransfer.files[0])
      }}>
        <label>Loan data<input type="file" accept=".csv,.tsv,.txt" disabled={busy} onChange={event => {
          void read(event.target.files?.[0])
          event.target.value = ''
        }} /></label>
        <button onClick={() => downloadCsv(kind + '-sample.csv', [headers[kind], ...samples[kind].map((values, i) => ['DEMO-' + (i + 1), ...values])])}>Download sample</button>
        <button disabled={busy} onClick={() => { setError(''); setData(undefined); setResults(undefined); setJson(JSON.stringify(defaults, null, 2)); setMethod(0); setPct(kind === 'lgd' ? '20' : '50') }}>Reset sample</button>
      </div>
      <p>Drop a CSV, TSV or text file here. Save Excel worksheets as CSV first. Maximum 10,000 rows and 2 MiB.</p>
      <p>{pd ? 'Loan_ID and DPD are required. Missing LTV and credit score columns use demo values of 50 and 650. Default_Status and Next_DPD are optional. The named algorithms use illustrative PD V3 formulas only.' :
        'Required columns: ' + headers[kind].join(', ')}</p>
      <h3>{data ? 'Local file' : 'Illustrative sample'} · {loans.length} loans</h3>
      <div className="er-scroll"><table>
        <thead><tr>{headers[kind].map(name => <th key={name}>{name}</th>)}</tr></thead>
        <tbody>{loans.slice(0, 10).map(({ id, values }) => <tr key={id}><td>{id}</td>
          {values.map((n, i) => <td key={i}>{n === -1 ? '—' : n}</td>)}</tr>)}</tbody>
      </table></div>
      <p>Preview shows up to 10 rows.</p>
    </section>
    <section>
      <h2>Scenario comparison</h2>
      <div className="er-row">
        <label>Detailed results<select value={method} onChange={event => setMethod(Number(event.target.value))}>
          {methods[kind].map((name, i) => <option key={name} value={i}>{name}</option>)}
        </select></label>
        {!pd && <label>{kind === 'lgd' ? 'Collateral haircut (%)' : 'Credit conversion factor (%)'}
          <input type="number" min={0} max={100} step="any" value={pct} onChange={event => { setPct(event.target.value); setResults(undefined) }} />
        </label>}
      </div>
      {pd ? <details><summary>PD V3 parameters (JSON)</summary>
        <label>Model parameters<textarea rows={12} maxLength={8000} value={json} onChange={event => { setJson(event.target.value); setResults(undefined) }} /></label>
        <p>Stages follow the demonstration thresholds of 30 and 90 days past due or 20% and 50% simulated PD.</p>
      </details> : <p>{kind === 'lgd'
        ? 'Loss share is the unrecovered portion of the default amount, using recovery, collateral, or discounted collateral separately.'
        : 'All amounts use your input currency. The CCF and utilization scenarios add a fraction of undrawn credit to the outstanding balance. Enter utilization as a percentage.'}</p>}
      <button disabled={busy || !pct || Number(pct) < 0 || Number(pct) > 100} onClick={run}>Run comparison</button>
      {error && <p role="alert">{error}</p>}
      {results && <>
        <div className="er-stats">{methods[kind].map((name, i) =>
          <div key={name}>Mean · {name}<strong>{format(averages[i])}</strong></div>)}</div>
        {pd && <div className="er-stats">{[1, 2, 3].map(n =>
          <div key={n}>Stage {n}<strong>{loans.filter((_, i) => stage(i) === n).length}</strong></div>)}
          <div>Above 20%<strong>{results.filter(row => row[method] > .2).length}</strong></div>
          {loans[0].values[3] >= 0 && <div>Observed defaults<strong>{format(loans.filter(item => item.values[3] === 1).length / loans.length)}</strong></div>}
        </div>}
        <div className="er-scroll"><table>
          <thead><tr><th>Loan ID</th><th>{methods[kind][method]}</th>{pd && <th>Demo stage</th>}</tr></thead>
          <tbody>{loans.slice(0, 100).map((item, i) => <tr key={item.id}><td>{item.id}</td>
            <td>{format(results[i][method])}</td>{pd && <td>{stage(i)}</td>}</tr>)}</tbody>
        </table></div>
        {loans.length > 100 && <p>Showing 100 rows. Export all results for the full comparison.</p>}
        <div className="er-row">
          <button onClick={() => downloadCsv(kind + '-comparison.csv', [
            ['Loan ID', ...methods[kind], ...(pd ? ['Demo stage for ' + methods[kind][method]] : [])],
            ...loans.map((loan, i) => [loan.id, ...results[i].map(format), ...(pd ? [stage(i)] : [])]),
          ])}>Export all results</button>
          <button onClick={() => downloadCsv(kind + '-summary.csv', [['Scenario', 'Mean'], ...methods[kind].map((name, i) => [name, format(averages[i])])])}>Export summary</button>
          <button onClick={() => window.print()}>Print / Save PDF</button>
        </div>
      </>}
    </section>
    {pd && results && loans[0].values[4] >= 0 && <RollRates loans={loans} />}
  </>
}

export default function DefaultModels({ page }: { page: string }) {
  const kind = page === 'lgd' || page === 'ead' ? page : 'pd'
  return <Workbench kind={kind} key={kind} />
}
