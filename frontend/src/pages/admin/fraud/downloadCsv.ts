export function encodeCsv(rows: (number | string)[][]) {
  return rows.map(row => row.map(value => {
    const text = String(value)
    const prefix = typeof value === 'string' && /^(?:[\t\r\n]|\s*[=+@-])/.test(text) ? "'" : ''
    return '"' + prefix + text.replace(/"/g, '""') + '"'
  }).join(',')).join('\r\n')
}

export function downloadCsv(filename: string, rows: (number | string)[][]) {
  const blob = new Blob(['\uFEFF', encodeCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
