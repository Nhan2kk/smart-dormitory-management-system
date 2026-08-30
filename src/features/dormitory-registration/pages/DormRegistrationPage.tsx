import { useCallback, useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type {
  DormBed,
  DormBuilding,
  DormFloor,
  DormRegistrationSelection,
  DormRegistrationStep,
  DormRoom,
  PricingPeriod,
  StudentDebt,
} from '../../../common/types'
import { MOCK_STUDENT_PAYMENT_ACCOUNT } from '../../../mocks/student-debts.mock'
import {
  MOCK_DORM_BUILDINGS,
  MOCK_DORM_FLOORS,
  MOCK_DORM_ROOMS,
  PRICING_CONFIG,
} from '../mocks/dorm-registration.mock'
import { RegistrationStepper } from '../components/RegistrationStepper'
import { BuildingFloorSelector } from '../components/BuildingFloorSelector'
import { RoomTable } from '../components/RoomTable'
import { BedLayoutPanel } from '../components/BedLayoutPanel'
import { SelectionSummary } from '../components/SelectionSummary'
import { PaymentModal } from '../../student-debts/components/PaymentModal'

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
  const [paymentDebt, setPaymentDebt] = useState<StudentDebt | null>(null)

  const [selection, setSelection] = useState<DormRegistrationSelection>(() => {
    const building = MOCK_DORM_BUILDINGS[0]
    const floor = MOCK_DORM_FLOORS.find((item) => item.id === 'A2') ?? null
    const room = MOCK_DORM_ROOMS.find((item) => item.code === 'A2.02') ?? null
    const bed = room?.beds.find((item) => item.code === '07') ?? null
    return { building, floor, room, bed, pricingPeriod: '6months' }
  })

  const currentStep = computeStep(selection)

  // ── Derived data ──────────────────────────────────────────────────────────

  const floorsForBuilding = useMemo(
    () =>
      selection.building
        ? MOCK_DORM_FLOORS.filter((f) => f.buildingId === selection.building!.id)
        : [],
    [selection.building],
  )

  const roomsForFloor = useMemo(
    () =>
      selection.floor
        ? MOCK_DORM_ROOMS.filter(
            (r) => r.buildingId === selection.building?.id && r.floorId === selection.floor!.id,
          )
        : [],
    [selection.building, selection.floor],
  )

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleSelectBuilding = useCallback((building: DormBuilding) => {
    const firstFloor = MOCK_DORM_FLOORS.find((f) => f.buildingId === building.id) ?? null
    setSelection((prev) => ({
      ...prev,
      building,
      floor: firstFloor,
      room: null,
      bed: null,
    }))
  }, [])

  const handleSelectFloor = useCallback((floor: DormFloor) => {
    setSelection((prev) => ({
      ...prev,
      floor,
      room: null,
      bed: null,
    }))
  }, [])

  const handleSelectRoom = useCallback((room: DormRoom) => {
    setSelection((prev) => ({
      ...prev,
      room,
      bed: null,
    }))
  }, [])

  const handleSelectBed = useCallback((bed: DormBed) => {
    setSelection((prev) => ({
      ...prev,
      bed: prev.bed?.id === bed.id ? null : bed,
    }))
  }, [])

  const handleChangePeriod = useCallback((period: PricingPeriod) => {
    setSelection((prev) => ({ ...prev, pricingPeriod: period }))
  }, [])

  const handlePayNow = useCallback(() => {
    if (!selection.building || !selection.floor || !selection.room || !selection.bed) {
      notify(t('dormRegistration.completeSelectionWarning'), 'warning')
      return
    }
    const paymentPeriod = new Date().toISOString().slice(0, 7)
    setPaymentDebt({
      id: `registration-${selection.room.id}-${selection.bed.id}`,
      contractCode: `REG-${selection.room.code}`,
      room: `${selection.room.code} · ${selection.floor.name} · ${selection.building.name}`,
      period: paymentPeriod,
      chargeType: 'room',
      amount: selection.room.pricePerMonth * PRICING_CONFIG[selection.pricingPeriod].months,
      dueDate: new Date().toISOString().slice(0, 10),
      status: 'upcoming',
    })
  }, [notify, selection, t])

  const handlePayLater = useCallback(() => {
    if (!selection.building || !selection.floor || !selection.room || !selection.bed) {
      notify(t('dormRegistration.completeSelectionWarning'), 'warning')
      return
    }
    notify(t('dormRegistration.payLaterConfirm'), 'success')
  }, [notify, selection, t])

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      {paymentDebt && (
        <PaymentModal
          debt={paymentDebt}
          account={MOCK_STUDENT_PAYMENT_ACCOUNT}
          title={t('dormRegistration.paymentModalTitle', {
            room: selection.room?.code,
            bed: selection.bed?.code,
          })}
          onClose={() => setPaymentDebt(null)}
          onConfirm={() => {
            setPaymentDebt(null)
            notify(t('dormRegistration.paymentConfirmed'), 'success')
          }}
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
              buildings={MOCK_DORM_BUILDINGS}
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
          onPayNow={handlePayNow}
          onPayLater={handlePayLater}
        />
      </div>
    </div>
  )
}
