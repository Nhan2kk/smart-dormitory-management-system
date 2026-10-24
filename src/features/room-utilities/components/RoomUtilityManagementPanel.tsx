import { DateTimePicker } from '../../../common/components/DateTimePicker'
import {
  PageSkeleton,
  SearchSelect,
  Skeleton,
  SkeletonPageHeader,
  SkeletonTablePanel,
} from '../../../common/components'
import { Gavel, PlugZap, ShieldOff, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import {
  ROOM_UTILITY_STAGES,
  type RoomUtilityAccount,
  type RoomUtilityBill,
  type RoomUtilityBillStage,
  type RoomUtilityClosingStatus as ClosingStatus,
  type RoomUtilityDiscipline,
  type RoomUtilityPreview,
  type RoomUtilityReport,
  type RoomUtilityViolation,
} from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
import { BillDetailDialog } from './BillDetailDialog'
import { NoteActionDialog } from './NoteActionDialog'
import { BillReportsDialog, PendingReportsTable } from './ReportDialogs'
import { RoomUtilityAccountEditor } from './RoomUtilityAccountEditor'
import { RoomUtilityBills } from './RoomUtilityBills'
import { RoomUtilityClosingStatus } from './RoomUtilityClosingStatus'
import { CashPaymentModal, ProofsDialog } from './RoomUtilityDialogs'
import {
  RoomUtilityDisciplines,
  RoomUtilityServiceTable,
  type ServiceAction,
} from './RoomUtilityStaffQueues'
import { RoomUtilityViolations } from './RoomUtilityViolations'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

type Tab = 'closing' | 'bills' | 'reports' | 'service' | 'discipline' | 'violations'
const TABS: Tab[] = ['closing', 'bills', 'reports', 'service', 'discipline', 'violations']

/** Trạng thái không cần BQL xử lý trước kỳ chốt (không tính vào số đếm trên tab). */
const CLOSING_OK = ['ROOM_UTILITY_READY', 'ROOM_UTILITY_NO_MEMBERS', 'ROOM_UTILITY_NOT_CHECKED_IN']

/**
 * Màn hình BQL quản lý hóa đơn điện nước phòng: chốt/phát hành, danh sách hóa đơn theo giai đoạn,
 * xét báo cáo, xác nhận tạm ngưng/khôi phục điện nước, xử lý đề nghị kỷ luật, thu hồi lỗi vi phạm.
 */
export function RoomUtilityManagementPanel() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [accounts, setAccounts] = useState<RoomUtilityAccount[]>([])
  const [rows, setRows] = useState<RoomUtilityBill[]>([])
  const [roomId, setRoomId] = useState('')
  const [debtOnly, setDebtOnly] = useState(false)
  const [stage, setStage] = useState<RoomUtilityBillStage | ''>('')
  const [to, setTo] = useState('')
  const [finalSettlement, setFinalSettlement] = useState(false)
  const [preview, setPreview] = useState<RoomUtilityPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(false)
  const loadVersion = useRef(0)
  const [tab, setTab] = useState<Tab>('bills')
  const [closing, setClosing] = useState<ClosingStatus[]>([])
  const [violations, setViolations] = useState<RoomUtilityViolation[]>([])
  const [pendingReports, setPendingReports] = useState<RoomUtilityReport[]>([])
  const [serviceRows, setServiceRows] = useState<RoomUtilityBill[]>([])
  const [disciplines, setDisciplines] = useState<RoomUtilityDiscipline[]>([])
  const [cashBill, setCashBill] = useState<RoomUtilityBill | null>(null)
  const [reportsBill, setReportsBill] = useState<RoomUtilityBill | null>(null)
  const [proofsBill, setProofsBill] = useState<RoomUtilityBill | null>(null)
  const [detailBill, setDetailBill] = useState<RoomUtilityBill | null>(null)
  const [serviceAction, setServiceAction] = useState<{
    bill: RoomUtilityBill
    action: ServiceAction
  } | null>(null)
  const [revoking, setRevoking] = useState<RoomUtilityViolation | null>(null)
  const [handling, setHandling] = useState<RoomUtilityDiscipline | null>(null)
  const fail = useCallback(
    (e: unknown) => notify(localizeSystemText(getErrorMessage(e), t), 'error'),
    [notify, t],
  )
  const load = useCallback(async () => {
    const version = ++loadVersion.current
    setLoading(true)
    try {
      const [a, b, v, p, s, d, c] = await Promise.all([
        roomUtilityApi.accounts(),
        roomUtilityApi.bills(false, {
          roomId: roomId || undefined,
          debtOnly,
          stages: stage ? [stage] : undefined,
        }),
        roomUtilityApi.violations(roomId || undefined),
        roomUtilityApi.pendingReports(),
        roomUtilityApi.bills(false, {
          serviceStates: ['SUSPENSION_PROPOSED', 'SUSPENDED', 'RESTORE_REQUIRED'],
        }),
        roomUtilityApi.disciplines(),
        roomUtilityApi.closingStatus(),
      ])
      if (version !== loadVersion.current) return
      setAccounts(a)
      setRows(b)
      setViolations(v)
      setPendingReports(p)
      setServiceRows(s)
      setDisciplines(d)
      setClosing(c)
    } catch (e) {
      if (version === loadVersion.current) fail(e)
    } finally {
      if (version === loadVersion.current) setLoading(false)
    }
  }, [roomId, debtOnly, stage, fail])
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => {
      window.clearTimeout(timer)
      // Bỏ phản hồi cũ khi đổi bộ lọc hoặc rời màn hình.
      loadVersion.current += 1
    }
  }, [load])
  const calculate = async () => {
    setBusy(true)
    setPreview(null)
    try {
      setPreview(await roomUtilityApi.preview(roomId, new Date(to).toISOString(), finalSettlement))
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }
  const issue = async () => {
    if (!preview) return
    setBusy(true)
    try {
      await roomUtilityApi.issue(preview.account.roomId, preview.to, finalSettlement)
      setPreview(null)
      await load()
      notify(t('roomUtility.issued'), 'success')
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }
  /** Mở hộp thoại xét báo cáo từ hàng đợi: cần tải hóa đơn của báo cáo. */
  const openReportBill = async (report: RoomUtilityReport) => {
    try {
      setReportsBill(await roomUtilityApi.bill(report.billId))
    } catch (e) {
      fail(e)
    }
  }
  const counts: Record<Tab, number> = {
    closing: closing.filter((r) => !CLOSING_OK.includes(r.issue)).length,
    bills: 0,
    reports: pendingReports.length,
    service: serviceRows.filter((r) => r.serviceState !== 'SUSPENDED').length,
    discipline: disciplines.filter((d) => d.status === 'OPEN').length,
    violations: violations.length,
  }
  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-3 text-[13px]">
        <SkeletonPageHeader title={t('roomUtility.title')} actions={['w-28']} />
        <div className="flex shrink-0 flex-wrap items-end gap-3">
          <Skeleton className="h-10 w-full rounded-lg sm:w-56" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-64" />
          <Skeleton className="h-5 w-32" />
          <Skeleton className="ml-auto h-10 w-10 rounded-lg" />
        </div>
        <div className="border-app-border flex shrink-0 gap-6 border-b px-4 py-2.5">
          {TABS.map((item) => (
            <Skeleton key={item} className="h-4 w-20" />
          ))}
        </div>
        <SkeletonTablePanel columns={8} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 text-[13px]">
      <header className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-app text-[22px] font-semibold">{t('roomUtility.title')}</h1>
        </div>
        {(tab === 'bills' || tab === 'violations') && (
          <ExportButton
            tableId={
              tab === 'bills' ? 'payments.room-utility-bills' : 'payments.room-utility-violations'
            }
          />
        )}
      </header>
      <div className="flex shrink-0 flex-wrap items-end gap-3">
        <div className="w-full sm:w-56">
          <SearchSelect
            label={t('roomUtility.room')}
            value={roomId}
            onChange={(value) => {
              setRoomId(value)
              setFinalSettlement(false)
              setPreview(null)
            }}
            options={[
              { value: '', label: t('roomUtility.allRooms') },
              ...accounts.map((account) => ({ value: account.roomId, label: account.roomCode })),
            ]}
          />
        </div>
        <div className="w-full sm:w-64">
          <SearchSelect
            label={t('roomUtility.stage')}
            value={stage}
            onChange={(value) => {
              setStage(value as RoomUtilityBillStage | '')
              setPreview(null)
            }}
            options={[
              { value: '', label: t('roomUtility.allStages') },
              ...ROOM_UTILITY_STAGES.map((value) => ({
                value,
                label: t(`roomUtility.stages.${value}`),
              })),
            ]}
          />
        </div>
        <label className="text-app flex min-h-10 items-center gap-2 rounded-lg px-1 text-[13px]">
          <input
            type="checkbox"
            checked={debtOnly}
            onChange={(event) => {
              setDebtOnly(event.target.checked)
              setPreview(null)
            }}
            className="accent-primary h-4 w-4"
          />
          {t('roomUtility.debtOnly')}
        </label>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          aria-label={t('roomUtility.refresh')}
          title={t('roomUtility.refresh')}
          className="border-app-border bg-surface text-primary focus-token ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-lg border disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? 'animate-spin motion-reduce:animate-none' : ''}
          />
        </button>
      </div>
      {roomId && (
        <div className="max-h-[45vh] shrink-0 overflow-auto">
          <RoomUtilityAccountEditor
            key={roomId}
            roomId={roomId}
            onChanged={() => {
              setPreview(null)
              void load()
            }}
          />
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="text-app flex flex-col gap-1">
              {t('roomUtility.to')}
              <DateTimePicker
                disabled={busy}
                step="3600"
                value={to}
                onChange={(value) => {
                  setTo(value)
                  setPreview(null)
                }}
                className="border-app-border bg-surface rounded border p-2"
              />
            </label>
            {accounts.find((a) => a.roomId === roomId)?.members.length === 1 && (
              <label className="text-app flex items-center gap-2">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={finalSettlement}
                  onChange={(e) => {
                    setFinalSettlement(e.target.checked)
                    setPreview(null)
                  }}
                />
                {t('roomUtility.finalSettlement')}
              </label>
            )}
            <button
              disabled={busy || !to}
              onClick={() => void calculate()}
              className="border-app-border text-app rounded border p-2 disabled:opacity-50"
            >
              {t(busy ? 'roomUtility.loading' : 'roomUtility.preview')}
            </button>
          </div>
          {preview && (
            <div className="text-app border-app-border mt-2 rounded border p-3">
              <p>
                {t('roomUtility.amount')}: {preview.amount.toLocaleString()} ₫ ·{' '}
                {preview.electricityKwh} kWh · {preview.waterM3} m³
              </p>
              <p>
                {t('roomUtility.dueAt')}: {new Date(preview.dueAt).toLocaleString()}
              </p>
              <button
                disabled={busy}
                onClick={() => void issue()}
                className="bg-primary text-on-primary mt-2 rounded px-3 py-2 disabled:opacity-50"
              >
                {t('roomUtility.issue')}
              </button>
            </div>
          )}
        </div>
      )}
      <div
        className="border-app-border flex shrink-0 gap-1 overflow-x-auto border-b"
        role="tablist"
      >
        {TABS.map((item) => (
          <button
            key={item}
            role="tab"
            aria-selected={tab === item}
            onClick={() => setTab(item)}
            className={`${tab === item ? 'border-primary text-primary' : 'text-app-muted border-transparent'} border-b-2 px-4 py-2 font-semibold whitespace-nowrap`}
          >
            {t(`roomUtility.tabs.${item}`)}
            {counts[item] > 0 && (
              <span
                className={`ml-1.5 rounded-full px-1.5 text-[12px] ${item === 'violations' ? 'soft-secondary' : item === 'closing' ? 'soft-warning' : 'soft-danger'}`}
              >
                {counts[item]}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        {tab === 'closing' && (
          <RoomUtilityClosingStatus
            rows={closing}
            isLoading={loading}
            onChanged={() => void load()}
          />
        )}
        {tab === 'bills' && (
          <RoomUtilityBills
            rows={rows}
            isLoading={loading}
            onCash={setCashBill}
            onReports={setReportsBill}
            onProofs={setProofsBill}
            onDetail={setDetailBill}
          />
        )}
        {tab === 'reports' && (
          <PendingReportsTable rows={pendingReports} onReview={(r) => void openReportBill(r)} />
        )}
        {tab === 'service' && (
          <RoomUtilityServiceTable
            rows={serviceRows}
            onAction={(bill, action) => setServiceAction({ bill, action })}
            onDetail={setDetailBill}
          />
        )}
        {tab === 'discipline' && (
          <RoomUtilityDisciplines rows={disciplines} onHandle={setHandling} />
        )}
        {tab === 'violations' && <RoomUtilityViolations rows={violations} onRevoke={setRevoking} />}
      </div>
      {cashBill && (
        <CashPaymentModal
          bill={cashBill}
          onClose={() => setCashBill(null)}
          onDone={() => {
            setCashBill(null)
            void load()
          }}
        />
      )}
      {reportsBill && (
        <BillReportsDialog
          bill={reportsBill}
          onClose={() => setReportsBill(null)}
          onChanged={() => void load()}
        />
      )}
      {proofsBill && <ProofsDialog bill={proofsBill} onClose={() => setProofsBill(null)} />}
      {detailBill && <BillDetailDialog bill={detailBill} onClose={() => setDetailBill(null)} />}
      {serviceAction && (
        <NoteActionDialog
          title={t(`roomUtility.serviceActionTitles.${serviceAction.action}`, {
            room: serviceAction.bill.roomCode,
          })}
          icon={<PlugZap size={18} />}
          hint={t(`roomUtility.serviceActionHints.${serviceAction.action}`)}
          noteLabel={t('roomUtility.serviceNote')}
          minLength={5}
          confirmLabel={t(`roomUtility.serviceActions.${serviceAction.action}`)}
          successMessage={t('roomUtility.serviceDone')}
          danger={serviceAction.action === 'suspend'}
          onSubmit={(note) => {
            const id = serviceAction.bill.id
            if (serviceAction.action === 'suspend') return roomUtilityApi.confirmSuspended(id, note)
            if (serviceAction.action === 'skip') return roomUtilityApi.skipSuspension(id, note)
            return roomUtilityApi.confirmRestored(id, note)
          }}
          onClose={() => setServiceAction(null)}
          onDone={() => {
            setServiceAction(null)
            void load()
          }}
        />
      )}
      {revoking && (
        <NoteActionDialog
          title={t('roomUtility.revokeTitle', { name: revoking.studentName })}
          icon={<ShieldOff size={18} />}
          hint={t('roomUtility.revokeHint')}
          noteLabel={t('roomUtility.reason')}
          minLength={10}
          confirmLabel={t('roomUtility.revoke')}
          successMessage={t('roomUtility.revokeDone')}
          onSubmit={(note) => roomUtilityApi.revokeViolation(revoking.id, note)}
          onClose={() => setRevoking(null)}
          onDone={() => {
            setRevoking(null)
            void load()
          }}
        />
      )}
      {handling && (
        <NoteActionDialog
          title={t('roomUtility.handleTitle', { room: handling.roomCode })}
          icon={<Gavel size={18} />}
          hint={t('roomUtility.handleHint')}
          noteLabel={t('roomUtility.handleNote')}
          minLength={5}
          confirmLabel={t('roomUtility.handle')}
          successMessage={t('roomUtility.handleDone')}
          onSubmit={(note) => roomUtilityApi.handleDiscipline(handling.id, note)}
          onClose={() => setHandling(null)}
          onDone={() => {
            setHandling(null)
            void load()
          }}
        />
      )}
    </section>
  )
}
