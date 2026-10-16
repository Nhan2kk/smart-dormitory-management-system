import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import type {
  RoomUtilityAccount,
  RoomUtilityBill,
  RoomUtilityPreview,
  RoomUtilityViolation,
} from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
import { RoomUtilityBills } from './RoomUtilityBills'
import { RoomUtilityAccountEditor } from './RoomUtilityAccountEditor'
import { CashPaymentModal, ProofsDialog, ReportsDialog } from './RoomUtilityDialogs'
import { RoomUtilityViolations } from './RoomUtilityViolations'
export function RoomUtilityManagementPanel({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [accounts, setAccounts] = useState<RoomUtilityAccount[]>([])
  const [rows, setRows] = useState<RoomUtilityBill[]>([])
  const [roomId, setRoomId] = useState('')
  const [debtOnly, setDebtOnly] = useState(false)
  const [to, setTo] = useState('')
  const [finalSettlement, setFinalSettlement] = useState(false)
  const [preview, setPreview] = useState<RoomUtilityPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<'bills' | 'violations'>('bills')
  const [violations, setViolations] = useState<RoomUtilityViolation[]>([])
  const [cashBill, setCashBill] = useState<RoomUtilityBill | null>(null)
  const [reportsBill, setReportsBill] = useState<RoomUtilityBill | null>(null)
  const [proofsBill, setProofsBill] = useState<RoomUtilityBill | null>(null)
  const fail = useCallback(
    (e: unknown) => notify(localizeSystemText(getErrorMessage(e), t), 'error'),
    [notify, t],
  )
  const load = useCallback(async () => {
    try {
      const [a, b, v] = await Promise.all([
        roomUtilityApi.accounts(),
        roomUtilityApi.bills(false, roomId || undefined, debtOnly),
        roomUtilityApi.violations(roomId || undefined),
      ])
      setAccounts(a)
      setRows(b)
      setViolations(v)
    } catch (e) {
      fail(e)
    }
  }, [roomId, debtOnly, fail])
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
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
  return (
    <section className="flex h-full min-h-0 flex-col gap-3 text-[13px]">
      <header className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button className="text-primary" onClick={onBack}>
            {t('roomUtility.back')}
          </button>
          <h1 className="text-app text-[22px] font-semibold">{t('roomUtility.title')}</h1>
        </div>
        <ExportButton
          tableId={
            tab === 'bills' ? 'payments.room-utility-bills' : 'payments.room-utility-violations'
          }
        />
      </header>
      <div className="flex shrink-0 flex-wrap items-end gap-3">
        <label className="text-app flex flex-col gap-1">
          {t('roomUtility.room')}
          <select
            disabled={busy}
            value={roomId}
            onChange={(e) => {
              setRoomId(e.target.value)
              setFinalSettlement(false)
              setFinalSettlement(false)
              setPreview(null)
            }}
            className="border-app-border bg-surface rounded border p-2"
          >
            <option value="">{t('roomUtility.allRooms')}</option>
            {accounts.map((a) => (
              <option key={a.roomId} value={a.roomId}>
                {a.roomCode}
              </option>
            ))}
          </select>
        </label>
        <label className="text-app flex items-center gap-2">
          <input
            type="checkbox"
            checked={debtOnly}
            onChange={(e) => setDebtOnly(e.target.checked)}
          />
          {t('roomUtility.debtOnly')}
        </label>
        <button onClick={() => void load()} className="text-primary p-2">
          {t('roomUtility.refresh')}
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
              <input
                type="datetime-local"
                disabled={busy}
                step="3600"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value)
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
      <div className="border-app-border flex shrink-0 gap-1 border-b" role="tablist">
        {(['bills', 'violations'] as const).map((item) => (
          <button
            key={item}
            role="tab"
            aria-selected={tab === item}
            onClick={() => setTab(item)}
            className={`${tab === item ? 'border-primary text-primary' : 'text-app-muted border-transparent'} border-b-2 px-4 py-2 font-semibold`}
          >
            {t(item === 'bills' ? 'roomUtility.tabBills' : 'roomUtility.tabViolations')}
            {item === 'violations' && violations.length > 0 && ` (${violations.length})`}
          </button>
        ))}
      </div>
      <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        {tab === 'bills' ? (
          <RoomUtilityBills
            rows={rows}
            onCash={setCashBill}
            onReports={setReportsBill}
            onProofs={setProofsBill}
          />
        ) : (
          <RoomUtilityViolations rows={violations} />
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
      {reportsBill && <ReportsDialog bill={reportsBill} onClose={() => setReportsBill(null)} />}
      {proofsBill && <ProofsDialog bill={proofsBill} onClose={() => setProofsBill(null)} />}
    </section>
  )
}
