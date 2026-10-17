import type { CSSProperties } from 'react'
import './motion.css'

/**
 * Thuộc tính cho phần tử xuất hiện so le: trượt lên + hiện dần, trễ 70 ms theo thứ tự `index`.
 * Dùng: `<section {...rise(2)}>`. Có thể thêm class khác bằng `extraClass`.
 */
export function rise(index: number, extraClass = '') {
  return {
    className: `motion-rise ${extraClass}`.trim(),
    style: { '--motion-i': index } as CSSProperties,
  }
}

/** Biến CSS thứ tự cho các hiệu ứng dòng thời gian (`motion-line-fill`, `motion-node-pop`). */
export function motionIndex(index: number) {
  return { '--motion-i': index } as CSSProperties
}
