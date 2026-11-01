import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  dashboardDate,
  dashboardUsage,
  dashboardWindow,
} from '../src/features/student-dashboard/utils/dashboard-usage.ts'
import type { StudentMonthlyUsage } from '../src/features/student-utilities/api/student-utilities.api.ts'

function month(): StudentMonthlyUsage {
  return {
    roomCode: 'A102',
    electricity: [],
    water: [],
    electricityEstimatedCost: null,
    waterEstimatedCost: null,
    electricityPriceStatus: 'NO_DATA',
    waterPriceStatus: 'NO_DATA',
    calculationBasis: 'ROOM_ESTIMATE',
  }
}
function electricity(recordedAt: string, consumptionKwh: number) {
  return {
    recordedAt,
    metrics: { startKwh: 0, endKwh: consumptionKwh, consumptionKwh, avgPowerW: 0, peakPowerW: 0 },
  }
}

test('khung 7 ngày đầu tháng lấy cả tháng trước theo giờ Việt Nam', () => {
  const now = new Date('2026-09-30T18:00:00Z')
  assert.equal(dashboardDate(now), '2026-10-01')
  const window = dashboardWindow(now)
  assert.deepEqual(window.months, ['2026-09', '2026-10'])
  assert.equal(window.dates[0], '2026-09-25')
  assert.equal(window.dates.at(-1), '2026-10-01')
})

test('00:00 là cuối khoảng đo của ngày trước; không cộng vào tổng tháng mới', () => {
  const data = month()
  data.electricity = [
    electricity('2026-10-01T00:00:00+07:00', 4),
    electricity('2026-10-01T01:00:00+07:00', 3),
  ]
  const result = dashboardUsage([data], new Date('2026-10-01T09:00:00+07:00'))
  assert.equal(result.chart.find((row) => row.date === '2026-09-30')?.electricity, 4)
  assert.equal(result.totals.electricity, 3)
})

test('thiếu số đo là null, số đo 0 hợp lệ vẫn được hiển thị', () => {
  const data = month()
  data.electricity = [electricity('2026-10-17T01:00:00+07:00', 0)]
  const result = dashboardUsage([data], new Date('2026-10-17T09:00:00+07:00'))
  assert.equal(result.totals.electricity, 0)
  assert.equal(result.totals.water, null)
  assert.equal(result.chart.at(-1)?.electricity, 0)
  assert.equal(result.chart[0].electricity, null)
  assert.equal(result.hasChartData, true)
})

test('không có dữ liệu không tạo cột hoặc tổng 0 giả', () => {
  const result = dashboardUsage([month()], new Date('2026-10-17T09:00:00+07:00'))
  assert.equal(result.hasChartData, false)
  assert.deepEqual(result.totals, { electricity: null, water: null })
  assert.equal(result.chart.length, 7)
})

test('bỏ qua thời điểm hỏng, số âm, NaN và số đo tương lai', () => {
  const data = month()
  data.electricity = [
    electricity('invalid', 100),
    electricity('2026-10-17T01:00:00+07:00', -1),
    electricity('2026-10-17T02:00:00+07:00', NaN),
    electricity('2026-10-18T01:00:00+07:00', 100),
    electricity('2026-10-17T03:00:00+07:00', 2),
  ]
  assert.equal(dashboardUsage([data], new Date('2026-10-17T09:00:00+07:00')).totals.electricity, 2)
})

test('không đếm đôi mốc ở ranh giới hai phản hồi tháng', () => {
  const previous = month()
  const current = month()
  previous.electricity = [electricity('2026-10-01T00:00:00+07:00', 4)]
  current.electricity = [electricity('2026-09-30T17:00:00Z', 4)]
  const result = dashboardUsage([previous, current], new Date('2026-10-01T09:00:00+07:00'))
  assert.equal(result.chart.find((row) => row.date === '2026-09-30')?.electricity, 4)
})

test('không trộn số đo hai phòng khi chuyển phòng trong lúc tải', () => {
  const previous = month()
  previous.roomCode = 'A101'
  assert.throws(() => dashboardUsage([previous, month()], new Date()), /Room changed/)
})

test('chỉ vẽ từ ngày nhận phòng; không có cột tháng trước khi chưa ở', () => {
  const previous = month()
  const current = month()
  previous.visibleFrom = '2026-11-01T00:00:00Z'
  current.visibleFrom = '2026-11-01T00:00:00Z' // 07:00 giờ Việt Nam
  current.residencyStatus = previous.residencyStatus = 'CHECKED_IN'
  // Server cũ hoặc dữ liệu lọt lưới: client vẫn chặn số đo trước mốc.
  previous.electricity = [electricity('2026-10-28T10:00:00+07:00', 9)]
  current.electricity = [
    electricity('2026-11-01T07:00:00+07:00', 5),
    electricity('2026-11-01T08:00:00+07:00', 2),
  ]
  const result = dashboardUsage([previous, current], new Date('2026-11-01T09:00:00+07:00'))
  assert.deepEqual(
    result.chart.map((row) => row.date),
    ['2026-11-01'],
  )
  assert.equal(result.chart[0].electricity, 2)
  assert.equal(result.totals.electricity, 2)
  assert.equal(result.visibleFrom, '2026-11-01T00:00:00.000Z')
  assert.equal(result.notCheckedIn, false)
})

test('chưa nhận phòng: không vẽ biểu đồ', () => {
  const data = month()
  data.residencyStatus = 'NOT_CHECKED_IN'
  data.visibleFrom = null
  const result = dashboardUsage([data], new Date('2026-11-01T09:00:00+07:00'))
  assert.equal(result.notCheckedIn, true)
  assert.equal(result.hasChartData, false)
  assert.equal(result.chart.length, 0)
})

test('phản hồi cũ không có visibleFrom giữ hành vi 7 ngày', () => {
  const data = month()
  data.electricity = [electricity('2026-10-12T01:00:00+07:00', 1)]
  const result = dashboardUsage([data], new Date('2026-10-17T09:00:00+07:00'))
  assert.equal(result.chart.length, 7)
  assert.equal(result.visibleFrom, null)
  assert.equal(result.notCheckedIn, false)
  assert.equal(result.hasChartData, true)
})
