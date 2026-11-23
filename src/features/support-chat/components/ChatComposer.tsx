import {
  FileText,
  LoaderCircle,
  LockKeyhole,
  MessageSquareText,
  Paperclip,
  Send,
  Smile,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { ConfirmDialog } from '../../../common/components/ConfirmDialog'
import { FloatingLayer } from '../../../common/components/FloatingLayer/FloatingLayer'
import type { ChatQuickReply } from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import { QuickReplyPicker } from './QuickReplyPicker'

const CHAT_EMOJI = [
  '😀',
  '😊',
  '🙂',
  '😄',
  '👋',
  '👍',
  '🙏',
  '🤝',
  '❤️',
  '🎉',
  '✨',
  '✅',
  '🏠',
  '📚',
  '💬',
  '😅',
  '😍',
  '🙌',
]

export function ChatComposer({
  onSend,
  staff = false,
  disabled = false,
  replies = [],
  otherAssignee,
  active = true,
  onTyping,
}: {
  onSend: (text: string, attachmentIds: string[], note: boolean, confirm: boolean) => Promise<void>
  staff?: boolean
  disabled?: boolean
  replies?: ChatQuickReply[]
  otherAssignee?: string | null
  active?: boolean
  /** Người dùng đang gõ tin (không tính ghi chú nội bộ). */
  onTyping?: () => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [note, setNote] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [emojiActive, setEmojiActive] = useState(active)
  const [emojiAnchor, setEmojiAnchor] = useState<HTMLButtonElement | null>(null)
  if (emojiActive !== active) {
    setEmojiActive(active)
    setEmojiOpen(false)
  }
  const input = useRef<HTMLInputElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const element = editor.current
    if (element) {
      element.style.height = 'auto'
      element.style.height = `${Math.min(element.scrollHeight, 112)}px`
    }
  }, [text])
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
    setEmojiOpen(false)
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
    <div
      className={`border-app-border bg-surface shrink-0 border-t p-3 text-[13px] sm:p-4 ${staff ? '' : 'pb-[max(12px,env(safe-area-inset-bottom))]'}`}
    >
      {staff && (
        <div className="mb-3 flex items-center gap-1">
          <button
            disabled={busy}
            aria-pressed={!note}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium ${!note ? 'bg-primary/5 text-primary' : 'text-app-muted hover:bg-surface-muted'}`}
            onClick={() => setNote(false)}
          >
            <MessageSquareText size={14} aria-hidden="true" />
            {t('supportChat.text')}
          </button>
          <button
            disabled={busy}
            aria-pressed={note}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium ${note ? 'bg-warning/10 text-app' : 'text-app-muted hover:bg-surface-muted'}`}
            onClick={() => {
              setNote(true)
              setFiles([])
            }}
          >
            <LockKeyhole size={14} aria-hidden="true" />
            {t('supportChat.note')}
          </button>
        </div>
      )}
      {note && <p className="text-app-muted mb-2">{t('supportChat.noteHint')}</p>}
      {staff && !note && text.startsWith('/') && (
        <QuickReplyPicker replies={replies} query={text} onPick={setText} />
      )}
      {!!files.length && (
        <ul className="mb-2 flex flex-wrap gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="bg-surface-muted border-app-border flex max-w-full items-center gap-2 rounded-lg border px-2 py-1.5"
            >
              <FileText size={15} className="text-app-muted shrink-0" aria-hidden="true" />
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
      <div
        className={
          staff
            ? `focus-within:border-primary/40 focus-within:ring-primary/10 flex items-end gap-1 rounded-2xl border p-1.5 transition focus-within:ring-2 ${note ? 'border-warning/30 bg-warning/5' : 'border-app-border bg-surface'}`
            : 'flex items-end gap-2'
        }
      >
        {!note && (
          <button
            title={t('supportChat.attach')}
            className={`hover:bg-surface-muted hover:text-primary grid shrink-0 place-items-center rounded-xl disabled:opacity-40 ${staff ? 'text-app-muted size-9' : 'border-app-border text-app size-11 border'}`}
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
        <div
          className={
            staff
              ? 'contents'
              : 'border-app-border focus-within:border-primary/40 focus-within:ring-primary/10 flex min-w-0 flex-1 items-end rounded-xl border p-1 transition focus-within:ring-2'
          }
        >
          <textarea
            ref={editor}
            aria-label={t('supportChat.content')}
            className="text-app placeholder:text-app-muted min-h-9 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 leading-5 outline-none disabled:opacity-60"
            rows={1}
            maxLength={2000}
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              if (!note && e.target.value.trim()) onTyping?.()
            }}
            disabled={disabled || busy}
            placeholder={t(staff ? 'supportChat.placeholder' : 'supportChat.studentPlaceholder')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void send()
              }
            }}
          />
          {!staff && (
            <button
              ref={setEmojiAnchor}
              type="button"
              className="text-app-muted hover:bg-surface-muted hover:text-primary grid size-9 shrink-0 place-items-center rounded-lg disabled:opacity-40"
              aria-label={t('supportChat.emoji')}
              title={t('supportChat.emoji')}
              aria-expanded={emojiOpen && active}
              aria-haspopup="dialog"
              aria-controls="support-chat-emoji-picker"
              disabled={disabled || busy}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setEmojiOpen((value) => !value)
                if (!emojiOpen)
                  requestAnimationFrame(() =>
                    document
                      .getElementById('support-chat-emoji-picker')
                      ?.querySelector<HTMLButtonElement>('button')
                      ?.focus(),
                  )
              }}
            >
              <Smile size={20} />
            </button>
          )}
        </div>
        <button
          className={`bg-primary text-on-primary grid shrink-0 place-items-center rounded-xl transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35 ${staff ? 'size-9' : 'size-11'}`}
          aria-label={t('supportChat.send')}
          disabled={disabled || busy || (!text.trim() && !files.length)}
          onClick={() => void send()}
        >
          {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />}
        </button>
      </div>
      <div className="text-app-muted mt-2 flex items-center justify-between gap-3 px-1">
        <span className="hidden sm:inline" title={t('supportChat.newLineHint')}>
          {t('supportChat.sendHint')}
          {!staff && <> · {t('supportChat.newLineHint')}</>}
        </span>
        {staff && !note && (
          <button
            type="button"
            disabled={disabled || busy}
            className="hover:text-primary inline-flex items-center gap-1 disabled:opacity-40"
            onClick={() => {
              setText('/')
              editor.current?.focus()
            }}
          >
            <MessageSquareText size={14} aria-hidden="true" />
            {t('supportChat.quickReplies')}
          </button>
        )}
        {text.length > 1600 && <span>{text.length}/2000</span>}
      </div>
      {!staff && (
        <FloatingLayer
          anchor={emojiAnchor}
          open={emojiOpen && active && !busy && !disabled}
          onClose={() => setEmojiOpen(false)}
          placement="top-end"
          offset={8}
          fitContent
          className="system-accent w-64 p-2"
          id="support-chat-emoji-picker"
          role="dialog"
          aria-label={t('supportChat.emoji')}
        >
          <div className="grid grid-cols-6 gap-1">
            {CHAT_EMOJI.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="hover:bg-surface-muted grid size-9 place-items-center rounded-lg text-[22px]"
                aria-label={t('supportChat.insertEmoji', { emoji })}
                onClick={() => {
                  const start = editor.current?.selectionStart ?? text.length
                  const end = editor.current?.selectionEnd ?? start
                  const next = text.slice(0, start) + emoji + text.slice(end)
                  if (next.length > 2000) {
                    notify(t('supportChat.invalidMessage'), 'error')
                    return
                  }
                  setText(next)
                  setEmojiOpen(false)
                  requestAnimationFrame(() => {
                    editor.current?.focus()
                    editor.current?.setSelectionRange(start + emoji.length, start + emoji.length)
                  })
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        </FloatingLayer>
      )}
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
