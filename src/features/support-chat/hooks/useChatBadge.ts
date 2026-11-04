import { useCallback, useEffect, useState } from 'react'
import { useAuthStore } from '../../../app/store/auth.store'
import { hasPermission } from '../../../common/utils/permission'
import { PERMISSIONS } from '../../../common/constants'
import { supportChatApi } from '../api/support-chat.api'
import { connectSupportChat } from '../api/support-chat.socket'

export function useChatBadge(student: boolean) {
  const { user, session, refresh } = useAuthStore()
  const [count, setCount] = useState(0)
  const allowed = hasPermission(user, student ? PERMISSIONS.CHAT_USE : PERMISSIONS.CHAT_READ)
  const reload = useCallback(() => {
    if (allowed)
      void supportChatApi
        .unread(student)
        .then((r) => setCount(r.unreadCount))
        .catch(() => undefined)
  }, [allowed, student])
  useEffect(() => {
    if (!allowed || !session?.accessToken) return
    reload()
    const visible = () => {
      if (document.visibilityState === 'visible') reload()
    }
    document.addEventListener('visibilitychange', visible)
    const disconnect = connectSupportChat(session.accessToken, reload, reload, () => {
      void refresh()
    })
    return () => {
      disconnect()
      document.removeEventListener('visibilitychange', visible)
    }
  }, [allowed, session?.accessToken, reload, refresh])
  return allowed ? count : 0
}
