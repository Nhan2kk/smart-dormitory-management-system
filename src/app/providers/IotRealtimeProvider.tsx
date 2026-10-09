import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../store'
import { useAuthStore } from '../store/auth.store'
import { IotRealtimeContext } from '../store/iot-realtime.store'
import { StompConnection } from '../../common/services/stomp-connection'
import { iotIncidentTypeLabel } from '../../common/utils/system-text'
import type { IotIncident } from '../../common/types/iot-incident.type'
import type { IotTelemetryUpdate } from '../../common/types/iot-realtime.type'

/**
 * Kênh IoT realtime dùng chung toàn app:
 * - Quản lý nghe `/topic/iot/incidents` và `/topic/iot/telemetry` (mọi phòng).
 * - Sinh viên nghe `/user/queue/iot/incidents` và `/user/queue/iot/telemetry` (chỉ phòng đang ở).
 * Cảnh báo mới (OPEN, chưa thấy trong phiên) hiện toast; số đo giờ mới để các màn điện nước tự tải lại.
 */
export function IotRealtimeProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { session, user, refresh } = useAuthStore()
  const [connected, setConnected] = useState(false)
  const [lastTelemetryUpdate, setLastTelemetryUpdate] = useState<IotTelemetryUpdate | null>(null)
  const [lastIncident, setLastIncident] = useState<IotIncident | null>(null)
  const announced = useRef(new Set<string>())
  const translate = useRef(t)
  const toast = useRef(notify)

  useEffect(() => {
    translate.current = t
    toast.current = notify
  })

  const token = session?.accessToken
  const role = user?.role
  useEffect(() => {
    if (!token || !role) return
    const staff = role !== 'STUDENT'
    const announce = (incident: IotIncident) => {
      setLastIncident(incident)
      if (incident.status !== 'OPEN' || announced.current.has(incident.id)) return
      announced.current.add(incident.id)
      toast.current(
        translate.current('iotRealtime.incidentToast', {
          type: iotIncidentTypeLabel(incident.type, translate.current),
          room: incident.roomCode,
        }),
        incident.severity === 'DANGER' ? 'error' : 'warning',
      )
    }
    return StompConnection.open(
      token,
      [
        {
          destination: staff ? '/topic/iot/incidents' : '/user/queue/iot/incidents',
          onMessage: (body) => announce(body as IotIncident),
        },
        {
          destination: staff ? '/topic/iot/telemetry' : '/user/queue/iot/telemetry',
          onMessage: (body) => setLastTelemetryUpdate(body as IotTelemetryUpdate),
        },
      ],
      {
        onConnected: setConnected,
        onAuthError: () => void refresh().catch(() => undefined),
      },
    )
  }, [refresh, role, token])

  const value = useMemo(
    () => ({ connected, lastTelemetryUpdate, lastIncident }),
    [connected, lastTelemetryUpdate, lastIncident],
  )
  return <IotRealtimeContext.Provider value={value}>{children}</IotRealtimeContext.Provider>
}
