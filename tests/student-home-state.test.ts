import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  eligibleYears,
  hasOpenCampaign,
  studentHomeState,
} from '../src/features/student-dashboard/utils/home-state.ts'
import { academicYearStart } from '../src/features/registration-campaigns/utils/cohort.ts'
import type {
  RegistrationRecord,
  ResidencyRecordResponse,
  StudentCampaignOption,
  StudentCampaignState,
} from '../src/common/types/index.ts'

const start = academicYearStart()
const cohort = (year: number) => `${start - year + 1}-${start - year + 2}`

function option(eligible: boolean, years: number[]): StudentCampaignOption {
  return {
    state: 'OPEN',
    eligible,
    reason: null,
    audience: null,
    cohortRemaining: null,
    totalRemaining: 10,
    buildings: [],
    campaign: {
      id: 'c1',
      code: 'C1',
      name: 'Đợt 1',
      registrationStart: '2026-10-01',
      registrationEnd: '2026-11-30',
      checkInInstructions: null,
      scopeType: 'ALL_BUILDINGS',
      selectedBuildingIds: [],
      description: null,
      audiences: years.map((year) => ({
        audienceCode: cohort(year),
        registrationStart: '2026-10-01',
        registrationEnd: '2026-11-30',
        checkInStart: null,
        checkInEnd: null,
      })),
    },
  }
}

const campaign = (
  options: StudentCampaignOption[],
  state: StudentCampaignState['state'] = 'OPEN',
) =>
  ({
    state,
    message: null,
    campaign: null,
    campaigns: options,
    yearOfStudy: 3,
  }) as StudentCampaignState

test('đang có phòng thì là resident, kể cả khi có đợt không thuộc đối tượng', () => {
  const residence = { roomCode: 'B103', endedReason: null } as ResidencyRecordResponse
  assert.equal(studentHomeState(residence, null, campaign([option(false, [1, 2])])), 'resident')
})

test('đơn đăng ký chưa kết thúc thì là pending', () => {
  const registration = { status: 'pending_payment' } as RegistrationRecord
  assert.equal(studentHomeState(null, registration, null), 'pending')
  assert.equal(
    studentHomeState(null, { status: 'rejected' } as RegistrationRecord, null),
    'notRegistered',
  )
})

test('mọi đợt đang mở đều không dành cho khóa của sinh viên thì là notEligible', () => {
  const state = campaign([option(false, [2, 1])])
  assert.equal(studentHomeState(null, null, state), 'notEligible')
  assert.deepEqual(eligibleYears(state), [1, 2])
  assert.equal(hasOpenCampaign(state), false)
})

test('có một đợt đăng ký được thì là notRegistered và có đợt mở', () => {
  const state = campaign([option(false, [1]), option(true, [3])])
  assert.equal(studentHomeState(null, null, state), 'notRegistered')
  assert.equal(hasOpenCampaign(state), true)
})
