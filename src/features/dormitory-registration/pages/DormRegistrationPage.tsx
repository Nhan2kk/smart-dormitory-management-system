import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import {
  DormRegistrationSkeleton,
  RegistrationContentLayout,
} from '../components/DormRegistrationSkeleton'
/*eslint-disable */
import { AlertTriangle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useAppStore } from '../../../app/store'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  ApiError,
  DormBed,
  DormBuilding,
  DormFloor,
  DormRegistrationSelection,
  DormRegistrationStep,
  DormRoom,
  PricingPeriod,
  RegistrationPricePreview,
  RegistrationRecord,
  StudentCampaignState,
} from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { floorApi } from '../../floors/api/floor.api'
import { roomApi } from '../../rooms/api/room.api'
import { registrationApi } from '../api/registration.api'
import {
  mapBuilding,
  mapFloor,
  mapRoom,
  roomStatus,
  sortBuildings,
  sortFloors,
  sortRooms,
} from '../utils/mapFacilities'
import { useBedAvailability } from '../hooks/useBedAvailability'
import type { BedAvailabilityEvent } from '../types/bed-availability.type'
import { RegistrationPaymentModal } from '../components/RegistrationPaymentModal'
import { RegistrationStepper } from '../components/RegistrationStepper'
import { BuildingFloorSelector } from '../components/BuildingFloorSelector'
import { RoomTable } from '../components/RoomTable'
import { BedLayoutPanel } from '../components/BedLayoutPanel'
import { SelectionSummary } from '../components/SelectionSummary'
import { CampaignBanner, CampaignUnavailable } from '../components/CampaignInfo'
import { Button, ConfirmDialog } from '../../../common/components'

function computeStep(selection: DormRegistrationSelection): DormRegistrationStep {
  if (!selection.building) return 1
  if (!selection.floor) return 2
  if (!selection.room) return 3
  if (!selection.bed) return 4
  return 5
}

export function DormRegistrationPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const navigate = useNavigate()
  const [pendingRegistrationId, setPendingRegistrationId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [existingRegistration, setExistingRegistration] = useState<RegistrationRecord | null>(null)
  const [debtBlock, setDebtBlock] = useState<{ message: string; actionPath: string } | null>(null)
  const [campaignState, setCampaignState] = useState<StudentCampaignState | null>(null)
  // Nhiều đợt có thể mở song song: sinh viên chọn đợt (mặc định đợt đầu tiên đăng ký được).
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const expiryHandledRef = useRef(false)

  const [buildings, setBuildings] = useState<DormBuilding[]>([])
  const [floorsForBuilding, setFloorsForBuilding] = useState<DormFloor[]>([])
  const [roomsForFloor, setRoomsForFloor] = useState<DormRoom[]>([])

  const [selection, setSelection] = useState<DormRegistrationSelection>({
    building: null,
    floor: null,
    room: null,
    bed: null,
    pricingPeriod: '6months',
  })

  // The student's own reserved room/bed, fetched independently of whatever the
  // picker below is currently browsing — this is what the sidebar always shows.
  const [registrationFloor, setRegistrationFloor] = useState<DormFloor | null>(null)
  const [registrationRoom, setRegistrationRoom] = useState<DormRoom | null>(null)

  const registrationBuilding = useMemo(() => {
    if (!existingRegistration) return null
    return buildings.find((b) => b.id === existingRegistration.buildingId) ?? null
  }, [existingRegistration, buildings])

  const registrationBed = useMemo(() => {
    if (!existingRegistration || !registrationRoom) return null
    return registrationRoom.beds.find((b) => b.id === existingRegistration.bedId) ?? null
  }, [existingRegistration, registrationRoom])

  // The building/floor/room/bed the picker UI is currently showing. Once a
  // registration exists it still defaults to the student's own room, but the
  // student can keep browsing other buildings/floors just to look around —
  // there is no "register" action left to accidentally trigger while doing so.
  const displayBuilding = selection.building ?? registrationBuilding
  const displayFloor = selection.floor ?? registrationFloor
  // Lấy phòng đang chọn từ danh sách (luôn mới nhất theo realtime) thay vì bản chụp lúc bấm chọn.
  const displayRoom =
    (selection.room && roomsForFloor.find((room) => room.id === selection.room?.id)) ??
    selection.room ??
    registrationRoom
  const displayBed = selection.bed ?? registrationBed

  const registrationSelection: DormRegistrationSelection | null = existingRegistration
    ? {
        building: registrationBuilding,
        floor: registrationFloor,
        room: registrationRoom,
        bed: registrationBed,
        pricingPeriod: existingRegistration.pricingPeriod ?? '6months',
      }
    : null

  const currentStep = existingRegistration ? 5 : computeStep(selection)

  const eligibleOptions = useMemo(
    () => (campaignState?.campaigns ?? []).filter((option) => option.eligible),
    [campaignState],
  )
  const selectedOption =
    eligibleOptions.find((option) => option.campaign.id === selectedCampaignId) ??
    eligibleOptions[0] ??
    null
  // BE cũ chưa trả `campaigns` → dùng `campaign` như trước.
  const activeCampaign =
    selectedOption?.campaign ?? (campaignState?.state === 'OPEN' ? campaignState.campaign : null)

  // Đợt có kỳ lưu trú cố định: không chọn 6 tháng / 1 năm, số tiền theo kỳ (server tính).
  const stayTermMode = Boolean(activeCampaign?.stayStartDate)

  // Đơn đã duyệt + có đợt kế tiếp đang mở (kỳ bắt đầu từ ngày hết hạn ở hiện tại trở đi): cho đăng ký kỳ sau.
  const canRenew =
    existingRegistration?.status === 'approved' &&
    eligibleOptions.some(
      (option) =>
        option.campaign.id !== existingRegistration.campaignId &&
        Boolean(option.campaign.stayStartDate) &&
        (!existingRegistration.stayEndDate ||
          (option.campaign.stayStartDate ?? '') >= existingRegistration.stayEndDate),
    )

  // Tầng đã phân khu nam/nữ chỉ hiện cho sinh viên đúng giới tính.
  const studentGender = campaignState?.gender ?? null

  // ── Chọn giường realtime ─────────────────────────────────────────────────
  // Giường người khác vừa đặt/giữ bị khoá ngay; phòng/tầng/tòa hết chỗ bị ẩn khỏi danh sách.
  const selectionRef = useRef(selection)
  selectionRef.current = selection
  const campaignRefreshRef = useRef<number | null>(null)
  // Giường chính sinh viên này đang đặt: server phát "reserved" cho giường đó ngay khi tạo đăng ký,
  // không được hiểu nhầm là người khác vừa lấy mất giường.
  const ownBookingBedRef = useRef<string | null>(null)
  const handleBedEvent = useCallback(
    (event: BedAvailabilityEvent) => {
      if (event.status !== 'held') {
        setRoomsForFloor((prev) =>
          prev.map((room) => {
            if (room.id !== event.roomId) return room
            const beds = room.beds.map((bed) =>
              bed.id === event.bedId ? { ...bed, status: event.status as DormBed['status'] } : bed,
            )
            return { ...room, beds, status: roomStatus(beds) }
          }),
        )
        // Chỉ tiêu theo tòa của đợt thay đổi khi có đăng ký mới/huỷ: hỏi lại đợt (gộp nhiều sự kiện liền nhau).
        if (campaignRefreshRef.current === null) {
          campaignRefreshRef.current = window.setTimeout(() => {
            campaignRefreshRef.current = null
            registrationApi
              .getCurrentCampaign()
              .then(setCampaignState)
              .catch(() => undefined)
          }, 1500)
        }
      }
      const picked = selectionRef.current.bed
      if (
        picked?.id === event.bedId &&
        event.bedId !== ownBookingBedRef.current &&
        !preBookableRef.current[event.bedId] &&
        event.status !== 'available' &&
        event.status !== 'held'
      ) {
        setSelection((prev) => (prev.bed?.id === event.bedId ? { ...prev, bed: null } : prev))
        notify(t('dormRegistration.bedTakenRealtime'), 'warning')
      }
    },
    [notify, t],
  )
  useEffect(
    () => () => {
      if (campaignRefreshRef.current !== null) window.clearTimeout(campaignRefreshRef.current)
    },
    [],
  )
  // Giường đặt trước được (đang có người, sẽ trống trước kỳ): sự kiện "occupied/reserved" của chúng không có nghĩa
  // là người khác vừa lấy mất.
  const preBookableRef = useRef<Record<string, string>>({})
  const bedAvailability = useBedAvailability({
    enabled: !isLoading && !existingRegistration && campaignState?.state === 'OPEN',
    gender: studentGender,
    campaignId: activeCampaign?.id ?? null,
    onEvent: handleBedEvent,
    onHoldLost: (bedId, reason) => {
      setSelection((prev) => (prev.bed?.id === bedId ? { ...prev, bed: null } : prev))
      notify(
        t(
          reason === 'expired'
            ? 'dormRegistration.bedHoldExpired'
            : 'dormRegistration.bedTakenRealtime',
        ),
        'warning',
      )
    },
  })
  const availabilityCounts = bedAvailability.counts
  const { heldBedIds, myHoldBedId, preBookable } = bedAvailability
  preBookableRef.current = preBookable

  /** Giường người khác đang giữ hiển thị như "đã giữ chỗ"; giường đặt trước được hiện "Trống từ ngày …". */
  const viewRoom = useCallback(
    (room: DormRoom): DormRoom => {
      const heldByOther = (bed: DormBed) =>
        (bed.status === 'available' || Boolean(preBookable[bed.id])) &&
        heldBedIds.has(bed.id) &&
        bed.id !== myHoldBedId
      if (!room.beds.some((bed) => heldByOther(bed) || preBookable[bed.id])) return room
      const beds = room.beds.map((bed) =>
        heldByOther(bed)
          ? { ...bed, status: 'reserved' as const, availableFrom: undefined }
          : preBookable[bed.id]
            ? { ...bed, status: 'available' as const, availableFrom: preBookable[bed.id] }
            : bed,
      )
      return { ...room, beds, status: roomStatus(beds) }
    },
    [heldBedIds, myHoldBedId, preBookable],
  )

  // Xem trước kỳ lưu trú, số tháng phải đóng, cách tính và số tiền khi đã chọn phòng (đợt theo kỳ).
  const [pricePreview, setPricePreview] = useState<RegistrationPricePreview | null>(null)
  const [pricePreviewLoading, setPricePreviewLoading] = useState(false)
  const previewRoomId = selection.room?.id ?? null
  const previewCampaignId = stayTermMode ? (activeCampaign?.id ?? null) : null
  useEffect(() => {
    setPricePreview(null)
    if (!previewCampaignId || !previewRoomId || existingRegistration) return
    let cancelled = false
    setPricePreviewLoading(true)
    registrationApi
      .pricePreview(previewCampaignId, previewRoomId)
      .then((result) => {
        if (!cancelled) setPricePreview(result)
      })
      .catch((e: unknown) => {
        if (!cancelled) notify(getErrorMessage(e), 'error')
      })
      .finally(() => {
        if (!cancelled) setPricePreviewLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [existingRegistration, notify, previewCampaignId, previewRoomId])

  // Only buildings within the selected campaign's scope (and with places left) can be picked —
  // the student's existing registration (if any) is looked up from the unfiltered list above.
  const bookableBuildings = useMemo(() => {
    const hasBeds = (building: DormBuilding) =>
      !availabilityCounts ||
      building.id === selection.building?.id ||
      (availabilityCounts.buildings[building.id] ?? 0) > 0
    if (!activeCampaign || activeCampaign.scopeType !== 'SELECTED_BUILDINGS')
      return buildings.filter(hasBeds)
    const remaining = new Map(
      (selectedOption?.buildings ?? []).map((item) => [item.buildingId, item.remaining]),
    )
    return buildings.filter(
      (building) =>
        activeCampaign.selectedBuildingIds.includes(building.id) &&
        remaining.get(building.id) !== 0 &&
        hasBeds(building),
    )
  }, [activeCampaign, availabilityCounts, buildings, selectedOption, selection.building?.id])

  const visibleFloors = useMemo(
    () =>
      floorsForBuilding.filter(
        (floor) =>
          !availabilityCounts ||
          floor.id === displayFloor?.id ||
          (availabilityCounts.floors[floor.id] ?? 0) > 0,
      ),
    [availabilityCounts, displayFloor?.id, floorsForBuilding],
  )

  const visibleRooms = useMemo(
    () =>
      roomsForFloor
        .filter(
          (room) =>
            !availabilityCounts ||
            room.id === displayRoom?.id ||
            (availabilityCounts.rooms[room.id] ?? 0) > 0,
        )
        .map(viewRoom),
    [availabilityCounts, displayRoom?.id, roomsForFloor, viewRoom],
  )
  const genderAllowed = useCallback(
    (gender?: 'male' | 'female' | null) => !gender || !studentGender || gender === studentGender,
    [studentGender],
  )

  // Mọi tòa trong đợt đều dành cho giới tính khác → sinh viên không thể đăng ký trong đợt này.
  const noBuildingForGender =
    bookableBuildings.length > 0 &&
    !bookableBuildings.some((building) => genderAllowed(building.gender))

  // If the campaign's scope narrows (or the campaign closes) while a building is selected but
  // no registration exists yet, drop the now out-of-scope selection instead of leaving it stuck.
  useEffect(() => {
    if (!selection.building || existingRegistration) return
    if (!bookableBuildings.some((building) => building.id === selection.building?.id)) {
      setSelection((prev) => ({ ...prev, building: null, floor: null, room: null, bed: null }))
    }
  }, [bookableBuildings, existingRegistration, selection.building])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      buildingApi.getAvailableForStudent({ size: 100, status: 'active' }),
      registrationApi.getMine(),
      registrationApi.getCurrentCampaign().catch((e: unknown) => {
        notify(getErrorMessage(e), 'error')
        return null
      }),
    ])
      .then(([buildingsRes, registration, campaign]) => {
        if (cancelled) return
        setBuildings(sortBuildings(buildingsRes.content.map(mapBuilding)))
        // Đăng ký đã COMPLETED (đã trả phòng) không còn chặn đăng ký mới
        setExistingRegistration(
          registration?.status === 'completed' ? null : (registration ?? null),
        )
        setCampaignState(campaign)
      })
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [notify])

  // Giới tính tòa/tầng theo kỳ lưu trú của đợt đang đăng ký (kỳ sau có thể phân khu khác kỳ hiện tại).
  const activeCampaignId = activeCampaign?.id ?? null
  useEffect(() => {
    if (!activeCampaignId) return
    let cancelled = false
    buildingApi
      .getAvailableForStudent({ size: 100, status: 'active', campaignId: activeCampaignId })
      .then((res) => {
        if (!cancelled) setBuildings(sortBuildings(res.content.map(mapBuilding)))
      })
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
    return () => {
      cancelled = true
    }
  }, [activeCampaignId, notify])

  // Campaign state is computed by the server clock, so re-ask it when the current
  // window ends (open -> closed, or upcoming -> open) instead of trusting local time.
  const campaignBoundary = campaignState?.campaign
    ? campaignState.state === 'OPEN'
      ? campaignState.campaign.registrationEnd
      : campaignState.state === 'UPCOMING'
        ? campaignState.campaign.registrationStart
        : null
    : null
  useEffect(() => {
    if (!campaignBoundary) return
    const delay = Math.min(
      Math.max(new Date(campaignBoundary).getTime() - Date.now(), 0) + 1000,
      2 ** 31 - 1,
    )
    const timer = window.setTimeout(() => {
      registrationApi
        .getCurrentCampaign()
        .then(setCampaignState)
        .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
    }, delay)
    return () => window.clearTimeout(timer)
  }, [campaignBoundary, notify])

  // Fetches the student's own floor/room once per registration, independent of browsing.
  useEffect(() => {
    if (!existingRegistration) {
      setRegistrationFloor(null)
      setRegistrationRoom(null)
      return
    }
    let cancelled = false
    Promise.all([
      floorApi.getAvailableForStudent({ buildingId: existingRegistration.buildingId, size: 100 }),
      roomApi.getAvailableForStudent({ floorId: existingRegistration.floorId, size: 100 }),
    ])
      .then(([floorsRes, roomsRes]) => {
        if (cancelled) return
        setRegistrationFloor(
          floorsRes.content.map(mapFloor).find((f) => f.id === existingRegistration.floorId) ??
            null,
        )
        setRegistrationRoom(
          roomsRes.content.map(mapRoom).find((r) => r.id === existingRegistration.roomId) ?? null,
        )
      })
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
    return () => {
      cancelled = true
    }
  }, [existingRegistration, notify])

  useEffect(() => {
    if (!displayBuilding) {
      setFloorsForBuilding([])
      return
    }
    let cancelled = false
    floorApi
      .getAvailableForStudent({
        buildingId: displayBuilding.id,
        size: 100,
        campaignId: activeCampaignId,
      })
      .then((res) => {
        if (!cancelled)
          setFloorsForBuilding(
            sortFloors(res.content.filter((floor) => genderAllowed(floor.gender)).map(mapFloor)),
          )
      })
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
    return () => {
      cancelled = true
    }
  }, [activeCampaignId, displayBuilding, genderAllowed, notify])

  useEffect(() => {
    if (!displayFloor) {
      setRoomsForFloor([])
      return
    }
    let cancelled = false
    roomApi
      .getAvailableForStudent({ floorId: displayFloor.id, size: 100 })
      .then((res) => {
        if (!cancelled) setRoomsForFloor(sortRooms(res.content.map(mapRoom)))
      })
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
    return () => {
      cancelled = true
    }
  }, [displayFloor, notify])

  const paymentDeadlineMs = useMemo(() => {
    if (
      existingRegistration?.status !== 'pending_payment' ||
      !existingRegistration.paymentDeadline
    ) {
      return null
    }
    return new Date(existingRegistration.paymentDeadline).getTime()
  }, [existingRegistration])

  useEffect(() => {
    if (paymentDeadlineMs === null) return
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [paymentDeadlineMs])

  const remainingMs = paymentDeadlineMs === null ? null : paymentDeadlineMs - now

  useEffect(() => {
    if (remainingMs === null) {
      expiryHandledRef.current = false
      return
    }
    if (remainingMs > 0 || expiryHandledRef.current) return
    expiryHandledRef.current = true
    registrationApi
      .getMine()
      .then((registration) => setExistingRegistration(registration ?? null))
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
  }, [remainingMs, notify])

  // ── Handlers ──────────────────────────────────────────────────────────────
  // These stay live even after a registration exists: the student can keep
  // browsing other buildings/floors/rooms just to look around, since there is
  // no "register" action left to accidentally trigger while doing so.

  const { hold: holdBed, release: releaseBed, forget: forgetHold } = bedAvailability

  const handleSelectBuilding = useCallback(
    (building: DormBuilding) => {
      releaseBed()
      setSelection((prev) => ({ ...prev, building, floor: null, room: null, bed: null }))
    },
    [releaseBed],
  )

  const handleSelectFloor = useCallback(
    (floor: DormFloor) => {
      releaseBed()
      setSelection((prev) => ({ ...prev, floor, room: null, bed: null }))
    },
    [releaseBed],
  )

  const handleSelectRoom = useCallback(
    (room: DormRoom) => {
      if (room.id !== selectionRef.current.room?.id) releaseBed()
      setSelection((prev) => ({ ...prev, room, bed: prev.room?.id === room.id ? prev.bed : null }))
    },
    [releaseBed],
  )

  // Bấm chọn giường là giữ tạm ngay trên server: sinh viên khác thấy giường bị khoá tức thì.
  const handleSelectBed = useCallback(
    (bed: DormBed) => {
      const deselect = selectionRef.current.bed?.id === bed.id
      setSelection((prev) => ({ ...prev, bed: deselect ? null : bed }))
      if (existingRegistration) return
      // Lượt chọn mới: giường đặt lần trước (nếu đã hủy) không còn là "giường của mình".
      ownBookingBedRef.current = null
      if (deselect) {
        releaseBed()
        return
      }
      holdBed(bed.id).catch((e: unknown) => {
        setSelection((prev) => (prev.bed?.id === bed.id ? { ...prev, bed: null } : prev))
        notify(getErrorMessage(e), 'warning')
      })
    },
    [existingRegistration, holdBed, notify, releaseBed],
  )

  const handleChangePeriod = useCallback((period: PricingPeriod) => {
    setSelection((prev) => ({ ...prev, pricingPeriod: period }))
  }, [])

  const createRegistration = useCallback(async () => {
    if (!selection.building || !selection.floor || !selection.room || !selection.bed) {
      notify(t('dormRegistration.completeSelectionWarning'), 'warning')
      return null
    }
    // Re-ask the current campaign right before booking so a stale campaignId (e.g. from a
    // tab left open past close/cancel) never reaches the create call — the id is BE-verified
    // again anyway, but this avoids a guaranteed-to-fail request and gives a clearer message.
    let campaign: StudentCampaignState
    try {
      campaign = await registrationApi.getCurrentCampaign()
    } catch (e) {
      notify(getErrorMessage(e), 'error')
      return null
    }
    setCampaignState(campaign)
    const wantedId = activeCampaign?.id
    const fresh =
      campaign.campaigns?.find((option) => option.campaign.id === wantedId && option.eligible)
        ?.campaign ?? (campaign.state === 'OPEN' && !campaign.campaigns ? campaign.campaign : null)
    if (!fresh) {
      notify(
        campaign.campaigns?.find((option) => option.campaign.id === wantedId)?.reason ??
          t('dormRegistration.campaign.staleError'),
        'error',
      )
      return null
    }
    if (
      fresh.scopeType === 'SELECTED_BUILDINGS' &&
      !fresh.selectedBuildingIds.includes(selection.building.id)
    ) {
      notify(t('dormRegistration.campaign.buildingOutOfScope'), 'error')
      return null
    }
    // Đánh dấu trước khi gọi API: sự kiện "reserved" có thể tới trước cả phản hồi tạo đăng ký.
    ownBookingBedRef.current = selection.bed.id
    let created: RegistrationRecord
    try {
      created = await registrationApi.create({
        campaignId: fresh.id,
        buildingId: selection.building.id,
        floorId: selection.floor.id,
        roomId: selection.room.id,
        bedId: selection.bed.id,
        ...(fresh.stayStartDate ? {} : { pricingPeriod: selection.pricingPeriod }),
      })
    } catch (error) {
      ownBookingBedRef.current = null
      throw error
    }
    forgetHold()
    return created
  }, [activeCampaign?.id, forgetHold, notify, selection, t])

  /** 409 DORM_DEBT_UNSETTLED: hiện banner kèm nút tới trang công nợ thay vì chỉ toast. */
  const handleDebtUnsettled = useCallback((error: unknown) => {
    const apiError = error as ApiError
    if (apiError?.code !== 'DORM_DEBT_UNSETTLED') return false
    setDebtBlock({
      message: apiError.message,
      actionPath: apiError.actionPath ?? ROUTE_PATHS.studentDebts,
    })
    return true
  }, [])

  const handlePayNow = useCallback(async () => {
    if (!selection.building || !selection.floor || !selection.room) return
    setIsSubmitting(true)
    try {
      const registration = await createRegistration()
      if (!registration) return
      setPendingRegistrationId(registration.id)
      setExistingRegistration(registration)
    } catch (e) {
      if (!handleDebtUnsettled(e)) notify(getErrorMessage(e), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }, [createRegistration, handleDebtUnsettled, notify, selection])

  const handlePayLater = useCallback(async () => {
    setIsSubmitting(true)
    try {
      const registration = await createRegistration()
      if (!registration) return
      setExistingRegistration(registration)
      notify(t('dormRegistration.payLaterConfirm'), 'success')
    } catch (e) {
      if (!handleDebtUnsettled(e)) notify(getErrorMessage(e), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }, [createRegistration, handleDebtUnsettled, notify, t])

  const handlePaymentPaid = useCallback(() => {
    void registrationApi
      .getMine()
      .then(setExistingRegistration)
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
  }, [notify])

  const roomCode = useMemo(() => selection.room?.code, [selection.room])
  const [pendingCancelId, setPendingCancelId] = useState<string | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const handlePayExisting = useCallback(() => {
    if (!existingRegistration) return
    setPendingRegistrationId(existingRegistration.id)
  }, [existingRegistration])

  const handleStartNew = useCallback(() => {
    setExistingRegistration(null)
    setSelection({ building: null, floor: null, room: null, bed: null, pricingPeriod: '6months' })
  }, [])

  const handleCancelRegistration = useCallback(async () => {
    if (!pendingCancelId) return
    setIsCancelling(true)
    try {
      await registrationApi.cancel(pendingCancelId)
      setExistingRegistration(null)
      setPendingCancelId(null)
      notify(t('dormRegistration.existing.cancelled'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsCancelling(false)
    }
  }, [notify, pendingCancelId, t])

  if (isLoading) return <DormRegistrationSkeleton />

  const registrationClosed =
    !existingRegistration && campaignState !== null && campaignState.state !== 'OPEN'

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      {pendingRegistrationId && (
        <RegistrationPaymentModal
          registrationId={pendingRegistrationId}
          room={existingRegistration?.roomCode ?? roomCode}
          bed={existingRegistration?.bedCode ?? selection.bed?.code}
          onClose={() => setPendingRegistrationId(null)}
          onPaid={handlePaymentPaid}
        />
      )}
      <ConfirmDialog
        open={Boolean(pendingCancelId)}
        tone="danger"
        title={t('dormRegistration.existing.cancelTitle')}
        message={t('dormRegistration.existing.cancelMessage')}
        confirmLabel={t('dormRegistration.existing.cancelConfirm')}
        cancelLabel={t('common.cancel')}
        loading={isCancelling}
        onConfirm={() => void handleCancelRegistration()}
        onCancel={() => setPendingCancelId(null)}
      />
      {/* ── Page header ── */}

      <header className="flex h-14 shrink-0 items-center justify-between gap-4">
        <div>
          <StudentSectionHeader itemId="register-dorm" title={t('dormRegistration.title')} />
        </div>
      </header>

      {debtBlock && (
        <div className="soft-warning flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-lg p-3">
          <p className="flex items-start gap-2 font-medium">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            {debtBlock.message}
          </p>
          <Button onClick={() => navigate(debtBlock.actionPath)}>
            {t('dormRegistration.debtUnsettled.action')}
          </Button>
        </div>
      )}

      {registrationClosed && campaignState && <CampaignUnavailable state={campaignState} />}

      {!registrationClosed && noBuildingForGender && !existingRegistration && (
        <div className="border-app-border bg-surface text-app-muted shrink-0 rounded-lg border p-3 text-sm">
          {t('dormRegistration.noBuildingForGender')}
        </div>
      )}

      {/* ── Campaign info ── */}
      {!registrationClosed && activeCampaign && (
        <CampaignBanner
          campaign={activeCampaign}
          option={selectedOption}
          options={eligibleOptions}
          onSelect={(id) => {
            setSelectedCampaignId(id)
            releaseBed()
            setSelection({
              building: null,
              floor: null,
              room: null,
              bed: null,
              pricingPeriod: '6months',
            })
          }}
        />
      )}

      {/* ── Stepper ── */}
      {!registrationClosed && (
        <div className="shrink-0">
          <RegistrationStepper currentStep={currentStep} />
        </div>
      )}

      {/* ── Main content ── */}
      {!registrationClosed && (
        <RegistrationContentLayout>
          {/* Left: Building/Floor selector + Room table */}
          <div className="flex min-w-0 flex-col gap-2.5 xl:flex-1 xl:overflow-hidden">
            <div className="shrink-0">
              <BuildingFloorSelector
                buildings={bookableBuildings}
                floors={visibleFloors}
                selectedBuilding={displayBuilding}
                selectedFloor={displayFloor}
                studentGender={studentGender}
                onSelectBuilding={handleSelectBuilding}
                onSelectFloor={handleSelectFloor}
              />
            </div>
            <RoomTable
              key={displayFloor?.id ?? 'no-floor'}
              floor={displayFloor}
              rooms={visibleRooms}
              selectedRoom={displayRoom}
              onSelectRoom={handleSelectRoom}
              onUnavailableRoom={(status) =>
                notify(
                  t(
                    status === 'full'
                      ? 'dormRegistration.roomUnavailableWarning'
                      : 'dormRegistration.roomMaintenanceWarning',
                  ),
                  'warning',
                )
              }
            />
          </div>

          {/* Center: Bed layout */}
          <div className="flex min-w-0 flex-col xl:overflow-hidden">
            <BedLayoutPanel
              room={displayRoom ? viewRoom(displayRoom) : null}
              selectedBed={displayBed}
              holdDeadline={
                selection.bed?.id === bedAvailability.myHoldBedId
                  ? bedAvailability.holdDeadline
                  : null
              }
              onSelectBed={handleSelectBed}
              onUnavailableBed={(status) =>
                notify(
                  t(
                    status === 'occupied'
                      ? 'dormRegistration.bedOccupiedWarning'
                      : status === 'reserved'
                        ? 'dormRegistration.bedReservedWarning'
                        : 'dormRegistration.bedMaintenanceWarning',
                  ),
                  'warning',
                )
              }
            />
          </div>

          {/* Right: Selection summary */}
          <SelectionSummary
            selection={registrationSelection ?? selection}
            onChangePeriod={handleChangePeriod}
            onPayNow={() => void handlePayNow()}
            onPayLater={() => void handlePayLater()}
            isSubmitting={isSubmitting}
            activeRegistration={existingRegistration}
            remainingMs={remainingMs}
            onPayExisting={handlePayExisting}
            onCancelExisting={() =>
              existingRegistration && setPendingCancelId(existingRegistration.id)
            }
            onGoToCheckIn={() => navigate(ROUTE_PATHS.studentCheckIn)}
            onStartNew={handleStartNew}
            stayTermMode={stayTermMode}
            pricePreview={pricePreview}
            pricePreviewLoading={pricePreviewLoading}
            canRenew={canRenew}
          />
        </RegistrationContentLayout>
      )}
    </div>
  )
}
