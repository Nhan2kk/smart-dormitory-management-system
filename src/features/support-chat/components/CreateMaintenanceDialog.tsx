import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Modal } from '../../../common/components/Modal'
import type { ChatConversation, ChatMessage } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
export function CreateMaintenanceDialog({
  conversation,
  messages,
  onClose,
  onCreated,
}: {
  conversation: ChatConversation
  messages: ChatMessage[]
  onClose: () => void
  onCreated: () => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const latest =
    messages.filter((m) => m.senderRole === 'STUDENT' && m.type !== 'SYSTEM').at(-1)?.content ?? ''
  const [title, setTitle] = useState(latest.slice(0, 255))
  const [description, setDescription] = useState(latest)
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (!title.trim() || !description.trim()) {
      notify(t('supportChat.invalidMessage'), 'error')
      return
    }
    setBusy(true)
    try {
      const r = await supportChatApi.maintenance(conversation.id, title, description, selected)
      notify(t('supportChat.maintenanceCreated', { id: r.requestId }), 'success')
      onCreated()
      onClose()
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      className="system-accent"
      title={t('supportChat.createMaintenance')}
      onClose={onClose}
      busy={busy}
      footer={
        <button className="support-button" disabled={busy} onClick={() => void save()}>
          {t('supportChat.createMaintenance')}
        </button>
      }
    >
      <div className="space-y-3">
        <p>
          {conversation.roomCode} · {conversation.buildingName}
        </p>
        <label className="block">
          {t('supportChat.maintenanceTitle')}
          <input
            className="support-input mt-1 w-full"
            maxLength={255}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="block">
          {t('supportChat.maintenanceDescription')}
          <textarea
            className="support-input mt-1 w-full"
            rows={4}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <p className="text-app-muted text-xs">{t('supportChat.chooseAttachments')}</p>
        {messages
          .filter((m) => m.attachments.length && m.type !== 'NOTE')
          .map((m) => (
            <label className="flex gap-2 text-sm" key={m.id}>
              <input
                type="checkbox"
                checked={selected.includes(m.id)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked ? [...selected, m.id] : selected.filter((id) => id !== m.id),
                  )
                }
              />
              {m.attachments.map((a) => a.fileName).join(', ')}
            </label>
          ))}
      </div>
    </Modal>
  )
}
