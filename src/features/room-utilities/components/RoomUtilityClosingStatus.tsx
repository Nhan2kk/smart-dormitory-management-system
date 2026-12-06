import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { ConfirmDialog, DataTable } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  DataTableColumn,
  RoomUtilityClosingIssue,
  RoomUtilityClosingStatus as ClosingStatus,
} from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'
import { roomUtilityApi } from '../api/room-utility.api'
import { formatVnDateTime } from '../utils/bill-stage'

/** Màu nhãn trạng thái: sẵn sàng (xanh), chưa cần chốt (xám), còn thiếu điều kiện (vàng). */
const TONE: Partial<Record<RoomUtilityClosingIssue, string>> = {
  ROOM_UTILITY_READY: 'soft-success',
  ROOM_UTILITY_NO_MEMBERS: 'soft-secondary',
  ROOM_UTILITY_NOT_CHECKED_IN: 'soft-secondary',
  ROOM_UTILITY_AUTO_ISSUE_OFF: 'soft-secondary',
}

/**
 * Trạng thái chốt điện nước của từng phòng: phòng nào sẽ chốt được ở kỳ tới, phòng nào còn thiếu
 * điều kiện gì. Phòng chưa có mốc đầu kỳ mà đã có sinh viên nhận phòng được gợi ý mốc = giờ nhận
 * phòng sớm nhất; BQL chọn các phòng và xác nhận khởi tạo một lần.
 */
export function RoomUtilityClosingStatus({
  rows,
  isLoading,
  onChanged,
}: {
  rows: ClosingStatus[]
  isLoading: boolean
  onChanged: () => void
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [selected, setSelected] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const date = (v: string | null) => (v ? formatVnDateTime(v, i18n.language) : '—')
  // Chỉ phòng chưa có mốc đầu kỳ (và có mốc gợi ý) mới chọn để khởi tạo được.
  const needsStart = (r: ClosingStatus) => !r.lastClosedAt && !!r.suggestedStart
  const anyNeedsStart = rows.some(needsStart)
  const chosen = rows.filter((r) => selected.includes(r.roomId) && r.suggestedStart)

  const initialize = async () => {
    setBusy(true)
    try {
      await roomUtilityApi.initializeMany(
        chosen.map((r) => ({ roomId: r.roomId, from: r.suggestedStart! })),
      )
      notify(t('roomUtility.closing.initialized', { count: chosen.length }), 'success')
      setSelected([])
      setConfirming(false)
      onChanged()
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setBusy(false)
    }
  }

  const columns: DataTableColumn<ClosingStatus>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      render: (_, i) => i + 1,
    },
    { key: 'roomCode', header: t('roomUtility.room'), render: (r) => r.roomCode },
    {
      key: 'members',
      // Giá trị ngắn dạng "3/3": co vừa tiêu đề, không nhận phần chiều ngang dư.
      align: 'center',
      grow: false,
      header: t('roomUtility.closing.checkedIn'),
      render: (r) => `${r.checkedInCount}/${r.memberCount}`,
      exportValue: (r) => `${r.checkedInCount}/${r.memberCount}`,
    },
    {
      key: 'representative',
      header: t('roomUtility.closing.representative'),
      render: (r) => r.representativeName || '—',
    },
    {
      key: 'start',
      align: 'center',
      header: t('roomUtility.closing.periodStart'),
      render: (r) =>
        r.lastClosedAt ? (
          date(r.lastClosedAt)
        ) : r.suggestedStart ? (
          <span className="text-app-muted">
            {t('roomUtility.closing.suggested', { at: date(r.suggestedStart) })}
          </span>
        ) : (
          '—'
        ),
      exportValue: (r) => date(r.lastClosedAt ?? r.suggestedStart),
    },
    {
      key: 'nextCutoff',
      align: 'center',
      header: t('roomUtility.closing.nextCutoff'),
      render: (r) => date(r.nextCutoff),
    },
    {
      key: 'issue',
      align: 'center',
      header: t('roomUtility.closing.status'),
      render: (r) => (
        <span className="flex flex-col items-center gap-1">
          <span className={`status-badge ${TONE[r.issue] ?? 'soft-warning'}`}>
            {t(`roomUtility.closing.issues.${r.issue}`, { defaultValue: r.message })}
          </span>
          {/* Badge đã đủ nghĩa với phòng sẵn sàng/phòng trống; các trường hợp khác mới cần giải thích thêm. */}
          {r.issue !== 'ROOM_UTILITY_READY' && r.issue !== 'ROOM_UTILITY_NO_MEMBERS' && (
            <span className="text-app-muted text-[12px]">{localizeSystemText(r.message, t)}</span>
          )}
        </span>
      ),
      exportValue: (r) => localizeSystemText(r.message, t),
    },
  ]

  return (
    <>
      <div className="border-app-border flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <p className="text-app-muted">{t('roomUtility.closing.hint')}</p>
        {anyNeedsStart && (
          <button
            type="button"
            disabled={chosen.length === 0 || busy}
            onClick={() => setConfirming(true)}
            className="bg-primary text-on-primary rounded-lg px-4 py-2 font-medium disabled:opacity-50"
          >
            {t('roomUtility.closing.initialize', { count: chosen.length })}
          </button>
        )}
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(r) => r.roomId}
        isLoading={isLoading}
        tableId="payments.room-utility-closing-status"
        emptyContent={t('roomUtility.closing.empty')}
        reportExport={{ title: t('roomUtility.closing.title') }}
        features={{
          selection: {
            // Không còn phòng nào cần khởi tạo mốc thì ẩn hẳn cột chọn.
            enabled: anyNeedsStart,
            type: 'checkbox',
            selectedKeys: selected,
            onChange: (keys) => setSelected(keys.map(String)),
            isRowSelectable: needsStart,
            showToolbar: false,
          },
        }}
      />
      <ConfirmDialog
        open={confirming}
        title={t('roomUtility.closing.confirmTitle')}
        message={`${t('roomUtility.closing.confirmHint')} ${chosen
          .map((r) => `${r.roomCode}: ${date(r.suggestedStart)}`)
          .join('; ')}.`}
        confirmLabel={t('roomUtility.closing.initialize', { count: chosen.length })}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onConfirm={() => void initialize()}
        onCancel={() => setConfirming(false)}
      />
    </>
  )
}
