import { StudentSectionHeader } from '../../common/layouts/student-portal/StudentSectionHeader'
import { RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../app/store'
import {
  PageSkeleton,
  Skeleton,
  SkeletonCard,
  SkeletonPageHeader,
  SkeletonPanel,
  SkeletonTablePanel,
} from '../../common/components'
import { getErrorMessage } from '../../common/services/interceptor'
import { localizeSystemText } from '../../common/utils/system-text'
import type {
  RoomUtilityAccount,
  RoomUtilityBill,
  RoomUtilityPolicy,
  RoomUtilityViolation,
} from '../../common/types'
import { roomUtilityApi } from './api/room-utility.api'
import { BillDetailDialog } from './components/BillDetailDialog'
import { ReportMemberModal } from './components/ReportDialogs'
import { RoomUtilityAccountEditor } from './components/RoomUtilityAccountEditor'
import { RoomUtilityBills } from './components/RoomUtilityBills'
import { ProofsDialog } from './components/RoomUtilityDialogs'
import { RoomUtilityPaymentModal } from './components/RoomUtilityPaymentModal'
import { RoomUtilityPolicyPanel } from './components/RoomUtilityPolicyPanel'
import { RoomUtilityViolations } from './components/RoomUtilityViolations'
import { RoomUtilityWarnings } from './components/RoomUtilityWarnings'
import { StudentRoomBillCards } from './components/StudentRoomBillCards'

/** Số lỗi còn hiệu lực trong {@code months} tháng gần nhất (để so với ngưỡng đề nghị kỷ luật). */
function activeViolationsWithin(rows: RoomUtilityViolation[], months: number) {
  const since = new Date()
  since.setMonth(since.getMonth() - months)
  return rows.filter((v) => v.status === 'ACTIVE' && new Date(v.createdAt) > since).length
}

/**
 * Trang điện nước của sinh viên: cảnh báo theo giai đoạn, quy định đang áp dụng, người đại diện,
 * danh sách hóa đơn, lỗi vi phạm của chính mình.
 */
export function StudentRoomUtilityPanel({
  embedded = false,
  onPolicyChange,
  headerExtra,
  refreshToken = 0,
}: {
  embedded?: boolean
  /** Báo quy định vừa tải cho trang cha (trang điện nước đặt thẻ Quy định dưới lịch). */
  onPolicyChange?: (policy: RoomUtilityPolicy | null) => void
  /** Nội dung thêm ở hàng tiêu đề, bên phải (trang điện nước đặt nút chuyển tháng). */
  headerExtra?: ReactNode
  /** Trang cha tăng số này khi bấm nút làm mới ở header trang (chế độ embedded). */
  refreshToken?: number
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [account, setAccount] = useState<RoomUtilityAccount | null>(null)
  const [rows, setRows] = useState<RoomUtilityBill[]>([])
  const [violations, setViolations] = useState<RoomUtilityViolation[]>([])
  const [policy, setPolicy] = useState<RoomUtilityPolicy | null>(null)
  const [pay, setPay] = useState<string | null>(null)
  const [reportBill, setReportBill] = useState<RoomUtilityBill | null>(null)
  const [proofsBill, setProofsBill] = useState<RoomUtilityBill | null>(null)
  const [detailBill, setDetailBill] = useState<RoomUtilityBill | null>(null)
  // Đang tải lần đầu: hiện skeleton thay cho khoảng trống / spinner.
  const [loading, setLoading] = useState(true)
  // Lần tải đầu đã xong (thành công hoặc lỗi); trước đó trang riêng hiện khung chờ toàn trang.
  const [loaded, setLoaded] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [a, b, v, p] = await Promise.all([
        roomUtilityApi.mine(),
        roomUtilityApi.bills(true),
        roomUtilityApi.myViolations(),
        roomUtilityApi.policy(),
      ])
      setAccount(a)
      setRows(b)
      setViolations(v)
      setPolicy(p)
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setLoading(false)
      setLoaded(true)
    }
  }, [notify, t])
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load, refreshToken])
  useEffect(() => onPolicyChange?.(policy), [policy, onPolicyChange])
  const months = policy?.schedule?.disciplineWindowMonths ?? 12
  const limit = policy?.schedule?.disciplineViolationCount ?? 3
  const refreshButton = (
    <button
      type="button"
      disabled={loading}
      aria-label={t('roomUtility.refresh')}
      title={t('roomUtility.refresh')}
      className={`border-app-border text-primary interactive-muted focus-token ml-auto grid place-items-center rounded-lg border disabled:opacity-50 ${embedded ? 'h-8 w-8' : 'h-10 w-10'}`}
      onClick={() => void load()}
    >
      <RefreshCw
        size={embedded ? 16 : 18}
        className={loading ? 'animate-spin motion-reduce:animate-none' : ''}
      />
    </button>
  )
  const violationBlock = violations.length > 0 && (
    <div
      className={`border-app-border bg-surface flex shrink-0 flex-col overflow-hidden rounded-xl border ${embedded ? '' : 'max-h-[18vh]'}`}
    >
      <h2 className="text-danger border-app-border border-b px-4 py-2 text-[14px] font-semibold">
        {t('roomUtility.myViolations')} ({violations.length}) ·{' '}
        <span className="font-normal">
          {t('roomUtility.myViolationCount', {
            count: activeViolationsWithin(violations, months),
            months,
            limit,
          })}
        </span>
      </h2>
      <RoomUtilityViolations rows={violations} student />
    </div>
  )
  const handlers = {
    onPay: setPay,
    onReport: setReportBill,
    onProofs: setProofsBill,
    onDetail: setDetailBill,
  }
  if (!embedded && !loaded)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-3">
        <SkeletonPageHeader title={t('roomUtility.title')} actions={['w-20', 'w-10']} />
        <SkeletonPanel lines={2} title={false} className="shrink-0" />
        <SkeletonTablePanel columns={9} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <section
      className={
        embedded
          ? 'border-app-border bg-surface flex min-h-[420px] flex-col overflow-hidden rounded-xl border lg:h-full lg:min-h-0'
          : 'flex h-full min-h-0 flex-col gap-3'
      }
    >
      {embedded ? (
        <>
          {/* Thẻ gộp cạnh lịch tiêu thụ: header cùng kiểu với thẻ lịch, nội dung cuộn bên trong. */}
          {/* Tiêu đề bên trái, headerExtra (chuyển tháng) bên phải; nút làm mới nằm ở header trang. */}
          <header className="border-app-border flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
            <h2 className="text-app flex min-w-0 items-center gap-2 text-sm font-semibold">
              <span className="truncate">{t('roomUtility.title')}</span>
            </h2>
            {headerExtra}
          </header>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {/* Dải người đại diện luôn giữ chỗ (skeleton khi đang tải) để nội dung bên dưới không nhảy. */}
            <div className="border-app-border bg-surface-muted/50 min-h-[42px] border-b px-3 py-2.5">
              {account ? (
                <RoomUtilityAccountEditor
                  bare
                  roomId={account.roomId}
                  student
                  onChanged={() => void load()}
                />
              ) : (
                <Skeleton className="mt-0.5 h-4 w-44" />
              )}
            </div>
            {/* Cùng điều kiện lọc với RoomUtilityWarnings để không chừa khoảng trống thừa. */}
            {rows.some(
              (b) =>
                (b.status !== 'PAID' && b.stage !== 'IN_TERM') ||
                b.serviceState === 'SUSPENDED' ||
                b.serviceState === 'RESTORE_REQUIRED',
            ) && (
              <div className="px-3 pt-3">
                <RoomUtilityWarnings
                  bills={rows}
                  onPay={setPay}
                  onReport={setReportBill}
                  onDetail={setDetailBill}
                />
              </div>
            )}
            <StudentRoomBillCards rows={rows} isLoading={loading} {...handlers} />
            {violationBlock && <div className="px-3 pb-3">{violationBlock}</div>}
          </div>
        </>
      ) : (
        <>
          <header className="flex shrink-0 flex-wrap items-center gap-2">
            <StudentSectionHeader
              itemId="student-room-utility-bills"
              title={t('roomUtility.title')}
            />
            {policy && <RoomUtilityPolicyPanel policy={policy} />}
            {refreshButton}
          </header>
          <RoomUtilityWarnings
            bills={rows}
            onPay={setPay}
            onReport={setReportBill}
            onDetail={setDetailBill}
          />
          {loading && !policy && <SkeletonCard label={t('common.loading')} lines={4} />}
          {account && (
            <div className="max-h-[35vh] shrink-0 overflow-auto">
              <RoomUtilityAccountEditor
                roomId={account.roomId}
                student
                onChanged={() => void load()}
              />
            </div>
          )}
          <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
            <RoomUtilityBills rows={rows} isLoading={loading} student {...handlers} />
          </div>
          {violationBlock}
        </>
      )}
      {pay && (
        <RoomUtilityPaymentModal
          billId={pay}
          onClose={() => {
            setPay(null)
            void load()
          }}
          onPaid={() => void load()}
        />
      )}
      {reportBill && (
        <ReportMemberModal
          bill={reportBill}
          onClose={() => setReportBill(null)}
          onDone={() => {
            setReportBill(null)
            void load()
          }}
        />
      )}
      {proofsBill && <ProofsDialog bill={proofsBill} onClose={() => setProofsBill(null)} />}
      {detailBill && (
        <BillDetailDialog
          animate
          bill={detailBill}
          onClose={() => setDetailBill(null)}
          onChanged={() => void load()}
        />
      )}
    </section>
  )
}
