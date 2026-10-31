import { SpreadsheetReader, type SpreadsheetCell } from './spreadsheet-reader.ts'

export type ImportKind = 'assets' | 'rooms' | 'employees'
export type ImportDraft = {
  rowNumber: number
  values: Record<string, string | number>
  errors: string[]
}
export type ImportResult = {
  total: number
  created: number
  updated: number
  skipped: number
  dryRun: boolean
  errors: { rowNumber: number; code: string; field: string; reason: string }[]
  credentials: { username: string; temporaryPassword: string }[]
}

const COMMON: Record<string, string> = {
  toa: 'building',
  'toa nha': 'building',
  building: 'building',
  tang: 'floor',
  floor: 'floor',
  phong: 'room',
  room: 'room',
  'trang thai': 'status',
  status: 'status',
  'ghi chu': 'notes',
  notes: 'notes',
}
const HEADERS: Record<ImportKind, Record<string, string>> = {
  assets: {
    ...COMMON,
    'ma tai san': 'code',
    code: 'code',
    'ten tai san': 'name',
    name: 'name',
    loai: 'type',
    'loai tai san': 'type',
    type: 'type',
    'tinh trang': 'condition',
    condition: 'condition',
    'ngay dua vao su dung': 'inUseDate',
    'ngay su dung': 'inUseDate',
    inusedate: 'inUseDate',
  },
  rooms: {
    ...COMMON,
    'ma phong': 'code',
    code: 'code',
    'loai phong': 'type',
    type: 'type',
    'suc chua': 'capacity',
    capacity: 'capacity',
    'giuong tang': 'hasBunkBeds',
    hasbunkbeds: 'hasBunkBeds',
    'gia/thang': 'price',
    'gia thang': 'price',
    gia: 'price',
    price: 'price',
    'dien tich': 'area',
    area: 'area',
  },
  employees: {
    'ten dang nhap': 'username',
    username: 'username',
    'ho va ten': 'fullName',
    'ho ten': 'fullName',
    fullname: 'fullName',
    email: 'email',
    'so dien thoai': 'phone',
    sdt: 'phone',
    phone: 'phone',
    'chuc vu': 'position',
    position: 'position',
    'phong ban': 'department',
    department: 'department',
    'ngay vao lam': 'hiredDate',
    hireddate: 'hiredDate',
    'vai tro': 'role',
    role: 'role',
    'toa phu trach': 'buildings',
    buildings: 'buildings',
    'ngay sinh': 'birthDate',
    birthdate: 'birthDate',
    'gioi tinh': 'gender',
    gender: 'gender',
    'dia chi': 'address',
    address: 'address',
    'mat khau': 'password',
    password: 'password',
  },
}
const REQUIRED: Record<ImportKind, string[]> = {
  assets: ['code', 'name', 'type'],
  rooms: ['code', 'building', 'floor', 'capacity'],
  employees: ['username', 'fullName', 'position'],
}

export class FacilityImportParser {
  private readonly kind: ImportKind
  constructor(kind: ImportKind) {
    this.kind = kind
  }
  async parse(file: File): Promise<ImportDraft[]> {
    return this.rows(await new SpreadsheetReader().read(file))
  }
  rows(rows: SpreadsheetCell[][]): ImportDraft[] {
    const mapping = HEADERS[this.kind]
    const header = rows.findIndex(
      (row, i) =>
        i < 30 &&
        REQUIRED[this.kind].every((field) =>
          row.some((cell) => mapping[SpreadsheetReader.normalize(cell)] === field),
        ),
    )
    if (header < 0) throw new Error('imports.errors.header')
    const fields = rows[header].map((cell) => mapping[SpreadsheetReader.normalize(cell)])
    const duplicates = fields.filter((field, i) => field && fields.indexOf(field) !== i)
    if (duplicates.length) throw new Error('imports.errors.duplicateHeader')
    const drafts: ImportDraft[] = [],
      seen = new Set<string>()
    for (let i = header + 1; i < rows.length; i++) {
      if (!rows[i].some((cell) => String(cell ?? '').trim() !== '')) continue
      const values: Record<string, string | number> = {},
        errors: string[] = []
      fields.forEach((field, j) => {
        if (!field) return
        const cell = rows[i][j]
        values[field] =
          cell instanceof Date ? cell.toISOString().slice(0, 10) : String(cell ?? '').trim()
        if (['inUseDate', 'hiredDate', 'birthDate'].includes(field) && values[field]) {
          const value = String(values[field]),
            matched = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value)
          const iso = matched
            ? `${matched[3]}-${matched[2].padStart(2, '0')}-${matched[1].padStart(2, '0')}`
            : value
          const date = new Date(`${iso}T00:00:00Z`)
          if (
            !/^\d{4}-\d{2}-\d{2}$/.test(iso) ||
            !Number.isFinite(date.getTime()) ||
            date.toISOString().slice(0, 10) !== iso
          )
            errors.push(`imports.errors.date:${field}`)
          else values[field] = iso
        }
      })
      REQUIRED[this.kind].forEach((field) => {
        if (!values[field]) errors.push(`imports.errors.required:${field}`)
      })
      const key = String(
        values[this.kind === 'employees' ? 'username' : 'code'] ?? '',
      ).toLowerCase()
      if (seen.has(key)) errors.push('imports.errors.duplicate')
      seen.add(key)
      if (values.area && (!Number.isFinite(Number(values.area)) || Number(values.area) < 0))
        errors.push('imports.errors.number')
      drafts.push({ rowNumber: i + 1, values, errors })
    }
    if (!drafts.length) throw new Error('imports.errors.empty')
    if (drafts.length > 1000) throw new Error('imports.errors.limit')
    return drafts
  }
}
