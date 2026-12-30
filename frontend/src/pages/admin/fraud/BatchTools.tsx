import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { evaluate, type Case } from '../fraudCases'
import { downloadCsv } from './downloadCsv'

const maxRows = 500
const maxBytes = 1024 * 1024
const columns = ['txn_id', 'user_id', 'amount', 'currency', 'merchant', 'country', 'ip']
const example = ['DEMO-001', 'USER-123', '6000.00', 'USD', 'Example Store', 'NG', '192.0.2.1']
const countries: Record<string, string> = {
  US: 'United States', CA: 'Canada', GB: 'United Kingdom', AU: 'Australia', DE: 'Germany',
  FR: 'France', JP: 'Japan', CN: 'China', RU: 'Russia', BR: 'Brazil', NG: 'Nigeria',
  TH: 'Thailand', PH: 'Philippines',
}

type Receipt = { name: string; method: string; time: string; records: number; flagged: number }
type Props = { cases: Case[]; onImport: (items: Case[]) => boolean }

function csvFields(line: string) {
  const fields: string[] = []
  let value = ''
  let quoted = false
  let closed = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (quoted && char === '"' && line[i + 1] === '"') {
      value += '"'
      i++
    } else if (quoted && char === '"') {
      quoted = false
      closed = true
    } else if (!quoted && char === ',') {
      fields.push(value.trim())
      value = ''
      closed = false
    } else if (char === '"' && !value && !closed) {
      quoted = true
    } else if (closed || char === '"') {
      throw new Error('Invalid CSV quotes.')
    } else value += char
    if (fields.length > 32 || value.length > 256) throw new Error('CSV field or column limit exceeded.')
  }
  if (quoted) throw new Error('Use one CSV line per transaction and close all quotes.')
  return [...fields, value.trim()]
}

function parseBatch(source: string, format: string): unknown[] {
  const text = source.trim()
  if (format === 'json') {
    const parsed = JSON.parse(text)
    const rows = Array.isArray(parsed) ? parsed : parsed?.transactions
    if (!Array.isArray(rows)) throw new Error('Expected a JSON array or an object with a transactions array.')
    return rows
  }
  if (format === 'xml') {
    if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('XML declarations of entities or document types are not supported.')
    const xml = new DOMParser().parseFromString(text, 'application/xml')
    const root = xml.documentElement
    if (root.tagName !== 'transactions' || xml.querySelector('parsererror') || root.childElementCount > maxRows) {
      throw new Error('Expected a valid transactions XML document with up to 500 records.')
    }
    return Array.from(root.children, row => {
      const fields = Array.from(row.children, child => [child.tagName, child.textContent])
      if (row.tagName !== 'transaction' || new Set(fields.map(([key]) => key)).size !== fields.length ||
        Array.from(row.children).some(child => child.childElementCount)) throw new Error('Expected unique fields in each transaction.')
      return Object.fromEntries(fields)
    })
  }
  if (format !== 'csv') throw new Error('Choose a CSV, JSON or XML file.')
  const [header, ...lines] = text.split(/\r?\n/, maxRows + 2)
  if (lines.length > maxRows) throw new Error('Up to 500 transactions per batch.')
  const keys = csvFields(header)
  if (keys.includes('') || new Set(keys).size !== keys.length) throw new Error('Use unique CSV column names.')
  return lines.map((line, i) => {
    const values = csvFields(line)
    if (values.length !== keys.length) throw new Error('Check the number of columns in record ' + (i + 1) + '.')
    return Object.fromEntries(keys.map((key, index) => [key, values[index]]))
  })
}

function previewBatch(rows: unknown[], cases: Case[]) {
  if (!rows.length || rows.length > maxRows) throw new Error('Provide 1 to 500 transactions.')
  const ids = new Set(cases.map(c => c.id))
  const history = cases.slice()
  return rows.map((row, index) => {
    const prefix = 'Record ' + (index + 1) + ' · '
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error(prefix + 'Expected a transaction object.')
    const record = row as Record<string, unknown>
    const field = (key: string, fallback?: string) => {
      const value = record[key] ?? fallback
      if ((typeof value !== 'string' && typeof value !== 'number') || (!String(value).trim() && fallback !== '') ||
        String(value).length > 120 || /[\r\n\t]/.test(String(value))) throw new Error(prefix + 'Check ' + key + '.')
      return String(value).trim()
    }
    const id = field('txn_id')
    if (ids.has(id)) throw new Error(prefix + 'Duplicate transaction ID.')
    ids.add(id)
    const amount = field('amount')
    if (field('currency', 'USD') !== 'USD') throw new Error(prefix + 'Only USD is supported.')
    if (!/^\d{1,12}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) throw new Error(prefix + 'Enter a positive amount with at most two decimal places.')
    const rawCountry = field('country').toUpperCase()
    const country = Object.entries(countries).find(([code, name]) => code === rawCountry || name.toUpperCase() === rawCountry)?.[1]
    if (!country) throw new Error(prefix + 'Choose a supported country.')
    const data = new FormData()
    const values = { id, customer: field('user_id'), merchant: field('merchant'), amount, country, ip: field('ip', '') }
    for (const [key, value] of Object.entries(values)) data.set(key, value)
    const item = evaluate(data, history)
    history.push(item)
    return item
  })
}

export default function BatchTools({ cases, onImport }: Props) {
  const [method, setMethod] = useState('File Upload')
  const [name, setName] = useState('')
  const [payload, setPayload] = useState('')
  const [manual, setManual] = useState<Record<string, string>[]>([])
  const [pending, setPending] = useState<Case[]>([])
  const [jobs, setJobs] = useState<Receipt[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState('')
  const flagged = pending.filter(item => item.status === 'Flagged').length

  function clear() {
    setPending([])
    setManual([])
    setError('')
    setResult('')
    setPayload('')
  }

  function preview(read: () => unknown[]) {
    setError('')
    setResult('')
    if (method !== 'Manual Entry') setPending([])
    try {
      setPending(previewBatch(read(), cases))
      return true
    } catch (err) {
      setError(err instanceof SyntaxError ? 'Invalid JSON.' : err instanceof Error ? err.message : 'Unable to read batch.')
      return false
    }
  }

  async function upload(file: File) {
    clear()
    if (file.size > maxBytes) return setError('Files must be 1 MiB or smaller.')
    setLoading(true)
    try {
      const text = await file.text()
      preview(() => parseBatch(text, file.name.split('.').pop()?.toLowerCase() ?? ''))
    } catch {
      setError('Unable to read file.')
    } finally {
      setLoading(false)
    }
  }

  function addRow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const next = [...manual, Object.fromEntries(columns.map(key => [key, String(fields.get(key) ?? '')]))]
    if (preview(() => next)) {
      setManual(next)
      form.reset()
    }
  }

  function commit() {
    if (pending.some(item => cases.some(c => c.id === item.id))) return setError('Duplicate transaction ID. Review the batch again.')
    if (!onImport(pending)) return setError('Import failed. Check available storage and transaction IDs before retrying.')
    setJobs([{ name: name.trim() || 'Batch ' + (jobs.length + 1), method, time: new Date().toISOString(), records: pending.length, flagged }, ...jobs])
    clear()
    setName('')
    setResult('Imported ' + pending.length + ' transactions. Flagged for review: ' + flagged + '.')
  }

  return <>
    <section>
      <h2>Select Processing Method</h2>
      <p>Use fictional transactions only. All records are evaluated in order at preview time using the Active Cases rules.</p>
      <div className="ft-row">
        {['File Upload', 'Manual Entry', 'JSON Payload'].map(option => <button key={option} disabled={loading} aria-pressed={method === option}
          onClick={() => { if (option !== method) { clear(); setMethod(option) } }}>{option}</button>)}
        <Link to="/fraud-management/api-integration">API Integration</Link>
      </div>
      <p className="ft-muted">Up to 500 records, 1 MiB per file. USD only. Country codes: {Object.keys(countries).join(', ')}. Switching methods clears the preview.</p>
      <label>Batch name<input maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
      {method === 'File Upload' && <>
        <div className="ft-row">
          <label>Transaction file<input type="file" disabled={loading} accept=".csv,.json,.xml" onChange={e => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void upload(file)
          }} /></label>
          <button onClick={() => downloadCsv('batch-template.csv', [columns, example])}>Download Template</button>
        </div>
        <p className="ft-muted">CSV uses one line per record. JSON accepts an array. XML uses a transactions root containing transaction elements. Use the template field names for all formats.</p>
      </>}
      {method === 'JSON Payload' && <>
        <label>Transactions JSON<textarea rows={5} maxLength={maxBytes} value={payload} onChange={e => {
          setPayload(e.target.value); setPending([]); setError(''); setResult('')
        }} /></label>
        <div className="ft-row">
          <button onClick={() => { clear(); setPayload(JSON.stringify([Object.fromEntries(columns.map((key, i) => [key, example[i]]))], null, 2)) }}>Load example</button>
          <button onClick={() => preview(() => parseBatch(payload, 'json'))}>Validate Payload</button>
        </div>
      </>}
      {method === 'Manual Entry' && <form onSubmit={addRow}>
        <div className="ft-grid">
          <label>Transaction ID<input name="txn_id" required maxLength={120} /></label>
          <label>User ID<input name="user_id" required maxLength={120} /></label>
          <label>Amount (USD)<input type="number" name="amount" min="0.01" step="0.01" required /></label>
          <input type="hidden" name="currency" value="USD" />
          <label>Merchant<input name="merchant" required maxLength={120} /></label>
          <label>Country<select name="country">{Object.entries(countries).map(([code, country]) => <option key={code} value={code}>{country}</option>)}</select></label>
          <label>IP address (optional)<input name="ip" maxLength={120} /></label>
        </div>
        <button type="submit">Add Row</button>
      </form>}
      {loading && <p role="status">Reading file…</p>}
      {error && <p role="alert">{error}</p>}
      {result && <p role="status">{result} <Link to="/fraud-management?view=cases">Active Cases</Link></p>}
      <button disabled={loading} onClick={clear}>Clear batch</button>
    </section>
    {pending.length > 0 && <section>
      <h2>Review transactions</h2>
      <p>{pending.length} records · {flagged} flagged for review</p>
      <div className="ft-table"><table>
        <thead><tr>{['Transaction ID', 'Customer', 'Merchant', 'USD', 'Risk', 'Decision'].map(key => <th key={key}>{key}</th>)}</tr></thead>
        <tbody>{pending.map(item => <tr key={item.id}>
          <td>{item.id}</td><td>{item.customer}</td><td>{item.merchant}</td><td>{item.amount.toFixed(2)}</td><td>{item.score}</td><td>{item.status}</td>
        </tr>)}</tbody>
      </table></div>
      <button onClick={commit}>Confirm import</button>
    </section>}
    <section>
      <h2>Batch Job History</h2>
      <p className="ft-muted">Completed imports during this visit to Batch Processing.</p>
      {jobs.map((job, i) => <p key={i}>{job.name} · {job.method} · {job.time} · {job.records} records · {job.flagged} flagged</p>)}
      {jobs.length > 0 && <button onClick={() => downloadCsv('batch-history.csv', [
        ['Batch name', 'Method', 'Completed UTC', 'Records', 'Flagged'], ...jobs.map(job => [job.name, job.method, job.time, job.records, job.flagged]),
      ])}>Export CSV</button>}
    </section>
  </>
}
