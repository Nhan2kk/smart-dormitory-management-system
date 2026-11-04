import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import type { ChatConversation, ChatQuickReply, ChatStudentContext } from '../../../common/types'
import { hasPermission } from '../../../common/utils/permission'
import { PERMISSIONS } from '../../../common/constants'
import { supportChatApi } from '../api/support-chat.api'
import { useSupportChat } from '../hooks/useSupportChat'
import { ChatThread } from './ChatThread'
import { ChatComposer } from './ChatComposer'
import { AssigneeBar } from './AssigneeBar'
import { StudentInfoPanel } from './StudentInfoPanel'
import { CreateMaintenanceDialog } from './CreateMaintenanceDialog'
export function SupportChatWorkspace({
  conversationId,
  replies,
  onChanged,
  onBack,
}: {
  conversationId: string
  replies: ChatQuickReply[]
  onChanged: (c: ChatConversation) => void
  onBack: () => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const chat = useSupportChat(false, conversationId)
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
    <div className="flex min-h-0 min-w-0 flex-1">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        {chat.conversation ? (
          <>
            <div className="border-app-border flex items-center gap-2 border-b px-4 py-3 font-medium">
              <button className="support-button md:hidden" onClick={onBack}>
                {t('supportChat.previous')}
              </button>
              <span className="min-w-0 flex-1 truncate">
                {chat.conversation.studentName} · {chat.conversation.studentCode}
              </span>
              <button className="support-button xl:hidden" onClick={() => setInfoOpen((v) => !v)}>
                {t('supportChat.studentInfo')}
              </button>
            </div>
            <AssigneeBar conversation={chat.conversation} canReply={canReply} onChanged={changed} />
            <ChatThread {...chat} student={false} onLoadMore={chat.loadMore} onRetry={chat.retry} />
            {canReply ? (
              <ChatComposer
                staff
                onSend={chat.send}
                replies={replies}
                disabled={chat.conversation.status === 'CLOSED'}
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
      <div
        className={`${infoOpen ? 'flex w-60 max-w-[45%]' : 'hidden'} min-h-0 xl:flex xl:w-64 [&>aside]:flex-1`}
      >
        <StudentInfoPanel
          context={context}
          canCreateMaintenance={canReply && hasPermission(user, PERMISSIONS.MAINTENANCE_PROCESS)}
          onCreateMaintenance={() => setMaintenanceOpen(true)}
        />
      </div>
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
