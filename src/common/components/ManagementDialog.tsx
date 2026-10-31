import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DetailDialog } from './DetailDialog'

export const managementInput =
  'w-full rounded-lg border border-app-border bg-surface px-3 py-2 text-sm text-app disabled:bg-surface-muted'
export const managementButton =
  'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:opacity-50'
export const managementSecondary =
  'rounded-lg border border-app-border px-4 py-2 text-sm text-app disabled:opacity-50'

export function ManagementDialog({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <DetailDialog title={title} onClose={onClose}>
      <section className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-app-border bg-surface text-app shadow-xl">
        <header className="flex items-center justify-between border-b border-app-border p-5">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t('common.close')}>
            <X size={20} />
          </button>
        </header>
        <div className="min-h-0 overflow-auto p-5">{children}</div>
      </section>
    </DetailDialog>
  )
}
