import { Download, LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { openTableExport, useTableExportBusy } from '../../hooks/useReportExportSource'
import type { ButtonProps } from '../../types'
import { Button } from '../Button/button'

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
      aria-label={exporting ? t('students.exporting') : props['aria-label']}
      onClick={() => openTableExport(tableId)}
    >
      <span className="relative inline-grid place-items-center">
        <span className={exporting ? 'invisible' : undefined} aria-hidden={exporting || undefined}>
          {children ?? (
            <span className="flex items-center gap-2">
              <Download aria-hidden="true" size={16} />
              {t('students.export', { defaultValue: 'Xuất Excel' })}
            </span>
          )}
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
