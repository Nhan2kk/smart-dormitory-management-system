import { DatePicker } from '../DateTimePicker'
import { RequiredMark } from '../RequiredMark'
/*eslint-disable */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { buildingApi } from '../../../features/buildings/api/building.api'
import {
  roomTransferRequestApi,
  type RoomTransferPricePreview,
} from '../../../features/room-transfer-requests/api/room-transfer-request.api'
import { roomApi } from '../../../features/rooms/api/room.api'
import { getErrorMessage } from '../../services/interceptor'
import type { BuildingRecord, RoomRecord } from '../../types'
import type { RoomTransferFormDraft, RoomTransferPlace, UpdateRoomTransferDraft } from '../../types'
import { Dropdown } from '../Dropdown'
import {
  CurrentLocationFields,
  DescriptionField,
  FieldError,
  type FieldErrors,
} from '../FormFields'
import { PriceDifferencePreview } from './PriceDifferencePreview'

/** Hôm nay theo giờ máy (yyyy-MM-dd) — ngày đề xuất kiểm tra phòng không được ở quá khứ. */
export function todayIso() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/**
 * Khối thông tin dùng chung của luồng chuyển phòng: vị trí hiện tại, vị trí mong
 * muốn và lý do chuyển. Dùng cho cả trang yêu cầu của sinh viên và luồng nhận phòng.
 * Vị trí mong muốn chọn theo Tòa → Phòng → Giường thật (BE cần ID, không phải tên);
 * BE chỉ trả tòa và phòng thuộc tầng hợp giới tính của sinh viên (`forTransfer`).
 *
 * Ngay khi sinh viên chọn phòng mới, gọi BE tính trước chênh lệch giá chính xác
 * (cùng công thức prorate dùng lúc duyệt) qua `GET .../price-preview?desiredRoomId=` —
 * BE tự lấy phòng hiện tại từ hồ sơ lưu trú của sinh viên đăng nhập, không cần FE
 * truyền thêm thông tin phòng hiện tại.
 */
export function RoomTransferFields({
  currentLocation,
  draft,
  update,
  errors = {},
}: {
  currentLocation: RoomTransferPlace
  draft: RoomTransferFormDraft
  update: UpdateRoomTransferDraft
  /** Lỗi theo ô: room, inspectionDate, description. */
  errors?: FieldErrors
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [buildings, setBuildings] = useState<BuildingRecord[]>([])
  const [buildingsMessage, setBuildingsMessage] = useState('')
  const [rooms, setRooms] = useState<RoomRecord[]>([])
  const [noSuitableRoom, setNoSuitableRoom] = useState(false)
  const [loadingRooms, setLoadingRooms] = useState(false)
  const [pricePreview, setPricePreview] = useState<RoomTransferPricePreview | null>(null)
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const money = (value: number) => `${new Intl.NumberFormat(locale).format(value)} đ`

  useEffect(() => {
    buildingApi
      .getAvailableForStudent({ size: 100, status: 'active', forTransfer: true })
      .then((res) => {
        setBuildings(res.content ?? [])
        setBuildingsMessage(res.content?.length ? '' : t('studentRequests.form.noSuitableBuilding'))
      })
      // Hồ sơ chưa có giới tính: hiện luôn câu hướng dẫn của server tại chỗ chọn phòng.
      .catch((e: unknown) => setBuildingsMessage(getErrorMessage(e)))
  }, [])

  useEffect(() => {
    setNoSuitableRoom(false)
    if (!draft.desiredBuildingId) {
      setRooms([])
      return
    }
    let cancelled = false
    setLoadingRooms(true)
    roomApi
      .getAvailableForStudent({
        buildingId: draft.desiredBuildingId,
        size: 100,
        forTransfer: true,
      })
      .then((res) => {
        if (cancelled) return
        // Phòng hết giường trống không chuyển tới được nên không đưa vào danh sách chọn.
        const open = res.content.filter((room) =>
          room.beds.some((bed) => bed.status === 'available'),
        )
        setRooms(open)
        setNoSuitableRoom(open.length === 0)
      })
      .catch((e: unknown) => {
        if (!cancelled) notify(getErrorMessage(e), 'error')
      })
      .finally(() => {
        if (!cancelled) setLoadingRooms(false)
      })
    return () => {
      cancelled = true
    }
  }, [draft.desiredBuildingId])

  useEffect(() => {
    if (!draft.desiredRoomId) {
      setPricePreview(null)
      return
    }
    let cancelled = false
    setIsLoadingPreview(true)
    roomTransferRequestApi
      .previewPriceForRoom(draft.desiredRoomId)
      .then((preview) => {
        if (!cancelled) setPricePreview(preview)
      })
      .catch(() => {
        if (!cancelled) setPricePreview(null)
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPreview(false)
      })
    return () => {
      cancelled = true
    }
  }, [draft.desiredRoomId])

  const extraAmount =
    pricePreview?.priceDifferenceAmount && pricePreview.priceDifferenceAmount > 0
      ? pricePreview.priceDifferenceAmount
      : null
  const refundAmount =
    pricePreview?.refundAmount && pricePreview.refundAmount > 0 ? pricePreview.refundAmount : null
  const hasDifference = extraAmount !== null || refundAmount !== null

  // Có chênh lệch thì bắt buộc tick xác nhận; đổi phòng/số tiền thì phải xác nhận lại
  useEffect(() => {
    update('priceDifferenceRequired', hasDifference)
    update('priceDifferenceAcknowledged', false)
  }, [hasDifference, extraAmount, refundAmount])

  const selectedRoom = rooms.find((room) => String(room.id) === String(draft.desiredRoomId)) ?? null
  const availableBeds = selectedRoom?.beds.filter((bed) => bed.status === 'available') ?? []

  const handleBuildingChange = (buildingId: string) => {
    update('desiredBuildingId', buildingId)
    update('desiredFloorId', '')
    update('desiredRoomId', '')
    update('desiredBedId', '')
  }
  const handleRoomChange = (roomId: string) => {
    const room = rooms.find((item) => String(item.id) === String(roomId))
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
        <div
          className={`grid gap-3 rounded-lg sm:grid-cols-3 ${errors.room ? 'is-invalid-group' : ''}`}
        >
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
              placeholder={loadingRooms ? t('common.loading') : t('studentRequests.form.room')}
              options={rooms.map((room) => ({ value: room.id, label: room.code }))}
            />
          </label>
          <label>
            <span className="text-app mb-1 block">{t('studentRequests.form.bed')}</span>
            <Dropdown
              value={draft.desiredBedId}
              onChange={(value) => update('desiredBedId', value)}
              placeholder={t('studentRequests.form.bed')}
              options={availableBeds.map((bed) => ({
                value: bed.id,
                label: `${t('studentRequests.form.bed')} ${bed.code}`,
              }))}
            />
          </label>
        </div>
        <FieldError message={errors.room} />
        {(buildingsMessage || noSuitableRoom) && (
          <p role="status" className="text-app-muted mt-2">
            {buildingsMessage || t('studentRequests.form.noSuitableRoom')}
          </p>
        )}
      </div>
      {selectedRoom && (isLoadingPreview || pricePreview) && (
        <div>
          <h3 className="text-app mb-2 text-sm font-semibold">
            {t('studentRequests.form.priceEstimate.title')}
          </h3>
          {isLoadingPreview && !pricePreview ? (
            <div className="flex justify-center py-3">
              <span className="border-primary h-5 w-5 animate-spin rounded-full border-2 border-t-transparent" />
            </div>
          ) : (
            pricePreview && <PriceDifferencePreview preview={pricePreview} money={money} />
          )}
          {hasDifference && (
            <label className="mt-2 flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={draft.priceDifferenceAcknowledged}
                onChange={(event) => update('priceDifferenceAcknowledged', event.target.checked)}
              />
              <span className="text-app">
                {extraAmount !== null
                  ? t('studentRequests.form.priceAck.extra', { amount: money(extraAmount) })
                  : t('studentRequests.form.priceAck.refund', { amount: money(refundAmount!) })}
              </span>
            </label>
          )}
        </div>
      )}
      <label className="block">
        <span className="text-app mb-1 block font-semibold">
          {t('studentRequests.form.preferredInspectionDate')}
          <RequiredMark />
        </span>
        <DatePicker
          required
          min={todayIso()}
          value={draft.preferredInspectionDate}
          onChange={(value) => update('preferredInspectionDate', value)}
          className={`border-app-border bg-surface-muted text-app focus-token w-full rounded-lg border p-2.5 ${errors.inspectionDate ? 'is-invalid' : ''}`}
        />
        <FieldError message={errors.inspectionDate} />
        <span className="text-app-muted mt-1 block">
          {t('studentRequests.form.transferInspectionHint')}
        </span>
      </label>
      <DescriptionField
        label={t('studentRequests.form.transferReason')}
        value={draft.description}
        onChange={(value) => update('description', value)}
        error={errors.description}
      />
    </div>
  )
}
