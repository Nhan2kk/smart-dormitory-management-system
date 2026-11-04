import { CheckCheck, Inbox, MessagesSquare } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function ConversationEmptyState() {
  const { t } = useTranslation()
  return (
    <section className="border-app-border bg-surface shadow-card hidden min-w-0 flex-1 flex-col items-center justify-center rounded-xl border p-5 text-center md:flex">
      <div className="bg-surface border-app-border text-primary mb-5 grid size-20 place-items-center rounded-3xl border shadow-sm">
        <MessagesSquare size={34} strokeWidth={1.5} aria-hidden="true" />
      </div>
      <h2 className="text-[14px] font-semibold">{t('supportChat.inboxReady')}</h2>
      <p className="text-app-muted mt-2 max-w-72 text-[13px] leading-relaxed">
        {t('supportChat.selectConversation')}
      </p>
      <div className="border-app-border text-app-muted mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t pt-4 text-[13px]">
        <span className="flex items-center gap-1.5">
          <Inbox size={15} />
          {t('supportChat.claim')}
        </span>
        <span className="flex items-center gap-1.5">
          <MessagesSquare size={15} />
          {t('supportChat.exchange')}
        </span>
        <span className="flex items-center gap-1.5">
          <CheckCheck size={15} />
          {t('supportChat.resolve')}
        </span>
      </div>
    </section>
  )
}
