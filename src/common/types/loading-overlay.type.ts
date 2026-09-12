import type { ReactNode } from 'react'

export type LoadingOverlayMode = 'inline' | 'overlay' | 'fullscreen'

export type LoadingOverlayProps = {
  visible?: boolean
  title?: ReactNode
  description?: ReactNode
  mode?: LoadingOverlayMode
  showDots?: boolean
  className?: string
}
