import { Loader2, RotateCcw, UploadCloud, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

const MAX_FILE_SIZE = 10 * 1024 * 1024
const MAX_TOTAL_SIZE = 48 * 1024 * 1024

/** Đuôi tệp hiển thị cho người dùng theo từng kiểu MIME được chấp nhận. */
const TYPE_LABELS: Record<string, string> = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/webp': 'WEBP',
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
}

/**
 * Vùng kéo thả tệp: chọn hoặc thả là tải lên ngay (không cần bấm thêm nút).
 * Tệp tải lỗi được giữ lại để thử lại.
 */
export function MultiFileUpload({
  onUpload,
  disabled = false,
  maxFiles = 10,
  accept = 'image/jpeg,image/png,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}: {
  onUpload: (files: File[]) => Promise<void | File[]>
  disabled?: boolean
  maxFiles?: number
  accept?: string
}) {
  const { t } = useTranslation()
  const inputId = useId()
  const [failed, setFailed] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const types = accept.split(',')
  const typeLabel = types.map((type) => TYPE_LABELS[type] ?? type.replace(/^\./, '').toUpperCase())
  const full = maxFiles === 0
  const inactive = disabled || busy || full

  const matchesType = (file: File) =>
    types.some((type) =>
      type.startsWith('.')
        ? file.name.toLowerCase().endsWith(type)
        : type.endsWith('/*')
          ? file.type.startsWith(type.slice(0, -1))
          : file.type === type,
    )

  const upload = async (files: File[]) => {
    if (lock.current || !files.length) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const remaining = await onUpload(files)
      setFailed(remaining ?? [])
      if (remaining?.length) setError(t('fileUpload.keptForRetry'))
    } catch {
      // Lỗi API do nơi gọi báo bằng toast; ở đây chỉ giữ tệp lại để thử tải lại.
      setFailed(files)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  const add = (incoming: File[]) => {
    if (inactive || !incoming.length) return
    const next = [...failed, ...incoming]
    if (
      next.length > maxFiles ||
      next.some((file) => file.size > MAX_FILE_SIZE) ||
      next.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_SIZE
    ) {
      setError(t('fileUpload.tooMany', { max: maxFiles }))
      return
    }
    if (incoming.some((file) => !matchesType(file))) {
      setError(t('fileUpload.badType'))
      return
    }
    void upload(next)
  }

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault()
          if (!inactive) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          add(Array.from(event.dataTransfer.files))
        }}
        aria-disabled={inactive}
        className={`file-dropzone ${dragging ? 'is-dragging' : ''} ${inactive ? 'is-disabled' : ''}`}
      >
        <span className="file-dropzone-icon">
          {busy ? <Loader2 size={22} className="animate-spin" /> : <UploadCloud size={22} />}
        </span>
        <span className="text-app block text-sm font-semibold">
          {busy ? t('fileUpload.uploading') : full ? t('fileUpload.full') : t('fileUpload.title')}
        </span>
        <span className="text-app-muted block text-xs">
          {typeLabel.join(', ')} · {t('fileUpload.hint', { max: maxFiles })}
        </span>
        <input
          id={inputId}
          type="file"
          multiple
          accept={accept}
          disabled={inactive}
          className="sr-only"
          onChange={(event) => {
            add(Array.from(event.target.files ?? []))
            event.target.value = ''
          }}
        />
      </label>

      {failed.length > 0 && !busy && (
        <ul className="space-y-1.5">
          {failed.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="border-app-border flex items-center gap-2 rounded-lg border p-1.5 text-sm"
            >
              {file.type.startsWith('image/') && <FilePreview file={file} />}
              <span className="text-app min-w-0 flex-1 truncate">
                {file.name}{' '}
                <span className="text-app-muted">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
              </span>
              <button
                type="button"
                aria-label={t('fileUpload.remove')}
                title={t('fileUpload.remove')}
                disabled={disabled}
                onClick={() => setFailed((previous) => previous.filter((_, i) => i !== index))}
                className="text-app-muted interactive-muted grid h-7 w-7 place-items-center rounded-md"
              >
                <X size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {failed.length > 0 && !busy && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => void upload(failed)}
          className="text-primary inline-flex items-center gap-1.5 text-sm font-semibold"
        >
          <RotateCcw size={14} /> {t('fileUpload.retry')}
        </button>
      )}
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </div>
  )
}

function FilePreview({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img ref={ref} alt={file.name} className="h-9 w-9 rounded object-cover" />
}
