import { StompConnection } from '../../../common/services/stomp-connection'
import type { IotIncident } from '../../../common/types/iot-incident.type'

export type IotIncidentSocketHandlers = {
  onIncidentUpdate: (incident: IotIncident) => void
  onConnected?: (connected: boolean) => void
}

/** Theo dõi `/topic/iot/incidents` (quản lý) để bảng sự cố cập nhật realtime. */
export function connectIotIncidentSocket(token: string, handlers: IotIncidentSocketHandlers) {
  return StompConnection.open(
    token,
    [
      {
        destination: '/topic/iot/incidents',
        onMessage: (body) => handlers.onIncidentUpdate(body as IotIncident),
      },
    ],
    { onConnected: handlers.onConnected },
  )
}
