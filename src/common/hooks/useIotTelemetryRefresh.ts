import { useEffect, useRef } from 'react'
import { useIotRealtime } from '../../app/store/iot-realtime.store'
import type { IotTelemetryUpdate } from '../types/iot-realtime.type'

/**
 * Gọi `onUpdate` mỗi khi WebSocket báo có số đo điện nước giờ mới (sau mỗi giờ),
 * để màn điện nước đang mở tự tải lại mà không cần F5.
 */
export function useIotTelemetryRefresh(onUpdate: (update: IotTelemetryUpdate) => void) {
  const { lastTelemetryUpdate } = useIotRealtime()
  const callback = useRef(onUpdate)

  useEffect(() => {
    callback.current = onUpdate
  })

  useEffect(() => {
    if (lastTelemetryUpdate) callback.current(lastTelemetryUpdate)
  }, [lastTelemetryUpdate])
}
