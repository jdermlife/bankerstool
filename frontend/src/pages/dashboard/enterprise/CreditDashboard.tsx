import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Page } from '../../../suiteMenus'
import { downloadCsv } from '../../admin/fraud/downloadCsv'

const snapshot = '2024-01-15'
const period = { report: snapshot, from: '2024-01-01', to: '2024-01-31' }
const portfolio = [
  ['Total Exposure', '$1,250,000,000'],
  ['Expected Loss', '$42,500,000'],
  ['Average PD', '3.2%'],
  ['Average LGD', '38%'],
]
const exposures = [
  { borrower: 'ABC Manufacturing', sector: 'Manufacturing', exposure: 50000000, pd: 4.2, lgd: 40, loss: 840000 },
  { borrower: 'XYZ Retail', sector: 'Retail', exposure: 35000000, pd: 5.5, lgd: 45, loss: 866250 },
  { borrower: 'Global Logistics', sector: 'Transport', exposure: 28000000, pd: 3.8, lgd: 35, loss: 372400 },
]
const headers = ['Borrower', 'Sector', 'Exposure (USD)', 'PD', 'LGD', 'Expected Loss (USD)']
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

function excelUrl(rows: (string | number)[][]) {
  const table = rows.map(row => '<Row>' + row.map(value => {
    const text = String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    return '<Cell><Data ss:Type="' + (typeof value === 'number' ? 'Number' : 'String') + '">' + text + '</Data></Cell>'
  }).join('') + '</Row>').join('')
  const xml = '<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?>' +
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
    '<Worksheet ss:Name="Sample exposures"><Table>' + table + '</Table></Worksheet></Workbook>'
  return 'data:application/xml;charset=utf-8,' + encodeURIComponent(xml)
}

export default function CreditDashboard({ pages }: { pages: Page[] }) {
  const [dates, setDates] = useState(period)
  const [sector, setSector] = useState('')
  const [measure, setMeasure] = useState<'exposure' | 'loss'>('exposure')
  const valid = dates.report && dates.from && dates.to && dates.from <= dates.to
  const included = valid && dates.from <= snapshot && snapshot <= dates.to && snapshot <= dates.report
  const rows = exposures.filter(item => !sector || item.sector === sector)
  const maximum = Math.max(...exposures.map(row => row[measure]))
  const report = [
    ['Sample date', ...headers],
    ...rows.map(row => [snapshot, row.borrower, row.sector, row.exposure, row.pd + '%', row.lgd + '%', row.loss]),
  ]
  const filename = 'sample-credit-exposures-' + snapshot

  return <>
    <section>
      <h2>Enterprise Credit Risk Dashboard</h2>
      <p className="er-note">Sample portfolio dated January 15, 2024. The reporting window must include the snapshot and the report date must be on or after it.</p>
      <div className="er-row">
        {(['report', 'from', 'to'] as const).map(key =>
          <label key={key}>{{ report: 'Report Date', from: 'From', to: 'To' }[key]}
            <input type="date" required value={dates[key]} onChange={event => setDates({ ...dates, [key]: event.target.value })} />
          </label>)}
        <button onClick={() => { setDates(period); setSector('') }}>Reset filters</button>
        {pages.some(page => page.id === 'chat-assistant') && <Link to="/chat-assistant">Risk Assistant</Link>}
      </div>
      {!valid ? <p role="alert">Complete the dates and choose an end date on or after the start date.</p>
        : !included ? <p role="status">No sample snapshot matches these dates.</p>
          : <div className="er-stats">{portfolio.map(([title, value]) =>
            <div key={title}>{title}<strong>{value}</strong></div>)}</div>}
    </section>
    {included && <section>
      <h2>Top Risk Exposures</h2>
      <p>These three sample borrowers are a subset of the portfolio. Filters below apply to the chart, table and data downloads.</p>
      <div className="er-row">
        <label>Sector<select value={sector} onChange={event => setSector(event.target.value)}>
          <option value="">All sectors</option>
          {exposures.map(item => <option key={item.sector}>{item.sector}</option>)}
        </select></label>
        <label>Chart measure<select value={measure} onChange={event => setMeasure(event.target.value === 'loss' ? 'loss' : 'exposure')}>
          <option value="exposure">Exposure</option><option value="loss">Expected loss</option>
        </select></label>
      </div>
      <figure style={{ margin: '16px 0' }}>
        <figcaption>{measure === 'loss' ? 'Expected loss' : 'Exposure'} by sector (USD)</figcaption>
        {rows.map(item => <div className="er-row" key={item.sector}>
          <span style={{ minWidth: 122 }}>{item.sector}</span>
          <progress aria-label={item.sector} max={maximum} value={item[measure]} style={{ flex: '1 1 120px', accentColor: '#174d86' }} />
          <b>{usd.format(item[measure])}</b>
        </div>)}
      </figure>
      <div className="er-scroll">
        <table aria-label="Top risk exposures">
          <thead><tr>{headers.map(title => <th scope="col" key={title}>{title}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row.borrower}>
            <th scope="row">{row.borrower}</th><td>{row.sector}</td><td>{usd.format(row.exposure)}</td>
            <td>{row.pd}%</td><td>{row.lgd}%</td><td>{usd.format(row.loss)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="er-note">PD = probability of default. LGD = loss given default.</p>
      <div className="er-row">
        <button onClick={() => window.print()}>Print / Save PDF</button>
        <button onClick={() => downloadCsv(filename + '.csv', report)}>Download CSV</button>
        <a download={filename + '.xml'} href={excelUrl(report)}>Download Excel XML</a>
      </div>
    </section>}
  </>
}
