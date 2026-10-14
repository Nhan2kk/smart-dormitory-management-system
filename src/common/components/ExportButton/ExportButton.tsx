import { Download, LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { openTableExport, useTableExportBusy } from '../../hooks/useReportExportSource'
import type { ButtonProps } from '../../types'
import { Button } from '../Button/Button'

/** Only the owning toolbar renders the export control; the grid publishes job state. */
export function ExportButton({
  tableId,
  children,
  disabled,
  variant = 'secondary',
  ...props
}: Omit<ButtonProps, 'children' | 'onClick'> & {
  tableId: string
  children?: ButtonProps['children']
}) {
  const exporting = useTableExportBusy(tableId)
  const { t } = useTranslation()
  return (
    <Button
      type="button"
      variant={variant}
      {...props}
      disabled={disabled || exporting}
      aria-busy={exporting}
      onClick={() => openTableExport(tableId)}
    >
      {exporting ? (
        <span className="flex items-center justify-center gap-2">
          <LoaderCircle aria-hidden="true" size={16} className="animate-spin" />
          {t('common.exporting', { defaultValue: 'Đang xuất…' })}
        </span>
      ) : (
        (children ?? (
          <span className="flex items-center gap-2">
            <Download aria-hidden="true" size={16} />
            {t('students.export', { defaultValue: 'Xuất Excel' })}
          </span>
        ))
      )}
    </Button>
  )
}
