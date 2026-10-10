import { useCallback, useEffect, useState } from 'react'
import { useAppStore } from '../../../app/store'
import { getAuthAccessToken } from '../../../app/auth/auth.session'
import { StompConnection } from '../../../common/services/stomp-connection'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  PaymentQr,
  RegistrationPaymentEvent,
} from '../../../common/types/registration-payment.type'
import { registrationApi } from '../api/registration.api'

export function useRegistrationPayment(registrationId: string, onPaid: () => void) {
  const { notify } = useAppStore()
  const [qr, setQr] = useState<PaymentQr | null>(null)
  const [phase, setPhase] = useState<
    'loading' | 'waiting' | 'qr_expired' | 'paid' | 'hold_expired'
  >('loading')
  const [now, setNow] = useState(0)
  const [offset, setOffset] = useState(0)
  const [connected, setConnected] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const status = await registrationApi.getPaymentStatus(registrationId)
      setOffset(new Date(status.serverTime).getTime() - Date.now())
      if (status.registrationStatus === 'APPROVED') {
        setPhase('paid')
        onPaid()
      } else if (['EXPIRED', 'CANCELLED', 'REJECTED'].includes(status.registrationStatus))
        setPhase('hold_expired')
      else if (
        !status.qrExpiresAt ||
        new Date(status.qrExpiresAt).getTime() <= new Date(status.serverTime).getTime()
      )
        setPhase('qr_expired')
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    }
  }, [registrationId, notify, onPaid])

  const regenerate = useCallback(async () => {
    setPhase('loading')
    try {
      const next = await registrationApi.initPayment(registrationId)
      setQr(next)
      setOffset(new Date(next.serverTime).getTime() - Date.now())
      setPhase('waiting')
    } catch (error) {
      notify(getErrorMessage(error), 'error')
      await refresh()
    }
  }, [registrationId, notify, refresh])

  useEffect(() => {
    const timer = window.setTimeout(() => void regenerate(), 0)
    return () => window.clearTimeout(timer)
  }, [regenerate])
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
          destination: '/user/queue/registration-payments',
          onMessage: (body) => {
            const event = body as RegistrationPaymentEvent
            if (event.registrationId !== registrationId) return
            if (event.status === 'PAID') {
              setPhase('paid')
              onPaid()
            } else setPhase('hold_expired')
          },
        },
      ],
      { onConnected: setConnected, onReconnect: () => void refresh() },
    )
  }, [registrationId, onPaid, refresh])
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])
  // Socket báo kết quả tức thì; vẫn hỏi lại trạng thái trong lúc chờ vì sự kiện có thể rơi khi
  // socket đang nối lại (rớt mạng, tab ngủ). Mất socket thì hỏi dày hơn.
  useEffect(() => {
    if (phase !== 'waiting' && phase !== 'qr_expired') return
    const timer = window.setInterval(() => void refresh(), connected ? 4000 : 2000)
    return () => window.clearInterval(timer)
  }, [connected, phase, refresh])

  const qrRemaining = qr ? Math.max(0, new Date(qr.qrExpiresAt).getTime() - now - offset) : 0
  const holdRemaining = qr ? Math.max(0, new Date(qr.paymentDeadline).getTime() - now - offset) : 0
  const currentPhase =
    phase === 'waiting' && qr && now > 0
      ? holdRemaining === 0
        ? 'hold_expired'
        : qrRemaining === 0
          ? 'qr_expired'
          : 'waiting'
      : phase
  return { qr, phase: currentPhase, regenerate, qrRemaining, holdRemaining }
}
