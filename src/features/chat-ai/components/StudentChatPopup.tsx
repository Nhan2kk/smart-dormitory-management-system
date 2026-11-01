import { Maximize2, X } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { Skeleton } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import { useChatAiConversations } from '../hooks/useChatAiConversations'
import { ChatWorkspace } from './ChatWorkspace'

/**
 * Khung chat nổi cạnh nút trợ lý AI của cổng sinh viên. Dùng chung hook và giao diện hội thoại với trang
 * Trợ lý AI nên lịch sử đồng bộ; nút phóng to mở trang đầy đủ (có danh sách cuộc trò chuyện).
 */
export function StudentChatPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const navigate = useNavigate()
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

  useEffect(() => {
    if (!open) return
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [open, onClose])

  const openFullPage = () => {
    onClose()
    void navigate(ROUTE_PATHS.studentChatAssistant)
  }
  const actions = (
    <>
      <button
        type="button"
        onClick={openFullPage}
        title={t('studentPortal.chatPopup.expand')}
        aria-label={t('studentPortal.chatPopup.expand')}
        className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
      >
        <Maximize2 size={16} />
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label={t('common.close')}
        className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
      >
        <X size={18} />
      </button>
    </>
  )

  return (
    <div
      role="dialog"
      aria-label={t('studentPortal.askAssistant')}
      hidden={!open}
      className="student-chat-popup"
    >
      {chat.isLoadingBootstrap ? (
        <div className="flex h-full flex-col gap-4 p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-16 w-3/4 rounded-2xl" />
          <Skeleton className="ml-auto h-12 w-1/2 rounded-2xl" />
          <Skeleton className="mt-auto h-12 w-full rounded-xl" />
        </div>
      ) : chat.bootstrap ? (
        <ChatWorkspace
          bootstrap={chat.bootstrap}
          conversation={chat.selectedConversation}
          userInitials={userInitials}
          isSendingMessage={chat.isSendingMessage}
          isLoadingMessages={chat.isLoadingMessages}
          onOpenHistory={openFullPage}
          actions={actions}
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
      ) : (
        <div className="flex h-full flex-col">
          <div className="flex justify-end p-2">{actions}</div>
          <p className="text-app-muted m-auto px-6 text-center text-sm">
            {t('chatAssistant.loadFailed')}
          </p>
        </div>
      )}
    </div>
  )
}
