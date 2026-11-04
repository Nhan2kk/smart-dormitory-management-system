import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ChatMessage } from '../src/common/types/support-chat.type.ts'
import {
  mergeChatMessages,
  chatWaitingMinutes,
} from '../src/features/support-chat/utils/chat-state.ts'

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
