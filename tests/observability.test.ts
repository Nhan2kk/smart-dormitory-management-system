import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  DEFAULT_LOG_FILTERS,
  logSearch,
  nextLogPollDelay,
  shouldPollLogs,
} from '../src/features/observability/utils/observability.ts'
import {
  invalidRefreshCredentials,
  parseHttpResponse,
  retryAfterSeconds,
} from '../src/common/services/http-response.ts'
import { filterNavigationByPermission } from '../src/common/utils/permission.ts'
import type { AuthUser, SidebarNavigationItem } from '../src/common/types/index.ts'

test('log queries use bounded explicit time windows and server pagination', () => {
  const query = logSearch(
    { ...DEFAULT_LOG_FILTERS, keyword: ' rooms ', eventType: 'REDIS_UNAVAILABLE' },
    2,
    50,
    Date.parse('2026-10-29T10:00:00Z'),
  )
  assert.equal(query.from, '2026-10-28T10:00:00.000Z')
  assert.equal(query.to, '2026-10-29T10:00:00.000Z')
  assert.equal(query.keyword, 'rooms')
  assert.equal(query.page, 2)
  assert.equal(query.size, 50)
})

test('polling pauses for hidden tabs and historical pages, backs off, respects Retry-After', () => {
  assert.equal(shouldPollLogs(true, true, 0), true)
  assert.equal(shouldPollLogs(true, false, 0), false)
  assert.equal(shouldPollLogs(false, true, 0), false)
  assert.equal(shouldPollLogs(true, true, 1), false)
  assert.equal(nextLogPollDelay(0), 10_000)
  assert.equal(nextLogPollDelay(1), 20_000)
  assert.equal(nextLogPollDelay(100), 60_000)
  assert.equal(nextLogPollDelay(0, 90), 90_000)
})

test('429 carries Retry-After, request ID and stable server error code', async () => {
  const response = new Response(
    JSON.stringify({ message: 'Thử lại sau', code: 'RATE_LIMIT_EXCEEDED' }),
    {
      status: 429,
      headers: {
        'content-type': 'application/json',
        'Retry-After': '2',
        'X-Request-ID': 'sample-id',
      },
    },
  )
  await assert.rejects(parseHttpResponse(response), (error: unknown) => {
    const failure = error as Error & {
      status: number
      retryAfterSeconds: number
      requestId: string
      code: string
    }
    assert.equal(failure.status, 429)
    assert.equal(failure.retryAfterSeconds, 2)
    assert.equal(failure.requestId, 'sample-id')
    assert.equal(failure.code, 'RATE_LIMIT_EXCEEDED')
    assert.equal(invalidRefreshCredentials(error), false)
    return true
  })
})

test('temporary refresh failures preserve auth; actual credential rejection invalidates it', () => {
  for (const status of [429, 500, 502, 503])
    assert.equal(invalidRefreshCredentials({ status }), false)
  assert.equal(invalidRefreshCredentials(new TypeError('network failure')), false)
  assert.equal(invalidRefreshCredentials({ status: 401 }), true)
  assert.equal(invalidRefreshCredentials({ status: 403 }), true)
  const now = Date.parse('2026-10-29T00:00:00Z')
  assert.equal(retryAfterSeconds('Thu, 29 Oct 2026 00:00:05 GMT', now), 5)
  assert.equal(retryAfterSeconds('garbage', now), undefined)
})

test('monitoring navigation is restricted to ADMIN even with the audit permission', () => {
  const items = [
    {
      id: 'monitor',
      labelKey: 'monitor',
      path: '/settings/observability',
      allowedRoles: ['ADMIN'],
    },
  ] as SidebarNavigationItem[]
  const user = { role: 'EMPLOYEE', permissions: ['nhat_ky_he_thong.xem'] } as AuthUser
  assert.equal(filterNavigationByPermission(items, user).length, 0)
  assert.equal(filterNavigationByPermission(items, { ...user, role: 'ADMIN' }).length, 1)
})
