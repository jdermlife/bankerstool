/** Parse bounded local tables without evaluating cell content or formulas. */
export function parseDelimited(text: string): string[][] {
  if (text.length > 2097152 || new TextEncoder().encode(text).length > 2097152) {
    throw new Error('Choose a file up to 2 MiB.')
  }
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const header = source.split('\n', 1)[0].replace(/"(?:[^"]|"")*"/g, '')
  const separator = header.match(/[,;\t]/)?.[0] ?? ','
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  let closed = false
  for (let i = 0; i <= source.length; i++) {
    const char = source[i]
    if (quoted) {
      if (char === undefined) throw new Error('Unclosed quoted field.')
      if (char !== '"') cell += char
      else if (source[i + 1] === '"') { cell += '"'; i++ }
      else { quoted = false; closed = true }
    } else if (char === separator || char === '\n' || char === undefined) {
      if (char === undefined && !row.length && !cell && !closed) break
      row.push(cell)
      if (row.length > 128) throw new Error('Use at most 128 columns.')
      cell = ''
      closed = false
      if (char !== separator) {
        if (row.length > 1 || row[0].trim()) rows.push(row)
        row = []
        if (rows.length > 10001) throw new Error('Use at most 10,000 data rows.')
      }
    } else if (closed || (char === '"' && cell)) {
      throw new Error('Invalid quoting in the table.')
    } else if (char === '"') quoted = true
    else cell += char
  }
  return rows
}
