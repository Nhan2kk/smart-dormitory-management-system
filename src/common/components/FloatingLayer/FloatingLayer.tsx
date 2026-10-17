import { useEffect, useState, type HTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  FLOATING_INITIAL_STYLE,
  useFloatingPosition,
  type FloatingPlacement,
} from '../../hooks/useFloatingPosition'

type FloatingLayerProps = Omit<HTMLAttributes<HTMLDivElement>, 'style'> & {
  anchor: HTMLElement | null
  open: boolean
  onClose: () => void
  placement?: FloatingPlacement
  offset?: number
  fitContent?: boolean
  matchAnchorWidth?: boolean
  children: ReactNode
}

/**
 * Lớp nổi (menu, dropdown) render ra `document.body` với `position: fixed`, nên không bị
 * `overflow` của bảng hay modal cắt mất. Đóng khi click ra ngoài hoặc bấm Esc.
 */
export function FloatingLayer({
  anchor,
  open,
  onClose,
  placement,
  offset,
  matchAnchorWidth,
  fitContent,
  children,
  className = '',
  ...rest
}: FloatingLayerProps) {
  const [floating, setFloating] = useState<HTMLDivElement | null>(null)
  useFloatingPosition(anchor, floating, open, {
    placement,
    offset,
    matchAnchorWidth,
    fitContent,
  })

  useEffect(() => {
    if (!open) return
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target || floating?.contains(target) || anchor?.contains(target)) return
      onClose()
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // Đánh dấu đã xử lý để hộp thoại chứa lớp nổi không đóng theo.
      event.preventDefault()
      onClose()
      anchor?.focus()
    }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape, true)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape, true)
    }
  }, [anchor, floating, onClose, open])

  if (!open || !anchor) return null
  return createPortal(
    <div
      ref={setFloating}
      style={FLOATING_INITIAL_STYLE}
      className={`app-floating border-app-border bg-surface text-app z-[90] overflow-y-auto rounded-lg border shadow-lg ${className}`}
      {...rest}
    >
      {children}
    </div>,
    document.body,
  )
}
