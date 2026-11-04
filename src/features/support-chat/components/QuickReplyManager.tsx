import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { ConfirmDialog } from '../../../common/components/ConfirmDialog'
import type { ChatQuickReply } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
const emptyReply: ChatQuickReply = {
  title: '',
  shortcut: '/',
  content: '',
  active: true,
  sortOrder: 0,
}
export function QuickReplyManager() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [replies, setReplies] = useState<ChatQuickReply[]>([])
  const [draft, setDraft] = useState<ChatQuickReply>(emptyReply)
  const [deleting, setDeleting] = useState<ChatQuickReply | null>(null)
  const [busy, setBusy] = useState(false)
  const reload = useCallback(async () => setReplies(await supportChatApi.quickReplies(true)), [])
  useEffect(() => {
    void supportChatApi
      .quickReplies(true)
      .then(setReplies)
      .catch((error) => notify(error.message, 'error'))
  }, [notify])
  return (
    <section className="bg-surface border-app-border space-y-3 rounded-xl border p-4">
      <h2 className="font-semibold">{t('supportChat.quickReplies')}</h2>
      <div className="max-h-64 overflow-auto">
        {replies.map((reply) => (
          <div
            className="border-app-border flex items-center gap-2 border-b py-2 text-sm"
            key={reply.id}
          >
            <span className="mr-auto">
              {reply.shortcut} · {reply.title}
              {!reply.active && ' ○'}
            </span>
            <button className="support-button" onClick={() => setDraft(reply)}>
              {t('supportChat.edit')}
            </button>
            <button className="support-button" onClick={() => setDeleting(reply)}>
              {t('supportChat.delete')}
            </button>
          </div>
        ))}
      </div>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          try {
            await supportChatApi.saveReply(draft)
            setDraft(emptyReply)
            await reload()
            notify(t('supportChat.saved'), 'success')
          } catch (error) {
            notify(error instanceof Error ? error.message : String(error), 'error')
          } finally {
            setBusy(false)
          }
        }}
      >
        {(['title', 'shortcut'] as const).map((key) => (
          <label key={key} className="block text-sm">
            {t(`supportChat.${key === 'title' ? 'titleField' : key}`)}
            <input
              className="support-input mt-1 w-full"
              required
              pattern={key === 'shortcut' ? '/[a-zA-Z0-9_-]{1,40}' : undefined}
              maxLength={key === 'title' ? 100 : 41}
              value={draft[key]}
              onChange={(e) => setDraft((s) => ({ ...s, [key]: e.target.value }))}
            />
          </label>
        ))}
        <label className="block text-sm">
          {t('supportChat.content')}
          <textarea
            className="support-input mt-1 w-full"
            required
            maxLength={2000}
            rows={3}
            value={draft.content}
            onChange={(e) => setDraft((s) => ({ ...s, content: e.target.value }))}
          />
        </label>
        <div className="flex items-center gap-3 text-sm">
          <label>
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) => setDraft((s) => ({ ...s, active: e.target.checked }))}
            />{' '}
            {t('supportChat.active')}
          </label>
          <label>
            {t('supportChat.sortOrder')}{' '}
            <input
              className="support-input w-20"
              type="number"
              value={draft.sortOrder}
              onChange={(e) => setDraft((s) => ({ ...s, sortOrder: Number(e.target.value) }))}
            />
          </label>
        </div>
        <button className="support-button" disabled={busy}>
          {t('supportChat.save')}
        </button>
        <button type="button" className="support-button ml-2" onClick={() => setDraft(emptyReply)}>
          {t('supportChat.add')}
        </button>
      </form>
      <ConfirmDialog
        open={!!deleting}
        title={t('supportChat.delete')}
        message={deleting?.title ?? ''}
        confirmLabel={t('supportChat.delete')}
        cancelLabel={t('supportChat.cancel')}
        onCancel={() => setDeleting(null)}
        loading={busy}
        onConfirm={async () => {
          if (!deleting?.id) return
          setBusy(true)
          try {
            await supportChatApi.deleteReply(deleting.id)
            setDeleting(null)
            await reload()
          } catch (error) {
            notify(error instanceof Error ? error.message : String(error), 'error')
          } finally {
            setBusy(false)
          }
        }}
      />
    </section>
  )
}
