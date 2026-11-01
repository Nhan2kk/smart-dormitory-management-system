import { ArrowRight, CheckCircle2, Info, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../app/store'
import { httpClient } from '../services/axios'
import { getErrorMessage } from '../services/interceptor'
import {
  FacilityImportParser,
  type ImportDraft,
  type ImportKind,
  type ImportResult,
} from '../utils/facility-import'
import { Button } from './Button/button'
import { ImportFilePicker, ImportTemplateCard } from './ImportFilePicker'
import { Modal } from './Modal'

class ImportApi {
  static async download(path: string, filename: string, body?: unknown) {
    const blob = await httpClient<Blob>(path, {
      method: 'POST',
      responseType: 'blob',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

export function FacilityImportDialog({
  kind,
  onClose,
  onImported,
}: {
  kind: ImportKind
  onClose: () => void
  onImported: () => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const modeId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [drafts, setDrafts] = useState<ImportDraft[]>([])
  const [mode, setMode] = useState('CREATE_ONLY')
  const [result, setResult] = useState<ImportResult | null>(null)
  const [operation, setOperation] = useState<'reading' | 'checking' | 'importing' | null>(null)
  const [committed, setCommitted] = useState(false)
  const busy = operation !== null
  const kindLabel = t(`imports.kinds.${kind}`)
  const report = (error: unknown) => notify(t(getErrorMessage(error)), 'error')
  const clear = () => {
    setFile(null)
    setDrafts([])
    setResult(null)
    setCommitted(false)
  }
  const parse = async (selected: File) => {
    clear()
    setOperation('reading')
    try {
      const parsed = await new FacilityImportParser(kind).parse(selected)
      setDrafts(parsed)
      setFile(selected)
    } catch (error) {
      report(error)
    } finally {
      setOperation(null)
    }
  }
  const run = async (dryRun: boolean) => {
    if (busy || committed || drafts.length === 0 || (!dryRun && !result?.dryRun)) return
    setOperation(dryRun ? 'checking' : 'importing')
    try {
      const response = await httpClient<ImportResult>(`/management/${kind}/import`, {
        method: 'POST',
        body: JSON.stringify({
          mode,
          dryRun,
          rows: drafts.map((row) => ({ ...row.values, rowNumber: row.rowNumber })),
        }),
      })
      setResult(response)
      if (!dryRun) {
        setCommitted(true)
        onImported()
        notify(t('imports.completed', response), 'success')
      }
    } catch (error) {
      report(error)
    } finally {
      setOperation(null)
    }
  }
  const ready = result?.dryRun === true
  return (
    <Modal
      title={t('imports.title', { kind: kindLabel })}
      description={t('imports.description', { kind: kindLabel })}
      onClose={onClose}
      busy={busy}
      size={drafts.length > 0 ? 'xl' : 'lg'}
      bodyClassName="space-y-5"
      footer={
        <>
          <p className="text-app-muted mr-auto flex items-center gap-2 text-xs">
            <ShieldCheck size={17} className="text-primary shrink-0" />
            {t(
              committed ? 'imports.completed' : ready ? 'imports.ready' : 'imports.validateFirst',
              result ?? {},
            )}
          </p>
          <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>
            {t(committed ? 'common.close' : 'common.cancel')}
          </Button>
          {!committed && (
            <Button
              type="button"
              disabled={
                busy || drafts.length === 0 || (ready && result.created + result.updated === 0)
              }
              onClick={() => void run(!ready)}
              className="flex items-center gap-2"
            >
              {busy && <LoaderCircle size={16} className="animate-spin" />}
              {t(
                operation === 'checking'
                  ? 'imports.checking'
                  : operation === 'importing'
                    ? 'imports.importing'
                    : ready
                      ? 'imports.submit'
                      : 'imports.check',
              )}
              {!busy && <ArrowRight size={16} />}
            </Button>
          )}
        </>
      }
    >
      <ImportTemplateCard
        disabled={busy}
        onDownload={() =>
          ImportApi.download(`/management/${kind}/import-template`, `mau-${kind}.xlsx`).catch(
            report,
          )
        }
      />
      <ImportFilePicker
        file={file}
        onSelect={(selected) => void parse(selected)}
        onClear={clear}
        disabled={busy || committed}
        reading={operation === 'reading'}
      />
      <fieldset disabled={busy || committed}>
        <legend className="mb-2 font-semibold">{t('imports.mode')}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(['CREATE_ONLY', 'UPSERT'] as const).map((value) => (
            <label key={value} className="import-mode">
              <input
                type="radio"
                name={modeId}
                value={value}
                checked={mode === value}
                onChange={() => {
                  setMode(value)
                  setResult(null)
                }}
              />
              <span>
                <span className="block font-semibold">
                  {t(value === 'CREATE_ONLY' ? 'imports.createOnly' : 'imports.upsert')}
                </span>
                <span className="text-app-muted mt-0.5 block text-xs">
                  {t(value === 'CREATE_ONLY' ? 'imports.createHint' : 'imports.upsertHint', {
                    kind: kindLabel,
                  })}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="import-notice">
        <Info size={20} className="text-primary mt-0.5 shrink-0" />
        <div>
          <p className="font-semibold">{t('imports.updateNotice')}</p>
          <ul className="text-app-muted mt-1 list-disc space-y-0.5 pl-4">
            <li>{t('imports.blankNotice')}</li>
            <li>{t('imports.preserveNotice')}</li>
            {kind === 'employees' && <li>{t('imports.employeeNotice')}</li>}
          </ul>
        </div>
      </div>
      {drafts.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="mr-auto font-semibold">
              {t('imports.preview', { count: drafts.length })}
            </h3>
            <span className="soft-success rounded-full px-3 py-1 text-xs">
              {t('imports.valid')}: {drafts.filter((row) => row.errors.length === 0).length}
            </span>
            <span className="soft-danger rounded-full px-3 py-1 text-xs">
              {t('imports.invalid')}: {drafts.filter((row) => row.errors.length > 0).length}
            </span>
            {ready && (
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() => void run(true)}
              >
                {t('imports.check')}
              </Button>
            )}
          </div>
          <div className="app-scrollbar max-h-72 overflow-auto rounded-lg border border-app-border">
            <table className="sticky-head w-full min-w-[560px] text-sm">
              <thead>
                <tr>
                  <th className="w-16 px-3 py-2.5">{t('imports.row')}</th>
                  <th className="px-3 py-2.5">{t('imports.data')}</th>
                  <th className="w-56 px-3 py-2.5">{t('imports.issues')}</th>
                </tr>
              </thead>
              <tbody>
                {drafts.map((row) => (
                  <tr key={row.rowNumber} className={row.errors.length ? 'bg-danger/5' : ''}>
                    <td className="px-3 py-2.5 text-center align-top">{row.rowNumber}</td>
                    <td className="break-words px-3 py-2.5 align-top">
                      {Object.entries(row.values)
                        .filter(([key]) => key !== 'password')
                        .map(([, value]) => value)
                        .join(' · ')}
                    </td>
                    <td className="px-3 py-2.5 align-top text-danger">
                      {row.errors.length ? (
                        row.errors
                          .map((error) => {
                            const [key, field] = error.split(':')
                            return `${t(key)}${field ? ` (${field})` : ''}`
                          })
                          .join('; ')
                      ) : (
                        <span className="text-success flex items-center gap-1.5">
                          <CheckCircle2 size={15} />
                          {t('imports.valid')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {result && (
        <section
          className="space-y-3 rounded-lg border border-app-border bg-surface-muted p-4"
          aria-live="polite"
        >
          <p className="font-semibold">
            {t(result.dryRun ? 'imports.checked' : 'imports.completed', result)}
          </p>
          {result.errors.length > 0 && (
            <>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  void ImportApi.download(
                    '/management/imports/errors/export',
                    'loi-nhap-du-lieu.xlsx',
                    { errors: result.errors },
                  ).catch(report)
                }
              >
                {t('imports.downloadErrors')}
              </Button>
              <ul className="app-scrollbar max-h-48 space-y-1 overflow-auto text-[13px] text-danger">
                {result.errors.map((error, index) => (
                  <li key={index}>
                    {t('imports.row')} {error.rowNumber}: {error.reason}
                  </li>
                ))}
              </ul>
            </>
          )}
          {result.credentials?.length > 0 && (
            <div className="space-y-2 rounded-lg border border-warning p-3">
              <p>{t('employees.passwordNotice')}</p>
              {result.credentials.map((item) => (
                <p key={item.username} className="break-all font-mono">
                  {item.username}: {item.temporaryPassword}
                </p>
              ))}
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  void navigator.clipboard
                    .writeText(
                      result.credentials
                        .map((item) => `${item.username}: ${item.temporaryPassword}`)
                        .join('\n'),
                    )
                    .then(() => notify(t('employees.copied'), 'success'))
                    .catch(report)
                }
              >
                {t('employees.copy')}
              </Button>
            </div>
          )}
        </section>
      )}
    </Modal>
  )
}
