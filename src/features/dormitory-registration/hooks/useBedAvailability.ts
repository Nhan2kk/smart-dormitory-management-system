import { useCallback, useEffect, useRef, useState } from 'react'
import { getAuthAccessToken } from '../../../app/auth/auth.session'
import { appConfig } from '../../../config'
import { StompConnection } from '../../../common/services/stomp-connection'
import { registrationApi } from '../api/registration.api'
import type { BedAvailabilityEvent, BedHold } from '../types/bed-availability.type'

const TOPIC = '/topic/registration/beds'
/** Server giữ giường 120 giây; gia hạn sớm để không bị nhả khi sinh viên còn ở màn chọn. */
const RENEW_MS = 40_000

export type HoldLostReason = 'expired' | 'taken'

export interface BedAvailabilityCounts {
  rooms: Record<string, number>
  floors: Record<string, number>
  buildings: Record<string, number>
}

interface Options {
  enabled: boolean
  gender: 'male' | 'female' | null
  /** Đợt đang đăng ký: đợt theo kỳ lưu trú cho chọn cả giường đặt trước được. */
  campaignId?: string | null
  /** Mỗi sự kiện giường (sau khi đã cập nhật số chỗ). */
  onEvent?: (event: BedAvailabilityEvent) => void
  /** Mất giường đang giữ: hết thời gian giữ tối đa, hoặc không gia hạn được (đã bị người khác lấy). */
  onHoldLost?: (bedId: string, reason: HoldLostReason) => void
}

/**
 * Chọn giường realtime: tải số chỗ còn lại theo phòng/tầng/tòa, nghe `/topic/registration/beds` để cập nhật ngay,
 * và giữ tạm giường sinh viên đang chọn (tự gia hạn, tự nhả khi rời trang).
 */
export function useBedAvailability({
  enabled,
  gender,
  campaignId = null,
  onEvent,
  onHoldLost,
}: Options) {
  const [counts, setCounts] = useState<BedAvailabilityCounts | null>(null)
  const [preBookable, setPreBookable] = useState<Record<string, string>>({})
  const preBookableRef = useRef<Record<string, string>>({})
  const termGendersRef = useRef(false)
  const campaignIdRef = useRef(campaignId)
  const snapshotTimerRef = useRef<number | null>(null)
  const [heldBedIds, setHeldBedIds] = useState<Set<string>>(() => new Set())
  const [myHold, setMyHold] = useState<BedHold | null>(null)
  const myHoldRef = useRef<BedHold | null>(null)
  const seqRef = useRef(0)
  const lastOpRef = useRef<'hold' | 'release'>('release')
  const genderRef = useRef(gender)
  const onEventRef = useRef(onEvent)
  const onHoldLostRef = useRef(onHoldLost)
  useEffect(() => {
    campaignIdRef.current = campaignId
    genderRef.current = gender
    onEventRef.current = onEvent
    onHoldLostRef.current = onHoldLost
  })

  const updateHold = useCallback((hold: BedHold | null) => {
    myHoldRef.current = hold
    setMyHold(hold)
  }, [])

  const reload = useCallback(async () => {
    const snapshot = await registrationApi.getAvailability(campaignIdRef.current)
    setCounts({ rooms: snapshot.rooms, floors: snapshot.floors, buildings: snapshot.buildings })
    preBookableRef.current = snapshot.preBookableBeds ?? {}
    termGendersRef.current = Boolean(snapshot.termGenders)
    setPreBookable(preBookableRef.current)
    setHeldBedIds(new Set(snapshot.heldBedIds))
    if (lastOpRef.current === 'hold') updateHold(snapshot.myHold)
    // Lượt giữ còn sót từ lần mở trang trước (vd. tải lại trang) mà giờ không chọn giường nào: nhả luôn.
    else if (snapshot.myHold) void registrationApi.releaseBedHold().catch(() => undefined)
  }, [updateHold])

  const apply = useCallback(
    (event: BedAvailabilityEvent) => {
      const buildingKey = genderRef.current ?? 'all'
      setCounts((prev) =>
        prev
          ? {
              rooms: { ...prev.rooms, [event.roomId]: event.roomAvailable },
              floors: { ...prev.floors, [event.floorId]: event.floorAvailable },
              // Kỳ có giới tính riêng: số theo tòa trong sự kiện tính theo giới tính hiện tại → giữ số của
              // ảnh chụp, ảnh chụp tải lại ngay sau đây.
              buildings: termGendersRef.current
                ? prev.buildings
                : {
                    ...prev.buildings,
                    [event.buildingId]: event.buildingAvailable[buildingKey] ?? 0,
                  },
            }
          : prev,
      )
      setHeldBedIds((prev) => {
        if ((event.status === 'held') === prev.has(event.bedId)) return prev
        const next = new Set(prev)
        if (event.status === 'held') next.add(event.bedId)
        else next.delete(event.bedId)
        return next
      })
      if (
        myHoldRef.current?.bedId === event.bedId &&
        event.status !== 'held' &&
        event.status !== 'available'
      ) {
        updateHold(null)
      }
      onEventRef.current?.(event)
      // Số chỗ trong sự kiện không gồm giường đặt trước và không theo giới tính của kỳ: tải lại ảnh chụp
      // (gộp nhiều sự kiện liền nhau).
      if (
        (Object.keys(preBookableRef.current).length || termGendersRef.current) &&
        snapshotTimerRef.current === null
      ) {
        snapshotTimerRef.current = window.setTimeout(() => {
          snapshotTimerRef.current = null
          void reload().catch(() => undefined)
        }, 1500)
      }
    },
    [reload, updateHold],
  )

  // Đổi đợt đang đăng ký: giường đặt trước được khác nhau theo kỳ của đợt.
  useEffect(() => {
    if (!enabled) return
    void reload().catch(() => undefined)
  }, [campaignId, enabled, reload])
  useEffect(
    () => () => {
      if (snapshotTimerRef.current !== null) window.clearTimeout(snapshotTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    if (!enabled) return
    const token = getAuthAccessToken()
    if (!token) return
    return StompConnection.open(
      token,
      [{ destination: TOPIC, onMessage: (body) => apply(body as BedAvailabilityEvent) }],
      // Mỗi lần (nối lại) kết nối đều tải ảnh chụp: không lỡ sự kiện nào trong lúc rớt mạng.
      { onConnected: (connected) => connected && void reload().catch(() => undefined) },
    )
  }, [apply, enabled, reload])

  const hold = useCallback(
    async (bedId: string) => {
      const seq = ++seqRef.current
      lastOpRef.current = 'hold'
      const result = await registrationApi.holdBed(bedId, false, campaignIdRef.current)
      if (seq !== seqRef.current) {
        // Đã bấm giường khác/nhả trong lúc chờ: nhả lại phòng khi server xử lý lệnh nhả trước lệnh giữ này.
        if ((lastOpRef.current as string) === 'release')
          void registrationApi.releaseBedHold().catch(() => undefined)
        return null
      }
      updateHold(result)
      return result
    },
    [updateHold],
  )

  const release = useCallback(() => {
    seqRef.current++
    const hadHold = lastOpRef.current === 'hold' || myHoldRef.current !== null
    lastOpRef.current = 'release'
    updateHold(null)
    if (hadHold) void registrationApi.releaseBedHold().catch(() => undefined)
  }, [updateHold])

  /** Đăng ký đã tạo: server tự bỏ lượt giữ, chỉ cần quên ở client. */
  const forget = useCallback(() => {
    seqRef.current++
    lastOpRef.current = 'release'
    updateHold(null)
  }, [updateHold])

  // Gia hạn khi còn giữ giường (server không cho vượt mốc tối đa kể từ lúc chọn).
  const heldBedId = myHold?.bedId ?? null
  useEffect(() => {
    if (!heldBedId) return
    const timer = window.setInterval(() => {
      const seq = seqRef.current
      registrationApi
        .holdBed(heldBedId, true, campaignIdRef.current)
        .then((result) => {
          if (seq === seqRef.current) updateHold(result)
        })
        .catch((error: unknown) => {
          if (seq !== seqRef.current) return
          updateHold(null)
          onHoldLostRef.current?.(heldBedId, lostReason(error))
        })
    }, RENEW_MS)
    return () => window.clearInterval(timer)
  }, [heldBedId, updateHold])

  // Chọn giường rồi bỏ đó: hết mốc tối đa thì tự bỏ chọn, nhả cho người khác.
  const holdDeadline = myHold?.holdDeadline ?? null
  useEffect(() => {
    if (!heldBedId || !holdDeadline) return
    const delay = Math.max(new Date(holdDeadline).getTime() - Date.now(), 0)
    const timer = window.setTimeout(() => {
      if (myHoldRef.current?.bedId !== heldBedId) return
      seqRef.current++
      lastOpRef.current = 'release'
      updateHold(null)
      void registrationApi.releaseBedHold().catch(() => undefined)
      onHoldLostRef.current?.(heldBedId, 'expired')
    }, delay)
    return () => window.clearTimeout(timer)
  }, [heldBedId, holdDeadline, updateHold])

  // Đóng tab/tải lại trang khi đang giữ giường: gửi lệnh nhả kiểu keepalive (vẫn đi khi trang đang đóng)
  // để người khác chọn được ngay thay vì chờ lượt giữ hết hạn.
  useEffect(() => {
    const onPageHide = () => {
      if (!myHoldRef.current && lastOpRef.current !== 'hold') return
      const token = getAuthAccessToken()
      if (!token) return
      void fetch(`${appConfig.apiUrl}/student/registrations/bed-holds/release`, {
        method: 'POST',
        keepalive: true,
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined)
    }
    window.addEventListener('pagehide', onPageHide)
    return () => window.removeEventListener('pagehide', onPageHide)
  }, [])

  // Rời trang đăng ký trong app khi đang giữ giường: nhả ngay cho người khác.
  useEffect(
    () => () => {
      if (myHoldRef.current || lastOpRef.current === 'hold') {
        void registrationApi.releaseBedHold().catch(() => undefined)
      }
    },
    [],
  )

  return {
    counts: enabled ? counts : null,
    preBookable: enabled ? preBookable : {},
    heldBedIds,
    myHoldBedId: heldBedId,
    holdDeadline,
    hold,
    release,
    forget,
  }
}

function lostReason(error: unknown): HoldLostReason {
  return (error as { code?: string } | null)?.code === 'BED_HOLD_EXPIRED' ? 'expired' : 'taken'
}
