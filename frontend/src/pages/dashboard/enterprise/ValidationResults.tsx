import { useState } from 'react'
import { downloadCsv } from '../../admin/fraud/downloadCsv'

type Row = { score: number; actual: number }
type Counts = { tp: number; tn: number; fp: number; fn: number; summary: Record<string, string> }
type Props = { rows: Row[]; regression: boolean; practices: boolean; counts?: Counts }
const fixed = (value: number) => Number.isFinite(value) ? value.toFixed(4) : 'N/A'

function Report({ title, columns, data, file }: {
  title: string; columns: string[]; data: (string | number)[][]; file: string
}) {
  return <section>
    <h2>{title}</h2>
    <div className="er-scroll"><table>
      <thead><tr>{columns.map(name => <th key={name}>{name}</th>)}</tr></thead>
      <tbody>{data.map((row, index) => <tr key={index}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody>
    </table></div>
    <button onClick={() => downloadCsv(file + '.csv', [columns, ...data])}>Export {title.toLowerCase()}</button>
  </section>
}

function regressionResults(rows: Row[]) {
  const mean = rows.reduce((sum, row) => sum + row.actual, 0) / rows.length
  let squared = 0, absolute = 0, total = 0
  for (const { actual, score } of rows) {
    squared += (actual - score) ** 2
    absolute += Math.abs(actual - score)
    total += (actual - mean) ** 2
  }
  const mse = squared / rows.length
  const constant = rows.every(row => row.actual === rows[0].actual)
  return [
    ['MSE', fixed(mse), 'Mean of squared errors'],
    ['RMSE', fixed(Math.sqrt(mse)), 'Square root of MSE'],
    ['MAE', fixed(absolute / rows.length), 'Mean of absolute errors'],
    ['R²', constant ? 'N/A' : fixed(1 - squared / total), '1 − residual sum of squares / total sum of squares'],
  ]
}

function advanced(rows: Row[], { tp, fp, tn, fn }: Counts) {
  const n = rows.length
  const expected = ((tp + fp) * (tp + fn) + (tn + fn) * (tn + fp)) / (n * n)
  const buckets = Array.from({ length: 10 }, () => ({ size: 0, sum: 0, hits: 0 }))
  let loss = 0
  for (const { score, actual } of rows) {
    const bucket = buckets[Math.min(9, Math.floor(score * 10))]
    bucket.size++
    bucket.sum += score
    bucket.hits += actual
    loss -= Math.log(Math.max(1e-15, actual ? score : 1 - score))
  }
  const calibration = buckets.flatMap(({ size, sum, hits }, i) => size ? [[
    i * 10 + '–' + (i + 1) * 10 + '%', size, fixed(sum / size), fixed(hits / size), fixed((sum - hits) / size),
  ]] : [])
  const curve = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1].map(threshold => {
    const included = rows.filter(row => row.score >= threshold)
    const hits = included.reduce((sum, row) => sum + row.actual, 0)
    return [threshold, fixed(hits / included.length), fixed(hits / (tp + fn)), fixed(2 * hits / (included.length + tp + fn))]
  })
  return <>
    <Report title="Advanced metrics" file="advanced" columns={['Metric', 'Value', 'Calculation']} data={[
      ['Log loss', fixed(loss / n), 'Mean negative log likelihood with probability floor 10⁻¹⁵'],
      ['Cohen’s kappa', fixed(((tp + tn) / n - expected) / (1 - expected)), '(Observed agreement − expected) / (1 − expected)'],
    ]} />
    <Report title="Calibration" file="calibration" columns={['Bucket', 'Rows', 'Mean prediction', 'Observed rate', 'Gap']} data={calibration} />
    <Report title="Precision-recall curve" file="precision-recall" columns={['Cutoff', 'Precision', 'Recall', 'F1']} data={curve} />
  </>
}

export function MetricsPanel({ rows, regression, practices, counts }: Props) {
  if (regression || !counts) return <Report title="Regression metrics" file="regression"
    columns={['Metric', 'Value', 'Calculation']} data={regressionResults(rows)} />
  const { tp, tn, fp, fn, summary } = counts
  return <>
    <Report title="Classification metrics" file="classification" columns={['Metric', 'Value', 'Calculation']} data={[
      ['Accuracy', summary.Accuracy, '(TP + TN) / all rows'],
      ['Precision', summary.Precision, 'TP / (TP + FP)'],
      ['Recall', summary.Recall, 'TP / (TP + FN)'],
      ['F2', fixed(5 * tp / (5 * tp + 4 * fn + fp)), '5TP / (5TP + 4FN + FP)'],
      ['F1', summary.F1, '2TP / (2TP + FN + FP)'],
      ['F0.5', fixed(5 * tp / (5 * tp + fn + 4 * fp)), '5TP / (5TP + FN + 4FP)'],
      ['ROC AUC', summary['ROC AUC'], 'Fraction of ordered positive-negative pairs with half credit for ties'],
      ['Brier', summary.Brier, 'Mean squared probability error'],
    ]} />
    <Report title="Confusion matrix" file="confusion-matrix" columns={['Outcome', 'Predicted positive', 'Predicted negative']}
      data={[['Actual positive', tp, fn], ['Actual negative', fp, tn]]} />
    {practices && advanced(rows, counts)}
  </>
}

const checks = [
  'Separate validation and test sets', 'Review stratification', 'Check for data leakage',
  'Evaluate subgroups and products', 'Compare multiple metrics', 'Document methodology',
  'Plan post-deployment monitoring', 'Review cross-validation', 'Record random seeds', 'Review prediction errors',
]

export function PracticeChecklist() {
  const [complete, setComplete] = useState<string[]>([])
  const [evidence, setEvidence] = useState<Record<string, string>>({})
  return <section>
    <h2>Validation process checklist</h2>
    <p>Session only. Record de-identified evidence references. No files are uploaded. Completion does not indicate regulatory approval.</p>
    <p role="status">{complete.length} of {checks.length} reviewed · {Object.values(evidence).filter(value => value.trim()).length} references</p>
    {checks.map(name => <div className="er-row" key={name}>
      <label><input type="checkbox" checked={complete.includes(name)} onChange={e => setComplete(e.target.checked
        ? [...complete, name] : complete.filter(item => item !== name))} /> {name}</label>
      <input aria-label={name + ' evidence'} placeholder="Evidence reference" maxLength={120} value={evidence[name] ?? ''}
        onChange={e => setEvidence({ ...evidence, [name]: e.target.value })} />
    </div>)}
    <button onClick={() => downloadCsv('validation-checklist.csv', [
      ['Review', 'Status', 'Evidence reference'],
      ...checks.map(name => [name, complete.includes(name) ? 'Reviewed' : 'Pending', evidence[name] ?? '']),
    ])}>Export checklist</button>
  </section>
}
