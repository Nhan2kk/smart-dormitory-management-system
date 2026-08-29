import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  DormBed,
  DormBuilding,
  DormFloor,
  DormRegistrationSelection,
  DormRegistrationStep,
  DormRoom,
  PricingPeriod,
} from '../../../common/types'
import {
  MOCK_DORM_BUILDINGS,
  MOCK_DORM_FLOORS,
  MOCK_DORM_ROOMS,
} from '../mocks/dorm-registration.mock'
import { RegistrationStepper } from '../components/RegistrationStepper'
import { BuildingFloorSelector } from '../components/BuildingFloorSelector'
import { RoomTable } from '../components/RoomTable'
import { BedLayoutPanel } from '../components/BedLayoutPanel'
import { SelectionSummary } from '../components/SelectionSummary'

function computeStep(selection: DormRegistrationSelection): DormRegistrationStep {
  if (!selection.building) return 1
  if (!selection.floor) return 2
  if (!selection.room) return 3
  if (!selection.bed) return 4
  return 5
}

export function DormRegistrationPage() {
  const { t } = useTranslation()

  const [selection, setSelection] = useState<DormRegistrationSelection>({
    building: MOCK_DORM_BUILDINGS[0],
    floor: MOCK_DORM_FLOORS.find((f) => f.buildingId === MOCK_DORM_BUILDINGS[0].id) ?? null,
    room: null,
    bed: null,
    pricingPeriod: '6months',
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

  const handleSelectBuilding = useCallback(
    (building: DormBuilding) => {
      const firstFloor = MOCK_DORM_FLOORS.find((f) => f.buildingId === building.id) ?? null
      setSelection((prev) => ({
        ...prev,
        building,
        floor: firstFloor,
        room: null,
        bed: null,
      }))
    },
    [],
  )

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
    // Mock: show confirmation
    alert(t('dormRegistration.payNowConfirm'))
  }, [t])

  const handlePayLater = useCallback(() => {
    // Mock: show confirmation
    alert(t('dormRegistration.payLaterConfirm'))
  }, [t])

  return (
    <div className="flex h-full flex-col gap-2.5 overflow-hidden">
      {/* ── Page header ── */}
      <div className="shrink-0 mb-2">
        <h1 className="text-app text-[22px] font-bold">{t('dormRegistration.title')}</h1>
      </div>

      {/* ── Stepper ── */}
      <div className="shrink-0">
        <RegistrationStepper currentStep={currentStep} />
      </div>

      {/* ── Main content ── */}
      <div className="flex min-h-0 flex-1 gap-6 overflow-hidden">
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
            floor={selection.floor}
            rooms={roomsForFloor}
            selectedRoom={selection.room}
            onSelectRoom={handleSelectRoom}
          />
        </div>

        {/* Center: Bed layout */}
        <div className="flex w-[420px] shrink-0 flex-col overflow-hidden">
          <BedLayoutPanel
            room={selection.room}
            selectedBed={selection.bed}
            onSelectBed={handleSelectBed}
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
