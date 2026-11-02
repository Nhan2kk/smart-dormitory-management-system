import { useTranslation } from 'react-i18next'

/** Đầu trang kiểu website cho các trang của cổng sinh viên: tiêu đề và mô tả ngắn lấy từ mô tả menu. */
export function StudentSectionHeader({ itemId, title }: { itemId: string; title: string }) {
  const { t } = useTranslation()
  return (
    <div className="student-section-header">
      <h1 className="student-section-title">{title}</h1>
      <p className="text-app-muted mt-1 text-[15px]">
        {t(`studentPortal.menuDescriptions.${itemId}`)}
      </p>
    </div>
  )
}
