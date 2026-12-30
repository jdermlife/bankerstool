import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { Case } from '../fraudCases'
import { useFraudDraft } from './useFraudDraft'
import { downloadCsv } from './downloadCsv'

type Props = { page: string; cases: Case[]; userId: string }
type Entry = { name: string; type: string; score: number }
type Directory = {
  name: string
  category: string
  status: string
  description: string
  updated: number
  entries: Entry[]
  threshold: number
}
type State = { lists: Directory[]; history: string[] }
const watchTypes = ['Sanctions Lists', 'Politically Exposed Persons', 'Adverse Media', 'Internal Blacklist', 'Fraud Ring Members']
const merchantTypes = ['Premium Partners', 'Verified Merchants', 'Low-Risk Categories', 'Internal Trusted', 'Regulatory Approved', 'Trial']
const categories = ['Groceries & Dining', 'Utilities & Services', 'Government Services', 'Electronics', 'Travel & Hospitality', 'Jewelry & Luxury', 'Other']
const entities = ['Customer', 'Merchant', 'IP Address']
const normalize = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ')
const limit = 1000

function samples(merchants: boolean): State {
  const categories = merchants ? merchantTypes : watchTypes
  const names = merchants
    ? ['Premium Partner Network', 'Verified Merchant Program', 'Low-Risk Merchant Categories', 'Internal Trusted Partners', 'Regulatory Approved Entities', 'Emerging Merchant Program']
    : ['Sanctions screening', 'PEP review', 'Adverse Media Watchlist', 'Internal Fraud Blacklist', 'Fraud Ring Network Members', 'High-Risk Merchant Watchlist']
  return {
    history: [],
    lists: names.map((name, i) => ({
      name, category: categories[i] ?? 'Internal Blacklist', updated: 0,
      threshold: merchants ? 15 : 100, status: i === 2 ? 'Pending Review' : 'Active',
      description: 'Example list for training with fictional data.',
      entries: i !== 0 ? [] : merchants
        ? [{ name: 'Luxury Watch Store', type: 'Jewelry & Luxury', score: 8 }, { name: 'Shangri-La EDSA', type: 'Travel & Hospitality', score: 9 }]
        : [{ name: 'USER-78901', type: 'Customer', score: 92 }],
    })),
  }
}

// Approximate names by adjacent letter-pair overlap. IDs and IPs always require an exact match.
function matches(name: string, value: string, threshold: number) {
  const a = normalize(name)
  const b = normalize(value)
  if (a === b) return true
  if (threshold === 100 || Math.min(a.length, b.length) < 4) return false
  const pairs = new Map<string, number>()
  for (let i = 1; i < a.length; i++) {
    const key = a.slice(i - 1, i + 1)
    pairs.set(key, (pairs.get(key) ?? 0) + 1)
  }
  let hits = 0
  for (let i = 1; i < b.length; i++) {
    const key = b.slice(i - 1, i + 1)
    if (pairs.get(key)) {
      pairs.set(key, pairs.get(key)! - 1)
      hits++
    }
  }
  return hits * 200 >= threshold * (a.length + b.length - 2)
}

function parseEntries(text: string, validTypes: string[]): Entry[] {
  const csv = text.trim().split(/\r?\n/)
  const data: unknown = text.trim().startsWith('[') ? JSON.parse(text) : csv.slice(1).map(row => {
    const parts = row.match(/(?:^|,)(?:"(?:[^"]|"")*"|[^",]*)/g)
    if (!['name,type,score', '"name","type","score"'].includes(csv[0]) || parts?.length !== 3 || parts.join('') !== row) throw Error()
    const [name, type, score] = parts.map(s => s.replace(/^,/, '').replace(/^"|"$/g, '').replace(/""/g, '"'))
    if (!score.trim()) throw Error()
    return { name, type, score: Number(score) }
  })
  if (!Array.isArray(data) || !data.length || data.length > limit) throw Error()
  return data.map(({ name, type, score }) => {
    if (typeof name !== 'string' || !name.trim() || name.length > 100 || /[\r\n]/.test(name) ||
        !validTypes.includes(type) || !Number.isInteger(score) || score < 0 || score > 100) throw Error()
    return { name: name.trim(), type, score }
  })
}

export default function ListTools(props: Props) {
  return <DirectoryView key={props.userId + props.page} {...props} />
}

function DirectoryView({ page, cases, userId }: Props) {
  const merchants = page === 'merchant-whitelists'
  const kind = merchants ? 'Whitelist' : 'Watchlist'
  const types = merchants ? merchantTypes : watchTypes
  const statuses = merchants ? ['Active', 'Pending Review', 'Suspended', 'Expired'] : ['Active', 'Pending Review', 'Inactive']
  const entryTypes = merchants ? categories : entities
  const [data, save] = useFraudDraft<State>(userId, page, samples(merchants))
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('Name')
  const [selected, setSelected] = useState('')
  const [editList, setEditList] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [remove, setRemove] = useState<number | 'list' | null>(null)
  const [message, setMessage] = useState('')
  const [days, setDays] = useState(30)
  const [filter, setFilter] = useState('')
  const [offset, setOffset] = useState(0)
  const list = data.lists.find(item => item.name === selected)
  const filtered = data.lists.filter(item => (!category || item.category === category) &&
    (!status || item.status === status) && normalize(item.name + ' ' + item.description).includes(normalize(search)))
    .sort((a, b) => sort === 'Most entries' ? b.entries.length - a.entries.length :
      sort === 'Recently updated' ? b.updated - a.updated : a.name.localeCompare(b.name))
  const count = data.lists.reduce((n, item) => n + item.entries.length, 0)
  const active = data.lists.filter(item => item.status === 'Active')
  const recent = cases.filter(c => c.time >= Date.now() - days * 86400000)
  const hits = !list || list.status !== 'Active' ? [] : recent.filter(c => list.entries.some(entry => {
    if (merchants) return normalize(c.merchant) === normalize(entry.name)
    if (entry.type === 'Merchant') return matches(entry.name, c.merchant, list.threshold)
    return normalize(entry.name) === normalize(entry.type === 'Customer' ? c.customer : c.ip ?? '')
  }))
  const countries = new Map<string, number>()
  for (const c of hits) {
    const country = c.country || 'Unknown'
    countries.set(country, (countries.get(country) ?? 0) + 1)
  }

  function open(name: string) {
    setSelected(name)
    setMessage('')
    setEditList(false)
    setEditing(null)
    setRemove(null)
    setFilter('')
    setOffset(0)
  }

  function commit(next: Directory | null, action: string) {
    const lists = data.lists.filter(item => item !== list)
    if (next) lists.push({ ...next, updated: Date.now() })
    const record = new Date().toISOString() + ' · ' + action + ' · ' + (next?.name ?? selected)
    save({ lists, history: [record, ...data.history].slice(0, 100) })
    open(next?.name ?? '')
    setMessage(action)
  }

  function submitList(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const name = String(form.get('name')).trim()
    if (!name || data.lists.some(item => item !== list && normalize(item.name) === normalize(name))) {
      setMessage('Enter a unique list name.')
      return
    }
    commit({
      name, category: String(form.get('category')), status: String(form.get('status')),
      description: String(form.get('description')).trim(), threshold: Number(form.get('threshold')),
      entries: list?.entries ?? [], updated: 0,
    }, list ? 'List updated' : 'List created')
  }

  function add(items: Entry[], index = -1) {
    if (!list) return
    const entries = list.entries.filter((_, i) => i !== index).concat(items)
    if (count + entries.length - list.entries.length > limit) return setMessage('This demo supports up to 1,000 entries across lists.')
    const unique = new Set(entries.map(item => (merchants ? '' : item.type + ':') + normalize(item.name)))
    if (unique.size !== entries.length) return setMessage('Duplicate entry. No changes saved.')
    commit({ ...list, entries }, index >= 0 ? 'Entry updated' : items.length === 1 ? 'Entry added' : 'Added ' + items.length + ' entries')
  }

  function submitEntry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const name = String(form.get('name')).trim()
    if (!name) return setMessage('Enter a name.')
    add([{ name, type: String(form.get('type')), score: Number(form.get('score')) }], editing ?? -1)
  }

  const entry = list?.entries[editing ?? -1]
  const rows = list?.entries.map((item, index) => ({ ...item, index }))
    .filter(item => normalize(item.name + ' ' + item.type).includes(normalize(filter))) ?? []
  const headers = ['name', 'type', 'score']
  return <>
    <p className="ft-muted">Training lists use fictional data. Matching is for analyst review only. It never changes transaction approvals or connects to a live screening feed.</p>
    {message && <p role="status">{message}</p>}
    {editList ? <section>
      <h2>{list ? 'Edit' : 'Create'} {kind}</h2>
      <form onSubmit={submitList}>
        <label>List name<input name="name" required maxLength={80} defaultValue={list?.name} /></label>
        <label>Description<input name="description" maxLength={300} defaultValue={list?.description} /></label>
        <div className="ft-grid">
          <label>List type<select name="category" defaultValue={list?.category}>{types.map(t => <option key={t}>{t}</option>)}</select></label>
          <label>List status<select name="status" defaultValue={list?.status ?? 'Pending Review'}>{statuses.map(t => <option key={t}>{t}</option>)}</select></label>
          {merchants ? <label>Review merchants at risk score<select name="threshold" defaultValue={list?.threshold ?? 15}>
            {[5, 15, 25].map(n => <option key={n} value={n}>{n} or higher</option>)}</select></label> :
            <label>Merchant name matching<select name="threshold" defaultValue={list?.threshold ?? 100}>
              <option value="100">Exact match</option><option value="85">85% similarity</option><option value="70">70% similarity</option>
            </select></label>}
        </div>
        <button>Save list</button> <button type="button" onClick={() => open(selected)}>Cancel</button>
      </form>
    </section> : !list ? <>
      <section>
        <div className="ft-row"><h2>{kind} Management</h2><button onClick={() => { open(''); setEditList(true) }}>Create {kind}</button></div>
        <div className="ft-stats"><div>Active lists <strong>{active.length}</strong></div><div>Total entries <strong>{count}</strong></div>
          <div>Pending review <strong>{data.lists.filter(item => item.status === 'Pending Review').length}</strong></div></div>
        <div className="ft-grid">
          <label>Search lists<input type="search" value={search} onChange={e => setSearch(e.target.value)} /></label>
          <label>Type<select value={category} onChange={e => setCategory(e.target.value)}><option value="">All types</option>{types.map(t => <option key={t}>{t}</option>)}</select></label>
          <label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map(t => <option key={t}>{t}</option>)}</select></label>
          <label>Sort by<select value={sort} onChange={e => setSort(e.target.value)}><option>Name</option><option>Most entries</option><option>Recently updated</option></select></label>
        </div>
      </section>
      <div className="ft-grid">
        {!filtered.length && <p>No matching lists.</p>}
        {filtered.map(item => <section key={item.name}>
          <h2>{item.name}</h2><b>{item.status} · {item.category}</b><p>{item.description}</p>
          <p>{item.entries.length} entries {item.updated > 0 && '· Updated ' + new Date(item.updated).toLocaleDateString()}</p>
          <button aria-label={'Open ' + item.name} onClick={() => open(item.name)}>{merchants ? 'View merchants' : 'View entries'}</button>
        </section>)}
      </div>
    </> : <>
      <section>
        <div className="ft-row"><button onClick={() => open('')}>All lists</button><h2>{list.name}</h2>
          <button onClick={() => { setEditList(true); setRemove(null); setEditing(null) }}>Edit list</button>
          <button onClick={() => setRemove('list')}>Delete list</button></div>
        <p>{list.status} · {list.category} · {list.entries.length} entries</p>
        {remove !== null && <div role="alert">Delete {remove === 'list' ? list.name + ' and all entries' : list.entries[remove]?.name}?
          <button onClick={() => remove === 'list' ? commit(null, 'List deleted') :
            commit({ ...list, entries: list.entries.filter((_, i) => i !== remove) }, 'Entry deleted')}>Confirm deletion</button>
          <button onClick={() => setRemove(null)}>Cancel</button></div>}
        <div className="ft-row">
          <label>Search entries<input type="search" value={filter} onChange={e => { setFilter(e.target.value); setOffset(0) }} /></label>
          <button onClick={() => { setEditing(-1); setRemove(null) }}>{merchants ? 'Add merchant' : 'Add entry'}</button>
          <button onClick={() => downloadCsv(page + '.csv', [headers, ...rows.map(r => [r.name, r.type, r.score])])}>Export CSV</button>
        </div>
        {editing !== null && <form className="ft-row" key={editing} onSubmit={submitEntry}>
          <label>{merchants ? 'Merchant name' : 'Entity name or ID'}<input name="name" required maxLength={100} defaultValue={entry?.name} /></label>
          <label>{merchants ? 'Category' : 'Entity type'}<select name="type" defaultValue={entry?.type}>{entryTypes.map(t => <option key={t}>{t}</option>)}</select></label>
          <label>Risk score<input name="score" type="number" required min={0} max={100} defaultValue={entry?.score} /></label>
          <button>Save entry</button><button type="button" onClick={() => setEditing(null)}>Cancel</button>
        </form>}
        <div className="ft-table"><table>
          <thead><tr><th>Name</th><th>Type</th><th>Risk</th><th>Actions</th></tr></thead>
          <tbody>{rows.slice(offset, offset + 10).map(row => <tr key={row.index}>
            <td>{row.name}</td><td>{row.type}</td><td>{row.score}{merchants && row.score >= list.threshold && ' · Review'}</td>
            <td><button onClick={() => { setEditing(row.index); setRemove(null) }}>Edit</button>
              <button onClick={() => { setRemove(row.index); setEditing(null) }}>Remove</button></td>
          </tr>)}</tbody>
        </table></div>
        {!rows.length && <p>No matching entries.</p>}
        {rows.length > 10 && <div className="ft-row"><button disabled={!offset} onClick={() => setOffset(offset - 10)}>Previous</button>
          {offset + 1}–{Math.min(offset + 10, rows.length)} of {rows.length}
          <button disabled={offset + 10 >= rows.length} onClick={() => setOffset(offset + 10)}>Next</button></div>}
        <details><summary>Bulk import CSV or JSON</summary>
          <p>Load or paste a CSV with columns name,type,score or a JSON array of objects with those keys. Types: {entryTypes.join(', ')}. Use whole scores from 0 to 100.</p>
          <button onClick={() => downloadCsv('list-template.csv', [headers, ['Example', entryTypes[0], 10]])}>Download template</button>
          <form onSubmit={e => {
            e.preventDefault()
            const text = String(new FormData(e.currentTarget).get('rows'))
            try { add(parseEntries(text, entryTypes)) }
            catch { setMessage('Invalid import. Check all names, types, and scores. No changes saved.') }
          }}>
            <label>Choose CSV or JSON<input type="file" accept=".csv,.json" onChange={async e => {
              const input = e.currentTarget
              const file = input.files?.[0]
              const preview = input.form?.querySelector('textarea')
              if (!file || !preview) return
              preview.value = ''
              if (file.size > 150000 || !/\.(csv|json)$/i.test(file.name)) {
                setMessage('Choose a CSV or JSON file of at most 150 KB.')
                return
              }
              try {
                const text = await file.text()
                if (input.files?.[0] === file) {
                  preview.value = text
                  setMessage('Review the imported rows before saving.')
                }
              } catch { setMessage('Unable to read this file.') }
            }} /></label>
            <label>Import data<textarea name="rows" required maxLength={150000} /></label><button>Import entries</button>
          </form>
        </details>
      </section>
      <section>
        <h2>{merchants ? 'Whitelist performance' : 'Match analytics'}</h2>
        <label>Review period<select value={days} onChange={e => setDays(Number(e.target.value))}>
          {[7, 30, 90].map(n => <option key={n} value={n}>Last {n} days</option>)}</select></label>
        {list.status !== 'Active' ? <p>Only active lists are screened.</p> : <>
          <p>{hits.length} matches · {hits.filter(c => c.score >= 70).length} high risk · {hits.filter(c => c.status === 'False positive').length} false positives</p>
          <p>{Array.from(countries, ([country, n]) => country + ' (' + n + ')').join(' · ')}</p>
          {hits.map(c => <div key={c.id} className="ft-row">{c.merchant} · {c.status} · Risk {c.score}
            <Link to={'/fraud-management?view=cases&id=' + encodeURIComponent(c.id)}>Review {c.id}</Link></div>)}
        </>}
      </section>
    </>}
    <section>
      <div className="ft-row"><h2>Draft change history</h2>
        <button disabled={!data.history.length} onClick={() => downloadCsv(page + '-history.csv', [['Change'], ...data.history.map(event => [event])])}>Export history</button></div>
      <p className="ft-muted">Last 100 edits to your demo lists.</p>
      {data.history.map((event, i) => <div key={i}>{event}</div>)}
    </section>
  </>
}
