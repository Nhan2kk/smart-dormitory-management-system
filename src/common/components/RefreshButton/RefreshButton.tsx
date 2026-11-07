import { RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/**
 * Nút tải lại chỉ có icon, đặt ở hàng tiêu đề trang, bên phải nút xuất dữ liệu. Icon xoay khi đang tải.
 */
export function RefreshButton({
  onClick,
  loading = false,
  disabled = false,
  className = '',
}: {
  onClick: () => void
  loading?: boolean
  disabled?: boolean
  className?: string
}) {
  const { t } = useTranslation()
  const label = t('searchToolbar.refresh')
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={label}
      title={label}
      aria-busy={loading || undefined}
      className={`border-app-border bg-surface text-app interactive-muted focus-token grid h-10 w-10 shrink-0 place-items-center rounded-lg border transition disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <RefreshCw
        size={16}
        aria-hidden="true"
        className={loading ? 'animate-spin motion-reduce:animate-none' : ''}
      />
    </button>
  )
}
