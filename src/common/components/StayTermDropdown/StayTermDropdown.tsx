import { CalendarRange } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { StayTermFilter } from '../../hooks/useStayTermFilter'
import { Dropdown } from '../Dropdown'

/** Ô chọn kỳ lưu trú luôn hiện trên thanh tìm kiếm của các màn quản lý; đổi kỳ là lọc ngay. */
export function StayTermDropdown({
  filter,
  value,
  onChange,
}: {
  filter: StayTermFilter
  value: string
  onChange: (stayTermId: string) => void
}) {
  const { t } = useTranslation()
  return (
    <Dropdown
      value={value}
      onChange={onChange}
      options={filter.options}
      icon={CalendarRange}
      ariaLabel={t('stayTermFilter.label')}
      className="text-app min-w-[220px]"
    />
  )
}
