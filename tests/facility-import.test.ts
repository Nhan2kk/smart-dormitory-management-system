import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SpreadsheetReader } from '../src/common/utils/spreadsheet-reader.ts'
import { FacilityImportParser } from '../src/common/utils/facility-import.ts'

test('CSV supports BOM, semicolons, quoted separators, newlines and escaped quotes', () => {
  const rows = new SpreadsheetReader().csv(
    '\uFEFFMã tài sản;Tên tài sản;Loại\r\nTS001;"Quạt; treo ""A""\nTầng 1";Điện\r\n',
  )
  assert.deepEqual(rows, [
    ['Mã tài sản', 'Tên tài sản', 'Loại'],
    ['TS001', 'Quạt; treo "A"\nTầng 1', 'Điện'],
  ])
})
test('CSV rejects incomplete and invalid quoting', () => {
  assert.throws(() => new SpreadsheetReader().csv('a,b\n"unterminated,b'))
  assert.throws(() => new SpreadsheetReader().csv('a,b\n"closed"garbage,b'))
})

test('CSV detects semicolons after blank and instruction rows', () => {
  const rows = new SpreadsheetReader().csv(
    'Hướng dẫn\r\n\r\nMã tài sản;Tên tài sản;Loại\r\nTS01;Đèn;Điện',
  )
  assert.equal(new FacilityImportParser('assets').rows(rows)[0].values.code, 'TS01')
})
test('asset parser supports accented and unaccented headers and preserves source row numbers', () => {
  const drafts = new FacilityImportParser('assets').rows([
    ['Hướng dẫn'],
    ['Ma tai san *', 'Tên tài sản', 'Loại', 'Ngày đưa vào sử dụng'],
    ['TS001', 'Quạt', 'Điện', '15/08/2026'],
    [],
    ['TS002', 'Đèn', 'Điện', '2026-08-16'],
  ])
  assert.equal(drafts[0].rowNumber, 3)
  assert.equal(drafts[1].rowNumber, 5)
  assert.equal(drafts[0].values.inUseDate, '2026-08-15')
  assert.deepEqual(
    drafts.map((row) => row.errors),
    [[], []],
  )
})
test('invalid calendar dates, duplicate identities and missing values are shown before import', () => {
  const drafts = new FacilityImportParser('assets').rows([
    ['Mã tài sản', 'Tên tài sản', 'Loại', 'Ngày đưa vào sử dụng'],
    ['TS1', 'Quạt', 'Điện', '31/02/2026'],
    ['ts1', '', 'Điện', '2026-08-01'],
  ])
  assert.ok(drafts[0].errors.includes('imports.errors.date:inUseDate'))
  assert.ok(drafts[1].errors.includes('imports.errors.duplicate'))
  assert.ok(drafts[1].errors.includes('imports.errors.required:name'))
})
test('room import requires a capacity and employee import requires a position', () => {
  assert.throws(
    () =>
      new FacilityImportParser('rooms').rows([
        ['Mã phòng', 'Tòa', 'Tầng'],
        ['A101', 'A', 'T1'],
      ]),
    /imports.errors.header/,
  )
  const employee = new FacilityImportParser('employees').rows([
    ['Mã nhân viên', 'Họ và tên', 'Chức vụ', 'Số điện thoại'],
    ['26110001', 'Nguyễn An', 'Bảo vệ', '0901234567'],
    ['', 'Trần Bình', 'Bảo vệ', ''],
    ['', 'Lê Chi', 'Bảo vệ', ''],
  ])
  assert.equal(employee[0].values.phone, '0901234567')
  assert.equal(employee[0].values.employeeCode, '26110001')
  assert.deepEqual(
    employee.map((row) => row.errors),
    [[], [], []],
    'blank codes are new employees, not duplicates',
  )
})
test('import accepts exactly 1000 rows and rejects 1001 and duplicate mapped headers', () => {
  const header = ['Mã tài sản', 'Tên tài sản', 'Loại']
  const rows = Array.from({ length: 1000 }, (_, i) => [`TS${i}`, 'Quạt', 'Điện'])
  assert.equal(new FacilityImportParser('assets').rows([header, ...rows]).length, 1000)
  assert.throws(
    () => new FacilityImportParser('assets').rows([header, ...rows, ['TS1001', 'Đèn', 'Điện']]),
    /imports.errors.limit/,
  )
  assert.throws(
    () =>
      new FacilityImportParser('assets').rows([
        ['Mã tài sản', 'Tên tài sản', 'Loại', 'code'],
        ['TS1', 'Đèn', 'Điện', 'TS2'],
      ]),
    /imports.errors.duplicateHeader/,
  )
})
