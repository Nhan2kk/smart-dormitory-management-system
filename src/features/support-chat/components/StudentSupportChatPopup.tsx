import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type { ChatInfo } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
import { useSupportChat } from '../hooks/useSupportChat'
import { ChatThread } from './ChatThread'
import { ChatComposer } from './ChatComposer'
import { RatingCard } from './RatingCard'
export function StudentSupportChatPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [info, setInfo] = useState<ChatInfo | null>(null)
  const chat = useSupportChat(true, undefined, open)
  useEffect(() => {
    if (open)
      void supportChatApi
        .info()
        .then(setInfo)
        .catch((error) => notify(error.message, 'error'))
  }, [open, notify])
  return (
    <section
      hidden={!open}
      className="student-chat-popup support-popup"
      role="dialog"
      aria-label={t('supportChat.management')}
    >
      <header className="border-app-border flex items-center justify-between border-b p-3">
        <h2 className="font-semibold">{t('supportChat.management')}</h2>
        <button className="support-button" onClick={onClose} aria-label={t('common.close')}>
          <X size={18} />
        </button>
      </header>
      {info && (
        <div className="bg-surface-muted border-app-border border-b p-3 text-xs">
          <p>{info.greeting}</p>
          <p className="text-app-muted mt-1">
            {info.isWorkingHours
              ? t('supportChat.working')
              : t('supportChat.offHours', {
                  time: new Date(info.nextOpenAt).toLocaleString(
                    i18n.language === 'en' ? 'en-GB' : 'vi-VN',
                    {
                      timeZone: info.timezone,
                      hour: '2-digit',
                      minute: '2-digit',
                      day: '2-digit',
                      month: '2-digit',
                    },
                  ),
                })}
          </p>
          <p className="text-danger mt-1 font-medium">
            {info.emergencyHotline && `${t('supportChat.hotline')}: ${info.emergencyHotline}. `}
            {info.emergencyNote}
          </p>
        </div>
      )}
      {chat.conversation?.assignedEmployeeName && (
        <p className="text-success px-3 py-2 text-xs">
          {t('supportChat.supporting', { name: chat.conversation.assignedEmployeeName })}
        </p>
      )}
      <ChatThread {...chat} student onLoadMore={chat.loadMore} onRetry={chat.retry} />
      {chat.conversation?.status === 'CLOSED' && (
        <RatingCard conversation={chat.conversation} onRated={chat.setConversation} />
      )}
      <ChatComposer onSend={chat.send} disabled={chat.loading} />
    </section>
  )
}
