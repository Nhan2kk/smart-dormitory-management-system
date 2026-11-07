import { TabButton } from '../../../common/components/Tabs'
import { DateTimePicker } from '../../../common/components/DateTimePicker'
import {
  PageSkeleton,
  SearchSelect,
  Skeleton,
  SkeletonPageHeader,
  SkeletonTablePanel,
} from '../../../common/components'
import { RefreshCw } from 'lucide-react'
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
  type RoomUtilityPreview,
  type RoomUtilityReport,
} from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
import { BillChargeBreakdown } from './BillChargeBreakdown'
import { BillDetailDialog } from './BillDetailDialog'
import { BillReportsDialog, PendingReportsTable } from './ReportDialogs'
import { RoomUtilityAccountEditor } from './RoomUtilityAccountEditor'
import { RoomUtilityBills } from './RoomUtilityBills'
import { RoomUtilityClosingStatus } from './RoomUtilityClosingStatus'
import { CashPaymentModal, ProofsDialog } from './RoomUtilityDialogs'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

type Tab = 'closing' | 'bills' | 'reports'
const TABS: Tab[] = ['closing', 'bills', 'reports']

/** Trạng thái không cần BQL xử lý trước kỳ chốt (không tính vào số đếm trên tab). */
const CLOSING_OK = ['ROOM_UTILITY_READY', 'ROOM_UTILITY_NO_MEMBERS', 'ROOM_UTILITY_NOT_CHECKED_IN']

/**
 * Màn hình BQL quản lý hóa đơn điện nước phòng: trạng thái chốt và chốt thủ công, danh sách hóa đơn
 * theo trạng thái, xét báo cáo giữa các thành viên.
 */
export function RoomUtilityManagementPanel() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [accounts, setAccounts] = useState<RoomUtilityAccount[]>([])
  const [rows, setRows] = useState<RoomUtilityBill[]>([])
  const [roomId, setRoomId] = useState('')
  const [stage, setStage] = useState<RoomUtilityBillStage | ''>('')
  const [to, setTo] = useState('')
  const [finalSettlement, setFinalSettlement] = useState(false)
  const [preview, setPreview] = useState<RoomUtilityPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(false)
  const loadVersion = useRef(0)
  const [tab, setTab] = useState<Tab>('bills')
  const [closing, setClosing] = useState<ClosingStatus[]>([])
  const [pendingReports, setPendingReports] = useState<RoomUtilityReport[]>([])
  const [cashBill, setCashBill] = useState<RoomUtilityBill | null>(null)
  const [reportsBill, setReportsBill] = useState<RoomUtilityBill | null>(null)
  const [proofsBill, setProofsBill] = useState<RoomUtilityBill | null>(null)
  const [detailBill, setDetailBill] = useState<RoomUtilityBill | null>(null)
  const fail = useCallback(
    (e: unknown) => notify(localizeSystemText(getErrorMessage(e), t), 'error'),
    [notify, t],
  )
  const load = useCallback(async () => {
    const version = ++loadVersion.current
    setLoading(true)
    try {
      const [a, b, p, c] = await Promise.all([
        roomUtilityApi.accounts(),
        roomUtilityApi.bills(false, {
          roomId: roomId || undefined,
          stages: stage ? [stage] : undefined,
        }),
        roomUtilityApi.pendingReports(),
        roomUtilityApi.closingStatus(),
      ])
      if (version !== loadVersion.current) return
      setAccounts(a)
      setRows(b)
      setPendingReports(p)
      setClosing(c)
    } catch (e) {
      if (version === loadVersion.current) fail(e)
    } finally {
      if (version === loadVersion.current) setLoading(false)
    }
  }, [roomId, stage, fail])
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
        {tab === 'bills' && <ExportButton tableId="payments.room-utility-bills" />}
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
              {preview.charges.length > 0 ? (
                <BillChargeBreakdown charges={preview.charges} total={preview.amount} />
              ) : (
                <p>
                  {t('roomUtility.amount')}: {preview.amount.toLocaleString()} ₫
                </p>
              )}
              <p className="mt-2">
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
      <div className="border-app-border flex shrink-0 overflow-x-auto border-b" role="tablist">
        {TABS.map((item) => (
          <TabButton
            key={item}
            onClick={() => setTab(item)}
            active={tab === item}
          >
            {t(`roomUtility.tabs.${item}`)}
            {counts[item] > 0 && (
              <span
                className={`ml-1.5 rounded-full px-1.5 text-[12px] ${item === 'closing' ? 'soft-warning' : 'soft-danger'}`}
              >
                {counts[item]}
              </span>
            )}
          </TabButton>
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
    </section>
  )
}
