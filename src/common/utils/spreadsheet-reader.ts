import { readSheet } from 'read-excel-file/browser'

export type SpreadsheetCell = string | number | boolean | Date | null | undefined

export class SpreadsheetReader {
  static normalize(value: unknown): string {
    return String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .replace(/\([^)]*\)|\*/g, '')
      .trim()
      .replace(/\s+/g, ' ')
  }

  async read(file: File): Promise<SpreadsheetCell[][]> {
    if (file.size > 10 * 1024 * 1024) throw new Error('imports.errors.tooLarge')
    if (/\.xlsx$/i.test(file.name)) return (await readSheet(file)) as SpreadsheetCell[][]
    if (/\.csv$/i.test(file.name)) return this.csv(await file.text())
    throw new Error('imports.errors.fileType')
  }

  csv(source: string): string[][] {
    const input = source.replace(/^\uFEFF/, '')
    let quoted = false,
      commas = 0,
      semicolons = 0,
      records = 0
    for (let i = 0; i < input.length; i++) {
      if (input[i] === '"') quoted = !quoted
      if (!quoted && input[i] === ',') commas++
      if (!quoted && input[i] === ';') semicolons++
      if (!quoted && (input[i] === '\n' || input[i] === '\r')) {
        if (commas || semicolons || ++records >= 30) break
      }
    }
    const delimiter = semicolons > commas ? ';' : ','
    const rows: string[][] = [],
      row: string[] = []
    let cell = '',
      inQuotes = false,
      closedQuote = false
    const addRow = () => {
      row.push(cell)
      rows.push([...row])
      row.length = 0
      cell = ''
      closedQuote = false
    }
    for (let i = 0; i < input.length; i++) {
      const char = input[i]
      if (inQuotes) {
        if (char === '"' && input[i + 1] === '"') {
          cell += '"'
          i++
        } else if (char === '"') {
          inQuotes = false
          closedQuote = true
        } else cell += char
      } else if (char === delimiter) {
        row.push(cell)
        cell = ''
        closedQuote = false
      } else if (char === '\n' || char === '\r') {
        if (char === '\r' && input[i + 1] === '\n') i++
        addRow()
      } else if (char === '"' && cell === '' && !closedQuote) inQuotes = true
      else if ((closedQuote && char.trim() !== '') || char === '"')
        throw new Error('imports.errors.invalidCsv')
      else cell += char
    }
    if (inQuotes) throw new Error('imports.errors.invalidCsv')
    if (cell !== '' || row.length) addRow()
    return rows
  }
}
