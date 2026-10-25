import type { ReactNode } from 'react'
import { TabButton } from '../../../common/components/Tabs'

type AccessControlTabButtonProps = {
  active: boolean
  onClick: () => void
  icon: ReactNode
  children: ReactNode
}

export function AccessControlTabButton({ active, onClick, children }: AccessControlTabButtonProps) {
  return (
    <TabButton active={active} onClick={onClick}>
      {children}
    </TabButton>
  )
}
