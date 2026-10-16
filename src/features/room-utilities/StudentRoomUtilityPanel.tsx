import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../app/store'
import { getErrorMessage } from '../../common/services/interceptor'
import { localizeSystemText } from '../../common/utils/system-text'
import type { RoomUtilityAccount, RoomUtilityBill, RoomUtilityViolation } from '../../common/types'
import { roomUtilityApi } from './api/room-utility.api'
import { RoomUtilityBills } from './components/RoomUtilityBills'
import { RoomUtilityAccountEditor } from './components/RoomUtilityAccountEditor'
import { RoomUtilityPaymentModal } from './components/RoomUtilityPaymentModal'
import { ProofsDialog, ReportRepresentativeModal } from './components/RoomUtilityDialogs'
import { RoomUtilityViolations } from './components/RoomUtilityViolations'
import { RoomUtilityWarnings } from './components/RoomUtilityWarnings'
export function StudentRoomUtilityPanel({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [account, setAccount] = useState<RoomUtilityAccount | null>(null)
  const [rows, setRows] = useState<RoomUtilityBill[]>([])
  const [violations, setViolations] = useState<RoomUtilityViolation[]>([])
  const [pay, setPay] = useState<string | null>(null)
  const [reportBill, setReportBill] = useState<RoomUtilityBill | null>(null)
  const [proofsBill, setProofsBill] = useState<RoomUtilityBill | null>(null)
  const load = useCallback(async () => {
    try {
      const [a, b, v] = await Promise.all([
        roomUtilityApi.mine(),
        roomUtilityApi.bills(true),
        roomUtilityApi.myViolations(),
      ])
      setAccount(a)
      setRows(b)
      setViolations(v)
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    }
  }, [notify, t])
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])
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
      <RoomUtilityWarnings bills={rows} onPay={setPay} onReport={setReportBill} />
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
        />
      </div>
      {violations.length > 0 && (
        <div className="border-app-border bg-surface flex max-h-[30vh] shrink-0 flex-col overflow-hidden rounded-xl border">
          <h2 className="text-danger border-app-border border-b px-4 py-2 text-[14px] font-semibold">
            {t('roomUtility.myViolations')} ({violations.length})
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
        <ReportRepresentativeModal
          bill={reportBill}
          onClose={() => setReportBill(null)}
          onDone={() => {
            setReportBill(null)
            void load()
          }}
        />
      )}
      {proofsBill && <ProofsDialog bill={proofsBill} onClose={() => setProofsBill(null)} />}
    </section>
  )
}
