import { useState } from 'react'
import { useAutosaveDraft } from '../../../autosave/useAutosaveDraft'
import { downloadCsv } from '../../admin/fraud/downloadCsv'
import { parseDelimited } from './parseDelimited'

const examples = {
  macro: 'Year,ECL,GDP,Unemployment,Interest_Rate\n2021,42000,2.8,6,3\n2022,39000,3,5,3\n2023,49000,2,6,4\n2024,55000,1.2,7,5\n2025,45000,2.4,6,4',
  staging: 'Loan_ID,DPD,Current_PD,Original_PD,Credit_Limit\nA1,0,0.01,0.01,25000\nA2,30,0.03,0.01,50000\nA3,90,0.15,0.08,75000',
  ecl: 'Loan_ID,Default_Status,DPD,PD,LGD,EAD,GDP,Unemployment_Rate,Interest_Rate\nA1,0,0,0.01,0.4,25000,2.4,6,4\nA2,0,45,0.03,0.5,50000,2.4,6,4\nA3,1,90,1,0.6,75000,2.4,6,4',
}
type Tool = keyof typeof examples
type Table = (string | number)[][]
type Data = { labels: string[]; rows: number[][]; ids: string[] }

function inspect(page: Tool, text: string): Data {
  const [header, ...record] = parseDelimited(text)
  if (!header || !record.length) throw new Error('Include a header and data rows.')
  const fields = header.map(cell => cell.trim().toLowerCase())
  if (new Set(fields).size !== fields.length || fields.some(name => !name)) throw new Error('Use unique, nonempty column names.')
  const macro = page === 'macro'
  const labels = examples[page].split('\n')[0].split(',')
  if (macro) {
    const indicators = header.filter((_, i) => !['year', 'ecl'].includes(fields[i]))
    if (indicators.length < 1 || indicators.length > 50 || record.length < 3 || record.length > 100) {
      throw new Error('Supply 3 to 100 annual observations and 1 to 50 indicators.')
    }
    labels.splice(2, labels.length, ...indicators)
  }
  const indexes = labels.map(label => fields.indexOf(label.trim().toLowerCase()))
  if (indexes.includes(-1)) throw new Error('Missing column: ' + labels[indexes.indexOf(-1)])
  const ids = new Set<string>()
  const rows = record.map((line, i) => {
    const id = line[indexes[0]]?.trim()
    if (line.length !== header.length || !id || id.length > 120 || ids.has(id)) throw new Error('Check the fields and unique identifier in row ' + (i + 2))
    ids.add(id)
    return indexes.slice(macro ? 0 : 1).map(index => {
      const key = fields[index]
      const cell = line[index].trim()
      const value = Number(cell)
      const invalid = !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(cell) || !Number.isFinite(value) || Math.abs(value) > 1e15
      const rate = ['pd', 'lgd', 'current_pd', 'original_pd'].includes(key)
      if (invalid || (rate && (value < 0 || value > 1)) ||
        (['dpd', 'ead', 'ecl', 'credit_limit'].includes(key) && value < 0) ||
        (key === 'dpd' && !Number.isInteger(value)) || (key === 'year' && !/^\d{4}$/.test(cell)) ||
        (key === 'default_status' && ![0, 1].includes(value))) throw new Error('Invalid ' + header[index] + ' in row ' + (i + 2))
      return value
    })
  })
  if (macro) rows.sort((a, b) => a[0] - b[0])
  return { labels, rows, ids: [...ids] }
}

function Results({ title, table, file }: { title: string; table: Table; file?: string }) {
  return <>
    <h3>{title}</h3>
    <div className="er-scroll"><table aria-label={title}>
      <thead><tr>{table[0].map((heading, i) => <th key={i}>{heading}</th>)}</tr></thead>
      <tbody>{table.slice(1).map((line, i) => <tr key={i}>{line.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
    </table></div>
    {file && <button onClick={() => downloadCsv(file + '.csv', table)}>Download {title.toLowerCase()}</button>}
  </>
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
function pearson(x: number[], y: number[]) {
  const mx = sum(x) / x.length
  const my = sum(y) / y.length
  const covariance = sum(x.map((v, i) => (v - mx) * (y[i] - my)))
  const denom = Math.sqrt(sum(x.map(v => (v - mx) ** 2)) * sum(y.map(v => (v - my) ** 2)))
  return denom ? (covariance / denom).toFixed(4) : 'Undefined'
}

function ranks(values: number[]) {
  return values.map(v => values.filter(n => n < v).length + (values.filter(n => n === v).length + 1) / 2)
}

function kendall(x: number[], y: number[]) {
  let score = 0, distinctX = 0, distinctY = 0
  for (let i = 1; i < x.length; i++) {
    for (let j = 0; j < i; j++) {
      const dx = Math.sign(x[i] - x[j])
      const dy = Math.sign(y[i] - y[j])
      score += dx * dy
      distinctX += Math.abs(dx)
      distinctY += Math.abs(dy)
    }
  }
  return distinctX && distinctY ? (score / Math.sqrt(distinctX * distinctY)).toFixed(4) : 'Undefined'
}

function Macro({ rows, labels }: Data) {
  const ecl = rows.map(row => row[1])
  const series = labels.slice(2)
  const [indicator, setIndicator] = useState(0)
  const values = rows.map(row => row[indicator + 2])
  function line(data: number[]) {
    const min = Math.min(...data)
    const span = Math.max(...data) - min
    return data.map((v, i) => (10 + 480 * i / (data.length - 1)) + ',' + (span ? 144 - (v - min) * 132 / span : 78)).join(' ')
  }
  return <section>
    <h2>Economic indicators and ECL</h2>
    <label>Indicator<select value={indicator} onChange={e => setIndicator(Number(e.target.value))}>
      {series.map((name, i) => <option value={i} key={name}>{name}</option>)}
    </select></label>
    <p>Blue shows ECL. Gold shows {series[indicator]}. Each series is scaled independently over {rows[0][0]}–{rows[rows.length - 1][0]} in annual observation order.</p>
    <svg viewBox="0 0 500 154" role="img" aria-label="Relative annual trends" style={{ width: '100%', maxHeight: 260 }}>
      <polyline points={line(ecl)} fill="none" stroke="#195298" strokeWidth="3" />
      <polyline points={line(values)} fill="none" stroke="#b27a09" strokeWidth="3" strokeDasharray="7 3" />
    </svg>
    <Results title="Indicator correlations" file="ecl-correlations" table={[
      ['Indicator', 'Pearson', 'Spearman', 'Kendall tau-b'],
      ...series.map((name, i) => {
        const x = rows.map(row => row[i + 2])
        return [name, pearson(x, ecl), pearson(ranks(x), ranks(ecl)), kendall(x, ecl)]
      }),
    ]} />
    <p className="er-note">Constant series have undefined correlations. Small samples can produce extreme values.</p>
  </section>
}

const methods = ['Days past due', 'SICR', 'DPD and SICR', 'PD threshold', 'Contained approach']
function Staging({ rows, ids }: Data) {
  const stages = rows.map(([dpd, current, original]) => {
    const increase = current > 2 * original || current - original > 0.01 + Number.EPSILON
    const overdue = dpd >= 90 ? 3 : dpd >= 30 ? 2 : 1
    const sicr = dpd >= 90 ? 3 : increase ? 2 : 1
    const pd = current >= 0.10 ? 3 : current >= 0.02 ? 2 : 1
    return [overdue, sicr, Math.max(overdue, sicr), pd, Math.max(overdue, sicr, pd)]
  })
  const detail = stages.map((line, i) => [ids[i], ...line])
  return <section>
    <h2>Staging classification</h2>
    <p>Demo boundaries are 30 and 90 days past due (DPD), or 2% and 10% probability of default (PD). Significant increase in credit risk (SICR) uses more than twice the original PD or an increase over one percentage point. The contained approach takes the highest stage.</p>
    <Results title="Stage distribution" file="stage-summary" table={[
      ['Method', 'Stage 1', 'Stage 2', 'Stage 3'],
      ...methods.map((name, i) => [name, ...[1, 2, 3].map(stage => stages.filter(line => line[i] === stage).length)]),
    ]} />
    <Results title="First ten classifications" table={[[ 'Loan ID', ...methods ], ...detail.slice(0, 10)]} />
    <button onClick={() => downloadCsv('loan-stages.csv', [['Loan ID', ...methods], ...detail])}>Download all classifications</button>
  </section>
}

const tasks = ['Review modelling approach', 'Check PD, LGD and EAD inputs', 'Review scenario assumptions', 'Check delinquency stages and horizons', 'Document overlay rationale', 'Review backtest outcomes', 'Review monitoring and deployment controls']

function Loss({ rows, userId }: Data & { userId: string }) {
  const [overlay, setOverlay] = useState('0')
  const [checks, setChecks] = useState<number[]>([])
  const { isHydrated } = useAutosaveDraft<number[]>({
    scope: 'enterprise-risk', entityKey: userId + '-workflow', value: checks, defaults: [],
    onHydrate: values => setChecks(tasks.flatMap((_, i) => values.includes(i) ? [i] : [])),
  })
  const observed = sum(rows.map(row => row[0])) / rows.length
  const average = (i: number) => sum(rows.map(row => row[i])) / rows.length
  const scenarios = [['Base', 60, 1], ['Upside', 20, 0.85], ['Downside', 20, 1.45]] as const
  const estimates = scenarios.map(([, , factor]) => sum(rows.map(([, , pd, lgd, ead]) => Math.min(1, pd * factor) * lgd * ead)))
  const weighted = sum(estimates.map((amount, i) => amount * scenarios[i][1] / 100))
  const valid = overlay.trim() !== '' && Number(overlay) >= 0 && Number(overlay) <= 100
  const adjusted = valid ? (weighted * (1 + Number(overlay) / 100)).toFixed(2) : 'Invalid'
  const stages = rows.map(([flag, dpd]) => flag || dpd >= 90 ? 3 : dpd >= 30 ? 2 : 1)
  return <>
    <section>
      <h2>Expected credit loss workflow</h2>
      <p>Single-period example using supplied probabilities (PD), loss fractions (LGD) and exposure (EAD). Each loan contributes min(1, PD × factor) × LGD × EAD. Macro fields are context only. This illustration omits discounting and lifetime term structures.</p>
      <div className="er-stats">
        <div>Mean PD<strong>{(average(2) * 100).toFixed(2)}%</strong></div>
        <div>Mean LGD<strong>{(average(3) * 100).toFixed(2)}%</strong></div>
        <div>Total EAD<strong>{sum(rows.map(row => row[4])).toFixed(2)}</strong></div>
        <div>Observed default rate<strong>{(observed * 100).toFixed(2)}%</strong></div>
      </div>
      <p>Default or 90+ DPD takes priority over 30+ DPD. { [1, 2, 3].map(s => 'Stage ' + s + ' (' + stages.filter(n => n === s).length + ')').join(' · ') }</p>
      <label>Management overlay (%)<input type="number" min="0" max="100" step="any" value={overlay} onChange={e => setOverlay(e.target.value)} /></label>
      {!valid && <p role="alert">Enter an overlay from 0 to 100.</p>}
      <Results title="Scenario analysis" table={[
        ['Scenario', 'Weight', 'PD multiplier', 'Loss in input currency'],
        ...scenarios.map(([name, weight, factor], i) => [name, weight + '%', factor, estimates[i].toFixed(2)]),
        ['Weighted', '100%', '—', weighted.toFixed(2)], ['After overlay', overlay + '%', '—', adjusted],
      ]} file={valid ? 'scenario-loss' : undefined} />
    </section>
    <section>
      <h2>Implementation review</h2>
      <p className="er-note">Only personal review checks sync across visits. They apply to this workflow across all datasets. Completing them grants no approval and triggers no deployment.</p>
      <progress aria-label="Review progress" value={checks.length} max={tasks.length} /> {checks.length}/{tasks.length}
      {tasks.map((task, i) => <label key={task} style={{ display: 'block' }}>
        <input type="checkbox" disabled={!isHydrated} checked={checks.includes(i)}
          onChange={e => setChecks(e.target.checked ? [...checks, i] : checks.filter(n => n !== i))} /> {task}
      </label>)}
    </section>
  </>
}

function LocalTable({ tool, userId }: { tool: Tool; userId: string }) {
  const [data, setData] = useState<Data | null>(() => inspect(tool, examples[tool]))
  const [sample, setSample] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function load(file?: File) {
    if (!file || busy) return
    setData(null)
    setError('')
    setBusy(true)
    try {
      if (!/\.(csv|tsv|txt)$/i.test(file.name) || file.size > 2097152) throw new Error('Choose CSV, TSV or text up to 2 MiB. Save Excel sheets as CSV first.')
      setData(inspect(tool, await file.text()))
      setSample(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read the input.')
    } finally {
      setBusy(false)
    }
  }
  return <>
    <section>
      <h2>{tool === 'macro' ? 'Economic data' : 'Portfolio data'}</h2>
      <p className="er-note">Simulation only. Use fictional data. The file stays in this browser. Results do not affect live accounts or regulatory submissions.</p>
      <p>CSV, TSV or text · 2 MiB maximum · {tool === 'macro' ? '3–100 distinct years with up to 50 indicators' : 'Up to 10,000 loans. Enter PD and LGD as fractions from 0 to 1.'}</p>
      <div className="er-row">
        <label>Local data file<input type="file" disabled={busy} accept=".csv,.tsv,.txt" onChange={event => {
          void load(event.target.files?.[0])
          event.target.value = ''
        }} /></label>
        <button onClick={() => downloadCsv(tool + '-example.csv', parseDelimited(examples[tool]))}>Download example</button>
        <button disabled={busy} onClick={() => { setError(''); setSample(true); setData(inspect(tool, examples[tool])) }}>Reset to sample</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {data && <><p>{sample ? 'Sample data' : 'Local data'} · {data.rows.length} records</p>
        <Results title="Input preview" table={[data.labels, ...data.rows.slice(0, 10).map((row, i) => tool === 'macro' ? row : [data.ids[i], ...row])]} /></>}
    </section>
    {data && (tool === 'macro' ? <Macro key={data.labels.join(',')} {...data} /> : tool === 'staging' ? <Staging {...data} /> : <Loss {...data} userId={userId} />)}
  </>
}

export default function Workflow({ page, userId }: { page: string; userId: string }) {
  const tool = page === 'macro' || page === 'staging' ? page : 'ecl'
  return <LocalTable key={tool + userId} tool={tool} userId={userId} />
}
