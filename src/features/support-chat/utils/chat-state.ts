import type { ChatConversation, ChatMessage, ChatWorkingHour } from '../../../common/types'

export function selectChatConversation(
  currentId: string | undefined,
  conversations: readonly Pick<ChatConversation, 'id'>[],
): string | undefined {
  return conversations.some((conversation) => conversation.id === currentId)
    ? currentId
    : conversations[0]?.id
}

export const CHAT_MESSAGE_GROUP_WINDOW_MS = 60_000

/** Adjacent messages share a receipt only when both have been delivered to the server. */
export function canGroupChatMessages(
  previous: ChatMessage | undefined,
  current: ChatMessage | undefined,
): boolean {
  if (
    !previous ||
    !current ||
    previous.conversationId !== current.conversationId ||
    previous.senderId !== current.senderId ||
    previous.senderRole !== current.senderRole ||
    previous.type === 'SYSTEM' ||
    current.type === 'SYSTEM' ||
    previous.type === 'NOTE' ||
    current.type === 'NOTE' ||
    previous.delivery ||
    current.delivery
  )
    return false

  const before = new Date(previous.createdAt)
  const after = new Date(current.createdAt)
  const gap = after.getTime() - before.getTime()
  return (
    gap >= 0 &&
    gap <= CHAT_MESSAGE_GROUP_WINDOW_MS &&
    before.toDateString() === after.toDateString()
  )
}

/** Reconcile REST, optimistic retries and WebSocket echoes by the durable client UUID. */
export function mergeChatMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const items = new Map(current.map((message) => [message.clientMessageId, message]))
  for (const message of incoming) {
    const old = items.get(message.clientMessageId)
    if (!message.delivery || !old || old.delivery) items.set(message.clientMessageId, message)
  }
  return [...items.values()].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id),
  )
}

export function chatWaitingMinutes(
  hours: ChatWorkingHour[],
  timezone: string,
  from: string,
  now = Date.now(),
  stopAfter = Infinity,
): number {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  let count = 0
  // Minute resolution matches the configured SLA; capped at a year for old conversations.
  for (
    let cursor = Math.max(Date.parse(from), now - 366 * 86400000);
    cursor < now;
    cursor += 60000
  ) {
    const parts = formatter.formatToParts(cursor)
    const day = days.indexOf(parts.find((p) => p.type === 'weekday')?.value ?? '') + 1
    const time = `${parts.find((p) => p.type === 'hour')?.value}:${parts.find((p) => p.type === 'minute')?.value}`
    if (
      hours.some(
        (h) => h.dayOfWeek === day && time >= h.start.slice(0, 5) && time < h.end.slice(0, 5),
      )
    )
      count++
    if (count >= stopAfter) return count
  }
  return count
}
