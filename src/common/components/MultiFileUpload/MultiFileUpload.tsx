import { useEffect, useRef, useState } from 'react'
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
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const add = (incoming: File[]) => {
    if (disabled || busy) return
    const next = [...files, ...incoming]
    const types = accept.split(',')
    if (
      next.length > maxFiles ||
      next.some((file) => file.size > 10 * 1024 * 1024) ||
      next.reduce((n, file) => n + file.size, 0) > 48 * 1024 * 1024
    ) {
      setError(`Tối đa ${maxFiles} tệp, 10MB/tệp và tổng 48MB`)
      return
    }
    if (
      incoming.some(
        (file) =>
          !types.some((type) =>
            type.startsWith('.')
              ? file.name.toLowerCase().endsWith(type)
              : type.endsWith('/*')
                ? file.type.startsWith(type.slice(0, -1))
                : file.type === type,
          ),
      )
    ) {
      setError('Định dạng tệp không được hỗ trợ')
      return
    }
    setError('')
    setFiles(next)
  }
  const upload = async () => {
    if (lock.current || disabled || !files.length) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const remaining = await onUpload(files)
      setFiles(remaining ?? [])
      if (remaining?.length) setError('Các tệp chưa tải được vẫn được giữ để thử lại')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể tải tệp')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return (
    <div
      className="border-app-border rounded-lg border border-dashed p-3"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        add(Array.from(event.dataTransfer.files))
      }}
    >
      <label className="text-primary block cursor-pointer text-sm">
        Kéo thả hoặc chọn nhiều tệp
        <input
          aria-label="Chọn tệp đính kèm"
          type="file"
          multiple
          accept={accept}
          disabled={disabled || busy || maxFiles === 0}
          className="mt-2 block w-full"
          onChange={(event) => {
            add(Array.from(event.target.files ?? []))
            event.target.value = ''
          }}
        />
      </label>
      <ul className="my-2 space-y-2">
        {files.map((file, index) => (
          <li key={`${file.name}-${index}`} className="flex items-center gap-2 text-sm">
            {file.type.startsWith('image/') && <FilePreview file={file} />}
            <span className="min-w-0 flex-1 break-all">
              {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
            </span>
            <button
              type="button"
              disabled={busy || disabled}
              onClick={() => setFiles((previous) => previous.filter((_, i) => i !== index))}
            >
              Xóa
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-red-600 text-sm">
          {error}
        </p>
      )}
      {busy && <progress aria-label="Đang tải tệp" className="w-full" />}
      <button
        type="button"
        className="bg-primary rounded px-3 py-2 text-white disabled:opacity-50"
        disabled={disabled || busy || !files.length}
        onClick={() => void upload()}
      >
        {busy ? 'Đang tải…' : `Tải lên ${files.length} tệp`}
      </button>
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
  return <img ref={ref} alt={file.name} className="h-12 w-12 rounded object-cover" />
}
