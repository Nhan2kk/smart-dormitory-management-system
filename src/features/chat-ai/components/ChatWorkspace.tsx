import {
  Bot,
  Database,
  FileText,
  Loader2,
  Menu,
  Send,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { TypingDots } from '../../../common/components/TypingDots/TypingDots'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChatAiBootstrap, ChatAiConversation } from '../../../common/types'
import { ChatDataBlockView } from './ChatDataBlockView'

interface ChatWorkspaceProps {
  bootstrap: ChatAiBootstrap
  conversation: ChatAiConversation | null
  userInitials: string
  isSendingMessage: boolean
  /** Đang tải tin nhắn của cuộc trò chuyện cũ từ server. */
  isLoadingMessages?: boolean
  onOpenHistory: () => void
  onSendQuestion: (question: string) => Promise<void>
  onRateAnswer: (messageId: string, interactionId: string, rating: 1 | 5) => Promise<void>
  /** Nút phụ ở cuối thanh tiêu đề (vd mở toàn trang, đóng khung chat nổi). */
  actions?: ReactNode
}

export function ChatWorkspace({
  bootstrap,
  conversation,
  userInitials,
  isSendingMessage,
  isLoadingMessages = false,
  onOpenHistory,
  onSendQuestion,
  onRateAnswer,
  actions,
}: ChatWorkspaceProps) {
  const { t, i18n } = useTranslation()
  const [question, setQuestion] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.messages, isSendingMessage])

  const sendCurrentQuestion = async (value = question) => {
    const normalizedQuestion = value.trim()
    if (!normalizedQuestion || isSendingMessage || !bootstrap.enabled) return
    setQuestion('')
    await onSendQuestion(normalizedQuestion)
  }

  const formatMessageTime = (value: string) =>
    new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(value))

  return (
    <section className="border-app-border bg-surface flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border">
      <header className="border-app-border flex h-16 shrink-0 items-center gap-3 border-b px-4">
        <button
          type="button"
          className="text-app-muted interactive-muted rounded-lg p-2 lg:hidden"
          aria-label={t('chatAssistant.openHistory')}
          onClick={onOpenHistory}
        >
          <Menu size={19} />
        </button>
        <span className="soft-primary flex size-10 shrink-0 items-center justify-center rounded-full">
          <Bot size={21} />
        </span>
        <div className="min-w-0">
          <h2 className="text-app truncate text-sm font-semibold">{t('chatAssistant.botName')}</h2>
          <p
            className={`${bootstrap.enabled ? 'text-success' : 'text-warning'} flex items-center gap-1.5`}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {t(bootstrap.enabled ? 'chatAssistant.online' : 'chatAssistant.offline')}
          </p>
        </div>
        {bootstrap.dataScope && (
          <span
            className="soft-primary ml-auto hidden items-center gap-1.5 rounded-full px-2.5 py-1 font-medium sm:flex"
            title={t(`chatAssistant.data.scopeHint.${bootstrap.dataScope}`)}
          >
            <ShieldCheck size={14} />
            {t(`chatAssistant.data.scope.${bootstrap.dataScope}`)}
          </span>
        )}
        {actions && (
          <div
            className={`flex shrink-0 items-center gap-1 ${bootstrap.dataScope ? '' : 'ml-auto'}`}
          >
            {actions}
          </div>
        )}
      </header>

      <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col justify-end gap-4">
          {isLoadingMessages && (
            <div className="text-app-muted flex flex-1 items-center justify-center gap-2 py-8">
              <Loader2 className="animate-spin" size={16} />
              {t('chatAssistant.loadingMessages')}
            </div>
          )}
          {!isLoadingMessages && !conversation?.messages.length && (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <span className="soft-primary flex size-16 items-center justify-center rounded-full">
                <Bot size={30} />
              </span>
              <h3 className="text-app mt-4 text-sm font-semibold">
                {t('chatAssistant.welcomeTitle')}
              </h3>
              <p className="text-app-muted mt-2 max-w-xl leading-5">{bootstrap.welcomeMessage}</p>
              <div className="mt-5 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
                {bootstrap.quickQuestions.map((quickQuestion) => (
                  <button
                    key={quickQuestion.id}
                    type="button"
                    disabled={!bootstrap.enabled}
                    className="border-app-border bg-surface text-app interactive-muted rounded-lg border px-3 py-3 text-left font-medium disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => void sendCurrentQuestion(t(quickQuestion.textKey))}
                  >
                    {t(quickQuestion.textKey)}
                  </button>
                ))}
              </div>
              {!!bootstrap.dataQuickQuestions?.length && bootstrap.dataScope && (
                <div className="mt-5 w-full max-w-2xl">
                  <p className="text-app-muted mb-2 flex items-center justify-center gap-1.5 font-medium">
                    <Database size={14} />
                    {t(`chatAssistant.data.suggestionsTitle.${bootstrap.dataScope}`)}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {bootstrap.dataQuickQuestions.map((quickQuestion) => (
                      <button
                        key={quickQuestion.id}
                        type="button"
                        disabled={!bootstrap.enabled}
                        className="border-app-border bg-surface text-app interactive-muted rounded-lg border border-dashed px-3 py-3 text-left font-medium disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() => void sendCurrentQuestion(t(quickQuestion.textKey))}
                      >
                        {t(quickQuestion.textKey)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {conversation?.messages.map((message) =>
            message.role === 'user' ? (
              <div
                key={message.id}
                className="ml-auto flex max-w-[90%] items-end gap-2 sm:max-w-[78%]"
              >
                <div className="min-w-0">
                  <div className="soft-primary text-app whitespace-pre-wrap rounded-xl rounded-br-sm px-3 py-2.5 leading-5">
                    {message.content}
                  </div>
                  <p className="text-app-muted mt-1 text-right">
                    {formatMessageTime(message.createdAt)}
                  </p>
                </div>
                <span className="bg-primary text-on-primary flex size-8 shrink-0 items-center justify-center rounded-full font-semibold">
                  {userInitials}
                </span>
              </div>
            ) : (
              <div key={message.id} className="flex max-w-[96%] items-start gap-2 sm:max-w-[82%]">
                <span className="soft-primary flex size-8 shrink-0 items-center justify-center rounded-full">
                  <Bot size={17} />
                </span>
                <div className="min-w-0">
                  <div className="bg-surface-muted text-app whitespace-pre-wrap rounded-xl rounded-tl-sm px-3 py-2.5 leading-5">
                    {message.dataAnswer && message.dataScope && (
                      <span className="soft-primary mb-2 flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 font-medium">
                        <ShieldCheck size={13} />
                        {t(`chatAssistant.data.scope.${message.dataScope}`)}
                      </span>
                    )}
                    {message.content}
                    {!!message.dataBlocks?.length && (
                      <div className="border-app-border mt-3 space-y-2 whitespace-normal border-t pt-3">
                        {message.dataBlocks.map((block, index) => (
                          <ChatDataBlockView key={`${message.id}-block-${index}`} block={block} />
                        ))}
                      </div>
                    )}
                    {!!message.citations?.length && (
                      <div className="border-app-border mt-3 space-y-2 border-t pt-3">
                        {message.citations.map((citation) => (
                          <div
                            key={`${message.id}-${citation.sourceId}`}
                            className="border-app-border bg-surface rounded-lg border p-2.5"
                          >
                            <p className="text-primary flex items-center gap-2 font-semibold">
                              <FileText size={15} />
                              {citation.filename}
                            </p>
                            <p className="text-app-muted mt-1 whitespace-pre-wrap">
                              {citation.excerpt}
                            </p>
                            {(citation.pageNumber || citation.section) && (
                              <p className="text-app-muted mt-1">
                                {citation.pageNumber
                                  ? t('chatAssistant.pageNumber', { page: citation.pageNumber })
                                  : citation.section}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    <span className="text-app-muted mr-1">
                      {formatMessageTime(message.createdAt)}
                    </span>
                    {message.interactionId && (
                      <>
                        <button
                          type="button"
                          className={`${message.feedbackRating === 5 ? 'soft-success' : 'text-app-muted interactive-muted'} rounded-md p-1.5`}
                          aria-label={t('chatAssistant.helpful')}
                          onClick={() =>
                            void onRateAnswer(message.id, message.interactionId as string, 5)
                          }
                        >
                          <ThumbsUp size={14} />
                        </button>
                        <button
                          type="button"
                          className={`${message.feedbackRating === 1 ? 'soft-danger' : 'text-app-muted interactive-muted'} rounded-md p-1.5`}
                          aria-label={t('chatAssistant.notHelpful')}
                          onClick={() =>
                            void onRateAnswer(message.id, message.interactionId as string, 1)
                          }
                        >
                          <ThumbsDown size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ),
          )}

          {isSendingMessage && (
            <div className="flex items-start gap-2">
              <span className="soft-primary flex size-8 items-center justify-center rounded-full">
                <Bot size={17} />
              </span>
              <div className="bg-surface-muted text-primary flex h-9 items-center rounded-xl rounded-tl-sm px-3.5">
                <TypingDots label={t('chatAssistant.thinking')} />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <footer className="border-app-border shrink-0 border-t p-3 sm:p-4">
        <div className="mx-auto max-w-4xl">
          <div className="focus-group border-app-border bg-surface flex items-end gap-2 rounded-xl border p-2">
            <textarea
              rows={1}
              maxLength={2000}
              value={question}
              disabled={!bootstrap.enabled || isSendingMessage}
              placeholder={
                bootstrap.enabled
                  ? t('chatAssistant.inputPlaceholder')
                  : t('chatAssistant.disabledPlaceholder')
              }
              className="text-app app-scrollbar max-h-28 min-h-9 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 outline-none disabled:cursor-not-allowed"
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void sendCurrentQuestion()
                }
              }}
            />
            <button
              type="button"
              className="bg-primary text-on-primary flex size-9 shrink-0 items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!question.trim() || !bootstrap.enabled || isSendingMessage}
              aria-label={t('chatAssistant.send')}
              onClick={() => void sendCurrentQuestion()}
            >
              <Send size={17} />
            </button>
          </div>
          <p className="text-app-muted mt-2 text-center">{t('chatAssistant.disclaimer')}</p>
        </div>
      </footer>
    </section>
  )
}
