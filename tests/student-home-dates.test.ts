import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  homeKeyDates,
  nextUtilityCutoff,
} from '../src/features/student-dashboard/utils/home-dates.ts'
import type {
  ResidencyRecordResponse,
  StudentCampaignState,
  StudentDebt,
} from '../src/common/types/index.ts'

const campaign = {
  state: 'OPEN',
  message: null,
  campaign: null,
  campaigns: [
    {
      state: 'OPEN',
      campaign: {
        id: 'c1',
        name: 'Đợt 1',
        registrationStart: '2026-10-01',
        registrationEnd: '2026-11-20',
      },
    },
    {
      state: 'UPCOMING',
      campaign: {
        id: 'c2',
        name: 'Đợt 2',
        registrationStart: '2026-12-05',
        registrationEnd: '2026-12-30',
      },
    },
  ],
} as unknown as StudentCampaignState

const debts = [
  { id: 'd2', title: 'Tiền phòng', dueDate: '2026-11-15' },
  { id: 'd1', title: 'Điện nước', dueDate: '2026-11-10' },
] as StudentDebt[]

test('gom mốc sắp tới theo ngày tăng dần, chỉ lấy khoản nợ gần hạn nhất', () => {
  const residence = { expectedEndDate: '2027-05-31', endedReason: null, roomCode: 'B103' }
  const items = homeKeyDates({
    campaign,
    debts,
    residence: residence as ResidencyRecordResponse,
    today: '2026-11-01',
  })
  assert.deepEqual(
    items.map((item) => [item.kind, item.date]),
    [
      ['paymentDue', '2026-11-10'],
      ['registrationCloses', '2026-11-20'],
      ['registrationOpens', '2026-12-05'],
      ['stayEnds', '2027-05-31'],
    ],
  )
})

test('bỏ mốc đã qua và giới hạn số mốc', () => {
  const items = homeKeyDates({ campaign, debts, residence: null, today: '2026-11-25' }, 1)
  assert.deepEqual(
    items.map((item) => item.kind),
    ['registrationOpens'],
  )
})

test('ngày chốt điện nước kế tiếp theo giờ Việt Nam, tháng ngắn lấy ngày cuối tháng', () => {
  const schedule = { closeDay: 30, closeHour: 8 }
  // 01/11 09:00 giờ VN: lần chốt kế tiếp là 30/11 08:00.
  assert.equal(nextUtilityCutoff(schedule, new Date('2026-11-01T02:00:00Z')), '2026-11-30')
  // 30/11 09:00 giờ VN (đã qua giờ chốt): sang 30/12.
  assert.equal(nextUtilityCutoff(schedule, new Date('2026-11-30T02:00:00Z')), '2026-12-30')
  // Tháng 2 chỉ có 28 ngày.
  assert.equal(nextUtilityCutoff(schedule, new Date('2027-02-01T00:00:00Z')), '2027-02-28')
})

test('mốc chốt hóa đơn nằm trong danh sách khi có', () => {
  const items = homeKeyDates({
    campaign: null,
    debts: [],
    residence: null,
    utilityCutoff: '2026-11-30',
    today: '2026-11-01',
  })
  assert.deepEqual(
    items.map((item) => [item.kind, item.date, item.path]),
    [['billCutoff', '2026-11-30', 'utilityBills']],
  )
})
