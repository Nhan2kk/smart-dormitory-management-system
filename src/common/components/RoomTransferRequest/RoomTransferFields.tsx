import { useTranslation } from 'react-i18next'
import { ROOM_TRANSFER_OPTIONS } from '../../constants'
import type { RoomTransferFormDraft, RoomTransferPlace, UpdateRoomTransferDraft } from '../../types'
import { CurrentLocationFields, DescriptionField, SelectField } from '../FormFields'

/**
 * Khối thông tin dùng chung của luồng chuyển phòng: vị trí hiện tại, vị trí mong
 * muốn và lý do chuyển. Dùng cho cả trang yêu cầu của sinh viên và luồng nhận phòng.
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
  return (
    <div className="space-y-4">
      <CurrentLocationFields location={currentLocation} />
      <div>
        <h3 className="text-app mb-2 text-sm font-semibold">
          {t('studentRequests.form.desiredInfo')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <SelectField
            label={t('studentRequests.form.building')}
            value={draft.desiredBuilding}
            onChange={(value) => update('desiredBuilding', value)}
            options={[...ROOM_TRANSFER_OPTIONS.buildings]}
          />
          <SelectField
            label={t('studentRequests.form.room')}
            value={draft.desiredRoom}
            onChange={(value) => update('desiredRoom', value)}
            options={[...ROOM_TRANSFER_OPTIONS.rooms]}
          />
          <SelectField
            label={t('studentRequests.form.bed')}
            value={draft.desiredBed}
            onChange={(value) => update('desiredBed', value)}
            options={[...ROOM_TRANSFER_OPTIONS.beds]}
          />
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
