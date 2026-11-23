import { useEffect, useState } from 'react'
import { Info, MessagesSquare } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import type { ChatConversation, ChatQuickReply, ChatStudentContext } from '../../../common/types'
import { hasPermission } from '../../../common/utils/permission'
import { PERMISSIONS } from '../../../common/constants'
import { Modal } from '../../../common/components/Modal'
import { supportChatApi } from '../api/support-chat.api'
import { useSupportChat } from '../hooks/useSupportChat'
import { ChatThread } from './ChatThread'
import { ChatComposer } from './ChatComposer'
import { AssigneeBar } from './AssigneeBar'
import { StudentInfoPanel } from './StudentInfoPanel'
import { CreateMaintenanceDialog } from './CreateMaintenanceDialog'
import { ChatAvatar } from './ChatAvatar'
export function SupportChatWorkspace({
  conversationId,
  replies,
  onChanged,
  onOpenInbox,
  active = true,
}: {
  conversationId: string
  replies: ChatQuickReply[]
  onChanged: (c: ChatConversation) => void
  onOpenInbox: () => void
  active?: boolean
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const chat = useSupportChat(false, conversationId, active)
  const [context, setContext] = useState<ChatStudentContext | null>(null)
  const [maintenanceOpen, setMaintenanceOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const canReply = hasPermission(user, PERMISSIONS.CHAT_REPLY)
  useEffect(() => {
    let active = true
    void supportChatApi
      .detail(conversationId)
      .then((r) => {
        if (active) setContext(r.student)
      })
      .catch((error) => notify(error.message, 'error'))
    return () => {
      active = false
    }
  }, [conversationId, notify])
  const changed = (c: ChatConversation) => {
    chat.setConversation(c)
    onChanged(c)
  }
  return (
    <div className="border-app-border bg-surface shadow-card flex min-h-0 min-w-0 flex-1 overflow-hidden rounded-xl border">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        {chat.conversation ? (
          <>
            <div className="border-app-border flex shrink-0 items-center gap-3 border-b px-4 py-3">
              <ChatAvatar
                name={chat.conversation.studentName}
                url={chat.conversation.studentAvatarUrl}
              />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-[14px] font-semibold">
                  {chat.conversation.studentName}
                </h2>
                <p className="text-app-muted mt-0.5 truncate text-[13px]">
                  {chat.conversation.studentCode} ·{' '}
                  {chat.conversation.roomCode
                    ? [chat.conversation.roomCode, chat.conversation.buildingName]
                        .filter(Boolean)
                        .join(' · ')
                    : t('supportChat.noRoom')}
                </p>
              </div>
              <span
                className={`hidden rounded-full px-2.5 py-1 text-[13px] font-medium sm:inline-flex ${chat.conversation.status === 'CLOSED' ? 'bg-success/10 text-success' : 'bg-primary/5 text-primary'}`}
              >
                {t(
                  chat.conversation.status === 'CLOSED' ? 'supportChat.closed' : 'supportChat.open',
                )}
              </span>
              <button
                type="button"
                className="text-app-muted hover:bg-surface-muted hover:text-primary grid size-9 shrink-0 place-items-center rounded-xl md:hidden"
                onClick={onOpenInbox}
                aria-label={t('supportChat.conversations')}
                title={t('supportChat.conversations')}
              >
                <MessagesSquare size={19} />
              </button>
              <button
                type="button"
                className="text-app-muted hover:bg-surface-muted hover:text-primary grid size-9 shrink-0 place-items-center rounded-xl"
                onClick={() => setInfoOpen(true)}
                aria-label={t('supportChat.studentInfo')}
                title={t('supportChat.studentInfo')}
              >
                <Info size={19} />
              </button>
            </div>
            <AssigneeBar conversation={chat.conversation} canReply={canReply} onChanged={changed} />
            <ChatThread
              {...chat}
              student={false}
              active={active}
              onLoadMore={chat.loadMore}
              onRetry={chat.retry}
            />
            {canReply ? (
              <ChatComposer
                staff
                onSend={chat.send}
                onTyping={chat.notifyTyping}
                replies={replies}
                disabled={!active || chat.conversation.status === 'CLOSED'}
                otherAssignee={
                  chat.conversation.assignedEmployeeId !== user?.id
                    ? chat.conversation.assignedEmployeeName
                    : null
                }
              />
            ) : (
              <p className="text-app-muted p-3 text-center text-sm">
                {t('supportChat.noPermission')}
              </p>
            )}
          </>
        ) : (
          <p className="text-app-muted m-auto p-4 text-center">{t('supportChat.loading')}</p>
        )}
      </section>
      {infoOpen && (
        <Modal
          className="system-accent"
          title={t('supportChat.studentInfo')}
          size="sm"
          onClose={() => setInfoOpen(false)}
        >
          <StudentInfoPanel
            context={context}
            avatarUrl={chat.conversation?.studentAvatarUrl}
            canCreateMaintenance={canReply && hasPermission(user, PERMISSIONS.MAINTENANCE_PROCESS)}
            onCreateMaintenance={() => {
              setInfoOpen(false)
              setMaintenanceOpen(true)
            }}
          />
        </Modal>
      )}
      {maintenanceOpen && chat.conversation && (
        <CreateMaintenanceDialog
          conversation={chat.conversation}
          messages={chat.messages}
          onClose={() => setMaintenanceOpen(false)}
          onCreated={() => {
            void chat.refresh().catch((error) => notify(error.message, 'error'))
            void supportChatApi
              .detail(conversationId)
              .then((r) => setContext(r.student))
              .catch((error) => notify(error.message, 'error'))
          }}
        />
      )}
    </div>
  )
}
