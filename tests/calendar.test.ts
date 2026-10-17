import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  calendarDays,
  clampDateTime,
  dayAllowed,
  displayDay,
  inclusiveDays,
  orderRange,
  parseDay,
  pickRange,
  shiftDay,
  shiftMonth,
} from '../src/common/components/DateTimePicker/calendar-utils.ts'

test('ngày hợp lệ, năm nhuận và định dạng hiển thị', () => {
  assert.ok(parseDay('2024-02-29'))
  for (const invalid of ['', '2025-02-29', '2026-13-01', '17/10/2026'])
    assert.equal(parseDay(invalid), null)
  assert.equal(displayDay('2026-10-17'), '17/10/2026')
  assert.equal(displayDay('bad'), '')
})
test('khoảng tính cả hai đầu, đảo chiều, qua năm và ngày không hợp lệ', () => {
  assert.equal(inclusiveDays('2026-10-14', '2026-10-17'), 4)
  assert.equal(inclusiveDays('2026-10-17', '2026-10-14'), 4)
  assert.equal(inclusiveDays('2026-10-17', '2026-10-17'), 1)
  assert.equal(inclusiveDays('2024-02-28', '2024-03-01'), 3)
  assert.equal(inclusiveDays('2026-12-31', '2027-01-01'), 2)
  assert.equal(inclusiveDays('', 'bad'), 0)
})
test('chọn hai lần cùng ngày, ngược chiều và lần ba bắt đầu lại', () => {
  const first = pickRange({ from: '', to: '' }, '2026-10-17')
  assert.deepEqual(first, { from: '2026-10-17', to: '' })
  assert.deepEqual(pickRange(first, '2026-10-17'), { from: '2026-10-17', to: '2026-10-17' })
  const reverse = pickRange(first, '2026-10-14')
  assert.deepEqual(reverse, { from: '2026-10-14', to: '2026-10-17' })
  assert.deepEqual(pickRange(reverse, '2026-10-20'), { from: '2026-10-20', to: '' })
  assert.deepEqual(orderRange('', '2026-10-17'), { from: '', to: '2026-10-17' })
})
test('lưới thứ Hai, chuyển tháng cuối tháng và giới hạn ngày', () => {
  const cells = calendarDays('2026-10')
  assert.equal(cells.length, 42)
  assert.equal(parseDay(cells[0])!.getUTCDay(), 1)
  assert.equal(shiftMonth('2024-01-31', 1), '2024-02-29')
  assert.equal(shiftMonth('2024-02-29', 12), '2025-02-28')
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01')
  assert.equal(dayAllowed('2026-10-17', '2026-10-17', '2026-10-17'), true)
  assert.equal(dayAllowed('2026-10-16', '2026-10-17'), false)
  assert.equal(dayAllowed('2026-10-18', undefined, '2026-10-17'), false)
})
test('ngày giờ local giữ min/max và bước tròn giờ', () => {
  assert.equal(clampDateTime('2026-10-17T12:30'), '2026-10-17T12:30')
  assert.equal(clampDateTime('2026-10-17T12:30', undefined, undefined, 3600), '2026-10-17T12:00')
  assert.equal(clampDateTime('2026-10-17T00:00', '2026-10-17T08:00'), '2026-10-17T08:00')
  assert.equal(clampDateTime('2026-10-17T23:00', undefined, '2026-10-17T20:00'), '2026-10-17T20:00')
  assert.equal(clampDateTime('2026-10-17T24:00'), '')
})
