import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useDebounce } from '../../../common/hooks/useDebounce'
import type { ChatInboxFilter, ChatPage, ChatQuickReply, ChatSettings } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
import { connectSupportChat } from '../api/support-chat.socket'
import { ConversationList } from '../components/ConversationList'
import { SupportChatWorkspace } from '../components/SupportChatWorkspace'
import '../student-support-launcher.css'

export function SupportChatPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user, session, refresh: refreshAuth } = useAuthStore()
  const [filter, setFilter] = useState<ChatInboxFilter>({
    page: 0,
    size: 30,
    scope: 'ALL',
    status: 'OPEN',
  })
  const debouncedFilter = useDebounce(filter, 300)
  const [page, setPage] = useState<ChatPage | null>(null)
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const [settings, setSettings] = useState<ChatSettings | null>(null)
  const [replies, setReplies] = useState<ChatQuickReply[]>([])
  const [buildings, setBuildings] = useState<{ id: string; name: string }[]>([])
  const reload = useCallback(async () => {
    const result = await supportChatApi.search(debouncedFilter)
    setPage(result)
  }, [debouncedFilter])
  useEffect(() => {
    let active = true
    void supportChatApi
      .search(debouncedFilter)
      .then((result) => {
        if (active) setPage(result)
      })
      .catch((error) => notify(error.message, 'error'))
    return () => {
      active = false
    }
  }, [debouncedFilter, notify])
  useEffect(() => {
    void supportChatApi
      .settings()
      .then(setSettings)
      .catch((error) => notify(error.message, 'error'))
    void supportChatApi
      .quickReplies()
      .then(setReplies)
      .catch((error) => notify(error.message, 'error'))
    void supportChatApi
      .buildings()
      .then(setBuildings)
      .catch((error) => notify(error.message, 'error'))
  }, [notify])
  useEffect(() => {
    if (!session?.accessToken) return
    const load = () => {
      void reload().catch((error) => notify(error.message, 'error'))
    }
    const visible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', visible)
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, 60000)
    const disconnect = connectSupportChat(session.accessToken, load, load, () => {
      void refreshAuth()
    })
    return () => {
      clearInterval(id)
      disconnect()
      document.removeEventListener('visibilitychange', visible)
    }
  }, [session?.accessToken, reload, refreshAuth, notify])
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <header className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold">{t('supportChat.title')}</h1>
        {user?.role === 'ADMIN' && (
          <Link className="support-button" to={ROUTE_PATHS.supportChatSettings}>
            {t('supportChat.settings')}
          </Link>
        )}
      </header>
      <div className="border-app-border bg-surface flex min-h-0 flex-1 overflow-hidden rounded-xl border">
        <div
          className={`${selectedId ? 'hidden' : 'flex'} min-h-0 w-full md:flex md:w-72 md:shrink-0 [&>aside]:w-full`}
        >
          <ConversationList
            page={page}
            filter={filter}
            onFilter={setFilter}
            selectedId={selectedId}
            onSelect={(c) => setSelectedId(c.id)}
            settings={settings}
            buildings={buildings}
          />
        </div>
        {selectedId ? (
          <SupportChatWorkspace
            key={selectedId}
            conversationId={selectedId}
            replies={replies}
            onChanged={() => {
              void reload().catch((error) => notify(error.message, 'error'))
            }}
            onBack={() => setSelectedId(undefined)}
          />
        ) : (
          <p className="text-app-muted m-auto hidden p-4 text-center md:block">
            {t('supportChat.selectConversation')}
          </p>
        )}
      </div>
    </div>
  )
}
