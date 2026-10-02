import { Client, ReconnectionTimeMode, type IMessage } from '@stomp/stompjs'
import { appConfig } from '../../../config'
import type { NotifyApiResponse } from '../../../common/types'
import { getAuthAccessToken } from '../../../app/auth/auth.session'

function resolveWebSocketUrl() {
  if (appConfig.webSocketUrl) return appConfig.webSocketUrl
  const apiUrl = new URL(appConfig.apiUrl, window.location.origin)
  apiUrl.protocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:'
  apiUrl.pathname = `${apiUrl.pathname.replace(/\/$/, '')}/ws`
  apiUrl.search = ''
  apiUrl.hash = ''
  return apiUrl.toString()
}

export type NotifySocketHandlers = {
  onNotify: (notify: NotifyApiResponse) => void
  onConnected: (connected: boolean) => void
  onReconnect: () => void
  onAuthError: () => void
}

export function connectNotifySocket(token: string, handlers: NotifySocketHandlers) {
  const client = new Client({
    brokerURL: resolveWebSocketUrl(),
    connectHeaders: { Authorization: `Bearer ${token}` },
    beforeConnect: () => {
      client.connectHeaders = { Authorization: `Bearer ${getAuthAccessToken() ?? token}` }
    },
    connectionTimeout: 10_000,
    reconnectDelay: 2_000,
    reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
    maxReconnectDelay: 30_000,
    heartbeatIncoming: 10_000,
    heartbeatOutgoing: 10_000,
    onConnect: () => {
      handlers.onConnected(true)
      handlers.onReconnect()
      client.subscribe('/user/queue/notifies', (message: IMessage) => {
        try {
          handlers.onNotify(JSON.parse(message.body) as NotifyApiResponse)
        } catch {
          // Ignore malformed frames and keep the subscription alive.
        }
      })
    },
    onDisconnect: () => handlers.onConnected(false),
    onWebSocketClose: () => handlers.onConnected(false),
    onStompError: () => {
      handlers.onConnected(false)
      handlers.onAuthError()
    },
  })

  client.activate()
  return () => {
    void client.deactivate()
  }
}
