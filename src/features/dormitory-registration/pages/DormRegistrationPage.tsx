import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronRight, Clock3 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useAppStore } from '../../../app/store'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { getErrorMessage } from '../../../common/services/interceptor'
import { PRICING_CONFIG } from '../../../common/constants'
import type {
  DormBed,
  DormBuilding,
  DormFloor,
  DormRegistrationSelection,
  DormRegistrationStep,
  DormRoom,
  PricingPeriod,
  RegistrationRecord,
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
import { Button, ConfirmDialog, PaymentModal } from '../../../common/components'

type PendingPayment = { amount: number; description: string }

const ACTIVE_STATUSES: RegistrationRecord['status'][] = ['pending_payment', 'paid', 'approved']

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

  const currentStep = computeStep(selection)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      buildingApi.getAvailableForStudent({ size: 100, status: 'active' }),
      registrationApi.getMine(),
    ])
      .then(([buildingsRes, registration]) => {
        if (cancelled) return
        setBuildings(buildingsRes.content.map(mapBuilding))
        setExistingRegistration(
          registration && ACTIVE_STATUSES.includes(registration.status) ? registration : null,
        )
      })
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [notify])

  useEffect(() => {
    if (!selection.building) {
      setFloorsForBuilding([])
      return
    }
    let cancelled = false
    floorApi
      .getAvailableForStudent({ buildingId: selection.building.id, size: 100 })
      .then((res) => {
        if (!cancelled) setFloorsForBuilding(res.content.map(mapFloor))
      })
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
    return () => {
      cancelled = true
    }
  }, [selection.building, notify])

  useEffect(() => {
    if (!selection.floor) {
      setRoomsForFloor([])
      return
    }
    let cancelled = false
    roomApi
      .getAvailableForStudent({ floorId: selection.floor.id, size: 100 })
      .then((res) => {
        if (!cancelled) setRoomsForFloor(res.content.map(mapRoom))
      })
      .catch((e: unknown) => notify(getErrorMessage(e), 'error'))
    return () => {
      cancelled = true
    }
  }, [selection.floor, notify])

  // ── Handlers ──────────────────────────────────────────────────────────────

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
    return registrationApi.create({
      buildingId: selection.building.id,
      floorId: selection.floor.id,
      roomId: selection.room.id,
      bedId: selection.bed.id,
      pricingPeriod: selection.pricingPeriod,
    })
  }, [notify, selection, t])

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
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }, [createRegistration, notify, selection])

  const handlePayLater = useCallback(async () => {
    setIsSubmitting(true)
    try {
      const registration = await createRegistration()
      if (!registration) return
      setExistingRegistration(registration)
      notify(t('dormRegistration.payLaterConfirm'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }, [createRegistration, notify, t])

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
    return (
      <div className="grid h-full place-items-center">
        <div className="border-app-border h-8 w-8 animate-spin rounded-full border-4 border-t-primary" />
      </div>
    )
  }

  if (existingRegistration) {
    return (
      <>
        <ExistingRegistrationPanel
          registration={existingRegistration}
          onGoToCheckIn={() => navigate(ROUTE_PATHS.studentCheckIn)}
          onCancel={() => setPendingCancelId(existingRegistration.id)}
        />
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
      </>
    )
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      {pendingPayment && (
        <PaymentModal
          amount={pendingPayment.amount}
          description={pendingPayment.description}
          account={MOCK_STUDENT_PAYMENT_ACCOUNT}
          title={t('dormRegistration.paymentModalTitle', {
            room: roomCode,
            bed: selection.bed?.code,
          })}
          onClose={() => setPendingPayment(null)}
          onConfirm={() => void handlePaymentConfirm()}
        />
      )}
      {/* ── Page header ── */}
      <div className="shrink-0">
        <h1 className="text-app text-[22px] font-semibold">{t('dormRegistration.title')}</h1>
        <nav className="text-app-muted mt-1.5 flex items-center gap-1.5 text-[13px]">
          <span>{t('dormRegistration.breadcrumb.home')}</span>
          <ChevronRight size={15} />
          <span className="text-app font-medium">{t('dormRegistration.breadcrumb.register')}</span>
        </nav>
      </div>

      {/* ── Stepper ── */}
      <div className="shrink-0">
        <RegistrationStepper currentStep={currentStep} />
      </div>

      {/* ── Main content ── */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto xl:grid-cols-[minmax(420px,1.08fr)_minmax(360px,0.92fr)_340px] xl:overflow-hidden">
        {/* Left: Building/Floor selector + Room table */}
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 overflow-hidden">
          <div className="shrink-0">
            <BuildingFloorSelector
              buildings={buildings}
              floors={floorsForBuilding}
              selectedBuilding={selection.building}
              selectedFloor={selection.floor}
              onSelectBuilding={handleSelectBuilding}
              onSelectFloor={handleSelectFloor}
            />
          </div>
          <RoomTable
            key={selection.floor?.id ?? 'no-floor'}
            floor={selection.floor}
            rooms={roomsForFloor}
            selectedRoom={selection.room}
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
        <div className="flex min-w-0 flex-col overflow-hidden">
          <BedLayoutPanel
            room={selection.room}
            selectedBed={selection.bed}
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
          selection={selection}
          onChangePeriod={handleChangePeriod}
          onPayNow={() => void handlePayNow()}
          onPayLater={() => void handlePayLater()}
          isSubmitting={isSubmitting}
        />
      </div>
    </div>
  )
}

function ExistingRegistrationPanel({
  registration,
  onGoToCheckIn,
  onCancel,
}: {
  registration: RegistrationRecord
  onGoToCheckIn: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const period = PRICING_CONFIG[registration.pricingPeriod]
  const isApproved = registration.status === 'approved'
  const canCancel = registration.status === 'pending_payment'
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
      <span className="soft-primary grid h-16 w-16 place-items-center rounded-full">
        <Clock3 size={30} />
      </span>
      <div>
        <h2 className="text-app text-[18px] font-semibold">
          {t('dormRegistration.existing.title', { defaultValue: 'Bạn đã có đăng ký KTX' })}
        </h2>
        <p className="text-app-muted mt-2">
          {registration.buildingName} · {registration.roomCode} ·{' '}
          {t('dormRegistration.summary.bed')} {registration.bedCode}
        </p>
        <p className="text-app-muted mt-1">
          {t(`dormRegistration.registrationStatus.${registration.status}`, {
            defaultValue: registration.status,
          })}{' '}
          · {period ? t(period.labelKey) : registration.pricingPeriod}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {isApproved && (
          <Button onClick={onGoToCheckIn}>
            {t('dormRegistration.existing.goToCheckIn', { defaultValue: 'Đến trang nhận phòng' })}
          </Button>
        )}
        {canCancel && (
          <Button variant="danger" onClick={onCancel}>
            {t('dormRegistration.existing.cancel')}
          </Button>
        )}
      </div>
    </div>
  )
}
