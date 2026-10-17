// Lucian UX/UI Prompt #070 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#070
import { CheckCircle2, TriangleAlert, X, XCircle } from 'lucide-react'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { Toast, ToastLeaveDirection } from '../../types'
import './SystemToast.css'

type SystemToastProps = {
  toasts: Toast[]
  onDismiss: (id: number, direction?: ToastLeaveDirection) => void
}

type ToastItemProps = {
  toast: Toast
  register: (id: number, element: HTMLDivElement | null) => void
  onDismiss: (id: number, direction?: ToastLeaveDirection) => void
  onRelayout: () => void
}

const TOAST_DURATION_MS = 4500
const SWIPE_DISMISS_PX = 90
const STACK_OFFSET_PX = 14
const STACK_SCALE_STEP = 0.06
const LIST_GAP_PX = 8

const TOAST_ICONS = {
  success: CheckCircle2,
  warning: TriangleAlert,
  error: XCircle,
} as const

function ToastItem({ toast, register, onDismiss, onRelayout }: ToastItemProps) {
  const { t } = useTranslation()
  const elementRef = useRef<HTMLDivElement | null>(null)
  const drag = useRef({ down: false, startX: 0, deltaX: 0 })
  const Icon = TOAST_ICONS[toast.type]

  useLayoutEffect(() => {
    const element = elementRef.current
    if (!element) return
    element.classList.add('enter')
    void element.offsetWidth
    element.classList.remove('enter')
  }, [])

  const setRef = (element: HTMLDivElement | null) => {
    elementRef.current = element
    register(toast.id, element)
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button') || toast.leaving) return
    drag.current = { down: true, startX: event.clientX, deltaX: 0 }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.classList.add('drag')
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current.down) return
    const deltaX = event.clientX - drag.current.startX
    drag.current.deltaX = deltaX
    event.currentTarget.style.setProperty('--dx', `${deltaX}px`)
    event.currentTarget.style.setProperty('--o', String(Math.max(0.2, 1 - Math.abs(deltaX) / 260)))
  }

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current.down) return
    drag.current.down = false
    event.currentTarget.classList.remove('drag')
    const { deltaX } = drag.current
    if (Math.abs(deltaX) > SWIPE_DISMISS_PX) {
      onDismiss(toast.id, deltaX > 0 ? 1 : -1)
      return
    }
    event.currentTarget.style.setProperty('--dx', '0px')
    onRelayout()
  }

  const className = [
    'u070-t',
    `u070-t--${toast.type}`,
    toast.leaving ? 'leave' : '',
    toast.leaving && toast.leaveDirection ? 'side' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={setRef}
      className={className}
      role={toast.type === 'error' ? 'alert' : 'status'}
      style={
        toast.leaveDirection ? ({ '--dir': toast.leaveDirection } as CSSProperties) : undefined
      }
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <span className="u070-ic" aria-hidden="true">
        <Icon />
      </span>
      <span className="u070-tx">
        <b>{t(`common.toastTitles.${toast.type}`)}</b>
        <small>{t(toast.message, { defaultValue: toast.message })}</small>
      </span>
      <button
        className="u070-x"
        type="button"
        aria-label={t('common.dismissToast')}
        onClick={() => onDismiss(toast.id)}
      >
        <X aria-hidden="true" />
      </button>
      <span className="u070-bar" aria-hidden="true" />
    </div>
  )
}

export function SystemToast({ toasts, onDismiss }: SystemToastProps) {
  const { t } = useTranslation()
  const zoneRef = useRef<HTMLDivElement | null>(null)
  const liveRef = useRef<HTMLDivElement | null>(null)
  const elements = useRef(new Map<number, HTMLDivElement>())
  const remaining = useRef(new Map<number, number>())
  const announcedId = useRef(0)
  const [open, setOpen] = useState(false)
  const active = toasts.filter((toast) => !toast.leaving)
  const activeRef = useRef(active)
  const openRef = useRef(open)

  // Collapse once the stack empties so the next toast starts auto-dismissing again.
  if (open && active.length === 0) setOpen(false)

  const register = (id: number, element: HTMLDivElement | null) => {
    if (element) elements.current.set(id, element)
    else elements.current.delete(id)
  }

  const layout = () => {
    let offset = 0
    activeRef.current.forEach((toast, index) => {
      const element = elements.current.get(toast.id)
      if (!element) return
      element.classList.toggle('back', !openRef.current && index > 0)
      if (openRef.current) {
        element.style.setProperty('--y', `${offset}px`)
        element.style.setProperty('--s', '1')
        element.style.setProperty('--o', '1')
        offset += element.offsetHeight + LIST_GAP_PX
      } else {
        element.style.setProperty('--y', `${index * STACK_OFFSET_PX}px`)
        element.style.setProperty('--s', (1 - index * STACK_SCALE_STEP).toFixed(2))
        element.style.setProperty('--o', index > 2 ? '0' : '1')
      }
      element.style.zIndex = String(50 - index)
      element.inert = !openRef.current && index > 0
    })
    const zone = zoneRef.current
    if (!zone) return
    const front = activeRef.current[0] && elements.current.get(activeRef.current[0].id)
    const stackHeight = front
      ? front.offsetHeight + Math.min(activeRef.current.length - 1, 2) * STACK_OFFSET_PX
      : 0
    zone.style.height = `${openRef.current ? Math.max(0, offset - LIST_GAP_PX) : stackHeight}px`
  }

  useLayoutEffect(() => {
    activeRef.current = active
    openRef.current = open
    active.forEach((toast) => {
      if (!remaining.current.has(toast.id)) remaining.current.set(toast.id, TOAST_DURATION_MS)
    })
    remaining.current.forEach((_, id) => {
      if (!toasts.some((toast) => toast.id === id)) remaining.current.delete(id)
    })
    const newest = toasts[0]
    if (newest && newest.id > announcedId.current && liveRef.current) {
      announcedId.current = newest.id
      liveRef.current.textContent = t(newest.message, { defaultValue: newest.message })
    }
    layout()
  })

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    const loop = (now: number) => {
      const elapsed = now - last
      last = now
      const front = activeRef.current[0]
      if (!openRef.current && front) {
        const left = (remaining.current.get(front.id) ?? TOAST_DURATION_MS) - elapsed
        remaining.current.set(front.id, left)
        elements.current
          .get(front.id)
          ?.style.setProperty('--left', Math.max(0, left / TOAST_DURATION_MS).toFixed(3))
        if (left <= 0) {
          remaining.current.set(front.id, Infinity)
          onDismiss(front.id)
        }
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [onDismiss])

  return (
    <div
      ref={zoneRef}
      className="u070"
      role="region"
      aria-label={t('common.notificationTitle')}
      tabIndex={-1}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' && active.length > 0) setOpen(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse' && !zoneRef.current?.contains(document.activeElement))
          setOpen(false)
      }}
      onFocus={() => {
        if (active.length > 0) setOpen(true)
      }}
      onBlur={(event) => {
        if (!zoneRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false)
      }}
      onClick={(event) => {
        if (!(event.target as HTMLElement).closest('button') && active.length > 1) setOpen(!open)
      }}
    >
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          register={register}
          onDismiss={onDismiss}
          onRelayout={layout}
        />
      ))}
      <div ref={liveRef} className="u070-live" aria-live="polite" />
    </div>
  )
}
