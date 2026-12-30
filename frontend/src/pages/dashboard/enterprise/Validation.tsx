import { useState } from 'react'
import { downloadCsv } from '../../admin/fraud/downloadCsv'
import { parseDelimited } from './parseDelimited'
import { MetricsPanel, PracticeChecklist } from './ValidationResults'

type Sample = { id: string; actual: number; score: number }
type Prediction = Sample & { positive: boolean }
const methods = [
  ['Train-Test Split', 'Score the last 20% of rows as a holdout.'],
  ['K-Fold CV', 'Compare five contiguous groups of similar size.'],
  ['Stratified K-Fold', 'Distribute each outcome across five groups.'],
  ['Leave-One-Out', 'Inspect one prediction per group and pool the results.'],
  ['Time Series Split', 'Use the first fifth as a baseline and check four later periods in file order.'],
  ['Nested Cross-Validation', 'Select a cutoff on three inner groups, then evaluate the untouched outer group.'],
] as const
type Method = typeof methods[number][0]
const columns = ['sample_id', 'y_true', 'y_pred']
const example = [0.9, 0.1, 0.83, 0.24, 0.47, 0.56, 0.8, 0.2, 0.6, 0.35].map((score, i) => ({
  id: 'SAMPLE_' + (i + 1), score, actual: 1 - i % 2,
}))

function parseSamples(text: string, page: string, regression: boolean): Sample[] {
  const [head, ...rows] = parseDelimited(text)
  const names = head?.map(field => field.trim().toLowerCase()) ?? []
  const validation = page === 'validation'
  const required = validation ? columns : columns.slice(1)
  if (new Set(names).size !== names.length || !required.every(name => names.includes(name))) {
    throw new Error('Use unique headers including ' + required.join(', ') + '.')
  }
  if (rows.length < (validation ? 5 : 1)) throw new Error(validation ? 'At least five predictions are required.' : 'Include at least one prediction.')
  const indices = columns.map(name => names.indexOf(name))
  if (page === 'validation-practices' && names.includes('probabilities')) indices[2] = names.indexOf('probabilities')
  const seen = new Set<string>()
  return rows.map((row, index) => {
    const [id, label, score] = indices.map(i => i < 0 ? String(index + 1) : row[i]?.trim() ?? '')
    const prefix = 'Row ' + (index + 2) + ' · '
    if (row.length !== names.length) throw new Error(prefix + 'Wrong number of columns.')
    if (!id || id.length > 128 || seen.has(id)) throw new Error(prefix + 'Use a unique sample ID of 1 to 128 characters.')
    if (regression && [label, score].some(value => !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) || Math.abs(Number(value)) > 1e100)) {
      throw new Error(prefix + 'Use numeric values with absolute value at most 1e100.')
    }
    if (!regression && !/^[01]$/.test(label)) throw new Error(prefix + 'y_true must be 0 or 1.')
    if (!regression && (!/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(score) || !(Number(score) >= 0 && Number(score) <= 1))) {
      throw new Error(prefix + 'y_pred must be a probability between 0 and 1.')
    }
    seen.add(id)
    return { id, actual: Number(label), score: Number(score) }
  })
}

const ratio = (n: number, d: number) => d ? n / d : null
const format = (n: number | null, percent = false) => n === null ? 'N/A' :
  percent ? (n * 100).toFixed(1) + '%' : n.toFixed(3)

// AUC is the fraction of positive/negative pairs ordered correctly, with half credit for ties.
function auc(rows: Sample[]) {
  const sorted = [...rows].sort((a, b) => a.score - b.score)
  let negatives = 0
  let pairs = 0
  for (let i = 0; i < sorted.length;) {
    let end = i
    let positives = 0
    while (end < sorted.length && sorted[end].score === sorted[i].score) positives += sorted[end++].actual
    const tiedNegatives = end - i - positives
    pairs += positives * (negatives + tiedNegatives / 2)
    negatives += tiedNegatives
    i = end
  }
  return ratio(pairs, negatives * (sorted.length - negatives))
}

function measure(rows: Prediction[]) {
  let tp = 0, fp = 0, fn = 0, squaredErrors = 0
  for (const { positive, actual, score } of rows) {
    if (positive && actual) tp++
    else if (positive) fp++
    else if (actual) fn++
    squaredErrors += (actual - score) ** 2
  }
  const summary = {
    Rows: String(rows.length), Accuracy: format(1 - (fp + fn) / rows.length, true),
    Precision: format(ratio(tp, tp + fp), true), Recall: format(ratio(tp, tp + fn), true),
    F1: format(ratio(2 * tp, 2 * tp + fp + fn)), 'ROC AUC': format(auc(rows)),
    Brier: format(squaredErrors / rows.length),
  }
  return { summary, tp, fp, fn, tn: rows.length - tp - fp - fn }
}

function groups(rows: Sample[], count: number, stratified = false) {
  const buckets = Array.from({ length: count }, (): Sample[] => [])
  const ordered = stratified ? [...rows].sort((a, b) => a.actual - b.actual) : rows
  ordered.forEach((row, i) => buckets[stratified ? i % count : Math.floor(i * count / rows.length)].push(row))
  return buckets
}

function tuneCutoff(rows: Sample[]) {
  const inner = groups(rows, 3)
  let best = 0.5
  let minimum = Infinity
  for (const cutoff of [0.5, 0.4, 0.6, 0.3, 0.7]) {
    const loss = inner.reduce((sum, group) =>
      sum + group.filter(row => (row.score >= cutoff) !== Boolean(row.actual)).length / group.length, 0)
    if (loss < minimum) {
      best = cutoff
      minimum = loss
    }
  }
  return best
}

function evaluate(method: Method, rows: Sample[], threshold: number) {
  let folds = method === 'Leave-One-Out' ? rows.map(row => [row]) : groups(rows, 5, method === 'Stratified K-Fold')
  if (method === 'Train-Test Split') folds = [rows.slice(Math.floor(rows.length * 0.8))]
  if (method === 'Time Series Split') folds = folds.slice(1)
  const predictions: Prediction[] = []
  const details = folds.map((fold, index) => {
    const cutoff = method === 'Nested Cross-Validation'
      ? tuneCutoff(folds.filter((_, i) => i !== index).flat()) : threshold
    const tested = fold.map(row => ({ ...row, positive: row.score >= cutoff }))
    predictions.push(...tested)
    const group = method === 'Leave-One-Out' ? fold[0].id : String(index + 1)
    return { Group: group, Cutoff: cutoff.toFixed(2), ...measure(tested).summary }
  })
  return { method, details, summary: measure(predictions).summary }
}
type Result = ReturnType<typeof evaluate>

export default function Validation({ page = 'validation' }: { page?: string }) {
  return <PredictionWorkspace key={page} page={page} />
}

function PredictionWorkspace({ page }: { page: string }) {
  const validation = page === 'validation'
  const practices = page === 'validation-practices'
  const [regression, setRegression] = useState(false)
  const [rows, setRows] = useState<Sample[]>([])
  const [source, setSource] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [threshold, setThreshold] = useState(0.5)
  const [results, setResults] = useState<Result[]>([])
  const [active, setActive] = useState<Method>()
  const result = results.find(item => item.method === active)

  function reset() {
    setResults([])
    setActive(undefined)
  }
  function load(data: Sample[], name: string) {
    setRows(data)
    setSource(name)
    setError('')
    reset()
  }
  async function read(file: File) {
    setBusy(true)
    load([], '')
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('Choose a file of 2 MiB or less.')
      if (!/\.(csv|txt|tsv)$/i.test(file.name)) throw new Error('Save the spreadsheet as CSV or tab-delimited text first.')
      load(parseSamples(await file.text(), page, regression), file.name)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read this file.')
    } finally {
      setBusy(false)
    }
  }
  function run(method?: Method) {
    if (!rows.length) return
    if (method) {
      const value = evaluate(method, rows, threshold)
      setResults(previous => [...previous.filter(item => item.method !== method), value])
    } else setResults(methods.map(([name]) => evaluate(name, rows, threshold)))
    setActive(method ?? methods[0][0])
  }
  return <>
    <section>
      <h2>{validation ? 'Model Validation Engine' : practices ? 'Validation Techniques & Best Practices' : 'Metrics Evaluation Engine'}</h2>
      <p className="er-note">Evaluate fixed predictions locally. These checks do not retrain models or certify compliance. Use de-identified out-of-sample predictions in chronological order.</p>
      {page === 'metrics' && <label>Prediction type<select value={regression ? 'regression' : 'classification'} disabled={busy}
        onChange={e => { setRegression(e.target.value === 'regression'); load([], '') }}>
        <option value="classification">Classification</option><option value="regression">Regression</option>
      </select></label>}
      <label>Prediction file<input type="file" accept=".csv,.txt,.tsv" disabled={busy} onChange={e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (file) void read(file)
      }} /></label>
      <p>CSV or delimited text · {validation ? 5 : 1}–10,000 rows · 2 MiB maximum. {validation ? 'Include sample_id.' : 'Sample IDs are optional.'} {regression
        ? 'Use numeric y_true and y_pred values.'
        : 'Use binary y_true and probability y_pred.'} {practices && 'When present, probabilities supplies the scores instead of y_pred.'}</p>
      <div className="er-row">
        <button disabled={busy} onClick={() => load(example, 'Illustrative example')}>Use example data</button>
        <button onClick={() => downloadCsv('validation-template.csv', [columns, ...example.map(r => [r.id, r.actual, r.score])])}>Download template</button>
        {!!rows.length && <button onClick={() => load([], '')}>Clear data</button>}
      </div>
      {busy && <p role="status">Reading predictions…</p>}
      {error && <p role="alert">{error}</p>}
      {!!rows.length && <>
        <h3>{source} · {rows.length} predictions</h3>
        <div className="er-scroll"><table>
          <caption>Preview of the first {Math.min(rows.length, 10)} rows</caption>
          <thead><tr>{columns.map(name => <th key={name}>{name}</th>)}</tr></thead>
          <tbody>{rows.slice(0, 10).map(row => <tr key={row.id}><td>{row.id}</td><td>{row.actual}</td><td>{row.score}</td></tr>)}</tbody>
        </table></div>
      </>}
    </section>
    {!validation && !regression && !!rows.length && <section>
      <label>Classification cutoff · {threshold.toFixed(2)}
        <input type="range" min={0} max={1} step={0.01} value={threshold} onChange={e => setThreshold(Number(e.target.value))} />
      </label>
    </section>}
    {!validation && !!rows.length && <MetricsPanel rows={rows} practices={practices} regression={regression}
      counts={regression ? undefined : measure(rows.map(row => ({ ...row, positive: row.score >= threshold })))} />}
    {practices && <PracticeChecklist />}
    {validation && <section>
      <h2>Model Validation Techniques</h2>
      <div className="er-row">
        <label>Classification cutoff · {threshold.toFixed(2)}
          <input type="range" min={0} max={1} step={0.01} value={threshold} onChange={e => { setThreshold(Number(e.target.value)); reset() }} />
        </label>
        <button disabled={!rows.length} onClick={() => run()}>Run all checks</button>
        <span role="status">{results.length} of {methods.length} completed</span>
      </div>
      <div className="er-grid">{methods.map(([name, description]) => <article key={name}>
        <h3>{name}</h3><p>{description}</p>
        <button disabled={!rows.length} onClick={() => run(name)} aria-label={'Run ' + name}>Run check</button>
        {results.some(item => item.method === name) && <button onClick={() => setActive(name)}>View metrics</button>}
      </article>)}</div>
    </section>}
    {result && <section>
      <h2>Model Comparison Summary</h2>
      <p>Metrics pool the evaluated rows. Fixed predictions give identical totals for methods that cover the same rows with the same cutoff. N/A indicates an undefined metric.</p>
      <div className="er-scroll"><table>
        <thead><tr><th>Technique</th>{Object.keys(result.summary).map(name => <th key={name}>{name}</th>)}</tr></thead>
        <tbody>{results.map(item => <tr key={item.method}>
          <td><button aria-pressed={active === item.method} onClick={() => setActive(item.method)}>{item.method}</button></td>
          {Object.entries(item.summary).map(([key, value]) => <td key={key}>{value}</td>)}
        </tr>)}</tbody>
      </table></div>
      <button onClick={() => downloadCsv('validation-summary.csv', [
        ['Technique', ...Object.keys(result.summary)], ...results.map(item => [item.method, ...Object.values(item.summary)]),
      ])}>Export comparison</button>
      <h3>{active} · Group metrics</h3>
      {result.details.length > 20 && <p>Showing the first 20 groups. Export for all groups.</p>}
      <div className="er-scroll"><table>
        <thead><tr>{Object.keys(result.details[0]).map(name => <th key={name}>{name}</th>)}</tr></thead>
        <tbody>{result.details.slice(0, 20).map(detail => <tr key={detail.Group}>
          {Object.entries(detail).map(([key, value]) => <td key={key}>{value}</td>)}
        </tr>)}</tbody>
      </table></div>
      <button onClick={() => downloadCsv('validation-groups.csv', [
        Object.keys(result.details[0]), ...result.details.map(detail => Object.values(detail)),
      ])}>Export groups</button>
    </section>}
  </>
}
