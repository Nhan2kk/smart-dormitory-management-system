import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { PageSkeleton, Skeleton, SkeletonList } from '../../../common/components'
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

  // Sinh viên dùng đầu trang kiểu website của cổng sinh viên; quản lý giữ tiêu đề cũ.
  const title =
    user?.role === 'STUDENT' ? (
      <StudentSectionHeader itemId="student-chat-assistant" title={t('chatAssistant.title')} />
    ) : (
      <h1 className="text-app text-[22px] font-semibold">{t('chatAssistant.title')}</h1>
    )

  useEffect(() => {
    if (chat.loadError) notify(getErrorMessage(chat.loadError), 'error')
  }, [chat.loadError, notify])

  // Đang tải: cả trang là khung chờ (danh sách hội thoại bên trái, khung chat và ô nhập bên phải).
  if (chat.isLoadingBootstrap) {
    return (
      <PageSkeleton className="relative flex h-full min-h-0 flex-col gap-3 text-[13px]">
        <header className="flex min-h-14 shrink-0 items-center">{title}</header>
        <div className="relative flex min-h-0 flex-1 gap-3">
          <SkeletonList items={7} className="hidden shrink-0 lg:flex lg:w-[320px] xl:w-[360px]" />
          <section className="border-app-border bg-surface flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border">
            <div className="border-app-border flex h-14 shrink-0 items-center gap-3 border-b px-4">
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-4 w-48" />
            </div>
            <div className="flex flex-1 flex-col gap-4 overflow-hidden p-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`flex gap-2 ${i % 2 ? 'justify-end' : ''}`}>
                  {i % 2 === 0 && <Skeleton className="h-8 w-8 shrink-0 rounded-full" />}
                  <Skeleton className={`h-16 rounded-2xl ${i % 2 ? 'w-1/3' : 'w-1/2'}`} />
                </div>
              ))}
            </div>
            <div className="border-app-border shrink-0 border-t p-3">
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          </section>
        </div>
      </PageSkeleton>
    )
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
      <header className="flex min-h-14 shrink-0 items-center">{title}</header>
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
