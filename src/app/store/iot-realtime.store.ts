import { createContext, useContext } from 'react'
import type { IotRealtimeStore } from '../../common/types/iot-realtime.type'

export const IotRealtimeContext = createContext<IotRealtimeStore | null>(null)

export function useIotRealtime() {
  const context = useContext(IotRealtimeContext)
  if (!context) throw new Error('useIotRealtime must be used inside IotRealtimeProvider')
  return context
}
