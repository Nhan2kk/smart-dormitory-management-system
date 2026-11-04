import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type { ChatStats } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
export function ChatStatsPanel() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [from, setFrom] = useState(() =>
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
  )
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10))
  const [stats, setStats] = useState<ChatStats | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <section className="bg-surface border-app-border space-y-3 rounded-xl border p-4">
      <h2 className="font-semibold">{t('supportChat.stats')}</h2>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          try {
            setStats(
              await supportChatApi.stats(
                new Date(`${from}T00:00:00+07:00`).toISOString(),
                new Date(Date.parse(`${to}T00:00:00+07:00`) + 86400000).toISOString(),
              ),
            )
          } catch (error) {
            notify(error instanceof Error ? error.message : String(error), 'error')
          } finally {
            setBusy(false)
          }
        }}
      >
        <label className="text-sm">
          {t('supportChat.from')}
          <input
            className="support-input ml-1"
            type="date"
            required
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className="text-sm">
          {t('supportChat.to')}
          <input
            className="support-input ml-1"
            type="date"
            required
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <button className="support-button" disabled={busy}>
          {t('supportChat.viewStats')}
        </button>
      </form>
      {stats && (
        <dl className="grid grid-cols-2 gap-3">
          {(
            [
              ['conversations', stats.conversations],
              ['closed', stats.closed],
              ['firstResponse', stats.firstResponseMinutes],
              ['resolution', stats.resolutionMinutes],
              ['averageRating', stats.averageRating],
            ] as const
          ).map(([label, value]) => (
            <div className="bg-surface-muted rounded-lg p-3" key={label}>
              <dt className="text-app-muted text-xs">{t(`supportChat.${label}`)}</dt>
              <dd className="mt-1 text-xl font-semibold">
                {value === null
                  ? '—'
                  : new Intl.NumberFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
                      maximumFractionDigits: 1,
                    }).format(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
