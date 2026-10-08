import { AlertCircle, CheckCircle2, FileSpreadsheet, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import { localizeSystemText } from '../../../common/utils/system-text'
import { formatDate } from '../../../common/utils/date'
import { studentApi } from '../api/student.api'
import { GENDER_LABELS } from '../constants'
import type { StudentImportDraft, StudentImportResult } from '../../../common/types'

type Props = {
  fileName: string
  drafts: StudentImportDraft[]
  onClose: () => void
  /** Gọi khi BE đã tạo ít nhất một sinh viên để màn danh sách tải lại. */
  onImported: () => void
}

/**
 * Xem trước các sinh viên đọc từ file: dòng hợp lệ được gửi về BE, dòng lỗi hiện lý do và bị bỏ qua.
 * Sau khi gửi, hiện kết quả BE trả về (số đã tạo, dòng bị từ chối vì trùng mã/CCCD...).
 */
export function StudentImportDialog({ fileName, drafts, onClose, onImported }: Props) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [onlyIssues, setOnlyIssues] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<StudentImportResult | null>(null)

  const validDrafts = useMemo(() => drafts.filter((draft) => draft.issues.length === 0), [drafts])
  const issueCount = drafts.length - validDrafts.length
  const visibleDrafts = onlyIssues ? drafts.filter((draft) => draft.issues.length > 0) : drafts

  const submit = async () => {
    setSubmitting(true)
    try {
      const response = await studentApi.importStudents(validDrafts)
      setResult(response)
      if (response.created > 0) {
        onImported()
        notify(t('students.importDialog.success', { count: response.created }), 'success')
      } else {
        notify(t('students.importDialog.nothingCreated'), 'warning')
      }
    } catch (error) {
      notify(
        error instanceof Error ? localizeSystemText(error.message, t) : t('common.unknownError'),
        'error',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DetailDialog
      title={t('students.importDialog.title')}
      onClose={submitting ? () => {} : onClose}
    >
      <div className="flex h-[85vh] w-full max-w-6xl min-h-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-app-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-app text-[18px] font-semibold">
              {t('students.importDialog.title')}
            </h2>
            <p className="text-app-muted mt-0.5 flex items-center gap-1.5 truncate text-[13px]">
              <FileSpreadsheet size={14} className="shrink-0" />
              <span className="truncate">{fileName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={t('common.close')}
            className="text-app-muted interactive-muted rounded-lg p-2"
          >
            <X size={18} />
          </button>
        </header>

        {result ? (
          <ImportResultView result={result} />
        ) : (
          <>
            <div className="flex shrink-0 flex-wrap items-center gap-2 px-5 py-3 text-[13px]">
              <SummaryChip label={t('students.importDialog.total')} value={drafts.length} />
              <SummaryChip
                label={t('students.importDialog.valid')}
                value={validDrafts.length}
                tone="success"
              />
              <SummaryChip
                label={t('students.importDialog.invalid')}
                value={issueCount}
                tone={issueCount ? 'danger' : 'muted'}
              />
              <label className="text-app ml-auto flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={onlyIssues}
                  disabled={issueCount === 0}
                  onChange={(event) => setOnlyIssues(event.target.checked)}
                />
                {t('students.importDialog.onlyIssues')}
              </label>
            </div>

            <div className="app-scrollbar mx-5 min-h-0 flex-1 overflow-auto rounded-lg border border-app-border">
              <table className="w-full min-w-[1100px] border-collapse text-[13px]">
                <thead className="bg-surface-muted text-app sticky top-0 z-10">
                  <tr>
                    {[
                      'row',
                      'studentCode',
                      'fullName',
                      'gender',
                      'dateOfBirth',
                      'cccd',
                      'email',
                      'phone',
                      'faculty',
                      'className',
                      'status',
                    ].map((column) => (
                      <th
                        key={column}
                        className="border-b border-app-border px-3 py-2 text-left font-semibold whitespace-nowrap"
                      >
                        {t(`students.importDialog.columns.${column}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleDrafts.map((draft) => (
                    <DraftRow key={draft.rowNumber} draft={draft} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-app-border px-5 py-3">
          <p className="text-app-muted text-[12px]">{t('students.importDialog.passwordNote')}</p>
          <div className="flex gap-2">
            {result ? (
              <Button type="button" variant="sidebar" onClick={onClose}>
                {t('common.close')}
              </Button>
            ) : (
              <>
                <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
                  {t('common.cancel')}
                </Button>
                <Button
                  type="button"
                  variant="sidebar"
                  onClick={() => void submit()}
                  disabled={submitting || validDrafts.length === 0}
                >
                  {submitting
                    ? t('students.importDialog.submitting')
                    : t('students.importDialog.submit', { count: validDrafts.length })}
                </Button>
              </>
            )}
          </div>
        </footer>
      </div>
    </DetailDialog>
  )
}

function DraftRow({ draft }: { draft: StudentImportDraft }) {
  const { t } = useTranslation()
  const { student } = draft
  const hasIssues = draft.issues.length > 0
  return (
    <tr className={`border-b border-app-border last:border-b-0 ${hasIssues ? 'bg-danger/5' : ''}`}>
      <td className="text-app-muted px-3 py-2 text-center">{draft.rowNumber}</td>
      <td className="text-sidebar-tone px-3 py-2 font-medium">{student.studentCode || '—'}</td>
      <td className="text-app px-3 py-2">{student.fullName || '—'}</td>
      <td className="text-app px-3 py-2">
        {student.gender ? t(GENDER_LABELS[student.gender]) : '—'}
      </td>
      <td className="text-app px-3 py-2 text-center">
        {student.dateOfBirth ? formatDate(student.dateOfBirth) : '—'}
      </td>
      <td className="text-app px-3 py-2">{student.cccd ?? '—'}</td>
      <td className="text-app px-3 py-2">{student.email ?? '—'}</td>
      <td className="text-app px-3 py-2">{student.phone ?? '—'}</td>
      <td className="text-app px-3 py-2">{student.faculty ?? '—'}</td>
      <td className="text-app px-3 py-2">{student.className ?? '—'}</td>
      <td className="px-3 py-2">
        {hasIssues ? (
          <span className="text-danger flex items-start gap-1.5">
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            <span>{draft.issues.join('; ')}</span>
          </span>
        ) : (
          <span className="text-success flex items-center gap-1.5">
            <CheckCircle2 size={14} /> {t('students.importDialog.ok')}
          </span>
        )}
      </td>
    </tr>
  )
}

function SummaryChip({
  label,
  value,
  tone = 'muted',
}: {
  label: string
  value: number
  tone?: 'muted' | 'success' | 'danger'
}) {
  const toneClass =
    tone === 'success'
      ? 'bg-success/10 text-success'
      : tone === 'danger'
        ? 'bg-danger/10 text-danger'
        : 'bg-surface-muted text-app'
  return (
    <span className={`rounded-full px-3 py-1 font-medium ${toneClass}`}>
      {label}: <strong>{value}</strong>
    </span>
  )
}

function ImportResultView({ result }: { result: StudentImportResult }) {
  const { t } = useTranslation()
  return (
    <div className="app-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
      <div className="flex flex-wrap gap-2 text-[13px]">
        <SummaryChip label={t('students.importDialog.sent')} value={result.total} />
        <SummaryChip
          label={t('students.importDialog.created')}
          value={result.created}
          tone="success"
        />
        <SummaryChip
          label={t('students.importDialog.rejected')}
          value={result.errors.length}
          tone={result.errors.length ? 'danger' : 'muted'}
        />
      </div>
      {result.errors.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-app-border">
          <table className="w-full border-collapse text-[13px]">
            <thead className="bg-surface-muted text-app">
              <tr>
                <th className="w-20 px-3 py-2 text-center font-semibold">
                  {t('students.importDialog.columns.row')}
                </th>
                <th className="w-40 px-3 py-2 text-left font-semibold">
                  {t('students.importDialog.columns.studentCode')}
                </th>
                <th className="px-3 py-2 text-left font-semibold">
                  {t('students.importDialog.columns.reason')}
                </th>
              </tr>
            </thead>
            <tbody>
              {result.errors.map((error) => (
                <tr key={error.rowNumber} className="border-t border-app-border">
                  <td className="text-app-muted px-3 py-2 text-center">{error.rowNumber}</td>
                  <td className="text-sidebar-tone px-3 py-2 font-medium">
                    {error.studentCode ?? '—'}
                  </td>
                  <td className="text-danger px-3 py-2">{error.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
