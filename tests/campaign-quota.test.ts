import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveQuota } from '../src/features/registration-campaigns/utils/quota.ts'

const freeBeds = { a: 4, b: 2, c: 0 }
const all = { freeBeds, allBuildings: true, buildingQuotas: {}, totalQuota: null }
const pick = { ...all, allBuildings: false }

test('chưa tải được số giường thì không có giới hạn để nhập', () => {
  assert.equal(resolveQuota({ ...all, freeBeds: null }), null)
})

test('toàn KTX: tự điền tổng giường trống, chặn khi nhập vượt', () => {
  assert.equal(resolveQuota(all)?.total, 6)
  assert.equal(resolveQuota({ ...all, totalQuota: 6 })?.totalOverFree, false)
  assert.equal(resolveQuota({ ...all, totalQuota: 7 })?.totalOverFree, true)
})

test('toàn KTX: xóa trống ô tổng (0) không bị coi là chưa chỉnh', () => {
  assert.equal(resolveQuota({ ...all, totalQuota: 0 })?.total, 0)
})

test('chọn tòa: tòa mới chọn lấy hết giường trống, tổng theo các tòa', () => {
  const limits = resolveQuota({ ...pick, buildingQuotas: { a: null, b: 1 } })
  assert.equal(limits?.scopeFreeBeds, 6)
  assert.equal(limits?.total, 5)
  assert.deepEqual(limits?.overBuildingIds, [])
})

test('chọn tòa: báo tòa vượt giường trống dù tổng vẫn hợp lệ', () => {
  const limits = resolveQuota({ ...pick, buildingQuotas: { a: 1, b: 3 }, totalQuota: 4 })
  assert.deepEqual(limits?.overBuildingIds, ['b'])
  assert.equal(limits?.totalOverFree, false)
})

test('chọn tòa: tổng không được vượt tổng chỉ tiêu các tòa', () => {
  const limits = resolveQuota({ ...pick, buildingQuotas: { a: 1, b: 1 }, totalQuota: 3 })
  assert.equal(limits?.totalOverAllocated, true)
})

test('bỏ tòa đã ngừng hoạt động khỏi phạm vi', () => {
  const limits = resolveQuota({ ...pick, buildingQuotas: { a: null, closed: 9 } })
  assert.deepEqual(
    limits?.buildingQuotas.map((item) => item.buildingId),
    ['a'],
  )
})
