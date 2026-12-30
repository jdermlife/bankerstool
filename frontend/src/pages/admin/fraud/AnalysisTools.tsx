import { useState } from 'react'
import type { Case } from '../fraudCases'
import { downloadCsv } from './downloadCsv'
import './AnalysisTools.css'

type RecordItem = Case & { country?: string }
type Props = { page: string; cases: Case[]; userId: string }
const day = 86400000
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const country = (c: RecordItem) => c.country?.trim() || 'Unknown'
const flagged = (c: Case) => c.status === 'Flagged' || c.status === 'Blocked'
const sum = (items: Case[]) => items.reduce((s, c) => s + c.amount, 0)
const rate = (items: Case[]) => items.length ? 100 * items.filter(flagged).length / items.length : 0
const percent = (n: number) => Number(n.toFixed(1)) + '%'
const risk = (c: Case) => c.score >= 70 ? 'High' : c.score >= 40 ? 'Medium' : 'Low'
const stamp = (t: number) => new Date(t).toLocaleString()

function examples(now: number): RecordItem[] {
  const rows: [string, string, string, number, number][] = [
    ['U-101', 'Market', 'Philippines', 80, 12], ['U-101', 'Books', 'Philippines', 65, 15],
    ['U-101', 'Market', 'Philippines', 92, 10], ['U-101', 'Electronics', 'Thailand', 3650, 86],
    ['U-102', 'Market', 'Philippines', 120, 28], ['U-102', 'Electronics', 'Thailand', 1950, 78],
    ['U-103', 'Books', 'Singapore', 88, 42], ['U-103', 'Market', 'Philippines', 46, 18],
  ]
  return rows.map(([customer, merchant, location, amount, score], i) => ({
    id: 'SAMPLE-' + (i + 1), customer, merchant, country: location, amount, score, flags: [],
    status: score >= 70 ? 'Flagged' : 'Approved', time: now - (rows.length - i) * 19 * 3600000,
  }))
}

function group(items: Case[], key: (c: Case) => string) {
  const groups = new Map<string, Case[]>()
  for (const c of items) {
    const name = key(c)
    if (!groups.has(name)) groups.set(name, [])
    groups.get(name)!.push(c)
  }
  return groups
}

function Records({ rows }: { rows: Case[] }) {
  const [limit, setLimit] = useState(20)
  return <>
    <div className="ft-table"><table>
      <thead><tr>{['Reference', 'Local time', 'Customer', 'Merchant', 'Country', 'Amount', 'Risk', 'Status'].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.slice(0, limit).map(c => <tr key={c.id}>
        <td>{c.id}</td><td>{stamp(c.time)}</td><td>{c.customer}</td><td>{c.merchant}</td>
        <td>{country(c)}</td><td>{money.format(c.amount)}</td><td>{c.score}</td><td>{c.status}</td>
      </tr>)}</tbody>
    </table></div>
    {limit < rows.length && <button onClick={() => setLimit(limit + 20)}>Show more transactions</button>}
  </>
}

function exportRows(rows: Case[], name: string) {
  downloadCsv(name + '.csv', [
    ['Reference', 'Time UTC', 'Customer', 'Merchant', 'Country', 'Amount USD', 'Score', 'Status'],
    ...rows.map(c => [c.id, new Date(c.time).toISOString(), c.customer, c.merchant, country(c), c.amount, c.score, c.status]),
  ])
}

const dimensions = {
  'Time of day': (c: Case) => ['00–05', '06–11', '12–17', '18–23'][Math.floor(new Date(c.time).getHours() / 6)],
  Country: country,
  Merchant: (c: Case) => c.merchant,
  'Risk score': risk,
}
type Axis = keyof typeof dimensions
const metrics = ['Flagged or blocked (%)', 'Transaction count', 'Total amount (USD)']

function Heatmap({ rows }: { rows: Case[] }) {
  const [x, setX] = useState<Axis>('Time of day')
  const [y, setY] = useState<Axis>('Country')
  const [metric, setMetric] = useState(metrics[0])
  const [cell, setCell] = useState('')
  const columns = Array.from(group(rows, dimensions[x]).keys()).sort()
  const groups = Array.from(group(rows, dimensions[y]), ([label, items]) => ({
    label, cells: group(items, dimensions[x]),
  }))
  const value = (items: Case[]) => metric === metrics[0] ? rate(items) : metric === metrics[1] ? items.length : sum(items)
  const display = (n: number) => metric === metrics[0] ? percent(n) : metric === metrics[1] ? String(n) : money.format(n)
  const populated = groups.flatMap(({ label, cells }) => Array.from(cells, ([col, items]) => ({
    key: JSON.stringify([label, col]), label, col, items, amount: value(items),
  }))).sort((a, b) => b.amount - a.amount)
  const selected = populated.find(p => p.key === cell) || populated[0]
  const maximum = metric === metrics[0] ? 100 : populated[0]?.amount || 1
  const control = (label: string, axis: Axis, other: Axis, change: (v: Axis) => void) =>
    <label>{label}<select value={axis} onChange={e => { change(e.target.value as Axis); setCell('') }}>
      {Object.keys(dimensions).map(d => <option key={d} disabled={d === other}>{d}</option>)}
    </select></label>

  return <>
    <section>
      <h2>Heatmap configuration</h2>
      <div className="ft-row">
        {control('Dimension X', x, y, setX)}{control('Dimension Y', y, x, setY)}
        <label>Metric<select value={metric} onChange={e => { setMetric(e.target.value); setCell('') }}>
          {metrics.map(m => <option key={m}>{m}</option>)}
        </select></label>
        <button onClick={() => downloadCsv('risk-heatmap.csv', [[y, x, metric, 'Cases'],
          ...populated.map(p => [p.label, p.col, Number(p.amount.toFixed(2)), p.items.length])])}>Export heatmap</button>
      </div>
      <p className="ft-muted">Local time. Select a cell to inspect its transactions. Color shows the fraction of {metric === metrics[0] ? 'flagged or blocked cases' : 'the largest value'}.</p>
      <div className="ft-table"><table className="fa-heat">
        <thead><tr><th>{y} / {x}</th>{columns.slice(0, 20).map(col => <th key={col}>{col}</th>)}</tr></thead>
        <tbody>{groups.slice(0, 50).map(({ label, cells }) => <tr key={label}>
          <th scope="row">{label}</th>
          {columns.slice(0, 20).map(col => {
            const items = cells.get(col)
            const key = JSON.stringify([label, col])
            const n = items ? value(items) : 0
            return <td key={col}>{items ? <button aria-label={[label, col, display(n)].join(', ')}
              aria-pressed={selected?.key === key} onClick={() => setCell(key)}
              style={{ backgroundColor: n / maximum >= .7 ? '#ffc2bf' : n / maximum >= .35 ? '#ffe1a6' : '#cbefdf' }}>
              {display(n)}</button> : '—'}</td>
          })}
        </tr>)}</tbody>
      </table></div>
      {(groups.length > 50 || columns.length > 20) && <p>Showing the first 50 rows and 20 columns. Export includes every populated cell.</p>}
    </section>
    {selected && <section><h2>{selected.label} · {selected.col} · {display(selected.amount)}</h2>
      <Records rows={selected.items} />
    </section>}
  </>
}

function AmountChart({ amounts }: { amounts: number[] }) {
  const [chart, setChart] = useState('Line chart')
  const sorted = [...amounts].sort((a, b) => a - b)
  const maximum = sorted[sorted.length - 1] || 1
  const bins = [0, 0, 0, 0, 0]
  amounts.forEach(n => bins[Math.max(0, Math.min(4, Math.floor(n / maximum * 5)))]++)
  const position = (n: number) => 18 + n / maximum * 560
  const [min, q1, median, q3, max] = [0, .25, .5, .75, 1].map(q => sorted[Math.floor(q * (sorted.length - 1))])
  return <>
    <label>Chart type<select value={chart} onChange={e => setChart(e.target.value)}>
      <option>Line chart</option><option>Histogram</option><option>Box plot</option>
    </select></label>
    {chart === 'Histogram' ? bins.map((count, i) => <div key={i} className="fa-meter">
      <span>{money.format(i * maximum / 5)} – {money.format((i + 1) * maximum / 5)}</span>
      <meter min={0} max={amounts.length} value={count} />{count}
    </div>) : <svg viewBox="0 0 600 150" className="fa-plot" role="img" aria-label={chart + ' of transaction amounts'}>
      {chart === 'Box plot' ? <>
        <path d={'M' + position(min) + ' 65 H' + position(max)} stroke="#285888" strokeWidth="3" />
        <rect x={position(q1)} y="35" width={position(q3) - position(q1)} height="60" fill="#b8d4f8" stroke="#285888" />
        <path d={'M' + position(median) + ' 35 v60'} stroke="#103c70" strokeWidth="3" />
        <text x="300" y="125" textAnchor="middle">Median {money.format(median)} · Q1 {money.format(q1)} · Q3 {money.format(q3)}</text>
      </> : <>
        <polyline fill="none" stroke="#1b64ad" strokeWidth="3" points={amounts.map((n, i) =>
          (18 + i * 560 / Math.max(1, amounts.length - 1)) + ',' + (110 - 96 * n / maximum)).join(' ')} />
        <circle cx={amounts.length === 1 ? 18 : 578} cy={110 - 96 * amounts[amounts.length - 1] / maximum} r="5" fill="#1b64ad" />
        <text x="15" y="138">Oldest</text><text x="585" y="138" textAnchor="end">Latest</text>
      </>}
    </svg>}
  </>
}

function Behavior({ rows }: { rows: Case[] }) {
  const [customer, setCustomer] = useState(rows[0]?.customer)
  const [period, setPeriod] = useState('30')
  const [view, setView] = useState('Country breakdown')
  const now = Date.now()
  const from = period === 'year' ? new Date(new Date(now).getFullYear(), 0, 1).getTime() : period === '0' ? 0 : now - Number(period) * day
  const items = rows.filter(c => c.customer === customer && c.time >= from && c.time <= now).sort((a, b) => a.time - b.time)
  const amounts = items.map(c => c.amount)
  const locations = Array.from(group(items, country)).sort((a, b) => b[1].length - a[1].length)
  const latest = items[items.length - 1]
  const prior = items.slice(0, -1)
  const mean = prior.length ? sum(prior) / prior.length : 0
  return <>
    <section>
      <h2>Customer activity</h2>
      <div className="ft-row">
        <label>Customer<select value={customer} onChange={e => setCustomer(e.target.value)}>
          {Array.from(group(rows, c => c.customer).keys()).map(id => <option key={id}>{id}</option>)}
        </select></label>
        <label>Period<select value={period} onChange={e => setPeriod(e.target.value)}>
          <option value="30">Last 30 days</option><option value="90">Last 90 days</option>
          <option value="year">Year to date</option><option value="0">All history</option>
        </select></label>
        <button disabled={!items.length} onClick={() => exportRows(items, 'customer-behavior')}>Export activity</button>
      </div>
    </section>
    {latest ? <>
      <section>
        <h2>Transaction amount pattern</h2>
        <p>{items.length} transactions · Total {money.format(sum(items))} · Average {money.format(sum(items) / items.length)}</p>
        <AmountChart amounts={amounts} />
        <p>Latest {money.format(latest.amount)} · {mean ? (latest.amount / mean).toFixed(2) + '× the previous average of ' + money.format(mean) : 'No prior average available'}</p>
      </section>
      <section>
        <h2>Geographic usage</h2>
        <label>Location view<select value={view} onChange={e => setView(e.target.value)}>
          <option>Country breakdown</option><option>Timeline</option>
        </select></label>
        {view === 'Timeline' ? <Records rows={items} /> : locations.map(([name, records]) => <div key={name} className="fa-meter">
          <span>{name}</span><meter min={0} max={items.length} value={records.length} />{percent(100 * records.length / items.length)}
        </div>)}
        <p className="ft-muted">Country labels reflect transaction records. Missing locations are unknown. Travel distances cannot be inferred from these data.</p>
      </section>
    </> : <section>No activity in this period.</section>}
  </>
}

function Network({ rows }: { rows: Case[] }) {
  const [type, setType] = useState<'customer' | 'merchant'>('merchant')
  const [entity, setEntity] = useState('')
  const [layout, setLayout] = useState('Radial')
  const others = type === 'customer' ? 'merchant' : 'customer'
  const allEntities = group(rows, c => c[type])
  const names = Array.from(allEntities.keys()).sort((a, b) => allEntities.get(b)!.length - allEntities.get(a)!.length)
  const center = allEntities.has(entity) ? entity : names[0]
  const related = allEntities.get(center)!
  const links = Array.from(group(related, c => c[others])).sort((a, b) => rate(b[1]) - rate(a[1]) || b[1].length - a[1].length)
  const visible = links.slice(0, 10)
  const cx = layout === 'Radial' ? 300 : 105
  const inspect = (name: string) => { setType(others); setEntity(name) }
  const edgeCount = new Set(rows.map(c => JSON.stringify([c.customer, c.merchant]))).size
  return <>
    <section>
      <div className="ft-row">
        <h2>Network topology</h2>
        <button onClick={() => window.print()}>Print / Save PDF</button>
        <button onClick={() => exportRows(rows, 'entity-network')}>Export network</button>
      </div>
      <p>{allEntities.size + group(rows, c => c[others]).size} entities · {edgeCount} distinct customer–merchant pairs · {rows.length} transactions</p>
      <div className="ft-row">
        <label>Entity type<select value={type} onChange={e => { setType(e.target.value as typeof type); setEntity('') }}>
          <option value="merchant">Merchant</option><option value="customer">Customer</option>
        </select></label>
        <label>Inspect entity<select value={center} onChange={e => setEntity(e.target.value)}>
          {names.map(name => <option key={name}>{name}</option>)}
        </select></label>
        <label>Network layout<select value={layout} onChange={e => setLayout(e.target.value)}>
          <option>Radial</option><option>Hierarchy</option>
        </select></label>
      </div>
      <svg viewBox="0 0 600 400" className="fa-plot" aria-label="Direct connections" role="group">
        {visible.map(([name, items], i) => {
          const angle = 2 * Math.PI * i / visible.length
          const x = layout === 'Radial' ? cx + Math.cos(angle) * 205 : 440
          const y = layout === 'Radial' ? 200 + Math.sin(angle) * 164 : (i + .5) * 400 / visible.length
          return <g key={name}>
            <line x1={cx} y1="200" x2={x} y2={y} stroke="#93a6b8" strokeWidth={Math.min(7, 1 + items.length)} />
            <g role="button" aria-label={'Inspect ' + others + ' ' + name} tabIndex={0} onClick={() => inspect(name)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inspect(name) } }}>
              <title>{name} · {items.length} transactions</title>
              <rect x={x - 74} y={y - 16} width="148" height="32" rx="12" fill={items.some(flagged) ? '#ffd2ce' : '#cbeadd'} />
              <text x={x} y={y + 5} textAnchor="middle">{name.slice(0, 15)}</text>
            </g>
          </g>
        })}
        <rect x={cx - 80} y="181" width="160" height="38" rx="12" fill="#163e72" />
        <text x={cx} y="205" textAnchor="middle" fill="white">{center.slice(0, 16)}</text>
      </svg>
      <p className="ft-muted">Select a connection to inspect it. Red indicates a flagged or blocked transaction. Line thickness reflects transaction count. The graph shows up to ten direct links, ranked by flagged or blocked share.</p>
    </section>
    <section>
      <h2>{center} · Connected {others}s</h2>
      <p>{links.length} connections · {money.format(sum(related))} total · {money.format(sum(related.filter(flagged)))} flagged or blocked</p>
      <button onClick={() => exportRows(related, 'entity-connections')}>Export connections</button>
      <div className="ft-table"><table>
        <thead><tr>{['Entity', 'Transactions', 'Volume', 'Flagged or blocked', 'Countries'].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{links.map(([name, items]) => <tr key={name}>
          <td><button onClick={() => inspect(name)}>{name}</button></td>
          <td>{items.length}</td><td>{money.format(sum(items))}</td><td>{percent(rate(items))}</td>
          <td>{Array.from(group(items, country).keys()).join(', ')}</td>
        </tr>)}</tbody>
      </table></div>
    </section>
    <section><h2>Transaction detail</h2><Records rows={related} /></section>
  </>
}

export default function AnalysisTools({ page, cases, userId }: Props) {
  const [sample] = useState(() => examples(Date.now()))
  const rows = cases.length ? cases : sample
  return <div className="fa-analysis" key={userId + page}>
    {!cases.length && <p role="status">Illustrative sample transactions. Add a case to analyze your own records.</p>}
    <p className="ft-muted">These indicators support review. A flagged or blocked transaction is not proof of fraud.</p>
    {page === 'risk-heatmap' ? <Heatmap rows={rows} /> : page === 'behavioral-analysis' ? <Behavior rows={rows} /> : <Network rows={rows} />}
  </div>
}
