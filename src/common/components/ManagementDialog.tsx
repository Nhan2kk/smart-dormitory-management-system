import type { ReactNode } from 'react'
import { Modal } from './Modal'

export const managementButton =
  'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:opacity-50'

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
