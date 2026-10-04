import { Ellipsis } from 'lucide-react'
import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import { AuthStoreContext } from '../../../app/store/auth.store'
import type { RowAction } from '../../types'
import { hasPermission } from '../../utils/permission'
import { FloatingLayer } from '../FloatingLayer/FloatingLayer'

const OPEN_DELAY_MS = 120
const CLOSE_DELAY_MS = 200

// Mỗi lúc chỉ mở một menu: mở menu mới thì đóng menu đang mở.
let closeActiveMenu: (() => void) | null = null

const ITEM_CLASS =
  'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50'

type RowActionMenuProps = {
  actions: RowAction[]
  /** Nhãn cho nút mở menu (mặc định "Thao tác"). */
  label?: string
}

/**
 * Thao tác trên một dòng. Chỉ còn 1 thao tác thì hiện thẳng nút đó; từ 2 thao tác trở lên thì gom
 * vào icon "⋯", rê chuột (hoặc bấm/chạm, bàn phím) để mở menu.
 */
export function RowActionMenu({ actions, label }: RowActionMenuProps) {
  const { t } = useTranslation()
  const user = useContext(AuthStoreContext)?.user ?? null
  const visible = actions.filter(
    (action) => !action.hidden && (!action.permission || hasPermission(user, action.permission)),
  )
  if (visible.length === 0) return <span className="text-app-muted">—</span>
  if (visible.length === 1) return <SingleAction action={visible[0]} />
  return <ActionMenu actions={visible} label={label ?? t('dataTable.actions')} />
}

function SingleAction({ action }: { action: RowAction }) {
  const Icon = action.icon
  const danger = action.tone === 'danger'
  const title = action.disabled && action.disabledReason ? action.disabledReason : action.label
  return (
    <button
      type="button"
      title={title}
      aria-label={action.label}
      disabled={action.disabled}
      onClick={(event) => {
        event.stopPropagation()
        action.onClick()
      }}
      className={`${danger ? 'text-danger hover:bg-danger/10' : 'text-app-muted hover:text-primary hover:bg-surface-muted'} inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-2 transition-colors disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {Icon ? <Icon size={16} /> : <span className="text-[13px] font-medium">{action.label}</span>}
    </button>
  )
}

function ActionMenu({ actions, label }: { actions: RowAction[]; label: string }) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const menuRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => {
    window.clearTimeout(timer.current)
    setOpen(false)
  }, [])

  const show = useCallback(() => {
    window.clearTimeout(timer.current)
    if (closeActiveMenu && closeActiveMenu !== close) closeActiveMenu()
    closeActiveMenu = close
    setOpen(true)
  }, [close])

  useEffect(() => {
    if (!open && closeActiveMenu === close) closeActiveMenu = null
  }, [close, open])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Hover chỉ áp dụng cho chuột; cảm ứng dùng chạm (onClick).
  const hoverIn = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    window.clearTimeout(timer.current)
    if (!open) timer.current = window.setTimeout(show, OPEN_DELAY_MS)
  }
  const hoverOut = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(close, CLOSE_DELAY_MS)
  }

  const items = () =>
    Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ??
        [],
    )
  const focusItem = (index: number) => {
    const list = items()
    if (list.length === 0) return
    list[(index + list.length) % list.length].focus()
  }

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      show()
      window.requestAnimationFrame(() => focusItem(0))
    }
  }
  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = items()
    const current = list.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusItem(current + 1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusItem(current - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusItem(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusItem(list.length - 1)
    } else if (event.key === 'Tab') {
      close()
    }
  }

  // Thao tác nguy hiểm luôn nằm cuối, tách bằng đường kẻ.
  const ordered = [
    ...actions.filter((action) => action.tone !== 'danger'),
    ...actions.filter((action) => action.tone === 'danger'),
  ]

  return (
    <>
      <button
        ref={setAnchor}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onPointerEnter={hoverIn}
        onPointerLeave={hoverOut}
        onKeyDown={onTriggerKeyDown}
        onClick={(event) => {
          event.stopPropagation()
          if (open) close()
          else show()
        }}
        className={`${open ? 'bg-surface-muted text-primary' : 'text-app-muted'} hover:bg-surface-muted hover:text-primary inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors`}
      >
        <Ellipsis size={18} />
      </button>
      <FloatingLayer
        anchor={anchor}
        open={open}
        onClose={close}
        placement="bottom-end"
        role="menu"
        aria-label={label}
        className="w-max min-w-44 max-w-64 p-1"
        onPointerEnter={hoverIn}
        onPointerLeave={hoverOut}
        onKeyDown={onMenuKeyDown}
        onClick={(event) => event.stopPropagation()}
      >
        <div ref={menuRef}>
          {ordered.map((action, index) => {
            const Icon = action.icon
            const danger = action.tone === 'danger'
            const divider =
              index > 0 &&
              (action.dividerBefore || (danger && ordered[index - 1].tone !== 'danger'))
            return (
              <div key={action.key}>
                {divider && <div className="border-app-border my-1 border-t" role="separator" />}
                <button
                  type="button"
                  role="menuitem"
                  disabled={action.disabled}
                  title={action.disabled ? action.disabledReason : undefined}
                  onClick={() => {
                    close()
                    action.onClick()
                  }}
                  className={`${ITEM_CLASS} ${danger ? 'text-danger hover:bg-danger/10 focus-visible:bg-danger/10' : 'text-app hover:bg-secondary/20 hover:text-primary focus-visible:bg-secondary/20 focus-visible:text-primary'}`}
                >
                  {Icon && <Icon size={15} className="shrink-0" aria-hidden="true" />}
                  <span className="truncate">{action.label}</span>
                </button>
              </div>
            )
          })}
        </div>
      </FloatingLayer>
    </>
  )
}
