import { Megaphone } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, DataTable } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import type { DataTableColumn, RoomUtilityBill, RoomUtilityReport } from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
import { REPORT_TONE, formatVnDateTime } from '../utils/bill-stage'
import { DialogShell } from './RoomUtilityDialogs'

/**
 * Sinh viên gửi báo cáo tách trách nhiệm: chọn người bị báo (trưởng phòng hoặc thành viên), loại
 * báo cáo tự xác định theo người được chọn, mô tả ít nhất 10 ký tự.
 */
export function ReportMemberModal({
  bill,
  onClose,
  onDone,
}: {
  bill: RoomUtilityBill
  onClose: () => void
  onDone: () => void
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [accused, setAccused] = useState('')
  const [content, setContent] = useState('')
  const [busy, setBusy] = useState(false)
  const type = accused
    ? accused === bill.representativeId
      ? 'REPRESENTATIVE_COLLECTED'
      : 'MEMBER_NOT_CONTRIBUTED'
    : null
  const submit = async () => {
    setBusy(true)
    try {
      await roomUtilityApi.report(bill.id, accused, content.trim())
      notify(t('roomUtility.reportSent'), 'success')
      onDone()
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <DialogShell
      title={t('roomUtility.reportTitle')}
      icon={<Megaphone size={18} />}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button
            onClick={() => void submit()}
            disabled={busy || !accused || content.trim().length < 10}
          >
            {busy ? t('roomUtility.loading') : t('roomUtility.reportSubmit')}
          </Button>
        </>
      }
    >
      <p className="soft-warning rounded-lg p-3">
        {t('roomUtility.reportHint', {
          deadline: bill.reportDeadline
            ? formatVnDateTime(bill.reportDeadline, i18n.language)
            : '—',
        })}
      </p>
      <label className="block">
        <span className="text-app mb-1 block font-semibold">
          {t('roomUtility.reportAccused')} *
        </span>
        <select
          value={accused}
          onChange={(event) => setAccused(event.target.value)}
          className="border-app-border bg-surface-muted text-app w-full rounded-lg border p-2.5"
        >
          <option value="">{t('roomUtility.reportAccusedPlaceholder')}</option>
          {bill.reportableMembers.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
              {member.id === bill.representativeId ? ` (${t('roomUtility.representative')})` : ''}
            </option>
          ))}
        </select>
        {type && (
          <span className="text-app-muted mt-1 block">
            {t('roomUtility.reportTypeAuto', { type: t(`roomUtility.reportTypes.${type}`) })}
          </span>
        )}
      </label>
      <label className="block">
        <span className="text-app mb-1 block font-semibold">
          {t('roomUtility.reportContent')} *
        </span>
        <textarea
          value={content}
          rows={4}
          maxLength={1000}
          onChange={(event) => setContent(event.target.value)}
          placeholder={t('roomUtility.reportPlaceholder')}
          className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
        />
      </label>
    </DialogShell>
  )
}

/** Một báo cáo: người báo → người bị báo, loại, trạng thái, nội dung, kết quả xét. */
function ReportCard({ report }: { report: RoomUtilityReport }) {
  const { t, i18n } = useTranslation()
  return (
    <div className="space-y-1">
      <p className="flex flex-wrap items-center gap-2">
        <span className="text-app font-semibold">
          {report.reporterName ?? t('roomUtility.reporter')} → {report.accusedName}
        </span>
        <span className={`status-badge ${REPORT_TONE[report.status]}`}>
          {t(`roomUtility.reportStatuses.${report.status}`)}
        </span>
      </p>
      <p className="text-app-muted text-[12px]">
        {t(`roomUtility.reportTypes.${report.type}`)} ·{' '}
        {formatVnDateTime(report.createdAt, i18n.language)}
      </p>
      <p className="text-app whitespace-pre-line">{report.content}</p>
      {report.reviewNote && (
        <p className="text-app-muted">
          {t('roomUtility.reviewedBy', {
            name: report.reviewedByName ?? '',
            note: report.reviewNote,
          })}
        </p>
      )}
    </div>
  )
}

/** Ô xét báo cáo của BQL: lý do bắt buộc, nút Chấp nhận / Bác bỏ. */
function ReviewBox({ report, onDone }: { report: RoomUtilityReport; onDone: () => void }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const review = async (decision: 'ACCEPTED' | 'REJECTED') => {
    setBusy(true)
    try {
      await roomUtilityApi.reviewReport(report.id, decision, note.trim())
      notify(t('roomUtility.reviewDone'), 'success')
      onDone()
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setBusy(false)
    }
  }
  const disabled = busy || note.trim().length < 5
  return (
    <div className="mt-2 space-y-2">
      <textarea
        value={note}
        rows={2}
        maxLength={1000}
        onChange={(event) => setNote(event.target.value)}
        placeholder={t('roomUtility.reviewNotePlaceholder')}
        aria-label={t('roomUtility.reviewNote')}
        className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-2"
      />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" disabled={disabled} onClick={() => void review('REJECTED')}>
          {t('roomUtility.rejectReport')}
        </Button>
        <Button disabled={disabled} onClick={() => void review('ACCEPTED')}>
          {t('roomUtility.acceptReport')}
        </Button>
      </div>
    </div>
  )
}

/** BQL xem và xét các báo cáo của một hóa đơn. */
export function BillReportsDialog({
  bill,
  onClose,
  onChanged,
}: {
  bill: RoomUtilityBill
  onClose: () => void
  onChanged: () => void
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [rows, setRows] = useState<RoomUtilityReport[] | null>(null)
  const load = useCallback(
    () =>
      roomUtilityApi
        .reports(bill.id)
        .then(setRows)
        .catch((e: unknown) => {
          setRows([])
          notify(localizeSystemText(getErrorMessage(e), t), 'error')
        }),
    [bill.id, notify, t],
  )
  useEffect(() => {
    void load()
  }, [load])
  return (
    <DialogShell
      title={t('roomUtility.reportsTitle', { room: bill.roomCode })}
      icon={<Megaphone size={18} />}
      onClose={onClose}
    >
      {bill.reportDeadline && (
        <p className="soft-warning rounded-lg p-3">
          {t('roomUtility.reportDeadlineLabel')}:{' '}
          <strong>{formatVnDateTime(bill.reportDeadline, i18n.language)}</strong>
        </p>
      )}
      {rows === null ? (
        <p className="text-app-muted">{t('roomUtility.loading')}</p>
      ) : rows.length === 0 ? (
        <p className="text-app-muted">{t('roomUtility.noReports')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((report) => (
            <li key={report.id} className="border-app-border rounded-lg border p-3">
              <ReportCard report={report} />
              {report.status === 'PENDING' && !bill.violationRecordedAt && (
                <ReviewBox
                  report={report}
                  onDone={() => {
                    void load()
                    onChanged()
                  }}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </DialogShell>
  )
}

/** Tab BQL: hàng đợi báo cáo chờ xét của mọi phòng, cũ nhất trước. */
export function PendingReportsTable({
  rows,
  onReview,
}: {
  rows: RoomUtilityReport[]
  onReview: (report: RoomUtilityReport) => void
}) {
  const { t, i18n } = useTranslation()
  const columns: DataTableColumn<RoomUtilityReport>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      render: (_, i) => i + 1,
    },
    { key: 'roomCode', header: t('roomUtility.room'), render: (r) => r.roomCode },
    {
      key: 'reporterName',
      header: t('roomUtility.reporter'),
      render: (r) => r.reporterName ?? '—',
    },
    { key: 'accusedName', header: t('roomUtility.reportAccused'), render: (r) => r.accusedName },
    {
      key: 'type',
      header: t('roomUtility.reason'),
      render: (r) => t(`roomUtility.reportTypes.${r.type}`),
    },
    {
      key: 'content',
      header: t('roomUtility.reportContent'),
      render: (r) => <span className="line-clamp-2 whitespace-pre-line">{r.content}</span>,
    },
    {
      key: 'createdAt',
      header: t('roomUtility.createdAt'),
      render: (r) => formatVnDateTime(r.createdAt, i18n.language),
    },
    {
      key: 'reportDeadline',
      header: t('roomUtility.reportDeadlineLabel'),
      render: (r) => (r.reportDeadline ? formatVnDateTime(r.reportDeadline, i18n.language) : '—'),
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('roomUtility.actions'),
      render: (r) => (
        <button
          className="bg-primary text-on-primary rounded px-3 py-1.5 whitespace-nowrap"
          onClick={() => onReview(r)}
        >
          {t('roomUtility.acceptReport')} / {t('roomUtility.rejectReport')}
        </button>
      ),
    },
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      tableId="payments.room-utility-reports"
      emptyContent={t('roomUtility.noReports')}
    />
  )
}
