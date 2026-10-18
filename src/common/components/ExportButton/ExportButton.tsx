import { Download, LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { openTableExport, useTableExportBusy } from '../../hooks/useReportExportSource'
import type { ButtonProps } from '../../types'
import { Button } from '../Button/button'

/**
 * Nút xuất dữ liệu dùng chung: luôn hiện biểu tượng + "Xuất dữ liệu" / "Export" trên một hàng.
 * Chỉ thanh công cụ sở hữu bảng mới hiện nút; bảng phát trạng thái đang xuất.
 */
export function ExportButton({
  tableId,
  disabled,
  variant = 'secondary',
  className = '',
  ...props
}: Omit<ButtonProps, 'children' | 'onClick'> & {
  tableId: string
}) {
  const exporting = useTableExportBusy(tableId)
  const { t } = useTranslation()
  return (
    <Button
      type="button"
      variant={variant}
      {...props}
      className={`shrink-0 whitespace-nowrap ${className}`}
      disabled={disabled || exporting}
      aria-busy={exporting}
      aria-label={exporting ? t('students.exporting') : props['aria-label']}
      onClick={() => openTableExport(tableId)}
    >
      <span className="relative inline-grid place-items-center">
        <span
          className={`inline-flex items-center gap-2 ${exporting ? 'invisible' : ''}`}
          aria-hidden={exporting || undefined}
        >
          <Download aria-hidden="true" size={16} className="shrink-0" />
          {t('common.exportData')}
        </span>
        {exporting && (
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <LoaderCircle size={16} className="animate-spin" />
          </span>
        )}
      </span>
    </Button>
  )
}
