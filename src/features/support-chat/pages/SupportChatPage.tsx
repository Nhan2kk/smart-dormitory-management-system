import { RefreshButton } from '../../../common/components'
import { useCallback, useEffect, useState } from 'react'
import { Mail, Settings2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useMediaQuery } from '../../../common/hooks/useMediaQuery'
import type { ChatInboxFilter, ChatPage, ChatQuickReply, ChatSettings } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
import { connectSupportChat } from '../api/support-chat.socket'
import { ConversationList } from '../components/ConversationList'
import { ConversationEmptyState } from '../components/ConversationEmptyState'
import { SupportChatWorkspace } from '../components/SupportChatWorkspace'
import { selectChatConversation } from '../utils/chat-state'
import '../student-support-launcher.css'

export function SupportChatPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user, session, refresh: refreshAuth } = useAuthStore()
  const splitView = useMediaQuery('(min-width: 768px)')
  const [filter, setFilter] = useState<ChatInboxFilter>({
    page: 0,
    size: 30,
    scope: 'ALL',
    status: 'OPEN',
  })
  const [page, setPage] = useState<ChatPage | null>(null)
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const [inboxOpen, setInboxOpen] = useState(false)
  const [settings, setSettings] = useState<ChatSettings | null>(null)
  const [replies, setReplies] = useState<ChatQuickReply[]>([])
  const [buildings, setBuildings] = useState<{ id: string; name: string }[]>([])
  const [unreadCount, setUnreadCount] = useState<number | null>(null)
  const [connected, setConnected] = useState(false)
  const applyPage = useCallback((result: ChatPage) => {
    setPage(result)
    setSelectedId((currentId) => selectChatConversation(currentId, result.content))
  }, [])
  const reload = useCallback(async () => {
    const [result, unread] = await Promise.all([
      supportChatApi.search(filter),
      supportChatApi.unread(false),
    ])
    applyPage(result)
    setUnreadCount(unread.unreadCount)
  }, [filter, applyPage])
  useEffect(() => {
    let active = true
    void Promise.all([supportChatApi.search(filter), supportChatApi.unread(false)])
      .then(([result, unread]) => {
        if (active) {
          applyPage(result)
          setUnreadCount(unread.unreadCount)
        }
      })
      .catch((error) => notify(error.message, 'error'))
    return () => {
      active = false
    }
  }, [filter, notify, applyPage])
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
    let active = true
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
    const disconnect = connectSupportChat(
      session.accessToken,
      load,
      load,
      () => {
        void refreshAuth()
      },
      (value) => {
        if (active) setConnected(value)
      },
    )
    return () => {
      active = false
      clearInterval(id)
      disconnect()
      document.removeEventListener('visibilitychange', visible)
    }
  }, [session?.accessToken, reload, refreshAuth, notify])
  return (
    <div className="system-accent text-app flex h-full min-h-0 flex-col gap-4">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold">{t('supportChat.title')}</h1>
        <div className="ml-auto flex flex-wrap items-center gap-2 text-[13px]">
          {unreadCount !== null && (
            <span className="bg-primary/5 text-primary border-primary/10 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5">
              <Mail size={15} aria-hidden="true" />
              {t('supportChat.unreadCount', { count: unreadCount })}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 ${connected ? 'border-success/15 bg-success/10 text-app' : 'border-app-border text-app-muted'}`}
            title={t('supportChat.connectionStatus')}
          >
            <span
              className={`size-2 rounded-full ${connected ? 'bg-success' : 'bg-app-muted/40'}`}
              aria-hidden="true"
            />
            {t(connected ? 'supportChat.online' : 'supportChat.reconnecting')}
          </span>
          {user?.role === 'ADMIN' && (
            <Link className="support-button" to={ROUTE_PATHS.supportChatSettings}>
              <Settings2 size={16} aria-hidden="true" />
              {t('supportChat.settings')}
            </Link>
          )}
          <RefreshButton
            onClick={() => void reload().catch((error) => notify(error.message, 'error'))}
          />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 gap-3">
        <div
          className={`${!selectedId || inboxOpen ? 'flex' : 'hidden'} border-app-border bg-surface shadow-card min-h-0 w-full overflow-hidden rounded-xl border md:flex md:w-80 md:shrink-0 xl:w-[360px] 2xl:w-[400px] [&>aside]:w-full`}
        >
          <ConversationList
            page={page}
            filter={filter}
            onFilter={setFilter}
            selectedId={selectedId}
            onSelect={(c) => {
              setSelectedId(c.id)
              setInboxOpen(false)
            }}
            settings={settings}
            buildings={buildings}
          />
        </div>
        {selectedId ? (
          <div className={`${inboxOpen ? 'hidden md:flex' : 'flex'} min-h-0 min-w-0 flex-1`}>
            <SupportChatWorkspace
              key={selectedId}
              conversationId={selectedId}
              replies={replies}
              active={splitView || !inboxOpen}
              onChanged={() => {
                void reload().catch((error) => notify(error.message, 'error'))
              }}
              onOpenInbox={() => setInboxOpen(true)}
            />
          </div>
        ) : (
          <ConversationEmptyState />
        )}
      </div>
    </div>
  )
}
