import { readSheet } from 'read-excel-file/browser'
import type { TFunction } from 'i18next'
import type { Gender, StudentCreatePayload, StudentImportDraft } from '../../../common/types'

type Field = keyof StudentCreatePayload
type Cell = string | number | boolean | Date | null | undefined

/** BE nhận tối đa chừng này dòng mỗi lần nhập. */
export const STUDENT_IMPORT_LIMIT = 1000

/** Lỗi đọc file (sai định dạng, thiếu cột...) — `message` là khóa i18n. */
export class StudentImportFileError extends Error {}

/**
 * Tiêu đề cột (đã bỏ dấu, chữ thường, bỏ "*" và phần trong ngoặc) → trường dữ liệu.
 * Khớp với file mẫu do BE tạo (`StudentImportColumn`) và chấp nhận vài cách gọi phổ biến.
 */
const HEADER_FIELDS: Record<string, Field> = {
  'ma sinh vien': 'studentCode',
  'ma sv': 'studentCode',
  mssv: 'studentCode',
  'ho va ten': 'fullName',
  'ho ten': 'fullName',
  'gioi tinh': 'gender',
  'ngay sinh': 'dateOfBirth',
  cccd: 'cccd',
  'so cccd': 'cccd',
  'can cuoc cong dan': 'cccd',
  email: 'email',
  'so dien thoai': 'phone',
  'dien thoai': 'phone',
  sdt: 'phone',
  'dia chi thuong tru': 'address',
  'dia chi': 'address',
  khoa: 'faculty',
  nganh: 'major',
  lop: 'className',
  'khoa hoc': 'course',
  'ghi chu': 'notes',
}

const GENDERS: Record<string, Gender> = {
  nam: 'male',
  male: 'male',
  m: 'male',
  nu: 'female',
  female: 'female',
  f: 'female',
  khac: 'other',
  other: 'other',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CODE = /^[A-Za-z0-9]+$/
const CCCD = /^(\d{9}|\d{12})$/
const PHONE = /^0\d{9,10}$/

/** Quy tắc hồ sơ sinh viên giống BE (`StudentCreateRequest`); dùng cho cả form thêm và file nhập. */
export class StudentPayloadValidator {
  private readonly t: TFunction

  constructor(t: TFunction) {
    this.t = t
  }

  /** Danh sách lỗi (đã dịch); rỗng nghĩa là hợp lệ. */
  validate(student: StudentCreatePayload, options: { genderProvided?: boolean } = {}): string[] {
    const issues: string[] = []
    const issue = (key: string) => issues.push(this.t(`students.importDialog.issues.${key}`))
    if (!student.studentCode) issue('codeRequired')
    else if (!CODE.test(student.studentCode) || student.studentCode.length > 30) issue('codeFormat')
    if (!student.fullName) issue('nameRequired')
    else if (student.fullName.length > 150) issue('nameLength')
    if (!student.gender && !options.genderProvided) issue('genderRequired')
    if (student.dateOfBirth && student.dateOfBirth >= todayIso()) issue('dateFuture')
    if (student.cccd && !CCCD.test(student.cccd)) issue('cccdInvalid')
    if (student.email && !EMAIL.test(student.email)) issue('emailInvalid')
    if (student.phone && !PHONE.test(student.phone)) issue('phoneInvalid')
    return issues
  }
}

/**
 * Đọc file Excel danh sách sinh viên ngay trên trình duyệt: tìm hàng tiêu đề, ánh xạ cột theo
 * tên, chuẩn hóa giá trị (giới tính, ngày, số giữ số 0 đầu) và kiểm tra trước các quy tắc BE.
 */
export class StudentImportParser {
  private readonly t: TFunction
  private readonly validator: StudentPayloadValidator

  constructor(t: TFunction) {
    this.t = t
    this.validator = new StudentPayloadValidator(t)
  }

  async parse(file: File): Promise<StudentImportDraft[]> {
    if (file.size > 10 * 1024 * 1024) {
      throw new StudentImportFileError('imports.errors.tooLarge')
    }
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      throw new StudentImportFileError('students.importDialog.errors.fileType')
    }
    let rows: Cell[][]
    try {
      rows = (await readSheet(file)) as unknown as Cell[][]
    } catch {
      throw new StudentImportFileError('students.importDialog.errors.unreadable')
    }
    const headerIndex = rows.findIndex((row, index) => index < 30 && this.isHeaderRow(row))
    if (headerIndex < 0) throw new StudentImportFileError('students.importDialog.errors.noHeader')

    const columns = rows[headerIndex].map((cell) => HEADER_FIELDS[normalizeHeader(cell)] ?? null)
    const drafts = rows
      .map((row, index) => ({ row, rowNumber: index + 1 }))
      .slice(headerIndex + 1)
      .filter(({ row }) => row.some((cell) => text(cell) !== ''))
      .map(({ row, rowNumber }) => this.toDraft(row, columns, rowNumber))

    if (drafts.length === 0) throw new StudentImportFileError('students.importDialog.errors.empty')
    if (drafts.length > STUDENT_IMPORT_LIMIT) {
      throw new StudentImportFileError('students.importDialog.errors.tooMany')
    }
    this.markDuplicates(drafts)
    return drafts
  }

  private isHeaderRow(row: Cell[]) {
    const fields = new Set(row.map((cell) => HEADER_FIELDS[normalizeHeader(cell)]))
    return fields.has('studentCode') && fields.has('fullName')
  }

  private toDraft(row: Cell[], columns: (Field | null)[], rowNumber: number): StudentImportDraft {
    const raw: Partial<Record<Field, Cell>> = {}
    columns.forEach((field, index) => {
      if (field && raw[field] === undefined) raw[field] = row[index]
    })
    const issues: string[] = []
    const genderText = removeDiacritics(text(raw.gender)).toLowerCase()
    const gender = GENDERS[genderText] ?? ''
    const dateOfBirth = toIsoDate(raw.dateOfBirth)

    const student: StudentCreatePayload = {
      studentCode: text(raw.studentCode).toUpperCase(),
      fullName: text(raw.fullName).replace(/\s+/g, ' '),
      gender,
      dateOfBirth,
      cccd: optional(cccd(raw.cccd)),
      email: optional(text(raw.email).toLowerCase()),
      phone: optional(phone(raw.phone)),
      address: optional(text(raw.address)),
      faculty: optional(text(raw.faculty)),
      major: optional(text(raw.major)),
      className: optional(text(raw.className)),
      course: optional(text(raw.course)),
      notes: optional(text(raw.notes)),
    }

    // Lỗi riêng của việc đọc file (chữ không đổi được sang giới tính/ngày), rồi tới quy tắc chung.
    if (genderText && !gender) issues.push(this.t('students.importDialog.issues.genderInvalid'))
    if (text(raw.dateOfBirth) && !dateOfBirth) {
      issues.push(this.t('students.importDialog.issues.dateInvalid'))
    }
    issues.push(...this.validator.validate(student, { genderProvided: Boolean(genderText) }))
    return { rowNumber, student, issues }
  }

  /** Mã sinh viên / CCCD lặp trong cùng file: giữ dòng đầu, đánh lỗi các dòng sau. */
  private markDuplicates(drafts: StudentImportDraft[]) {
    const codes = new Set<string>()
    const cccds = new Set<string>()
    for (const draft of drafts) {
      const { studentCode, cccd } = draft.student
      if (studentCode) {
        if (codes.has(studentCode)) {
          draft.issues.push(this.t('students.importDialog.issues.codeDuplicate'))
        }
        codes.add(studentCode)
      }
      if (cccd) {
        if (cccds.has(cccd)) draft.issues.push(this.t('students.importDialog.issues.cccdDuplicate'))
        cccds.add(cccd)
      }
    }
  }
}

function removeDiacritics(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
}

function normalizeHeader(cell: Cell) {
  return removeDiacritics(text(cell))
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function text(cell: Cell): string {
  if (cell === null || cell === undefined) return ''
  if (cell instanceof Date) return cell.toISOString()
  return String(cell).trim()
}

function optional(value: string) {
  return value === '' ? null : value
}

/** Ô số (Excel bỏ số 0 đầu) hoặc chữ có khoảng trắng/dấu chấm → chuỗi chữ số. */
function digits(cell: Cell) {
  return text(cell).replace(/[\s.-]/g, '')
}

/** CCCD 12 số bắt đầu bằng 0 bị Excel đổi thành số (còn 11 số) thì thêm lại số 0. */
function cccd(cell: Cell) {
  const value = digits(cell)
  return typeof cell === 'number' && value.length === 11 ? `0${value}` : value
}

/** Số điện thoại bị Excel đổi thành số (mất số 0 đầu) thì thêm lại. */
function phone(cell: Cell) {
  const value = digits(cell).replace(/^\+84/, '0')
  return typeof cell === 'number' && value.length === 9 ? `0${value}` : value
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function todayIso() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Ngày từ ô kiểu Date (đọc theo UTC) hoặc chữ dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd → yyyy-mm-dd. */
function toIsoDate(cell: Cell): string | null {
  if (cell instanceof Date) {
    if (Number.isNaN(cell.getTime())) return null
    return `${cell.getUTCFullYear()}-${pad(cell.getUTCMonth() + 1)}-${pad(cell.getUTCDate())}`
  }
  const value = text(cell)
  if (!value) return null
  const dayFirst = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(value)
  const yearFirst = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value)
  const [year, month, day] = dayFirst
    ? [Number(dayFirst[3]), Number(dayFirst[2]), Number(dayFirst[1])]
    : yearFirst
      ? [Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3])]
      : [0, 0, 0]
  const date = new Date(Date.UTC(year, month - 1, day))
  if (!year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${year}-${pad(month)}-${pad(day)}`
}
