import { Paperclip, Send, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { ConfirmDialog } from '../../../common/components/ConfirmDialog'
import type { ChatQuickReply } from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import { QuickReplyPicker } from './QuickReplyPicker'

export function ChatComposer({
  onSend,
  staff = false,
  disabled = false,
  replies = [],
  otherAssignee,
}: {
  onSend: (text: string, attachmentIds: string[], note: boolean, confirm: boolean) => Promise<void>
  staff?: boolean
  disabled?: boolean
  replies?: ChatQuickReply[]
  otherAssignee?: string | null
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [note, setNote] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const send = async (confirmed = false) => {
    if (busy || disabled) return
    if ((!text.trim() && !files.length) || text.trim().length > 2000) {
      notify(t('supportChat.invalidMessage'), 'error')
      return
    }
    if (otherAssignee && !note && !confirmed) {
      setConfirm(true)
      return
    }
    setBusy(true)
    setConfirm(false)
    try {
      const attachments = note ? [] : await attachmentApi.uploadBatch(files)
      await onSend(
        text.trim(),
        attachments.map((a) => a.id),
        note,
        confirmed,
      )
      setText('')
      setFiles([])
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error')
    } finally {
      setBusy(false)
    }
  }
  const selectFiles = (selected: File[]) => {
    const all = [...files, ...selected]
    const mime = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]
    if (
      all.length > 5 ||
      all.some(
        (f) =>
          !mime.includes(f.type) || f.size > (f.type.startsWith('image/') ? 5 : 10) * 1024 * 1024,
      )
    ) {
      notify(t('supportChat.invalidFiles'), 'error')
      return
    }
    setFiles(all)
  }
  return (
    <div className="support-composer">
      {staff && (
        <div className="mb-2 flex gap-2 text-xs">
          <button
            disabled={busy}
            className={`support-button ${!note ? 'text-primary' : ''}`}
            onClick={() => setNote(false)}
          >
            {t('supportChat.text')}
          </button>
          <button
            disabled={busy}
            className={`support-button ${note ? 'text-warning' : ''}`}
            onClick={() => {
              setNote(true)
              setFiles([])
            }}
          >
            {t('supportChat.note')}
          </button>
        </div>
      )}
      {note && <p className="text-warning mb-2 text-xs">{t('supportChat.noteHint')}</p>}
      {staff && !note && text.startsWith('/') && (
        <QuickReplyPicker replies={replies} query={text} onPick={setText} />
      )}
      {!!files.length && (
        <ul className="mb-2 flex flex-wrap gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="bg-surface-muted flex max-w-full items-center gap-1 rounded p-1 text-xs"
            >
              <span className="truncate">{file.name}</span>
              <button
                aria-label={t('supportChat.removeFile', { name: file.name })}
                disabled={busy}
                onClick={() => setFiles(files.filter((_, i) => i !== index))}
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
        {!note && (
          <button
            className="support-button p-2"
            aria-label={t('supportChat.attach')}
            disabled={disabled || busy}
            onClick={() => input.current?.click()}
          >
            <Paperclip size={18} />
          </button>
        )}
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept="image/jpeg,image/png,image/webp,application/pdf,.docx"
          onChange={(event) => {
            selectFiles(Array.from(event.target.files ?? []))
            event.target.value = ''
          }}
        />
        <textarea
          aria-label={t('supportChat.content')}
          className="support-input max-h-32 min-h-11 flex-1 resize-y"
          rows={2}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled || busy}
          placeholder={t('supportChat.placeholder')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              void send()
            }
          }}
        />
        <button
          className="support-button bg-primary text-on-primary p-3"
          aria-label={t('supportChat.send')}
          disabled={disabled || busy || (!text.trim() && !files.length)}
          onClick={() => void send()}
        >
          <Send size={18} />
        </button>
      </div>
      <ConfirmDialog
        open={confirm}
        title={t('supportChat.confirmSend')}
        message={t('supportChat.otherAssignee', { name: otherAssignee })}
        confirmLabel={t('supportChat.send')}
        cancelLabel={t('supportChat.cancel')}
        onCancel={() => setConfirm(false)}
        onConfirm={() => send(true)}
      />
    </div>
  )
}
