import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ROOM_OPTIONS } from '../constants'
import { Dropdown } from '../../../common/components'
import type { StudentFilters as Filters } from '../../../common/types'

export function StudentFilters({
  filters,
  onChange,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
}) {
  const { t } = useTranslation()

  return (
    <div className="border-app-border grid gap-3 border-b p-5 lg:grid-cols-[1fr_auto_auto_auto_auto]">
      <div className="focus-group bg-surface border-app-border flex items-center rounded-lg border px-3">
        <Search className="text-app-muted shrink-0" size={17} />
        <input
          className="text-app w-full border-0 bg-transparent px-2 py-2 text-[13px] outline-none"
          value={filters.keyword}
          onChange={(event) => onChange({ ...filters, keyword: event.target.value })}
          placeholder="Tìm theo MSSV hoặc Họ tên..."
        />
      </div>

      <div className="min-w-[150px]">
        <Dropdown
          value={filters.faculty}
          onChange={(val) => onChange({ ...filters, faculty: val })}
          options={[
            { value: '', label: 'Tất cả khoa' },
            { value: 'Công nghệ thông tin', label: 'Công nghệ thông tin' },
            { value: 'Kinh tế', label: 'Kinh tế' },
            { value: 'Điện - Điện tử', label: 'Điện - Điện tử' },
            { value: 'Cơ khí', label: 'Cơ khí' },
          ]}
        />
      </div>

      <div className="min-w-[120px]">
        <Dropdown
          value={filters.course}
          onChange={(val) => onChange({ ...filters, course: val })}
          options={[
            { value: '', label: 'Tất cả khóa' },
            { value: 'K45', label: 'K45' },
            { value: 'K46', label: 'K46' },
            { value: 'K47', label: 'K47' },
            { value: 'K48', label: 'K48' },
          ]}
        />
      </div>

      <div className="min-w-[120px]">
        <Dropdown
          value={filters.room}
          onChange={(val) => onChange({ ...filters, room: val })}
          options={[
            { value: '', label: t('students.allRooms') },
            ...ROOM_OPTIONS.map((room) => ({ value: room, label: room })),
          ]}
        />
      </div>

      <div className="min-w-[180px]">
        <Dropdown
          value={filters.residencyStatus}
          onChange={(val) =>
            onChange({ ...filters, residencyStatus: val as Filters['residencyStatus'] })
          }
          options={[
            { value: 'all', label: 'Tất cả trạng thái ở' },
            { value: 'resident', label: 'Đang lưu trú' },
            { value: 'checked_out', label: 'Đã trả phòng' },
            { value: 'pending', label: 'Chờ xét duyệt trả phòng' },
          ]}
        />
      </div>
    </div>
  )
}
