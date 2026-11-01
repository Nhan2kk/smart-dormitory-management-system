import { CloudUpload, Download, FileSpreadsheet, LoaderCircle, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './Button/button'

export function ImportTemplateCard({
  onDownload,
  disabled,
}: {
  onDownload: () => Promise<void>
  disabled?: boolean
}) {
  const { t } = useTranslation()
  const [downloading, setDownloading] = useState(false)
  return (
    <div className="import-template-card">
      <span className="import-template-icon">
        <FileSpreadsheet size={24} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{t('imports.needTemplate')}</p>
        <p className="text-app-muted mt-0.5 text-[13px]">{t('imports.templateHint')}</p>
      </div>
      <Button
        type="button"
        variant="secondary"
        disabled={disabled || downloading}
        className="flex items-center justify-center gap-2"
        onClick={async () => {
          setDownloading(true)
          try {
            await onDownload()
          } finally {
            setDownloading(false)
          }
        }}
      >
        {downloading ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />}
        {t('imports.template')}
      </Button>
    </div>
  )
}

export function ImportFilePicker({
  file,
  onSelect,
  onClear,
  disabled = false,
  reading = false,
  accept = '.xlsx,.csv',
  excelOnly = false,
  compact = false,
}: {
  file: File | null
  onSelect: (file: File) => void
  onClear: () => void
  disabled?: boolean
  reading?: boolean
  accept?: string
  excelOnly?: boolean
  compact?: boolean
}) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const [dragging, setDragging] = useState(false)
  const id = useId()
  return (
    <div>
      <p id={`${id}-label`} className="mb-2 font-semibold">
        {t('imports.dataFile')} <span className="text-danger">*</span>
      </p>
      <input
        ref={input}
        type="file"
        accept={accept}
        disabled={disabled}
        aria-labelledby={`${id}-label`}
        className="hidden"
        onChange={(event) => {
          const selected = event.target.files?.[0]
          event.target.value = ''
          if (selected) onSelect(selected)
        }}
      />
      {(!compact || !file) && (
        <div
          className={`import-dropzone ${dragging && !disabled ? 'is-dragging' : ''}`}
          aria-busy={reading}
          onDragOver={(event) => event.preventDefault()}
          onDragEnter={(event) => {
            event.preventDefault()
            if (!disabled && ++dragDepth.current === 1) setDragging(true)
          }}
          onDragLeave={(event) => {
            event.preventDefault()
            if (--dragDepth.current <= 0) {
              dragDepth.current = 0
              setDragging(false)
            }
          }}
          onDrop={(event) => {
            event.preventDefault()
            dragDepth.current = 0
            setDragging(false)
            const selected = event.dataTransfer.files[0]
            if (!disabled && selected) onSelect(selected)
          }}
        >
          {reading ? (
            <LoaderCircle size={40} className="text-primary animate-spin" />
          ) : (
            <CloudUpload size={42} className="text-primary" strokeWidth={1.6} />
          )}
          <p className="font-semibold">{reading ? t('imports.reading') : t('imports.dropFile')}</p>
          {!reading && <span className="text-app-muted -mt-1 text-[13px]">{t('imports.or')}</span>}
          <Button
            type="button"
            variant="primary"
            disabled={disabled}
            onClick={() => input.current?.click()}
          >
            {t(file ? 'imports.changeFile' : 'imports.chooseFile')}
          </Button>
          <p className="text-app-muted text-xs">
            {t(excelOnly ? 'imports.excelFormats' : 'imports.formats')}
          </p>
        </div>
      )}
      {file && (
        <div className="border-app-border mt-2 flex items-center gap-3 rounded-lg border px-3 py-2.5">
          <FileSpreadsheet size={20} className="text-success shrink-0" />
          <span className="min-w-0 flex-1 truncate text-[13px]" title={file.name}>
            {file.name}
          </span>
          <span className="text-app-muted shrink-0 text-xs">
            {Math.max(1, Math.ceil(file.size / 1024))} KB
          </span>
          {compact && (
            <Button
              type="button"
              variant="primary"
              disabled={disabled}
              onClick={() => input.current?.click()}
            >
              {t('imports.changeFile')}
            </Button>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={onClear}
            aria-label={t('imports.removeFile')}
            className="app-dialog-close"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
