import { StompConnection } from '../../../common/services/stomp-connection'
import type { ChatEvent } from '../../../common/types'
export function connectSupportChat(
  token: string,
  onEvent: (event: ChatEvent) => void,
  onReconnect: () => void,
  onAuthError?: () => void,
  onConnected?: (connected: boolean) => void,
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
    ],
    { onReconnect, onAuthError, onConnected },
  )
}
