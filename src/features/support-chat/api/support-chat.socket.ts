import { StompConnection } from '../../../common/services/stomp-connection'
import type { ChatEvent } from '../../../common/types'

/** Tín hiệu bên kia đang soạn tin (không lưu, chỉ qua WebSocket). */
export type ChatTypingEvent = { conversationId: string; from: 'STUDENT' | 'STAFF'; name: string }

export function connectSupportChat(
  token: string,
  onEvent: (event: ChatEvent) => void,
  onReconnect: () => void,
  onAuthError?: () => void,
  onConnected?: (connected: boolean) => void,
  onTyping?: (event: ChatTypingEvent) => void,
) {
  return StompConnection.open(
    token,
    [
      {
        destination: '/user/queue/chat',
        onMessage: (body) => {
          if (body && typeof body === 'object' && 'event' in body && 'conversationId' in body)
            onEvent(body as ChatEvent)
        },
      },
      ...(onTyping
        ? [
            {
              destination: '/user/queue/chat-typing',
              onMessage: (body: unknown) => {
                if (body && typeof body === 'object' && 'conversationId' in body && 'from' in body)
                  onTyping(body as ChatTypingEvent)
              },
            },
          ]
        : []),
    ],
    { onReconnect, onAuthError, onConnected },
  )
}
