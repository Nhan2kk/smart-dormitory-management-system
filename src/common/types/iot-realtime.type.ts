import type { IotIncident } from './iot-incident.type'

/** Sự kiện "phòng vừa có số đo giờ mới" (`/topic/iot/telemetry` hoặc `/user/queue/iot/telemetry`). */
export type IotTelemetryUpdate = {
  rooms: { roomCode: string; recordedAt: string }[]
  publishedAt: string
}

export type IotRealtimeStore = {
  connected: boolean
  /** Số đo giờ mới nhất vừa nhận; các màn điện nước dựa vào đây để tự tải lại. */
  lastTelemetryUpdate: IotTelemetryUpdate | null
  /** Cảnh báo mới nhất vừa nhận (mới hoặc đổi trạng thái). */
  lastIncident: IotIncident | null
}
