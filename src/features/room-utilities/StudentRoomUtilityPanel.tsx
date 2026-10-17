import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../app/store'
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
export function StudentRoomUtilityPanel({ onBack }: { onBack: () => void }) {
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
  const load = useCallback(async () => {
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
    }
  }, [notify, t])
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])
  const months = policy?.schedule?.disciplineWindowMonths ?? 12
  const limit = policy?.schedule?.disciplineViolationCount ?? 3
  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <header className="flex shrink-0 items-center gap-3">
        <button onClick={onBack} className="text-primary">
          {t('roomUtility.back')}
        </button>
        <h1 className="text-app text-[22px] font-semibold">{t('roomUtility.title')}</h1>
        <button className="text-primary" onClick={() => void load()}>
          {t('roomUtility.refresh')}
        </button>
      </header>
      <RoomUtilityWarnings
        bills={rows}
        onPay={setPay}
        onReport={setReportBill}
        onDetail={setDetailBill}
      />
      {policy && <RoomUtilityPolicyPanel policy={policy} />}
      {account && (
        <div className="max-h-[35vh] shrink-0 overflow-auto">
          <RoomUtilityAccountEditor roomId={account.roomId} student onChanged={() => void load()} />
        </div>
      )}
      <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <RoomUtilityBills
          rows={rows}
          student
          onPay={setPay}
          onReport={setReportBill}
          onProofs={setProofsBill}
          onDetail={setDetailBill}
        />
      </div>
      {violations.length > 0 && (
        <div className="border-app-border bg-surface flex max-h-[30vh] shrink-0 flex-col overflow-hidden rounded-xl border">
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
