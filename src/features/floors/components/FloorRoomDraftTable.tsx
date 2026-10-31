import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn } from '../../../common/types'
import type { RoomType } from '../../room-types/api/room-type.api'

export type DraftRoom = {
  id: string
  code: string
  beds: number
  hasBunkBeds: boolean
  area: number
  roomTypeId: string
}

type Props = {
  types: RoomType[]
  rooms: DraftRoom[]
  onUpdate: <K extends keyof DraftRoom>(id: string, field: K, value: DraftRoom[K]) => void
  onRemove: (id: string) => void
}

export function FloorRoomDraftTable({ rooms, types, onUpdate, onRemove }: Props) {
  const { t } = useTranslation()
  const inputClass =
    'border-app-border w-full rounded-lg border px-3 py-1.5 text-[13px] focus:border-primary focus:outline-none'
  const columns: DataTableColumn<DraftRoom>[] = [
    {
      key: 'roomType',
      header: t('roomTypes.name'),
      minWidth: 200,
      render: (room) => (
        <select
          className={`${inputClass} bg-surface`}
          value={room.roomTypeId}
          onChange={(event) => onUpdate(room.id, 'roomTypeId', event.target.value)}
        >
          <option value="">{t('roomTypes.select')}</option>
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.code} · {type.name}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'index',
      dataColumn: 'index',
      header: t('facilities.floors.addModal.tableIndex'),
      render: (_, index) => index + 1,
      hideOnCard: true,
    },
    {
      key: 'code',
      header: t('facilities.floors.addModal.tableRoomCode'),
      minWidth: 180,
      mobileRole: 'title',
      render: (room) => (
        <input
          type="text"
          value={room.code}
          onChange={(event) => onUpdate(room.id, 'code', event.target.value)}
          className={inputClass}
        />
      ),
    },
    {
      key: 'hasBunkBeds',
      header: t('facilities.floors.addModal.tableBedType'),
      width: 170,
      render: (room) => (
        <select
          value={room.hasBunkBeds ? 'bunk' : 'single'}
          disabled
          onChange={(event) => onUpdate(room.id, 'hasBunkBeds', event.target.value === 'bunk')}
          className={`${inputClass} bg-surface`}
        >
          <option value="single">{t('facilities.floors.addModal.singleBed')}</option>
          <option value="bunk">{t('facilities.floors.addModal.bunkBed')}</option>
        </select>
      ),
    },
    {
      key: 'beds',
      header: t('facilities.floors.addModal.tableBedCount'),
      width: 110,
      render: (room) => (
        <input
          type="number"
          min={1}
          value={room.beds}
          readOnly
          onChange={(event) => onUpdate(room.id, 'beds', Number.parseInt(event.target.value) || 0)}
          className={inputClass}
        />
      ),
    },
    {
      key: 'area',
      header: t('facilities.floors.addModal.tableArea'),
      width: 120,
      render: (room) => (
        <input
          type="number"
          min={1}
          value={room.area}
          onChange={(event) => onUpdate(room.id, 'area', Number.parseInt(event.target.value) || 0)}
          className={inputClass}
        />
      ),
    },
    {
      key: 'actions',
      header: t('facilities.floors.addModal.tableActions'),
      width: 90,
      align: 'right',
      render: (room) => (
        <button
          type="button"
          onClick={() => onRemove(room.id)}
          className="text-app-muted hover:text-danger hover:bg-danger/10 rounded-lg p-1.5 transition"
          aria-label={t('facilities.floors.addModal.tableActions')}
        >
          <Trash2 size={16} />
        </button>
      ),
    },
  ]
  return (
    <DataTable
      columnTools={false}
      rows={rooms}
      columns={columns}
      getRowKey={(room) => room.id}
      emptyContent={t('facilities.floors.addModal.noRooms')}
      pagination={false}
      minWidth={700}
    />
  )
}
