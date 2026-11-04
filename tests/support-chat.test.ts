import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ChatMessage } from '../src/common/types/support-chat.type.ts'
import {
  mergeChatMessages,
  chatWaitingMinutes,
  canGroupChatMessages,
  selectChatConversation,
} from '../src/features/support-chat/utils/chat-state.ts'

test('inbox opens the first result and keeps it selected when a new chat moves above it', () => {
  const selected = selectChatConversation(undefined, [{ id: 'existing' }])
  assert.equal(selected, 'existing')
  const refreshed = [{ id: 'new-arrival' }, { id: 'existing' }]
  assert.equal(selectChatConversation(selected, refreshed), 'existing')
  assert.equal(selectChatConversation('new-arrival', refreshed), 'new-arrival')
})

test('filters and pagination fall back to the first result, clearing selection for an empty inbox', () => {
  assert.equal(
    selectChatConversation('old-page', [{ id: 'first-result' }, { id: 'second-result' }]),
    'first-result',
  )
  assert.equal(selectChatConversation('selected', []), undefined)
  assert.equal(selectChatConversation(undefined, []), undefined)
})

function message(clientMessageId: string, extra: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: clientMessageId,
    conversationId: 'chat',
    senderId: 'student',
    senderRole: 'STUDENT',
    senderName: 'Student',
    type: 'TEXT',
    content: 'hello',
    attachments: [],
    linkedRequestId: null,
    clientMessageId,
    createdAt: '2026-11-04T01:00:00.000Z',
    ...extra,
  }
}

test('consecutive messages share one group through exactly 60 seconds', () => {
  const first = message('first')
  assert.equal(canGroupChatMessages(first, message('same-time')), true)
  assert.equal(
    canGroupChatMessages(first, message('under', { createdAt: '2026-11-04T01:00:59.999Z' })),
    true,
  )
  assert.equal(
    canGroupChatMessages(first, message('boundary', { createdAt: '2026-11-04T01:01:00.000Z' })),
    true,
  )
  assert.equal(
    canGroupChatMessages(first, message('over', { createdAt: '2026-11-04T01:01:00.001Z' })),
    false,
  )
})

test('the one-minute window follows each consecutive message', () => {
  const first = message('first')
  const second = message('second', { createdAt: '2026-11-04T01:00:45Z' })
  const third = message('third', { createdAt: '2026-11-04T01:01:30Z' })
  assert.equal(canGroupChatMessages(first, second), true)
  assert.equal(canGroupChatMessages(second, third), true)
})

test('a different sender, role or conversation starts a separate group', () => {
  const first = message('first')
  assert.equal(canGroupChatMessages(first, message('other', { senderId: 'other-student' })), false)
  assert.equal(canGroupChatMessages(first, message('staff', { senderRole: 'STAFF' })), false)
  assert.equal(
    canGroupChatMessages(first, message('other-chat', { conversationId: 'other-chat' })),
    false,
  )
  assert.equal(canGroupChatMessages(undefined, first), false)
  assert.equal(canGroupChatMessages(first, undefined), false)
})

test('system messages and internal notes never hide an ordinary message receipt', () => {
  for (const type of ['SYSTEM', 'NOTE'] as const) {
    const special = message(type, { type })
    assert.equal(canGroupChatMessages(message('text'), special), false)
    assert.equal(canGroupChatMessages(special, message('text')), false)
  }
  assert.equal(canGroupChatMessages(message('text'), message('file', { type: 'FILE' })), true)
  assert.equal(canGroupChatMessages(message('image', { type: 'IMAGE' }), message('text')), true)
})

test('pending and failed messages retain their own status and retry action', () => {
  for (const delivery of ['sending', 'failed'] as const) {
    const pending = message(delivery, { delivery })
    assert.equal(canGroupChatMessages(message('durable'), pending), false)
    assert.equal(canGroupChatMessages(pending, message('durable')), false)
  }
})

test('local date boundaries split groups even with a gap shorter than a minute', () => {
  const first = message('before-midnight', {
    createdAt: new Date(2026, 10, 4, 23, 59, 50).toISOString(),
  })
  const next = message('after-midnight', {
    createdAt: new Date(2026, 10, 5, 0, 0, 10).toISOString(),
  })
  assert.equal(canGroupChatMessages(first, next), false)
})

test('invalid or reversed timestamps do not merge messages', () => {
  assert.equal(
    canGroupChatMessages(message('first'), message('invalid', { createdAt: 'invalid' })),
    false,
  )
  assert.equal(
    canGroupChatMessages(message('invalid', { createdAt: 'invalid' }), message('next')),
    false,
  )
  assert.equal(
    canGroupChatMessages(
      message('later', { createdAt: '2026-11-04T01:00:30Z' }),
      message('earlier'),
    ),
    false,
  )
})
test('REST response and repeated realtime echo replace the optimistic message once', () => {
  const optimistic = message('uuid', { delivery: 'sending' })
  const durable = message('uuid', { id: 'mongo-id' })
  const result = mergeChatMessages([optimistic], [durable, durable])
  assert.equal(result.length, 1)
  assert.equal(result[0].id, 'mongo-id')
  assert.equal(result[0].delivery, undefined)
})
test('a delayed failed retry cannot downgrade an already delivered message', () => {
  const result = mergeChatMessages([message('uuid')], [message('uuid', { delivery: 'failed' })])
  assert.equal(result[0].delivery, undefined)
})
test('older pages preserve existing messages and deterministic timestamp ties', () => {
  const result = mergeChatMessages(
    [message('new', { id: 'z' })],
    [message('old', { id: 'a' }), message('earlier', { createdAt: '2026-11-04T00:00:00.000Z' })],
  )
  assert.deepEqual(
    result.map((m) => m.clientMessageId),
    ['earlier', 'old', 'new'],
  )
})
test('Mongo millisecond snapshots and live nanosecond timestamps keep the same stable order', () => {
  const result = mergeChatMessages(
    [message('a', { id: 'a', createdAt: '2026-11-04T01:00:00.123Z' })],
    [message('b', { id: 'b', createdAt: '2026-11-04T01:00:00.123456789Z' })],
  )
  assert.deepEqual(
    result.map((m) => m.id),
    ['a', 'b'],
  )
})
const hours = [
  { dayOfWeek: 3, start: '07:30:00', end: '11:30:00' },
  { dayOfWeek: 3, start: '13:30:00', end: '17:00:00' },
]
test('waiting SLA excludes lunch and night in the configured timezone', () => {
  assert.equal(
    chatWaitingMinutes(
      hours,
      'Asia/Ho_Chi_Minh',
      '2026-11-04T11:15:00+07:00',
      Date.parse('2026-11-04T13:45:00+07:00'),
    ),
    30,
  )
  assert.equal(
    chatWaitingMinutes(
      hours,
      'Asia/Ho_Chi_Minh',
      '2026-11-03T20:00:00+07:00',
      Date.parse('2026-11-04T08:00:00+07:00'),
    ),
    30,
  )
})
test('waiting SLA stops once its warning threshold is reached', () => {
  assert.equal(
    chatWaitingMinutes(
      hours,
      'Asia/Ho_Chi_Minh',
      '2026-11-04T07:30:00+07:00',
      Date.parse('2026-11-04T17:00:00+07:00'),
      30,
    ),
    30,
  )
})
