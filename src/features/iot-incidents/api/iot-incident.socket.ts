import { Client, ReconnectionTimeMode, type IMessage } from '@stomp/stompjs'
import { appConfig } from '../../../config'
import type { IotIncident } from '../../../common/types/iot-incident.type'

function resolveWebSocketUrl() {
  if (appConfig.webSocketUrl) return appConfig.webSocketUrl
  const apiUrl = new URL(appConfig.apiUrl, window.location.origin)
  apiUrl.protocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:'
  apiUrl.pathname = `${apiUrl.pathname.replace(/\/$/, '')}/ws`
  apiUrl.search = ''
  apiUrl.hash = ''
  return apiUrl.toString()
}

export type IotIncidentSocketHandlers = {
  onIncidentUpdate: (incident: IotIncident) => void
  onConnected?: (connected: boolean) => void
}

export function connectIotIncidentSocket(token: string, handlers: IotIncidentSocketHandlers) {
  const client = new Client({
    brokerURL: resolveWebSocketUrl(),
    connectHeaders: { Authorization: `Bearer ${token}` },
    connectionTimeout: 10_000,
    reconnectDelay: 2_000,
    reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
    maxReconnectDelay: 30_000,
    heartbeatIncoming: 10_000,
    heartbeatOutgoing: 10_000,
    onConnect: () => {
      handlers.onConnected?.(true)
      client.subscribe('/topic/iot/incidents', (message: IMessage) => {
        try {
          const parsed = JSON.parse(message.body) as IotIncident
          handlers.onIncidentUpdate(parsed)
        } catch {
          // ignore malformed frame
        }
      })
    },
    onDisconnect: () => handlers.onConnected?.(false),
    onWebSocketClose: () => handlers.onConnected?.(false),
    onStompError: () => handlers.onConnected?.(false),
  })

  client.activate()
  return () => {
    void client.deactivate()
  }
}
