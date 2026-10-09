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
  RegistrationRecord,
  StudentCampaignState,
} from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { floorApi } from '../../floors/api/floor.api'
import { roomApi } from '../../rooms/api/room.api'
import { registrationApi } from '../api/registration.api'
import { mapBuilding, mapFloor, mapRoom } from '../utils/mapFacilities'
import { MOCK_STUDENT_PAYMENT_ACCOUNT } from '../../../mocks/student-debts.mock'
import { RegistrationStepper } from '../components/RegistrationStepper'
import { BuildingFloorSelector } from '../components/BuildingFloorSelector'
import { RoomTable } from '../components/RoomTable'
import { BedLayoutPanel } from '../components/BedLayoutPanel'
import { SelectionSummary } from '../components/SelectionSummary'
import { CampaignBanner, CampaignUnavailable } from '../components/CampaignInfo'
import { Button, ConfirmDialog, PaymentModal } from '../../../common/components'
import { LoadingOverlay } from '../../../common/components/LoadingOverlay'

type PendingPayment = { amount: number; description: string }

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
  const [pendingPayment, setPendingPayment] = useState<PendingPayment | null>(null)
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
  const displayRoom = selection.room ?? registrationRoom
  const displayBed = selection.bed ?? registrationBed

  const registrationSelection: DormRegistrationSelection | null = existingRegistration
    ? {
        building: registrationBuilding,
        floor: registrationFloor,
        room: registrationRoom,
        bed: registrationBed,
        pricingPeriod: existingRegistration.pricingPeriod,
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

  // Only buildings within the selected campaign's scope (and with places left) can be picked —
  // the student's existing registration (if any) is looked up from the unfiltered list above.
  const bookableBuildings = useMemo(() => {
    if (!activeCampaign || activeCampaign.scopeType !== 'SELECTED_BUILDINGS') return buildings
    const remaining = new Map(
      (selectedOption?.buildings ?? []).map((item) => [item.buildingId, item.remaining]),
    )
    return buildings.filter(
      (building) =>
        activeCampaign.selectedBuildingIds.includes(building.id) && remaining.get(building.id) !== 0,
    )
  }, [activeCampaign, buildings, selectedOption])

  // Tầng đã phân khu nam/nữ chỉ hiện cho sinh viên đúng giới tính.
  const studentGender = campaignState?.gender ?? null
  const genderAllowed = useCallback(
    (gender?: 'male' | 'female' | null) => !gender || !studentGender || gender === studentGender,
    [studentGender],
  )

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
        setBuildings(buildingsRes.content.map(mapBuilding))
        // Đăng ký đã COMPLETED (đã trả phòng) không còn chặn đăng ký mới
        setExistingRegistration(registration?.status === 'completed' ? null : (registration ?? null))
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
      .getAvailableForStudent({ buildingId: displayBuilding.id, size: 100 })
      .then((res) => {
        if (!cancelled)
          setFloorsForBuilding(
            res.content.filter((floor) => genderAllowed(floor.gender)).map(mapFloor),
          )
      })
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
    return () => {
      cancelled = true
    }
  }, [displayBuilding, genderAllowed, notify])

  useEffect(() => {
    if (!displayFloor) {
      setRoomsForFloor([])
      return
    }
    let cancelled = false
    roomApi
      .getAvailableForStudent({ floorId: displayFloor.id, size: 100 })
      .then((res) => {
        if (!cancelled) setRoomsForFloor(res.content.map(mapRoom))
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

  const handleSelectBuilding = useCallback((building: DormBuilding) => {
    setSelection((prev) => ({ ...prev, building, floor: null, room: null, bed: null }))
  }, [])

  const handleSelectFloor = useCallback((floor: DormFloor) => {
    setSelection((prev) => ({ ...prev, floor, room: null, bed: null }))
  }, [])

  const handleSelectRoom = useCallback((room: DormRoom) => {
    setSelection((prev) => ({ ...prev, room, bed: null }))
  }, [])

  const handleSelectBed = useCallback((bed: DormBed) => {
    setSelection((prev) => ({ ...prev, bed: prev.bed?.id === bed.id ? null : bed }))
  }, [])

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
    return registrationApi.create({
      campaignId: fresh.id,
      buildingId: selection.building.id,
      floorId: selection.floor.id,
      roomId: selection.room.id,
      bedId: selection.bed.id,
      pricingPeriod: selection.pricingPeriod,
    })
  }, [activeCampaign?.id, notify, selection, t])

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
      setPendingPayment({
        amount: registration.totalAmount,
        description: `${selection.room.code} · ${selection.floor.name} · ${selection.building.name}`,
      })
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

  const handlePaymentConfirm = useCallback(async () => {
    if (!pendingRegistrationId) return
    try {
      const paid = await registrationApi.pay(pendingRegistrationId)
      setPendingPayment(null)
      notify(t('dormRegistration.paymentConfirmed'), 'success')
      if (paid.status === 'approved') {
        navigate(ROUTE_PATHS.studentCheckIn)
        return
      }
      setExistingRegistration(paid)
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    }
  }, [navigate, notify, pendingRegistrationId, t])

  const roomCode = useMemo(() => selection.room?.code, [selection.room])
  const [pendingCancelId, setPendingCancelId] = useState<string | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const handlePayExisting = useCallback(() => {
    if (!existingRegistration) return
    setPendingRegistrationId(existingRegistration.id)
    setPendingPayment({
      amount: existingRegistration.totalAmount,
      description: `${existingRegistration.roomCode} · ${existingRegistration.floorName} · ${existingRegistration.buildingName}`,
    })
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

  if (isLoading) {
    return <LoadingOverlay className="h-full" />
  }

  const registrationClosed =
    !existingRegistration && campaignState !== null && campaignState.state !== 'OPEN'

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      {pendingPayment && (
        <PaymentModal
          amount={pendingPayment.amount}
          description={pendingPayment.description}
          account={MOCK_STUDENT_PAYMENT_ACCOUNT}
          title={t('dormRegistration.paymentModalTitle', {
            room: existingRegistration?.roomCode ?? roomCode,
            bed: existingRegistration?.bedCode ?? selection.bed?.code,
          })}
          onClose={() => setPendingPayment(null)}
          onConfirm={() => void handlePaymentConfirm()}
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
          <h1 className="text-app text-[22px] font-semibold">{t('dormRegistration.title')}</h1>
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

      {/* ── Campaign info ── */}
      {!registrationClosed && activeCampaign && (
        <CampaignBanner
          campaign={activeCampaign}
          option={selectedOption}
          options={eligibleOptions}
          onSelect={(id) => {
            setSelectedCampaignId(id)
            setSelection({ building: null, floor: null, room: null, bed: null, pricingPeriod: '6months' })
          }}
        />
      )}

      {/* ── Stepper ── */}
      {!registrationClosed && (
        <div className="shrink-0 mb-2">
          <RegistrationStepper currentStep={currentStep} />
        </div>
      )}

      {/* ── Main content ── */}
      {!registrationClosed && (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto xl:grid-cols-[minmax(420px,1.08fr)_minmax(360px,0.92fr)_340px] xl:overflow-hidden">
          {/* Left: Building/Floor selector + Room table */}
          <div className="flex min-w-0 flex-col gap-2.5 xl:flex-1 xl:overflow-hidden">
            <div className="shrink-0">
              <BuildingFloorSelector
                buildings={bookableBuildings}
                floors={floorsForBuilding}
                selectedBuilding={displayBuilding}
                selectedFloor={displayFloor}
                onSelectBuilding={handleSelectBuilding}
                onSelectFloor={handleSelectFloor}
              />
            </div>
            <RoomTable
              key={displayFloor?.id ?? 'no-floor'}
              floor={displayFloor}
              rooms={roomsForFloor}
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
              room={displayRoom}
              selectedBed={displayBed}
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
          />
        </div>
      )}
    </div>
  )
}
