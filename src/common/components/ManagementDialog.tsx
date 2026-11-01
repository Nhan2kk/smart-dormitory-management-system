import type { ReactNode } from 'react'
import { Modal } from './Modal'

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
  return (
    <Modal title={title} onClose={onClose} size="xl">
      {children}
    </Modal>
  )
}
