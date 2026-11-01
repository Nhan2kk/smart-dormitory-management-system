import { AlertCircle, ArrowRight, CheckCircle2, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import { Modal } from '../../../common/components/Modal'
import { ImportFilePicker, ImportTemplateCard } from '../../../common/components/ImportFilePicker'
import { StudentImportFileError, StudentImportParser } from '../utils/student-import'
import { localizeSystemText } from '../../../common/utils/system-text'
import { formatDate } from '../../../common/utils/date'
import { studentApi } from '../api/student.api'
import { GENDER_LABELS } from '../constants'
import type { StudentImportDraft, StudentImportResult } from '../../../common/types'

type Props = {
  onDownloadTemplate: () => Promise<void>
  onClose: () => void
  /** Gọi khi BE đã tạo ít nhất một sinh viên để màn danh sách tải lại. */
  onImported: () => void
}

/**
 * Xem trước các sinh viên đọc từ file: dòng hợp lệ được gửi về BE, dòng lỗi hiện lý do và bị bỏ qua.
 * Sau khi gửi, hiện kết quả BE trả về (số đã tạo, dòng bị từ chối vì trùng mã/CCCD...).
 */
export function StudentImportDialog({ onDownloadTemplate, onClose, onImported }: Props) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [file, setFile] = useState<File | null>(null)
  const [drafts, setDrafts] = useState<StudentImportDraft[]>([])
  const [reading, setReading] = useState(false)
  const [onlyIssues, setOnlyIssues] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<StudentImportResult | null>(null)

  const validDrafts = useMemo(() => drafts.filter((draft) => draft.issues.length === 0), [drafts])
  const issueCount = drafts.length - validDrafts.length
  const visibleDrafts = onlyIssues ? drafts.filter((draft) => draft.issues.length > 0) : drafts

  const clear = () => {
    setFile(null)
    setDrafts([])
    setResult(null)
    setOnlyIssues(false)
  }
  const parse = async (selected: File) => {
    clear()
    setReading(true)
    try {
      setDrafts(await new StudentImportParser(t).parse(selected))
      setFile(selected)
    } catch (error) {
      notify(
        error instanceof StudentImportFileError
          ? t(error.message)
          : error instanceof Error
            ? localizeSystemText(error.message, t)
            : t('common.unknownError'),
        'error',
      )
    } finally {
      setReading(false)
    }
  }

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
    <Modal
      title={t('students.importDialog.title')}
      description={t('imports.studentDescription')}
      onClose={onClose}
      busy={submitting || reading}
      size={drafts.length > 0 ? 'wide' : 'lg'}
      className={drafts.length > 0 ? 'h-[85dvh]' : ''}
      bodyClassName="!p-0 flex flex-col"
      footer={
        <>
          <p className="text-app-muted mr-auto flex items-center gap-2 text-xs">
            <ShieldCheck size={17} className="text-primary shrink-0" />
            {t(drafts.length > 0 ? 'students.importDialog.passwordNote' : 'imports.validateFirst')}
          </p>
          <Button
            type="button"
            variant="secondary"
            disabled={submitting || reading}
            onClick={onClose}
          >
            {t(result ? 'common.close' : 'common.cancel')}
          </Button>
          {!result && (
            <Button
              type="button"
              disabled={submitting || reading || validDrafts.length === 0}
              onClick={() => void submit()}
              className="flex items-center gap-2"
            >
              {(submitting || reading) && <LoaderCircle size={16} className="animate-spin" />}
              {submitting
                ? t('students.importDialog.submitting')
                : drafts.length > 0
                  ? t('students.importDialog.submit', { count: validDrafts.length })
                  : t('imports.check')}
              {!submitting && !reading && <ArrowRight size={16} />}
            </Button>
          )}
        </>
      }
    >
      {!result && (
        <div className="shrink-0 space-y-4 px-5 py-4">
          {!file && (
            <ImportTemplateCard onDownload={onDownloadTemplate} disabled={submitting || reading} />
          )}
          <ImportFilePicker
            file={file}
            onSelect={(selected) => void parse(selected)}
            onClear={clear}
            disabled={submitting || reading}
            reading={reading}
            accept=".xlsx"
            excelOnly
            compact={drafts.length > 0}
          />
        </div>
      )}
      {result ? (
        <ImportResultView result={result} />
      ) : drafts.length > 0 ? (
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
            <table className="sticky-head w-full min-w-[1100px] border-collapse text-[13px]">
              <thead className="bg-surface-muted text-app">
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
      ) : null}
    </Modal>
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
