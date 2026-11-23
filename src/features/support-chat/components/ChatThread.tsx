import { Check, CheckCheck, FileText, Headset, LockKeyhole } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { TypingDots } from '../../../common/components/TypingDots/TypingDots'
import { FilePreviewLink } from '../../../common/components'
import type { ChatConversation, ChatMessage } from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'
import { ChatAvatar } from './ChatAvatar'
import { canGroupChatMessages, CHAT_MESSAGE_GROUP_WINDOW_MS } from '../utils/chat-state'

export function ChatThread({
  messages,
  conversation,
  student,
  loading,
  hasMore,
  onLoadMore,
  onRetry,
  greeting,
  active = true,
  peerTyping = null,
}: {
  messages: ChatMessage[]
  conversation: ChatConversation | null
  student: boolean
  loading: boolean
  hasMore: boolean
  onLoadMore: () => Promise<void>
  onRetry: (message: ChatMessage) => void
  greeting?: string
  active?: boolean
  /** Tên bên kia đang soạn tin; có thì hiện dấu ba chấm cuối khung chat. */
  peerTyping?: string | null
}) {
  const { t, i18n } = useTranslation()
  const area = useRef<HTMLDivElement>(null)
  const lastId = useRef<string | undefined>(undefined)
  const wasActive = useRef(false)
  const loadingMore = useRef(false)
  const locale = i18n.language === 'en' ? 'en-GB' : 'vi-VN'
  useEffect(() => {
    const element = area.current
    const latest = messages.at(-1)?.id
    if (
      active &&
      element &&
      (latest !== lastId.current || !wasActive.current) &&
      !loadingMore.current
    )
      element.scrollTop = element.scrollHeight
    if (active) lastId.current = latest
    wasActive.current = active
  }, [messages, active])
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
      className={`app-scrollbar flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto p-3 text-[13px] sm:p-4 ${student ? 'bg-surface' : 'bg-surface-muted/45'}`}
      role="log"
      aria-live="polite"
      aria-label={t('supportChat.messageHistory')}
      onScroll={() => {
        if ((area.current?.scrollTop ?? 100) < 32) void more()
      }}
    >
      {hasMore && (
        <button
          type="button"
          className="support-button mx-auto mb-2 shrink-0 bg-surface"
          onClick={() => void more()}
        >
          {t('supportChat.loadMore')}
        </button>
      )}
      {loading && <p className="text-app-muted p-4 text-center">{t('supportChat.loading')}</p>}
      {!loading && !messages.length && (
        <div className="my-auto flex flex-col items-center px-4 py-8 text-center">
          <span className="bg-primary/5 text-primary mb-4 grid size-14 place-items-center rounded-2xl">
            <Headset size={26} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <p className="max-w-80 text-[14px] font-semibold leading-relaxed">
            {greeting ? localizeSystemText(greeting, t) : t('supportChat.startConversation')}
          </p>
          <p className="text-app-muted mt-2 leading-relaxed">{t('supportChat.emptyMessages')}</p>
        </div>
      )}
      {messages.map((message, index) => {
        const fullDate = new Date(message.createdAt).toLocaleDateString(locale)
        const date = student
          ? new Date(message.createdAt).toLocaleDateString(locale, {
              day: '2-digit',
              month: '2-digit',
            })
          : fullDate
        const previous = messages[index - 1]
        const newDay =
          !previous || new Date(previous.createdAt).toLocaleDateString(locale) !== fullDate
        const grouped = canGroupChatMessages(previous, message)
        const endsGroup = !canGroupChatMessages(message, messages[index + 1])
        const timeBreak =
          !newDay &&
          Date.parse(message.createdAt) - Date.parse(previous.createdAt) >
            CHAT_MESSAGE_GROUP_WINDOW_MS
        const time = new Date(message.createdAt).toLocaleTimeString(locale, {
          hour: '2-digit',
          minute: '2-digit',
        })
        const own = message.senderRole === (student ? 'STUDENT' : 'STAFF')
        const readAt = student ? conversation?.staffLastReadAt : conversation?.studentLastReadAt
        const seen = readAt && Date.parse(readAt) >= Date.parse(message.createdAt)
        const note = message.type === 'NOTE'
        return (
          <div key={message.clientMessageId} className="shrink-0">
            {(newDay || timeBreak) && (
              <div
                className="text-app-muted my-4 flex items-center gap-3"
                aria-label={newDay ? fullDate : time}
              >
                <span className="bg-app-border/70 h-px flex-1" />
                <span className="bg-primary/5 shrink-0 rounded-full px-3 py-1">
                  {newDay
                    ? new Date(message.createdAt).toDateString() === new Date().toDateString()
                      ? t('supportChat.todayDate', { date })
                      : date
                    : time}
                </span>
                <span className="bg-app-border/70 h-px flex-1" />
              </div>
            )}
            {message.type === 'SYSTEM' ? (
              <p className="text-app-muted mx-auto max-w-[95%] px-3 py-2 text-center leading-relaxed [overflow-wrap:anywhere]">
                {localizeSystemText(message.content, t)}
              </p>
            ) : (
              <div
                className={`flex max-w-[92%] items-start gap-2 sm:max-w-[80%] ${own ? (student ? 'ml-auto justify-end' : 'ml-auto flex-row-reverse justify-start') : 'mr-auto'} ${grouped ? (student ? 'mt-0.5' : 'mt-1') : 'mt-3'}`}
              >
                {/* Phía quản lý nhiều nhân viên cùng trả lời, nên tin của mình cũng có avatar (bên phải). */}
                {(!own || !student) &&
                  (grouped ? (
                    <span className="w-7 shrink-0" />
                  ) : (
                    <ChatAvatar name={message.senderName} url={message.senderAvatarUrl} small />
                  ))}
                <div className="min-w-0">
                  {!grouped && (!own || !student || note) && (
                    <p
                      className={`mb-1.5 flex items-center gap-1.5 px-1 ${student ? 'text-app font-semibold' : 'text-app-muted font-medium'} ${own ? 'justify-end' : ''} ${note ? 'text-app' : ''}`}
                    >
                      {note && <LockKeyhole size={13} aria-hidden="true" />}
                      {note ? t('supportChat.note') : message.senderName}
                    </p>
                  )}
                  <div
                    className={`rounded-2xl px-3 py-1.5 leading-5 ${note ? 'bg-warning/10 border-warning/30 text-app border' : own ? 'bg-primary text-on-primary rounded-br-md' : student ? `bg-primary/10 text-app ${grouped ? 'rounded-tl-md' : ''} ${!endsGroup ? 'rounded-bl-md' : ''}` : 'border-app-border bg-surface text-app rounded-bl-md border'}`}
                  >
                    {message.content && (
                      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                        {message.content}
                      </p>
                    )}
                    {message.attachments.map((file) => (
                      // Cloudinary serves "raw" files as nameless octet-stream downloads, so open them
                      // in the shared preview dialog, which re-types the blob from the known MIME.
                      <FilePreviewLink
                        key={file.id}
                        href={file.url}
                        fileName={file.fileName}
                        mimeType={file.contentType}
                        className="mt-2 block max-w-full"
                      >
                        {file.contentType.startsWith('image/') ? (
                          <img
                            src={file.url}
                            alt={file.fileName}
                            loading="lazy"
                            className="max-h-56 max-w-full rounded-lg object-contain"
                          />
                        ) : (
                          <span className="flex items-center gap-2 underline underline-offset-2">
                            <FileText size={17} className="shrink-0" />
                            <span className="truncate">{file.fileName}</span>
                          </span>
                        )}
                      </FilePreviewLink>
                    ))}
                  </div>
                  {endsGroup && (
                    <div
                      className={`text-app-muted mt-1 flex flex-wrap items-center gap-1.5 px-1 ${own ? 'justify-end' : ''}`}
                    >
                      <time dateTime={message.createdAt}>{time}</time>
                      {own && !note && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`inline-flex items-center gap-1 ${student ? 'flex-row-reverse' : ''}`}
                          >
                            {!message.delivery &&
                              (seen ? (
                                <CheckCheck size={14} className="text-primary" aria-hidden="true" />
                              ) : (
                                <Check size={14} aria-hidden="true" />
                              ))}
                            {t(
                              `supportChat.${message.delivery === 'sending' ? 'sending' : message.delivery === 'failed' ? 'failed' : seen ? 'seen' : 'sent'}`,
                            )}
                          </span>
                        </>
                      )}
                      {message.delivery === 'failed' && (
                        <button
                          type="button"
                          className="text-primary font-medium underline"
                          onClick={() => onRetry(message)}
                        >
                          {t('supportChat.retry')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )
      })}
      {peerTyping && (
        <div className="flex items-end gap-2 px-1 pt-1">
          <div className="bg-surface-muted text-primary flex h-9 items-center rounded-2xl rounded-bl-sm px-3.5">
            <TypingDots label={t('supportChat.typing', { name: peerTyping })} />
          </div>
        </div>
      )}
    </div>
  )
}
