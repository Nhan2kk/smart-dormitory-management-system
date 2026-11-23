import { Check, Clock3, MessageCircle, Minus, Phone, ShieldAlert, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Modal } from '../../../common/components/Modal'
import type { ChatInfo } from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'
import { supportChatApi } from '../api/support-chat.api'
import { useSupportChat } from '../hooks/useSupportChat'
import { ChatAvatar } from './ChatAvatar'
import { ChatThread } from './ChatThread'
import { ChatComposer } from './ChatComposer'
import { RatingCard } from './RatingCard'

export function StudentSupportChatPopup({
  open,
  onClose,
  onMinimize,
}: {
  open: boolean
  onClose: () => void
  onMinimize: () => void
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [info, setInfo] = useState<ChatInfo | null>(null)
  const [emergencyOpen, setEmergencyOpen] = useState(false)
  const popup = useRef<HTMLElement>(null)
  const chat = useSupportChat(true, undefined, open)
  useEffect(() => {
    if (open) popup.current?.focus()
  }, [open])
  useEffect(() => {
    if (open)
      void supportChatApi
        .info()
        .then(setInfo)
        .catch((error) => notify(error.message, 'error'))
  }, [open, notify])
  const locale = i18n.language === 'en' ? 'en-GB' : 'vi-VN'
  const nextOpen = info
    ? {
        time: new Date(info.nextOpenAt).toLocaleTimeString(locale, {
          timeZone: info.timezone,
          hour: '2-digit',
          minute: '2-digit',
        }),
        date: new Date(info.nextOpenAt).toLocaleDateString(locale, {
          timeZone: info.timezone,
          day: '2-digit',
          month: '2-digit',
        }),
      }
    : null
  const assignee = chat.conversation?.assignedEmployeeName
  return (
    <section
      ref={popup}
      tabIndex={-1}
      hidden={!open}
      className="support-popup border-app-border bg-surface text-app fixed right-6 bottom-24 z-50 flex h-[min(760px,calc(100dvh-116px))] w-[min(440px,calc(100vw-40px))] flex-col overflow-hidden rounded-2xl border shadow-xl outline-none"
      role="dialog"
      aria-labelledby="student-support-title"
    >
      <header className="border-app-border flex shrink-0 items-center gap-3 border-b p-4">
        <span className="bg-primary text-on-primary grid size-10 shrink-0 place-items-center rounded-xl">
          <MessageCircle size={23} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="border-app-border min-w-0 flex-1 border-l pl-3">
          <h2 id="student-support-title" className="truncate text-[18px] font-semibold">
            {t('supportChat.management')}
          </h2>
          <p className="text-app-muted mt-0.5 truncate text-[13px]">
            {t('supportChat.studentSupport')}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button
            type="button"
            className="border-app-border text-app-muted hover:bg-surface-muted hover:text-app grid size-9 place-items-center rounded-xl border"
            onClick={onMinimize}
            aria-label={t('supportChat.minimize')}
            title={t('supportChat.minimize')}
          >
            <Minus size={19} />
          </button>
          <button
            type="button"
            className="border-app-border text-app-muted hover:bg-surface-muted hover:text-app grid size-9 place-items-center rounded-xl border"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <X size={19} />
          </button>
        </div>
      </header>
      {info && !info.isWorkingHours && nextOpen && (
        <div className="bg-warning/12 mx-3 mt-3 flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 sm:mx-4">
          <Clock3
            size={24}
            className="text-app-muted shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="min-w-0 text-[13px] leading-relaxed">
            <p className="font-semibold">{t('supportChat.outsideWorkingHours')}</p>
            <p className="text-app-muted">{t('supportChat.nextResponse', nextOpen)}</p>
          </div>
        </div>
      )}
      <div className="border-app-border flex shrink-0 items-center gap-3 border-b px-4 py-3">
        <span className="relative shrink-0">
          <ChatAvatar name={assignee ?? ''} url={chat.conversation?.assignedEmployeeAvatarUrl} />
          {assignee && (
            <span
              className="bg-success text-on-primary border-surface absolute right-0 bottom-0 grid size-3.5 place-items-center rounded-full border-2"
              title={t('supportChat.supporting', { name: assignee })}
            >
              <Check size={9} strokeWidth={3} aria-hidden="true" />
            </span>
          )}
        </span>
        <p className="min-w-0 flex-1 text-[13px] leading-relaxed">
          {assignee ? (
            <>
              <span className="text-app-muted">{t('supportChat.employee')}: </span>
              <strong className="font-semibold">{assignee}</strong>
            </>
          ) : (
            <span className="text-app-muted">{t('supportChat.awaitingAssignment')}</span>
          )}
        </p>
        {(info?.emergencyNote || info?.emergencyHotline) && (
          <button
            type="button"
            className="text-app-muted hover:bg-surface-muted hover:text-danger grid size-8 shrink-0 place-items-center rounded-lg"
            onClick={() => setEmergencyOpen(true)}
            title={t('supportChat.emergencyHelp')}
            aria-label={t('supportChat.emergencyHelp')}
          >
            <ShieldAlert size={17} />
          </button>
        )}
      </div>
      <ChatThread
        {...chat}
        student
        active={open}
        greeting={info?.greeting}
        onLoadMore={chat.loadMore}
        onRetry={chat.retry}
      />
      {chat.conversation?.status === 'CLOSED' && (
        <RatingCard conversation={chat.conversation} onRated={chat.setConversation} />
      )}
      <ChatComposer
        onSend={chat.send}
        onTyping={chat.notifyTyping}
        disabled={chat.loading}
        active={open}
      />
      {open && emergencyOpen && info && (
        <Modal
          className="system-accent"
          title={t('supportChat.emergencyHelp')}
          size="sm"
          layerClassName="z-[80]"
          onClose={() => setEmergencyOpen(false)}
        >
          <p className="text-[13px] leading-relaxed">{localizeSystemText(info.emergencyNote, t)}</p>
          {info.emergencyHotline && (
            <a
              className="text-danger mt-4 inline-flex items-center gap-2 font-medium underline underline-offset-2"
              href={`tel:${info.emergencyHotline.replace(/[^\d+]/g, '')}`}
            >
              <Phone size={16} />
              {t('supportChat.hotline')}: {info.emergencyHotline}
            </a>
          )}
        </Modal>
      )}
    </section>
  )
}
