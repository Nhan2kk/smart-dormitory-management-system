import { Bot, MessageSquareText, Plus, Search, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChatAiConversation } from '../../../common/types'

interface ChatConversationListProps {
  conversations: ChatAiConversation[]
  selectedConversationId: string | null
  mobileOpen: boolean
  onSelectConversation: (conversationId: string) => void
  onStartNewConversation: () => void
  onDeleteConversation: (conversationId: string) => void
  onMobileClose: () => void
}

export function ChatConversationList({
  conversations,
  selectedConversationId,
  mobileOpen,
  onSelectConversation,
  onStartNewConversation,
  onDeleteConversation,
  onMobileClose,
}: ChatConversationListProps) {
  const { t, i18n } = useTranslation()
  const [searchTerm, setSearchTerm] = useState('')
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const filteredConversations = useMemo(() => {
    const normalizedSearchTerm = searchTerm.trim().toLocaleLowerCase(locale)
    return conversations.filter((conversation) =>
      conversation.title.toLocaleLowerCase(locale).includes(normalizedSearchTerm),
    )
  }, [conversations, locale, searchTerm])

  const formatConversationTime = (value: string) => {
    const date = new Date(value)
    const today = new Date()
    return date.toDateString() === today.toDateString()
      ? new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date)
      : new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).format(date)
  }

  return (
    <aside
      className={`${mobileOpen ? 'absolute inset-0 z-20 flex' : 'hidden'} border-app-border bg-surface min-h-0 w-full shrink-0 flex-col overflow-hidden rounded-xl border lg:static lg:flex lg:w-[320px] xl:w-[360px]`}
    >
      <div className="border-app-border shrink-0 border-b p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="soft-primary flex size-9 items-center justify-center rounded-lg">
              <Bot size={19} />
            </span>
            <h2 className="text-app text-sm font-semibold">{t('chatAssistant.historyTitle')}</h2>
          </div>
          <button
            type="button"
            className="text-app-muted interactive-muted rounded-lg p-2 lg:hidden"
            aria-label={t('common.close')}
            onClick={onMobileClose}
          >
            <X size={18} />
          </button>
        </div>
        <button
          type="button"
          className="bg-primary text-on-primary flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 font-semibold"
          onClick={() => {
            onStartNewConversation()
            onMobileClose()
          }}
        >
          <Plus size={17} />
          {t('chatAssistant.newConversation')}
        </button>
        <label className="focus-group border-app-border bg-surface mt-3 flex items-center h-[var(--control-height)] rounded-[var(--control-radius)] border px-3">
          <Search className="text-app-muted shrink-0" size={16} />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={t('chatAssistant.searchPlaceholder')}
            className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
          />
        </label>
      </div>

      <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto p-2">
        {filteredConversations.map((conversation) => {
          const selected = conversation.id === selectedConversationId
          const lastMessage = conversation.messages.at(-1)
          return (
            <div
              key={conversation.id}
              className={`${selected ? 'soft-primary' : 'interactive-muted'} group mb-1 flex items-start gap-2 rounded-lg p-2`}
            >
              <button
                type="button"
                className="flex min-w-0 flex-1 items-start gap-2 text-left"
                onClick={() => {
                  onSelectConversation(conversation.id)
                  onMobileClose()
                }}
              >
                <span className="border-app-border bg-surface mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border">
                  <MessageSquareText className="text-primary" size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-app truncate font-semibold">{conversation.title}</span>
                    <span className="text-app-muted shrink-0">
                      {formatConversationTime(conversation.updatedAt)}
                    </span>
                  </span>
                  <span className="text-app-muted mt-0.5 block truncate">
                    {lastMessage?.content ??
                      (conversation.messageCount
                        ? t('chatAssistant.messageCount', { count: conversation.messageCount })
                        : t('chatAssistant.emptyConversation'))}
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="text-app-muted hover:text-danger rounded-md p-1 opacity-100 transition lg:opacity-0 lg:group-hover:opacity-100"
                aria-label={t('chatAssistant.deleteConversation')}
                onClick={() => onDeleteConversation(conversation.id)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          )
        })}
        {!filteredConversations.length && (
          <div className="text-app-muted flex h-full min-h-40 flex-col items-center justify-center px-4 text-center">
            <MessageSquareText size={28} strokeWidth={1.5} />
            <p className="mt-2">{t('chatAssistant.noConversations')}</p>
          </div>
        )}
      </div>
    </aside>
  )
}
