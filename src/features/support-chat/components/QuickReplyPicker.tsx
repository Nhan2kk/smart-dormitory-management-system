import { useTranslation } from 'react-i18next'
import type { ChatQuickReply } from '../../../common/types'
export function QuickReplyPicker({
  replies,
  query,
  onPick,
}: {
  replies: ChatQuickReply[]
  query: string
  onPick: (text: string) => void
}) {
  const { t } = useTranslation()
  const options = replies.filter((r) =>
    `${r.shortcut} ${r.title}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
  )
  return (
    <div
      className="border-app-border bg-surface max-h-40 overflow-y-auto rounded-lg border p-1"
      aria-label={t('supportChat.quickReplies')}
    >
      {options.length ? (
        options.map((r) => (
          <button
            key={r.id}
            type="button"
            className="hover:bg-secondary/10 block w-full rounded p-2 text-left text-sm"
            onClick={() => onPick(r.content)}
          >
            <strong>{r.shortcut}</strong> · {r.title}
          </button>
        ))
      ) : (
        <p className="text-app-muted p-2 text-sm">{t('supportChat.noQuickReplies')}</p>
      )}
    </div>
  )
}
