import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { LoadingOverlay } from '../../../common/components/LoadingOverlay'
import { getErrorMessage } from '../../../common/services/interceptor'
import { ChatConversationList } from '../components/ChatConversationList'
import { ChatWorkspace } from '../components/ChatWorkspace'
import { useChatAiConversations } from '../hooks/useChatAiConversations'

export function ChatAiPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const [historyOpen, setHistoryOpen] = useState(false)
  const chat = useChatAiConversations(user?.id ?? 'anonymous')
  const userInitials = useMemo(
    () =>
      (user?.fullName ?? user?.username ?? '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(-2)
        .map((part) => part[0])
        .join('')
        .toLocaleUpperCase() || 'U',
    [user?.fullName, user?.username],
  )

  useEffect(() => {
    if (chat.loadError) notify(getErrorMessage(chat.loadError), 'error')
  }, [chat.loadError, notify])

  if (chat.isLoadingBootstrap) {
    return <LoadingOverlay className="h-full" title={t('chatAssistant.loading')} />
  }

  if (!chat.bootstrap) {
    return (
      <div className="border-app-border bg-surface text-app-muted flex h-full items-center justify-center rounded-xl border p-5 text-center">
        {t('chatAssistant.loadFailed')}
      </div>
    )
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col gap-3 text-[13px]">
      <header className="shrink-0 h-14 flex items-center">
        <h1 className="text-app text-[22px] font-semibold">{t('chatAssistant.title')}</h1>
      </header>
      <div className="relative flex min-h-0 flex-1 gap-3">
        <ChatConversationList
          conversations={chat.conversations}
          selectedConversationId={chat.selectedConversationId}
          mobileOpen={historyOpen}
          onSelectConversation={chat.selectConversation}
          onStartNewConversation={chat.startNewConversation}
          onDeleteConversation={(conversationId) => {
            chat.deleteConversation(conversationId).catch((error: unknown) => {
              notify(getErrorMessage(error), 'error')
            })
          }}
          onMobileClose={() => setHistoryOpen(false)}
        />
        <ChatWorkspace
          bootstrap={chat.bootstrap}
          conversation={chat.selectedConversation}
          userInitials={userInitials}
          isSendingMessage={chat.isSendingMessage}
          isLoadingMessages={chat.isLoadingMessages}
          onOpenHistory={() => setHistoryOpen(true)}
          onSendQuestion={async (question) => {
            try {
              await chat.sendQuestion(question)
            } catch (error) {
              notify(getErrorMessage(error), 'error')
            }
          }}
          onRateAnswer={async (messageId, interactionId, rating) => {
            try {
              await chat.rateAnswer(messageId, interactionId, rating)
              notify(t('chatAssistant.feedbackSaved'), 'success')
            } catch (error) {
              notify(getErrorMessage(error), 'error')
            }
          }}
        />
      </div>
    </div>
  )
}
