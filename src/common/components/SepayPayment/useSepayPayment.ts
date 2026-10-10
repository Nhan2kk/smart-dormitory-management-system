import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useAppStore } from '../../../app/store'
import { getAuthAccessToken } from '../../../app/auth/auth.session'
import { getErrorMessage } from '../../services/interceptor'
import { StompConnection } from '../../services/stomp-connection'

export type SepayPhase = 'loading' | 'waiting' | 'qr_expired' | 'paid' | 'closed'

/** Dữ liệu QR chung cho mọi khoản thanh toán SePay (đăng ký KTX, hoá đơn). */
export interface SepayQr {
  paymentCode: string
  amount: number
  bankCode: string
  accountNumber: string
  accountHolder: string
  transferContent: string
  qrImageUrl: string
  qrExpiresAt: string
  serverTime: string
  /** Hạn cuối của khoản (vd. hết giữ chỗ đăng ký); null nếu khoản không có hạn. */
  deadline?: string | null
}

export interface SepayStatusSnapshot {
  /** paid: đã thanh toán; closed: không thể thanh toán nữa (hết hạn, huỷ); open: vẫn chờ tiền */
  state: 'paid' | 'closed' | 'open'
  qrExpiresAt: string | null
  serverTime: string
}

/** Cách lấy QR / trạng thái và kênh socket cho một loại khoản thanh toán. */
export interface SepayPaymentSource {
  init: () => Promise<SepayQr>
  status: () => Promise<SepayStatusSnapshot>
  destination: string
  /** Sự kiện socket thuộc khoản này thì trả về trạng thái mới; khoản khác trả về null. */
  eventState: (body: unknown) => 'paid' | 'closed' | null
}

/**
 * Vòng đời thanh toán QR SePay: tạo QR khi mở, đếm ngược theo giờ server, nhận kết quả tức thì qua
 * socket và hỏi lại trạng thái định kỳ phòng khi lỡ sự kiện (socket đang nối lại, tab ngủ).
 */
export function useSepayPayment(key: string, source: SepayPaymentSource, onPaid: () => void) {
  const { notify } = useAppStore()
  const [qr, setQr] = useState<SepayQr | null>(null)
  const [phase, setPhase] = useState<SepayPhase>('loading')
  const [now, setNow] = useState(0)
  const [offset, setOffset] = useState(0)
  const [connected, setConnected] = useState(false)

  // Nguồn và callback là hàm mới mỗi lần render; chỉ đổi hành vi khi `key` đổi.
  const sourceRef = useRef(source)
  const onPaidRef = useRef(onPaid)
  useLayoutEffect(() => {
    sourceRef.current = source
    onPaidRef.current = onPaid
  })

  // Socket và lần hỏi trạng thái có thể cùng báo đã trả; chỉ gọi onPaid một lần.
  const paidNotified = useRef(false)
  const markPaid = useCallback(() => {
    setPhase('paid')
    if (paidNotified.current) return
    paidNotified.current = true
    onPaidRef.current()
  }, [])

  const refresh = useCallback(async () => {
    try {
      const status = await sourceRef.current.status()
      setOffset(new Date(status.serverTime).getTime() - Date.now())
      if (status.state === 'paid') markPaid()
      else if (status.state === 'closed') setPhase('closed')
      else if (
        !status.qrExpiresAt ||
        new Date(status.qrExpiresAt).getTime() <= new Date(status.serverTime).getTime()
      )
        setPhase('qr_expired')
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    }
  }, [markPaid, notify])

  const regenerate = useCallback(async () => {
    setPhase('loading')
    try {
      const next = await sourceRef.current.init()
      setQr(next)
      setOffset(new Date(next.serverTime).getTime() - Date.now())
      setPhase('waiting')
    } catch (error) {
      notify(getErrorMessage(error), 'error')
      await refresh()
    }
  }, [notify, refresh])

  useEffect(() => {
    const timer = window.setTimeout(() => void regenerate(), 0)
    return () => window.clearTimeout(timer)
  }, [key, regenerate])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const token = getAuthAccessToken()
    if (!token) return
    return StompConnection.open(
      token,
      [
        {
          destination: sourceRef.current.destination,
          onMessage: (body) => {
            const state = sourceRef.current.eventState(body)
            if (state === 'paid') markPaid()
            else if (state === 'closed') setPhase('closed')
          },
        },
      ],
      { onConnected: setConnected, onReconnect: () => void refresh() },
    )
  }, [key, markPaid, refresh])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  // Socket báo kết quả tức thì; vẫn hỏi lại trong lúc chờ vì sự kiện có thể rơi khi socket nối lại.
  useEffect(() => {
    if (phase !== 'waiting' && phase !== 'qr_expired') return
    const timer = window.setInterval(() => void refresh(), connected ? 4000 : 2000)
    return () => window.clearInterval(timer)
  }, [connected, phase, refresh])

  const remaining = (value: string | null | undefined) =>
    value ? Math.max(0, new Date(value).getTime() - now - offset) : null
  const qrRemaining = qr ? (remaining(qr.qrExpiresAt) ?? 0) : 0
  const deadlineRemaining = qr ? remaining(qr.deadline) : null
  const currentPhase: SepayPhase =
    phase === 'waiting' && qr && now > 0
      ? deadlineRemaining === 0
        ? 'closed'
        : qrRemaining === 0
          ? 'qr_expired'
          : 'waiting'
      : phase

  return { qr, phase: currentPhase, regenerate, qrRemaining, deadlineRemaining }
}

export type SepayPaymentState = ReturnType<typeof useSepayPayment>
