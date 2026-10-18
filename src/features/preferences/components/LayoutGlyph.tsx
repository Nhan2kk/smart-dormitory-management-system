import type { SidebarPosition } from '../../../common/types'

const BAR: Record<SidebarPosition, string> = {
  left: 'inset-y-0 left-0',
  right: 'inset-y-0 right-0',
  top: 'inset-x-0 top-0',
  bottom: 'inset-x-0 bottom-0',
}

/**
 * Hình thu nhỏ một cửa sổ với thanh điều hướng ở cạnh `position`; `collapsed` làm thanh hẹp lại.
 * Vẽ bằng màu chữ hiện tại (`currentColor`) nên tự đổi màu theo trạng thái nút đang chọn.
 */
export function LayoutGlyph({
  position,
  collapsed = false,
}: {
  position: SidebarPosition
  collapsed?: boolean
}) {
  const vertical = position === 'left' || position === 'right'
  const size = vertical ? (collapsed ? 'w-1.5' : 'w-3') : collapsed ? 'h-1.5' : 'h-2.5'
  return (
    <span
      aria-hidden="true"
      className="relative block h-6 w-8 shrink-0 overflow-hidden rounded-[5px] border-2 border-current"
    >
      <span className="absolute inset-0 bg-current opacity-10" />
      <span
        className={`absolute bg-current transition-all duration-300 ${BAR[position]} ${size}`}
      />
    </span>
  )
}
