import { useEffect, useRef, useState, type AnchorHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { Download, FileText, LoaderCircle, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { loadPreviewFile, downloadFile } from './file-preview.utils'

type PreviewFile = { url: string; name?: string; mimeType?: string }

function FilePreviewContent({ file, onClose }: { file: PreviewFile; onClose: () => void }) {
  const { t } = useTranslation()
  const dialog = useRef<HTMLDialogElement>(null)
  const [source, setSource] = useState('')
  const [mime, setMime] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [downloadError, setDownloadError] = useState(false)
  const name = file.name || file.url.split('/').pop()?.split('?')[0] || 'File'

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  useEffect(() => {
    let cancelled = false
    let objectUrl = ''
    loadPreviewFile(file.url)
      .then(async (blob) => {
        const extension = name.split('.').pop()?.toLowerCase() || ''
        const types: Record<string, string> = {
          pdf: 'application/pdf',
          png: 'image/png',
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          gif: 'image/gif',
          webp: 'image/webp',
          txt: 'text/plain',
          csv: 'text/plain',
          mp4: 'video/mp4',
          webm: 'video/webm',
          mp3: 'audio/mpeg',
          wav: 'audio/wav',
        }
        const type =
          file.mimeType ||
          (blob.type && blob.type !== 'application/octet-stream'
            ? blob.type
            : types[extension] || '')
        const contents = type.startsWith('text/') ? await blob.slice(0, 1024 * 1024).text() : ''
        if (cancelled) return
        objectUrl = URL.createObjectURL(new Blob([blob], { type }))
        setMime(type)
        setText(contents)
        setSource(objectUrl)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [file.url, file.mimeType, name])

  return createPortal(
    <dialog
      ref={dialog}
      aria-label={name}
      onCancel={onClose}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation()
        if (event.target === event.currentTarget) onClose()
      }}
      className="m-auto h-[90dvh] w-[96vw] max-w-6xl overflow-hidden rounded-xl border border-app-border bg-surface p-0 text-app shadow-xl backdrop:bg-black/60"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-3 border-b border-app-border px-4 py-3">
          <FileText size={20} className="shrink-0 text-primary" />
          <h2 className="min-w-0 flex-1 truncate font-semibold" title={name}>
            {name}
          </h2>
          <button
            type="button"
            className="interactive-muted flex items-center gap-2 rounded-lg p-2"
            onClick={() => {
              setDownloadError(false)
              void downloadFile(file.url, name).catch(() => setDownloadError(true))
            }}
            aria-label={t('filePreview.download')}
          >
            <Download size={18} />
          </button>
          <button
            type="button"
            className="interactive-muted rounded-lg p-2"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <X size={20} />
          </button>
        </header>
        {downloadError && (
          <p role="alert" className="p-3 text-danger">
            {t('filePreview.error')}
          </p>
        )}
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-surface-muted p-3">
          {loading ? (
            <LoaderCircle className="animate-spin" aria-label={t('filePreview.loading')} />
          ) : error ? (
            <p role="alert">{t('filePreview.error')}</p>
          ) : mime.startsWith('image/') ? (
            <img
              src={source}
              alt={name}
              onError={() => setError(true)}
              className="max-h-full max-w-full object-contain"
            />
          ) : mime === 'application/pdf' ? (
            <iframe src={source} title={name} className="h-full w-full border-0" />
          ) : mime.startsWith('video/') ? (
            <video src={source} controls className="max-h-full max-w-full" />
          ) : mime.startsWith('audio/') ? (
            <audio src={source} controls />
          ) : mime.startsWith('text/') ? (
            <pre className="h-full w-full whitespace-pre-wrap break-words p-3 text-sm">{text}</pre>
          ) : (
            <p className="text-center text-app-muted">{t('filePreview.unsupported')}</p>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  )
}

export function FilePreviewDialog(props: { file: PreviewFile; onClose: () => void }) {
  return (
    <FilePreviewContent
      key={`${props.file.url}:${props.file.mimeType || ''}:${props.file.name || ''}`}
      {...props}
    />
  )
}

export function FilePreviewLink({
  href,
  children,
  onClick,
  fileName,
  mimeType,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { fileName?: string; mimeType?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <a
        {...props}
        href={href}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onClick?.(event)
          if (href && href !== '#') setOpen(true)
        }}
      >
        {children}
      </a>
      {open && href && (
        <FilePreviewDialog
          file={{ url: href, name: fileName, mimeType }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
