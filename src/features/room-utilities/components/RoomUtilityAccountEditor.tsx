import { ChevronRight } from 'lucide-react'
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
import { formatDateTime } from '../../../common/utils/date'
import { localizeSystemText } from '../../../common/utils/system-text'
import type {
  RoomUtilityAccount,
  RoomUtilityAccountEvent,
  RoomUtilityHandover,
} from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'

const SECONDARY_BUTTON =
  'border-app-border text-app hover:bg-surface-muted rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50'

export function RoomUtilityAccountEditor({
  roomId,
  account,
  student = false,
  bare = false,
  onAccountChange,
}: {
  roomId: string
  /**
   * Thông tin đại diện cha đã tải sẵn (vd. từ `/mine`). Có giá trị thì không gọi `/detail` lúc mở;
   * bản mới (từ realtime hoặc kết quả thao tác) được trả lên qua `onAccountChange`.
   */
  account?: RoomUtilityAccount
  student?: boolean
  /** Bỏ khung viền riêng (khi đặt trong một thẻ khác, ví dụ trang điện nước sinh viên). */
  bare?: boolean
  /** Tài khoản điện nước vừa đổi (realtime hoặc sau thao tác); cha dùng để cập nhật `account`. */
  onAccountChange?: (account: RoomUtilityAccount) => void
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const controlled = account !== undefined
  const [loaded, setLoaded] = useState<RoomUtilityAccount | null>(null)
  const a = controlled ? account : loaded
  const [history, setHistory] = useState<RoomUtilityHandover[]>([])
  const [target, setTarget] = useState('')
  const [from, setFrom] = useState('')
  const [note, setNote] = useState('')
  const [debtOpen, setDebtOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  // Áp bản tài khoản mới: tự giữ (không có cha) và báo lên cha.
  const onAccountChangeRef = useRef(onAccountChange)
  useEffect(() => {
    onAccountChangeRef.current = onAccountChange
  })
  const apply = useCallback(
    (next: RoomUtilityAccount) => {
      if (!controlled) setLoaded(next)
      onAccountChangeRef.current?.(next)
    },
    [controlled],
  )
  // Lịch sử bàn giao chỉ BQL xem.
  const loadHistory = useCallback(async () => {
    if (student) return
    try {
      setHistory(await roomUtilityApi.history(roomId, student))
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    }
  }, [roomId, student, notify, t])
  /** Tải tài khoản từ server: lúc mở (khi cha chưa có) và khi kết nối realtime vừa nối lại. */
  const fetchAccount = useCallback(async () => {
    try {
      apply(await roomUtilityApi.detail(roomId, student))
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    }
  }, [apply, roomId, student, notify, t])
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!controlled) void fetchAccount()
      void loadHistory()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [controlled, fetchAccount, loadHistory])
  // Realtime: sự kiện kèm sẵn tài khoản mới → cập nhật thẳng, không gọi lại API.
  const realtimeRef = useRef({ apply, fetchAccount, loadHistory })
  useEffect(() => {
    realtimeRef.current = { apply, fetchAccount, loadHistory }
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
            const event = body as RoomUtilityAccountEvent
            if (event.roomId !== roomId) return
            const { apply, fetchAccount, loadHistory } = realtimeRef.current
            // Server cũ chưa gửi kèm tài khoản: đành tải lại.
            if (event.account) apply(event.account)
            else void fetchAccount()
            void loadHistory()
          },
        },
      ],
      {
        // Rớt mạng có thể đã lỡ sự kiện: đồng bộ lại một lần.
        onReconnect: () => {
          void realtimeRef.current.fetchAccount()
          void realtimeRef.current.loadHistory()
        },
      },
    )
  }, [roomId])
  const run = async (fn: () => Promise<RoomUtilityAccount>) => {
    setBusy(true)
    try {
      // API trả về tài khoản sau thao tác: dùng luôn, không gọi lại /detail.
      apply(await fn())
      void loadHistory()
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
  // Tên lấy từ server; dữ liệu cũ thiếu tên thì tra trong thành viên đang ở, không hiện mã id.
  const memberName = (id: string) => a.members.find((m) => m.id === id)?.name || '—'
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
                className="border-app-border bg-surface h-[var(--control-height)] rounded-[var(--control-radius)] border px-2"
              />
            </label>
            <button
              disabled={busy || !from}
              onClick={() =>
                void run(() => roomUtilityApi.initialize(roomId, new Date(from).toISOString()))
              }
              className={SECONDARY_BUTTON}
            >
              {t('roomUtility.initialize')}
            </button>
          </>
        )}
        {!student && !debtOpen && (
          <button type="button" onClick={() => setDebtOpen(true)} className={SECONDARY_BUTTON}>
            {t('roomUtility.recordDebt')}
          </button>
        )}
      </div>
      {/* Chỉ cần khi một thành viên trả phòng mà phòng còn nợ: mở khi BQL bấm, không chiếm chỗ thường trực. */}
      {!student && debtOpen && (
        <div className="border-app-border bg-surface-muted mt-3 rounded-lg border p-3">
          <label className="text-app flex flex-col gap-1 font-medium">
            {t('roomUtility.debtNote')}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              className="border-app-border bg-surface text-app w-full resize-y rounded-lg border px-3 py-2 font-normal"
            />
          </label>
          <p className="text-app-muted mt-1 text-[12px]">{t('roomUtility.debtHint')}</p>
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setDebtOpen(false)
                setNote('')
              }}
              className={SECONDARY_BUTTON}
            >
              {t('roomUtility.cancelDebt')}
            </button>
            <button
              type="button"
              disabled={busy || note.trim().length < 10}
              onClick={() =>
                void run(async () => {
                  const next = await roomUtilityApi.confirmDebt(roomId, note)
                  setDebtOpen(false)
                  setNote('')
                  return next
                })
              }
              className="bg-primary text-on-primary rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50"
            >
              {t('roomUtility.confirmDebt')}
            </button>
          </div>
        </div>
      )}
      {a.proposedRepresentativeId && (
        <p className="text-app-muted mt-2">
          {t('roomUtility.pendingHandover', {
            name: a.members.find((m) => m.id === a.proposedRepresentativeId)?.name || '—',
          })}
        </p>
      )}
      {a.lastClosedAt && (
        <p className="text-app-muted mt-2">
          {t('roomUtility.lastClosed')}: {formatDateTime(a.lastClosedAt)}
        </p>
      )}
      {a.debtResolution && (
        <p className="text-app-muted mt-2">
          {t('roomUtility.debtNote')}: {a.debtResolution}
        </p>
      )}
      {/* Lịch sử đại diện và xử lý công nợ chỉ hiện cho BQL, sinh viên không cần xem. */}
      {!student && (
        <details className="group text-app mt-3">
          <summary className="text-app-muted hover:text-app flex cursor-pointer list-none items-center gap-1 select-none">
            <ChevronRight size={14} className="transition-transform group-open:rotate-90" />
            {t('roomUtility.history')}
          </summary>
          {history.length === 0 ? (
            <p className="text-app-muted mt-2 pl-5">{t('roomUtility.historyEmpty')}</p>
          ) : (
            <ul className="border-app-border mt-2 ml-1.5 max-h-40 space-y-1.5 overflow-auto border-l pl-3.5">
              {history.map((h) => (
                <li key={h.id} className="flex flex-wrap gap-x-2">
                  <span className="text-app-muted tabular-nums">{formatDateTime(h.createdAt)}</span>
                  <span className="font-medium">{t(`roomUtility.action.${h.action}`)}</span>
                  <span>{h.representativeName || memberName(h.representativeId)}</span>
                  {h.action !== 'CHECK_IN' && h.actorName && h.actorId !== h.representativeId && (
                    <span className="text-app-muted">
                      ({t('roomUtility.historyBy', { name: h.actorName })})
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </details>
      )}
    </div>
  )
}
