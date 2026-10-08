import { useEffect, useRef } from 'react'
import { useNotificationStore } from '../../app/store/notification.store'

/**
 * Gọi `onNotify` khi có notify mới (WebSocket) trỏ tới một trong các trang `pathPrefixes` — để trang yêu cầu
 * đang mở tự tải lại khi BQL/sinh viên vừa xử lý (vd. `/student/requests`, `/requests/room-transfers`).
 */
export function useNotifyRefresh(pathPrefixes: string[], onNotify: () => void) {
  const { lastIncoming } = useNotificationStore()
  const callback = useRef(onNotify)
  const prefixes = useRef(pathPrefixes)

  useEffect(() => {
    callback.current = onNotify
    prefixes.current = pathPrefixes
  })

  useEffect(() => {
    const path = lastIncoming?.targetPath
    if (!path) return
    if (prefixes.current.some((prefix) => path.startsWith(prefix))) callback.current()
  }, [lastIncoming?.id, lastIncoming?.targetPath])
}
