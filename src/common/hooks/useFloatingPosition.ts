import { useLayoutEffect } from 'react'

export type FloatingPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'

type Options = {
  placement?: FloatingPlacement
  offset?: number
  matchAnchorWidth?: boolean
  /** Dịch cả khối trong viewport thay vì ép chiều cao theo khoảng trống quanh ô nhập. */
  fitContent?: boolean
}

const VIEWPORT_PADDING = 8

/** Style khởi tạo cho lớp nổi: cố định, ẩn cho tới khi tính xong vị trí. */
export const FLOATING_INITIAL_STYLE = {
  position: 'fixed',
  top: 0,
  left: 0,
  visibility: 'hidden',
} as const

function placeFloating(
  anchor: HTMLElement,
  floating: HTMLElement,
  { placement, offset, matchAnchorWidth, fitContent }: Required<Options>,
) {
  const rect = anchor.getBoundingClientRect()
  // Neo bị ẩn (display: none) hoặc đã cuộn hẳn ra khỏi màn hình thì giấu lớp nổi.
  const hidden =
    (rect.width === 0 && rect.height === 0) ||
    rect.bottom < 0 ||
    rect.top > window.innerHeight ||
    rect.right < 0 ||
    rect.left > window.innerWidth
  if (hidden) {
    floating.style.visibility = 'hidden'
    return
  }
  if (matchAnchorWidth) floating.style.minWidth = `${rect.width}px`
  if (fitContent) floating.style.maxHeight = `${window.innerHeight - VIEWPORT_PADDING * 2}px`
  const width = floating.offsetWidth
  const height = floating.offsetHeight
  const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING
  const spaceAbove = rect.top - VIEWPORT_PADDING
  const placeTop = placement.startsWith('top')
    ? spaceAbove >= height + offset || spaceAbove > spaceBelow
    : spaceBelow < height + offset && spaceAbove > spaceBelow
  const top = Math.max(
    VIEWPORT_PADDING,
    Math.min(
      placeTop ? rect.top - height - offset : rect.bottom + offset,
      window.innerHeight - height - VIEWPORT_PADDING,
    ),
  )
  const left = Math.max(
    VIEWPORT_PADDING,
    Math.min(
      placement.endsWith('end') ? rect.right - width : rect.left,
      window.innerWidth - width - VIEWPORT_PADDING,
    ),
  )
  floating.style.top = `${top}px`
  floating.style.left = `${left}px`
  if (!fitContent) {
    floating.style.maxHeight = `${Math.max(160, (placeTop ? spaceAbove : spaceBelow) - offset)}px`
  }
  floating.style.visibility = 'visible'
}

/**
 * Định vị lớp nổi (menu, dropdown) theo phần tử neo bằng `position: fixed`. Tự lật lên trên khi
 * bên dưới không đủ chỗ, dịch ngang để không tràn màn hình và bám theo khi cuộn (kể cả cuộn bên
 * trong bảng/modal). Ghi thẳng vào style của phần tử nên không gây render lại.
 */
export function useFloatingPosition(
  anchor: HTMLElement | null,
  floating: HTMLElement | null,
  open: boolean,
  {
    placement = 'bottom-end',
    offset = 4,
    matchAnchorWidth = false,
    fitContent = false,
  }: Options = {},
) {
  useLayoutEffect(() => {
    if (!open || !anchor || !floating) return

    const update = () =>
      placeFloating(anchor, floating, { placement, offset, matchAnchorWidth, fitContent })

    update()
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    // capture: bắt cả sự kiện cuộn của vùng cuộn bên trong bảng/modal.
    window.addEventListener('scroll', schedule, true)
    window.addEventListener('resize', schedule)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    observer?.observe(floating)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
      observer?.disconnect()
    }
  }, [anchor, floating, matchAnchorWidth, fitContent, offset, open, placement])
}
