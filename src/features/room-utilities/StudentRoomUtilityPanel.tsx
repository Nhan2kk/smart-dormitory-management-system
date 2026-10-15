import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../app/store'
import { getErrorMessage } from '../../common/services/interceptor'
import { localizeSystemText } from '../../common/utils/system-text'
import type { RoomUtilityAccount, RoomUtilityBill } from '../../common/types'
import { roomUtilityApi } from './api/room-utility.api'
import { RoomUtilityBills } from './components/RoomUtilityBills'
import { RoomUtilityAccountEditor } from './components/RoomUtilityAccountEditor'
import { RoomUtilityPaymentModal } from './components/RoomUtilityPaymentModal'
export function StudentRoomUtilityPanel({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [account, setAccount] = useState<RoomUtilityAccount | null>(null)
  const [rows, setRows] = useState<RoomUtilityBill[]>([])
  const [pay, setPay] = useState<string | null>(null)
  const load = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([roomUtilityApi.mine(), roomUtilityApi.bills(true)])
      setAccount(a)
      setRows(b)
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
      {account && (
        <div className="max-h-[35vh] shrink-0 overflow-auto">
          <RoomUtilityAccountEditor roomId={account.roomId} student onChanged={() => void load()} />
        </div>
      )}
      <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <RoomUtilityBills rows={rows} student onPay={setPay} />
      </div>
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
    </section>
  )
}
