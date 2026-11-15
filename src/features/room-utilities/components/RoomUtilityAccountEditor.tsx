import { Dropdown } from '../../../common/components'
import { DateTimePicker } from '../../../common/components/DateTimePicker'
import { Skeleton } from '../../../common/components/Motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getAuthAccessToken } from '../../../app/auth/auth.session'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { getErrorMessage } from '../../../common/services/interceptor'
import { StompConnection } from '../../../common/services/stomp-connection'
import { localizeSystemText } from '../../../common/utils/system-text'
import type {
  RoomUtilityAccount,
  RoomUtilityAccountEvent,
  RoomUtilityHandover,
} from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
export function RoomUtilityAccountEditor({
  roomId,
  student = false,
  bare = false,
  onChanged,
}: {
  roomId: string
  student?: boolean
  /** Bỏ khung viền riêng (khi đặt trong một thẻ khác, ví dụ trang điện nước sinh viên). */
  bare?: boolean
  onChanged?: () => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const [a, setA] = useState<RoomUtilityAccount | null>(null)
  const [history, setHistory] = useState<RoomUtilityHandover[]>([])
  const [target, setTarget] = useState('')
  const [from, setFrom] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    try {
      const [account, items] = await Promise.all([
        roomUtilityApi.detail(roomId, student),
        // Sinh viên không xem lịch sử nên không gọi API này.
        student
          ? Promise.resolve([] as RoomUtilityHandover[])
          : roomUtilityApi.history(roomId, student),
      ])
      setA(account)
      setHistory(items)
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    }
  }, [roomId, student, notify, t])
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])
  // Realtime: đề nghị / chấp nhận / từ chối / hủy bàn giao trưởng phòng → tải lại ngay, không cần F5.
  const onChangedRef = useRef(onChanged)
  const loadRef = useRef(load)
  useEffect(() => {
    onChangedRef.current = onChanged
    loadRef.current = load
  })
  useEffect(() => {
    const token = getAuthAccessToken()
    if (!token) return
    return StompConnection.open(
      token,
      [
        {
          destination: '/user/queue/room-utility-accounts',
          onMessage: (body) => {
            if ((body as RoomUtilityAccountEvent).roomId !== roomId) return
            void loadRef.current()
            onChangedRef.current?.()
          },
        },
      ],
      { onReconnect: () => void loadRef.current() },
    )
  }, [roomId])
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    try {
      await fn()
      await load()
      onChanged?.()
      notify(t('roomUtility.saved'), 'success')
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setBusy(false)
    }
  }
  // Khi nằm trong thẻ khác: giữ chỗ bằng skeleton thay vì để trống rồi nhảy.
  if (!a) return bare ? <Skeleton className="mt-0.5 h-4 w-44" /> : null
  const canHandover = student && a.representativeId === user?.id
  return (
    <div
      className={
        bare ? 'text-[13px]' : 'border-app-border bg-surface rounded-xl border p-3 text-[13px]'
      }
    >
      <h2 className="text-app text-[14px] font-semibold">
        {t('roomUtility.representative')}: {a.representativeName || '—'}
      </h2>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        {canHandover && (
          <>
            <div className="text-app flex flex-col gap-1">
              <span>{t('roomUtility.member')}</span>
              <Dropdown
                value={target}
                onChange={setTarget}
                ariaLabel={t('roomUtility.member')}
                placeholder={t('roomUtility.selectMember')}
                className="min-w-48"
                options={a.members
                  .filter((m) => m.id !== a.representativeId)
                  .map((m) => ({ value: m.id, label: m.name }))}
              />
            </div>
            <button
              disabled={busy || !target}
              // Nút mờ khi chưa chọn thành viên: ghi rõ lý do để không bị hiểu là chức năng bị khóa.
              title={!target ? t('roomUtility.selectMember') : undefined}
              onClick={() => void run(() => roomUtilityApi.propose(roomId, target))}
              className="bg-primary text-on-primary rounded-xl px-3 py-2 text-sm disabled:opacity-50"
            >
              {t(student ? 'roomUtility.propose' : 'roomUtility.assign')}
            </button>
          </>
        )}
        {canHandover && a.proposedRepresentativeId && (
          <button
            disabled={busy}
            onClick={() => void run(() => roomUtilityApi.cancel(roomId))}
            className="border-app-border text-app rounded border p-2"
          >
            {t('roomUtility.cancelHandover')}
          </button>
        )}
        {student && a.proposedRepresentativeId === user?.id && (
          <>
            <button
              disabled={busy}
              onClick={() => void run(() => roomUtilityApi.respond(roomId, true))}
              className="bg-primary text-on-primary rounded p-2"
            >
              {t('roomUtility.accept')}
            </button>
            <button
              disabled={busy}
              onClick={() => void run(() => roomUtilityApi.respond(roomId, false))}
              className="border-app-border text-app rounded border p-2"
            >
              {t('roomUtility.reject')}
            </button>
          </>
        )}
        {!student && !a.lastClosedAt && (
          <>
            <label className="text-app flex flex-col gap-1">
              {t('roomUtility.initialFrom')}
              <DateTimePicker
                step="3600"
                value={from}
                onChange={(value) => setFrom(value)}
                className="border-app-border bg-surface rounded border p-2"
              />
            </label>
            <button
              disabled={busy || !from}
              onClick={() =>
                void run(() => roomUtilityApi.initialize(roomId, new Date(from).toISOString()))
              }
              className="border-app-border text-app rounded border p-2"
            >
              {t('roomUtility.initialize')}
            </button>
          </>
        )}
        {!student && (
          <>
            <label className="text-app flex flex-col gap-1">
              {t('roomUtility.debtNote')}
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="border-app-border bg-surface rounded border p-2"
              />
            </label>
            <button
              disabled={busy || note.trim().length < 10}
              onClick={() => void run(() => roomUtilityApi.confirmDebt(roomId, note))}
              className="border-app-border text-app rounded border p-2"
            >
              {t('roomUtility.confirmDebt')}
            </button>
          </>
        )}
      </div>
      {a.proposedRepresentativeId && (
        <p className="text-app-muted mt-2">
          {t('roomUtility.pendingHandover', {
            name: a.members.find((m) => m.id === a.proposedRepresentativeId)?.name || '—',
          })}
        </p>
      )}
      {a.lastClosedAt && (
        <p className="text-app-muted mt-2">
          {t('roomUtility.lastClosed')}: {new Date(a.lastClosedAt).toLocaleString()}
        </p>
      )}
      {a.debtResolution && (
        <p className="text-app-muted mt-2">
          {t('roomUtility.debtNote')}: {a.debtResolution}
        </p>
      )}
      {/* Lịch sử đại diện và xử lý công nợ chỉ hiện cho BQL, sinh viên không cần xem. */}
      {!student && (
        <details className="text-app mt-2">
          <summary className="text-app-muted hover:text-app cursor-pointer">
            {t('roomUtility.history')}
          </summary>
          <div className="max-h-32 overflow-auto">
            {history.map((h) => (
              <p key={h.id}>
                {new Date(h.createdAt).toLocaleString()} · {t(`roomUtility.action.${h.action}`)} ·{' '}
                {a.members.find((m) => m.id === h.representativeId)?.name || h.representativeId}
              </p>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
