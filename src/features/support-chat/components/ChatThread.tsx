import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChatConversation, ChatMessage } from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'

export function ChatThread({
  messages,
  conversation,
  student,
  loading,
  hasMore,
  onLoadMore,
  onRetry,
}: {
  messages: ChatMessage[]
  conversation: ChatConversation | null
  student: boolean
  loading: boolean
  hasMore: boolean
  onLoadMore: () => Promise<void>
  onRetry: (message: ChatMessage) => void
}) {
  const { t, i18n } = useTranslation()
  const area = useRef<HTMLDivElement>(null)
  const lastId = useRef<string | undefined>(undefined)
  const loadingMore = useRef(false)
  const locale = i18n.language === 'en' ? 'en-GB' : 'vi-VN'
  useEffect(() => {
    const element = area.current
    const latest = messages.at(-1)?.id
    if (element && latest !== lastId.current && !loadingMore.current)
      element.scrollTop = element.scrollHeight
    lastId.current = latest
  }, [messages])
  const more = async () => {
    const element = area.current
    if (!element || loadingMore.current || !hasMore) return
    loadingMore.current = true
    const height = element.scrollHeight
    await onLoadMore()
    requestAnimationFrame(() => {
      element.scrollTop += element.scrollHeight - height
      loadingMore.current = false
    })
  }
  return (
    <div
      ref={area}
      className="support-thread app-scrollbar"
      role="log"
      aria-live="polite"
      onScroll={() => {
        if ((area.current?.scrollTop ?? 100) < 32) void more()
      }}
    >
      {hasMore && (
        <button className="support-button mx-auto" onClick={() => void more()}>
          {t('supportChat.loadMore')}
        </button>
      )}
      {loading && <p className="text-app-muted p-4 text-center">{t('supportChat.loading')}</p>}
      {!loading && !messages.length && (
        <p className="text-app-muted p-4 text-center">{t('supportChat.emptyMessages')}</p>
      )}
      {messages.map((message, index) => {
        const date = new Date(message.createdAt).toLocaleDateString(locale)
        const own = message.senderRole === (student ? 'STUDENT' : 'STAFF')
        const readAt = student ? conversation?.staffLastReadAt : conversation?.studentLastReadAt
        const seen = readAt && Date.parse(readAt) >= Date.parse(message.createdAt)
        const system = message.type === 'SYSTEM'
        return (
          <div key={message.clientMessageId}>
            {(index === 0 ||
              new Date(messages[index - 1].createdAt).toLocaleDateString(locale) !== date) && (
              <p className="text-app-muted py-3 text-center text-xs">{date}</p>
            )}
            {system ? (
              <p className="support-system">{localizeSystemText(message.content, t)}</p>
            ) : (
              <div
                className={`support-message ${own ? 'is-own' : ''} ${message.type === 'NOTE' ? 'is-note' : ''}`}
              >
                <div className="mb-1 text-xs font-medium">
                  {message.type === 'NOTE' ? `${t('supportChat.note')} · ` : ''}
                  {message.senderName}
                </div>
                {message.content && (
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                )}
                {message.attachments.map((file) => (
                  <a
                    key={file.id}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 block underline"
                  >
                    {file.contentType.startsWith('image/') ? (
                      <img
                        src={file.url}
                        alt={file.fileName}
                        loading="lazy"
                        className="max-h-56 max-w-full rounded-lg object-contain"
                      />
                    ) : (
                      file.fileName
                    )}
                  </a>
                ))}
                <div className="mt-2 flex items-center justify-end gap-2 text-xs opacity-75">
                  <time dateTime={message.createdAt}>
                    {new Date(message.createdAt).toLocaleTimeString(locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                  {own && message.type !== 'NOTE' && (
                    <span>
                      {t(
                        `supportChat.${message.delivery === 'sending' ? 'sending' : message.delivery === 'failed' ? 'failed' : seen ? 'seen' : 'sent'}`,
                      )}
                    </span>
                  )}
                  {message.delivery === 'failed' && (
                    <button className="font-semibold underline" onClick={() => onRetry(message)}>
                      {t('supportChat.retry')}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
