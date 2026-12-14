import { TabButton } from '../../../common/components/Tabs'
import { DateTimePicker } from '../../../common/components/DateTimePicker'
import {
  PageSkeleton,
  RefreshButton,
  Dropdown,
  Skeleton,
  SkeletonPageHeader,
  SkeletonTablePanel,
  StayTermDropdown,
} from '../../../common/components'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import {
  ROOM_UTILITY_STAGES,
  type DataTableSort,
  type RoomUtilityAccount,
  type RoomUtilityBill,
  type RoomUtilityBillPageQuery,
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
import { useStayTermFilter } from '../../../common/hooks/useStayTermFilter'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { sortQuery } from '../../../common/utils/search-body'

type Tab = 'closing' | 'bills' | 'reports'
const TABS: Tab[] = ['closing', 'bills', 'reports']

/** Trạng thái không cần BQL xử lý trước kỳ chốt (không tính vào số đếm trên tab). */
const CLOSING_OK = ['ROOM_UTILITY_READY', 'ROOM_UTILITY_NO_MEMBERS', 'ROOM_UTILITY_NOT_CHECKED_IN']

/**
 * Màn hình BQL quản lý hóa đơn điện nước phòng: trạng thái chốt và chốt thủ công, danh sách hóa đơn
 * theo kỳ lưu trú (mặc định kỳ hiện tại) và trạng thái, xét báo cáo giữa các thành viên.
 */
export function RoomUtilityManagementPanel() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [accounts, setAccounts] = useState<RoomUtilityAccount[]>([])
  const [rows, setRows] = useState<RoomUtilityBill[]>([])
  const [roomId, setRoomId] = useState('')
  const [stage, setStage] = useState<RoomUtilityBillStage | ''>('')
  const [stayTerm, setStayTerm] = useState('')
  const stayTerms = useStayTermFilter(setStayTerm)
  const stayTermsReady = stayTerms.ready
  const [to, setTo] = useState('')
  const [finalSettlement, setFinalSettlement] = useState(false)
  const [preview, setPreview] = useState<RoomUtilityPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [totalItems, setTotalItems] = useState(0)
  const [billsLoading, setBillsLoading] = useState(false)
  const [roomsLoading, setRoomsLoading] = useState(false)
  const billsVersion = useRef(0)
  const roomsVersion = useRef(0)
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
  const billQuery = useMemo<RoomUtilityBillPageQuery>(
    () => ({
      roomId: roomId || undefined,
      stages: stage ? [stage] : undefined,
      stayTermId: stayTerm || undefined,
      ...sortQuery(sort),
    }),
    [roomId, stage, stayTerm, sort],
  )
  useReportExportSource('payments.room-utility-bills', (exportPage) =>
    roomUtilityApi.searchBills({ ...billQuery, page: exportPage, size: 100 }),
  )

  /** Một trang hóa đơn theo bộ lọc (phân trang ở máy chủ). */
  const loadBills = useCallback(async () => {
    if (!stayTermsReady) return
    const version = ++billsVersion.current
    setBillsLoading(true)
    try {
      const result = await roomUtilityApi.searchBills({
        ...billQuery,
        page: page - 1,
        size: pageSize,
      })
      if (version !== billsVersion.current) return
      setRows(result.content)
      setTotalItems(result.totalElements)
    } catch (e) {
      if (version === billsVersion.current) fail(e)
    } finally {
      if (version === billsVersion.current) setBillsLoading(false)
    }
  }, [stayTermsReady, billQuery, page, pageSize, fail])

  /** Phòng (ô chọn phòng), trạng thái chốt và báo cáo chờ xét: tải riêng để không chặn danh sách hóa đơn. */
  const loadRooms = useCallback(async () => {
    const version = ++roomsVersion.current
    setRoomsLoading(true)
    try {
      const [a, p, c] = await Promise.all([
        roomUtilityApi.accounts(),
        roomUtilityApi.pendingReports(),
        roomUtilityApi.closingStatus(),
      ])
      if (version !== roomsVersion.current) return
      setAccounts(a)
      setPendingReports(p)
      setClosing(c)
    } catch (e) {
      if (version === roomsVersion.current) fail(e)
    } finally {
      if (version === roomsVersion.current) setRoomsLoading(false)
    }
  }, [fail])

  /** Tải lại cả màn sau khi chốt, thu tiền, xét báo cáo... */
  const load = useCallback(async () => {
    await Promise.all([loadBills(), loadRooms()])
  }, [loadBills, loadRooms])

  useEffect(() => {
    const timer = window.setTimeout(() => void loadBills(), 0)
    return () => {
      window.clearTimeout(timer)
      // Bỏ phản hồi cũ khi đổi bộ lọc hoặc rời màn hình.
      billsVersion.current += 1
    }
  }, [loadBills])
  useEffect(() => {
    const timer = window.setTimeout(() => void loadRooms(), 0)
    return () => {
      window.clearTimeout(timer)
      roomsVersion.current += 1
    }
  }, [loadRooms])
  const loading = billsLoading || roomsLoading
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
  const ready = useFirstLoad(billsLoading)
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
        <div className="flex items-center gap-2">
          {tab === 'bills' && <ExportButton tableId="payments.room-utility-bills" />}
          <RefreshButton onClick={() => void load()} loading={loading} />
        </div>
      </header>
      <div className="flex shrink-0 flex-wrap items-end gap-3">
        <StayTermDropdown
          filter={stayTerms}
          value={stayTerm}
          onChange={(value) => {
            setStayTerm(value)
            setPage(1)
          }}
        />
        <div className="w-full sm:w-56">
          <Dropdown
            ariaLabel={t('roomUtility.room')}
            value={roomId}
            onChange={(value) => {
              setRoomId(value)
              setPage(1)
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
          <Dropdown
            ariaLabel={t('roomUtility.stage')}
            value={stage}
            onChange={(value) => {
              setStage(value as RoomUtilityBillStage | '')
              setPage(1)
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
      </div>
      {roomId && (
        <div className="max-h-[45vh] shrink-0 overflow-auto">
          <RoomUtilityAccountEditor
            key={roomId}
            roomId={roomId}
            onAccountChange={() => {
              // Trạng thái chốt và danh sách phòng phụ thuộc trưởng phòng / mốc đầu kỳ: tải lại màn BQL.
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
                className="border-app-border bg-surface h-[var(--control-height)] rounded-[var(--control-radius)] border px-2"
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
          <TabButton key={item} onClick={() => setTab(item)} active={tab === item}>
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
            isLoading={roomsLoading}
            onChanged={() => void load()}
          />
        )}
        {tab === 'bills' && (
          <RoomUtilityBills
            rows={rows}
            isLoading={billsLoading}
            onCash={setCashBill}
            onReports={setReportsBill}
            onProofs={setProofsBill}
            onDetail={setDetailBill}
            sorting={{
              value: sort,
              onChange: (next) => {
                setSort(next)
                setPage(1)
              },
            }}
            pagination={{
              currentPage: page,
              pageSize,
              totalItems,
              onPageChange: setPage,
              onPageSizeChange: (size) => {
                setPageSize(size)
                setPage(1)
              },
            }}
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
