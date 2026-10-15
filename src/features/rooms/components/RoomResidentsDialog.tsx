import { RoomUtilityAccountEditor } from '../../room-utilities/components/RoomUtilityAccountEditor'
import { PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { DataTable } from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import type { DataTableColumn } from '../../../common/types'
import type { RoomRecord, RoomResident } from '../../../common/types/room.type'
import { formatDate } from '../../../common/utils/date'
import { localizeSystemText } from '../../../common/utils/system-text'
import { roomApi } from '../api/room.api'

type Props = {
  room: RoomRecord
  onClose: () => void
}

/** Sinh viên đang ở phòng (giường OCCUPIED): mã, họ tên, giường, liên hệ, thời gian ở. */
export function RoomResidentsDialog({ room, onClose }: Props) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [rows, setRows] = useState<RoomResident[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    roomApi
      .getResidents(room.id)
      .then((result) => {
        if (active) setRows(result)
      })
      .catch((caught: unknown) => {
        if (!active) return
        notify(
          caught instanceof Error
            ? localizeSystemText(caught.message, t)
            : t('common.unknownError'),
          'error',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [notify, room.id, t])

  const columns: DataTableColumn<RoomResident>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      width: 64,
      align: 'center',
      dataColumn: 'index',
      render: (_row, index) => index + 1,
    },
    {
      key: 'student',
      header: t('facilities.rooms.residents.student'),
      minWidth: 210,
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-sidebar-tone font-medium">{row.studentCode}</span>
          <span className="text-app">{row.fullName}</span>
        </div>
      ),
    },
    {
      key: 'bed',
      header: t('facilities.rooms.residents.bed'),
      width: 110,
      align: 'center',
      render: (row) => t('facilities.rooms.residents.bedValue', { code: row.bedCode }),
    },
    {
      key: 'gender',
      header: t('students.fields.gender'),
      width: 100,
      align: 'center',
      render: (row) => t(`students.gender.${row.gender}`),
    },
    {
      key: 'contact',
      header: t('facilities.rooms.residents.contact'),
      minWidth: 200,
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-app">{row.phone ?? '—'}</span>
          <span className="text-app-muted">{row.email ?? ''}</span>
        </div>
      ),
    },
    {
      key: 'faculty',
      header: t('students.fields.faculty'),
      minWidth: 160,
      render: (row) => row.faculty ?? '—',
    },
    {
      key: 'period',
      header: t('facilities.rooms.residents.period'),
      minWidth: 190,
      align: 'center',
      render: (row) =>
        row.startDate || row.endDate
          ? `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`
          : '—',
    },
  ]

  return (
    // Có thể mở chồng lên popup chi tiết phòng nên nằm lớp cao hơn.
    <DetailDialog
      title={t('facilities.rooms.residents.title')}
      onClose={onClose}
      layerClassName="z-[80]"
    >
      <div className="border-app-border bg-surface flex h-[75vh] w-full max-w-5xl min-h-0 flex-col overflow-hidden rounded-xl border text-[13px] shadow-xl">
        <div className="border-app-border flex shrink-0 items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-app text-[18px] font-semibold">
              {t('facilities.rooms.residents.title')}
            </h2>
            <p className="text-app-muted mt-0.5 truncate">
              {t('facilities.rooms.residents.subtitle', {
                room: room.code,
                building: room.buildingName,
                count: room.occupants,
                capacity: room.capacity,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted hover:bg-surface-muted grid h-8 w-8 shrink-0 place-items-center rounded-full"
          >
            <X size={16} />
          </button>
        </div>
        <div className="max-h-64 shrink-0 overflow-auto">
          <PermissionGate permission={PERMISSIONS.BILL_MANAGE}>
            <RoomUtilityAccountEditor roomId={room.id} />
          </PermissionGate>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <DataTable
            rows={rows}
            columns={columns}
            getRowKey={(row) => row.studentId}
            isLoading={loading}
            emptyContent={t('facilities.rooms.residents.empty')}
            columnTools={false}
            pagination={false}
          />
        </div>
      </div>
    </DetailDialog>
  )
}
