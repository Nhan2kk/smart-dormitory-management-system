import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type { ChatConversation } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
export function RatingCard({
  conversation,
  onRated,
}: {
  conversation: ChatConversation
  onRated: (c: ChatConversation) => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  if (conversation.rating)
    return (
      <p className="bg-success/10 text-success p-3 text-sm">
        {t('supportChat.rated', { rating: conversation.rating })}
      </p>
    )
  return (
    <div className="bg-surface-muted border-app-border border-t p-3 text-sm">
      <p>{t('supportChat.rating')}</p>
      <div className="my-1 flex gap-2" role="radiogroup" aria-label={t('supportChat.rating')}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            role="radio"
            aria-checked={rating === value}
            aria-label={t('supportChat.stars', { count: value })}
            key={value}
            onClick={() => setRating(value)}
            className={`text-2xl ${value <= rating ? 'text-warning' : 'text-app-muted'}`}
          >
            ★
          </button>
        ))}
      </div>
      <input
        className="support-input w-full"
        aria-label={t('supportChat.ratingComment')}
        placeholder={t('supportChat.ratingComment')}
        maxLength={1000}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <button
        className="support-button mt-2"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            onRated(await supportChatApi.rate(rating, comment))
          } catch (error) {
            notify(error instanceof Error ? error.message : String(error), 'error')
          } finally {
            setBusy(false)
          }
        }}
      >
        {t('supportChat.submitRating')}
      </button>
    </div>
  )
}
