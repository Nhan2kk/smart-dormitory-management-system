import { Building2, Layers } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Dropdown } from '../../../common/components'
import type { DormBuilding, DormFloor } from '../../../common/types'

interface BuildingFloorSelectorProps {
  buildings: DormBuilding[]
  floors: DormFloor[]
  selectedBuilding: DormBuilding | null
  selectedFloor: DormFloor | null
  /** Giới tính hồ sơ sinh viên; tòa dành cho giới tính khác sẽ bị vô hiệu hoá. */
  studentGender?: 'male' | 'female' | null
  onSelectBuilding: (building: DormBuilding) => void
  onSelectFloor: (floor: DormFloor) => void
}

export function BuildingFloorSelector({
  buildings,
  floors,
  selectedBuilding,
  selectedFloor,
  studentGender = null,
  onSelectBuilding,
  onSelectFloor,
}: BuildingFloorSelectorProps) {
  const { t } = useTranslation()

  const buildingOptions = buildings.map((b) => {
    const label = b.area ? `${b.name} - ${b.area}` : b.name
    const blocked = !!b.gender && !!studentGender && b.gender !== studentGender
    return {
      value: b.id,
      label: blocked
        ? `${label} (${t(b.gender === 'male' ? 'dormRegistration.maleOnly' : 'dormRegistration.femaleOnly')})`
        : label,
      disabled: blocked,
    }
  })

  const floorOptions = floors.map((f) => ({
    value: f.id,
    label: f.name,
  }))

  return (
    <div className="border-app-border bg-surface rounded-lg border p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-1 flex-col gap-2">
          <p className="text-app text-sm font-bold">{t('dormRegistration.selectBuilding')}</p>
          <Dropdown
            icon={Building2}
            value={selectedBuilding?.id ?? ''}
            options={buildingOptions}
            placeholder={t('dormRegistration.selectBuilding')}
            className="h-[46px]"
            onChange={(val) => {
              const b = buildings.find((b) => b.id === val)
              if (b) onSelectBuilding(b)
            }}
          />
        </div>

        <div className="flex flex-1 flex-col gap-2">
          <p className="text-app text-sm font-bold">
            {selectedBuilding
              ? `${t('dormRegistration.selectFloor')} - ${selectedBuilding.name}`
              : t('dormRegistration.selectFloor')}
          </p>
          <Dropdown
            icon={Layers}
            value={selectedFloor?.id ?? ''}
            options={floorOptions}
            placeholder={t('dormRegistration.selectFloor')}
            className="h-[46px]"
            onChange={(val) => {
              const f = floors.find((f) => f.id === val)
              if (f) onSelectFloor(f)
            }}
          />
        </div>
      </div>
    </div>
  )
}
