/*eslint-disable */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { buildingApi } from '../../../features/buildings/api/building.api'
import { roomApi } from '../../../features/rooms/api/room.api'
import type { BuildingRecord, RoomRecord } from '../../types'
import type { RoomTransferFormDraft, RoomTransferPlace, UpdateRoomTransferDraft } from '../../types'
import { Dropdown } from '../Dropdown'
import { CurrentLocationFields, DescriptionField } from '../FormFields'

/**
 * Khối thông tin dùng chung của luồng chuyển phòng: vị trí hiện tại, vị trí mong
 * muốn và lý do chuyển. Dùng cho cả trang yêu cầu của sinh viên và luồng nhận phòng.
 * Vị trí mong muốn chọn theo Tòa → Phòng → Giường thật (BE cần ID, không phải tên).
 */
export function RoomTransferFields({
  currentLocation,
  draft,
  update,
}: {
  currentLocation: RoomTransferPlace
  draft: RoomTransferFormDraft
  update: UpdateRoomTransferDraft
}) {
  const { t } = useTranslation()
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [rooms, setRooms] = useState<RoomRecord[]>([])
  const [loadingRooms, setLoadingRooms] = useState(false)

  useEffect(() => {
    buildingApi
      .getAvailableForStudent({ size: 100, status: 'active' })
      .then((res) => setBuildings(res.content ?? []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!draft.desiredBuildingId) {
      setRooms([])
      return
    }
    let cancelled = false
    setLoadingRooms(true)
    roomApi
      .getAvailableForStudent({ buildingId: draft.desiredBuildingId, size: 100 })
      .then((res) => {
        if (!cancelled) setRooms(res.content)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingRooms(false)
      })
    return () => {
      cancelled = true
    }
  }, [draft.desiredBuildingId])

  const selectedRoom = rooms.find((room) => room.id === draft.desiredRoomId) ?? null
  const availableBeds = selectedRoom?.beds.filter((bed) => bed.status === 'available') ?? []

  const handleBuildingChange = (buildingId: string) => {
    update('desiredBuildingId', buildingId)
    update('desiredFloorId', '')
    update('desiredRoomId', '')
    update('desiredBedId', '')
  }
  const handleRoomChange = (roomId: string) => {
    const room = rooms.find((item) => item.id === roomId)
    update('desiredRoomId', roomId)
    update('desiredFloorId', room?.floorId ?? '')
    update('desiredBedId', '')
  }

  return (
    <div className="space-y-4">
      <CurrentLocationFields location={currentLocation} />
      <div>
        <h3 className="text-app mb-2 text-sm font-semibold">
          {t('studentRequests.form.desiredInfo')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <label>
            <span className="text-app mb-1 block">{t('studentRequests.form.building')}</span>
            <Dropdown
              value={draft.desiredBuildingId}
              onChange={handleBuildingChange}
              placeholder={t('studentRequests.form.building')}
              options={buildings.map((building) => ({ value: building.id, label: building.name }))}
            />
          </label>
          <label>
            <span className="text-app mb-1 block">{t('studentRequests.form.room')}</span>
            <Dropdown
              value={draft.desiredRoomId}
              onChange={handleRoomChange}
              placeholder={
                loadingRooms
                  ? t('common.loading', { defaultValue: 'Đang tải...' })
                  : t('studentRequests.form.room')
              }
              options={rooms.map((room) => ({ value: room.id, label: room.code }))}
            />
          </label>
          <label>
            <span className="text-app mb-1 block">{t('studentRequests.form.bed')}</span>
            <Dropdown
              value={draft.desiredBedId}
              onChange={(value) => update('desiredBedId', value)}
              placeholder={t('studentRequests.form.bed')}
              options={availableBeds.map((bed) => ({ value: bed.id, label: `Giường ${bed.code}` }))}
            />
          </label>
        </div>
      </div>
      <DescriptionField
        label={t('studentRequests.form.transferReason')}
        value={draft.description}
        onChange={(value) => update('description', value)}
      />
    </div>
  )
}
