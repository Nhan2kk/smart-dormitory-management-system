import { useState } from 'react'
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
import {
  ManagementDialog,
  managementButton,
  managementInput,
  managementSecondary,
} from './ManagementDialog'

class ImportApi {
  static async download(path: string, filename: string, body?: unknown) {
    const blob = await httpClient<Blob>(path, {
      method: 'POST',
      responseType: 'blob',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const url = URL.createObjectURL(blob),
      link = document.createElement('a')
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
  const { t } = useTranslation(),
    { notify } = useAppStore()
  const [drafts, setDrafts] = useState<ImportDraft[]>([]),
    [mode, setMode] = useState('CREATE_ONLY')
  const [result, setResult] = useState<ImportResult | null>(null),
    [busy, setBusy] = useState(false)
  const [committed, setCommitted] = useState(false)
  const report = (error: unknown) => notify(t(getErrorMessage(error)), 'error')
  const parse = async (file?: File) => {
    if (!file) return
    setBusy(true)
    setResult(null)
    setDrafts([])
    setCommitted(false)
    try {
      setDrafts(await new FacilityImportParser(kind).parse(file))
    } catch (error) {
      report(error)
    } finally {
      setBusy(false)
    }
  }
  const run = async (dryRun: boolean) => {
    setBusy(true)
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
      setBusy(false)
    }
  }
  return (
    <ManagementDialog
      title={t('imports.title', { kind: t(`imports.kinds.${kind}`) })}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <div className="space-y-4">
        <p className="text-sm text-app-muted">{t('imports.instructions')}</p>
        <button
          className={managementSecondary}
          disabled={busy}
          onClick={() =>
            void ImportApi.download(
              `/management/${kind}/import-template`,
              `mau-${kind}.xlsx`,
            ).catch(report)
          }
        >
          {t('imports.template')}
        </button>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            aria-label={t('imports.file')}
            type="file"
            accept=".xlsx,.csv"
            disabled={busy}
            onChange={(event) => void parse(event.target.files?.[0])}
          />
          <select
            className={managementInput}
            value={mode}
            disabled={busy || committed}
            onChange={(event) => {
              setMode(event.target.value)
              setResult(null)
            }}
          >
            <option value="CREATE_ONLY">{t('imports.createOnly')}</option>
            <option value="UPSERT">{t('imports.upsert')}</option>
          </select>
        </div>
        {drafts.length > 0 && (
          <>
            <p>{t('imports.preview', { count: drafts.length })}</p>
            <div className="max-h-72 overflow-auto rounded-lg border border-app-border">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th className="p-2">{t('imports.row')}</th>
                    <th>{t('imports.data')}</th>
                    <th>{t('imports.issues')}</th>
                  </tr>
                </thead>
                <tbody>
                  {drafts.map((row) => (
                    <tr
                      key={row.rowNumber}
                      className={row.errors.length ? 'bg-danger/10' : 'border-t border-app-border'}
                    >
                      <td className="p-2">{row.rowNumber}</td>
                      <td>
                        {Object.entries(row.values)
                          .filter(([key]) => key !== 'password')
                          .map(([, value]) => value)
                          .join(' · ')}
                      </td>
                      <td className="p-2 text-danger">
                        {row.errors
                          .map((error) => {
                            const [key, field] = error.split(':')
                            return `${t(key)}${field ? ` (${field})` : ''}`
                          })
                          .join('; ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-2">
              <button
                className={managementSecondary}
                disabled={busy || committed}
                onClick={() => void run(true)}
              >
                {t('imports.check')}
              </button>
              <button
                className={managementButton}
                disabled={busy || committed || !result?.dryRun}
                onClick={() => void run(false)}
              >
                {t('imports.submit')}
              </button>
            </div>
          </>
        )}
        {result && (
          <section className="space-y-3 rounded-lg bg-surface-muted p-4">
            <p className="font-medium">
              {t(result.dryRun ? 'imports.checked' : 'imports.completed', result)}
            </p>
            {result.errors.length > 0 && (
              <>
                <button
                  className={managementSecondary}
                  onClick={() =>
                    void ImportApi.download(
                      '/management/imports/errors/export',
                      'loi-nhap-du-lieu.xlsx',
                      { errors: result.errors },
                    ).catch(report)
                  }
                >
                  {t('imports.downloadErrors')}
                </button>
                <ul className="max-h-48 overflow-auto text-sm text-danger">
                  {result.errors.map((error, index) => (
                    <li key={index}>
                      {t('imports.row')} {error.rowNumber}: {error.reason}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {result.credentials?.length > 0 && (
              <div className="rounded-lg border border-warning p-3">
                <p>{t('employees.passwordNotice')}</p>
                {result.credentials.map((item) => (
                  <p key={item.username} className="break-all font-mono">
                    {item.username}: {item.temporaryPassword}
                  </p>
                ))}
                <button
                  className={managementSecondary}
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
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </ManagementDialog>
  )
}
