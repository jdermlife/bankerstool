import { useMemo, useState } from 'react'
import { useAutosaveDraft } from '../../../autosave/useAutosaveDraft'
import { downloadCsv } from '../../admin/fraud/downloadCsv'
import { parseDelimited } from './parseDelimited'

const foundation = [
  ['Define the accounting and business scope', 'Accounting policy'],
  ['Set governance', 'Governance framework'],
  ['Segment the portfolio', 'Portfolio segmentation'],
  ['Build the data foundation', 'Data inventory'],
]

const required = [
  'Loan No', 'Relationship No', 'Type', 'Term', 'Collateral', 'Original Amount',
  'Outstanding Balance', 'Delinquency', 'Overdue', 'Tenure', 'Product Date',
  'Payments Made', 'Bureau Score', 'Status',
]
const cleanupSteps = [
  'Standardize required column names', 'Trim surrounding whitespace', 'Clear NaN and NULL markers',
  'Normalize thousands separators in amounts', 'Remove blank rows', 'Remove exact duplicate rows',
]

type Portfolio = { columns: string[]; rows: string[][] }

function inspect([columns, ...rows]: string[][]): Portfolio {
  if (!columns?.length || !rows.length) throw new Error('Include a header and at least one data row.')
  const names = columns.map(name => name.trim().toLowerCase())
  if (names.includes('') || new Set(names).size !== names.length) {
    throw new Error('Each column must have a unique, nonempty name.')
  }
  if (columns.length > 128 || rows.some(row => row.length !== columns.length)) {
    throw new Error('Use at most 128 columns and the same number of fields in each row.')
  }
  return { columns, rows }
}

function prepare(source: Portfolio, steps: number[]) {
  const columns = source.columns.map(name => steps.includes(0)
    ? required.find(field => field.toLowerCase() === name.trim().toLowerCase()) ?? name.trim()
    : name)
  const amounts = columns.map(name => ['original amount', 'outstanding balance'].includes(name.trim().toLowerCase()))
  const changes = cleanupSteps.map(() => 0)
  changes[0] = columns.filter((name, i) => name !== source.columns[i]).length
  const seen = new Set<string>()
  const rows: string[][] = []
  let missing = 0
  let duplicates = 0
  for (const original of source.rows) {
    const row = original.map((raw, i) => {
      let cell = raw
      if (steps.includes(1) && raw.trim() !== raw) {
        changes[1]++
        cell = raw.trim()
      }
      if (steps.includes(2) && /^(nan|null)$/i.test(cell.trim())) {
        changes[2]++
        cell = ''
      }
      if (steps.includes(3) && amounts[i] && /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(cell)) {
        changes[3]++
        cell = cell.replace(/,/g, '')
      }
      return cell
    })
    if (steps.includes(4) && row.every(cell => !cell.trim())) {
      changes[4]++
      continue
    }
    const key = JSON.stringify(row)
    if (seen.has(key)) {
      if (steps.includes(5)) {
        changes[5]++
        continue
      }
      duplicates++
    }
    seen.add(key)
    missing += row.filter(cell => /^(nan|null|)$/i.test(cell.trim())).length
    rows.push(row)
  }
  const missingFields = required.filter(field => !columns.includes(field))
  const completeness = rows.length ? (100 * (1 - missing / (columns.length * rows.length))).toFixed(1) : '0.0'
  return { columns, rows, changes, missing, duplicates, missingFields, completeness }
}

export default function Development({ userId }: { userId: string }) {
  const [checks, setChecks] = useState<number[]>([])
  const [attachments, setAttachments] = useState<Record<number, string[]>>({})
  const { isHydrated } = useAutosaveDraft<number[]>({
    scope: 'enterprise-risk',
    entityKey: userId + '-development',
    value: checks,
    defaults: [],
    onHydrate: values => setChecks(foundation.flatMap((_, i) => values.includes(i) ? [i] : [])),
  })
  const [source, setSource] = useState<Portfolio>()
  const [steps, setSteps] = useState<number[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const preview = useMemo(() => source && prepare(source, steps), [source, steps])
  const valid = Boolean(preview && !preview.missingFields.length && preview.rows.length)
  const progress = (checks.length + Number(valid)) * 20

  async function read(file?: File) {
    if (!file || busy) return
    setError('')
    setSource(undefined)
    setSteps([])
    setBusy(true)
    try {
      if (!/\.(csv|tsv|txt)$/i.test(file.name) || file.size > 2 * 1024 * 1024) {
        throw new Error('Choose a CSV, TSV or text file up to 2 MiB. Save Excel worksheets as CSV first.')
      }
      setSource(inspect(parseDelimited(await file.text())))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read the portfolio.')
    } finally {
      setBusy(false)
    }
  }

  return <>
    <section>
      <h2>IFRS 9 model development</h2>
      <p>Data foundation and implementation checklist for expected credit loss models.</p>
      <div className="er-row">
        <progress aria-label="Implementation progress" value={progress} max={100} />
        <strong>{progress}% complete</strong>
        <button disabled={!isHydrated} onClick={() => downloadCsv('ifrs9-checklist.csv', [
          ['Task', 'Status'],
          ...foundation.map(([task], i) => [task, checks.includes(i) ? 'Reviewed' : 'Pending']),
          ['Required portfolio columns', valid ? 'Present' : 'Pending'],
        ])}>Export checklist</button>
      </div>
      <p className="er-note">Only the four review checkmarks sync to your account. Supporting documents stay on your device. Select the portfolio again after leaving this page.</p>
      <div className="er-grid">
        {foundation.map(([task, evidence], index) => <article key={task}>
          <label><input type="checkbox" checked={checks.includes(index)} disabled={!isHydrated}
            onChange={event => setChecks(event.target.checked ? [...checks, index] : checks.filter(i => i !== index))} />
            {index + 1}. {task}</label>
          <details>
            <summary>{evidence} documents</summary>
            <label>Select {evidence.toLowerCase()} files<input type="file" multiple accept=".pdf,.doc,.docx,.csv,.xls,.xlsx"
              onChange={event => {
                const labels = Array.from(event.target.files ?? [], file => file.name + ' · ' + Math.ceil(file.size / 1024) + ' KiB')
                setAttachments({ ...attachments, [index]: labels })
                event.target.value = ''
              }} /></label>
            {attachments[index]?.length > 0 && <>
              <ul>{attachments[index].map((label, i) => <li key={i}>{label}</li>)}</ul>
              <button onClick={() => setAttachments({ ...attachments, [index]: [] })}>Clear selection</button>
            </>}
          </details>
        </article>)}
      </div>
    </section>

    <section>
      <h2>Portfolio data</h2>
      <p>Use a de-identified sample. Choose a CSV, TSV or text file up to 2 MiB and 10,000 rows, or drop it here. Save Excel worksheets as CSV first.</p>
      <div className="er-row" onDragOver={event => event.preventDefault()} onDrop={event => {
        event.preventDefault()
        void read(event.dataTransfer.files[0])
      }}>
        <label>Loan portfolio<input type="file" disabled={busy} accept=".csv,.tsv,.txt" onChange={event => {
          void read(event.target.files?.[0])
          event.target.value = ''
        }} /></label>
        <button onClick={() => downloadCsv('ifrs9-portfolio-template.csv', [required])}>Download template</button>
        {source && <button onClick={() => { setSource(undefined); setSteps([]) }}>Clear portfolio</button>}
      </div>
      {busy && <p role="status">Reading portfolio…</p>}
      {error && <p role="alert">{error}</p>}
      <details><summary>Data requirements</summary>
        <h3>Required portfolio columns</h3><p>{required.join(', ')}</p>
        <h3>Additional customer and loan data</h3>
        <p>Application and behavior scores, score dates, application status, income, occupation, payment history, credit limits, utilization, days past due, interest rate, maturity, collateral valuations, disposals, recoveries, origination channel, branch, product, risk rating, industry, region, customer segment and vintage.</p>
        <h3>Macroeconomic data</h3>
        <p>GDP, unemployment, consumer prices, BSP rate, foreign exchange rates and volatility, PDEX rate, inflation, interest rate trends, housing prices, stock index and oil prices.</p>
      </details>
      {source && preview && <>
        <p role="status">{valid ? 'All 14 required columns are present.' : preview.missingFields.length
          ? 'Missing columns: ' + preview.missingFields.join(', ') : 'No rows remain in this preview.'}</p>
        <h3>Preview · first 10 rows</h3>
        <div className="er-scroll"><table>
          <thead><tr>{preview.columns.map(name => <th key={name}>{name}</th>)}</tr></thead>
          <tbody>{preview.rows.slice(0, 10).map((row, i) => <tr key={i}>{row.map((value, j) => <td key={j}>{value}</td>)}</tr>)}</tbody>
        </table></div>
      </>}
    </section>

    {source && preview && <section>
      <h2>Data quality and cleanup</h2>
      <div className="er-stats">
        <div>Source rows<strong>{source.rows.length}</strong></div>
        <div>Preview rows<strong>{preview.rows.length}</strong></div>
        <div>Missing cells<strong>{preview.missing}</strong></div>
        <div>Duplicate rows<strong>{preview.duplicates}</strong></div>
        <div>Complete cells<strong>{preview.completeness}%</strong></div>
      </div>
      <p className="er-note">Changes affect the preview only. Review missing values and duplicate records before exporting. No values are estimated.</p>
      <div className="er-grid">
        {cleanupSteps.map((step, i) => <label key={step}>
          <input type="checkbox" checked={steps.includes(i)} onChange={event =>
            setSteps(event.target.checked ? [...steps, i] : steps.filter(index => index !== i))} />
          {step}{steps.includes(i) && ' (' + preview.changes[i] + ')'}
        </label>)}
      </div>
      <div className="er-row">
        <button onClick={() => setSteps(cleanupSteps.map((_, i) => i))}>Run all functions</button>
        <button disabled={!steps.length} onClick={() => setSteps([])}>Reset preview</button>
        <button disabled={!valid} onClick={() => downloadCsv('ifrs9-portfolio.csv', [preview.columns, ...preview.rows])}>Download result</button>
      </div>
    </section>}
  </>
}
