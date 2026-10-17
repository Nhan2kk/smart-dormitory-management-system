// Kiểm thử hàm tính số ngày còn lại theo ngày lịch giờ Việt Nam (chạy: npm test).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { daysUntil } from '../src/common/utils/date.ts'

test('hạn trong tương lai trả về số ngày còn lại', () => {
  assert.equal(daysUntil('2026-10-20T00:00:00+07:00', '2026-10-17T09:00:00+07:00'), 3)
})

test('hạn đã qua trả về số âm (quá hạn)', () => {
  // Trường hợp thấy trên bản deploy: hết hạn 10/03/2026, hôm nay 17/10/2026 -> quá hạn 221 ngày.
  assert.equal(daysUntil('2026-03-10', '2026-10-17T09:00:00+07:00'), -221)
})

test('cùng ngày lịch giờ Việt Nam trả về 0 dù khác giờ', () => {
  assert.equal(daysUntil('2026-10-17T23:59:00+07:00', '2026-10-17T00:01:00+07:00'), 0)
})

test('dùng ngày Việt Nam chứ không phải ngày UTC', () => {
  // 17/10 18:00 UTC đã là 18/10 01:00 giờ Việt Nam.
  assert.equal(daysUntil('2026-10-18T12:00:00+07:00', '2026-10-17T18:00:00Z'), 0)
})

test('không có hạn trả về null', () => {
  assert.equal(daysUntil(null), null)
  assert.equal(daysUntil('không-phải-ngày'), null)
})

test('mặc định so với thời điểm thật lúc gọi', () => {
  const inTenDays = new Date(Date.now() + 10 * 86_400_000).toISOString()
  assert.equal(daysUntil(inTenDays), 10)
})
