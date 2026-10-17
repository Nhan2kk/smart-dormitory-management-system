import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

/**
 * Số "chạy" tới giá trị mới (dùng cho số tiền, chỉ số). Lần đầu chạy từ 0, các lần sau chạy từ giá
 * trị đang hiển thị. Người dùng bật giảm chuyển động thì hiện ngay giá trị cuối. Trình đọc màn hình
 * chỉ đọc giá trị cuối, không đọc các số trung gian.
 *
 * @param format định dạng hiển thị (ví dụ tiền: "1.250.000 ₫")
 * @param fractionDigits số chữ số thập phân giữ lại khi đang chạy (tiền: 0)
 */
export function AnimatedNumber({
  value,
  format,
  fractionDigits = 0,
  duration = 700,
}: {
  value: number
  format: (value: number) => string
  fractionDigits?: number
  duration?: number
}) {
  // Theo dõi cả khi người dùng đổi tùy chọn giảm chuyển động trong lúc trang đang mở.
  const reduced = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => true)
  const [display, setDisplay] = useState(0)
  const current = useRef(0)

  useEffect(() => {
    if (reduced) {
      current.current = value
      return
    }
    const begin = current.current
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / Math.max(1, duration))
      // easeOutCubic: nhanh lúc đầu, chậm dần khi tới giá trị cuối.
      const eased = 1 - Math.pow(1 - progress, 3)
      current.current = begin + (value - begin) * eased
      setDisplay(current.current)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, duration, reduced])

  const factor = 10 ** fractionDigits
  const shown = reduced ? value : Math.round(display * factor) / factor
  return (
    <span className="tabular-nums">
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true">{format(shown)}</span>
    </span>
  )
}

/** Đăng ký một lần theo vòng đời component, hủy khi unmount. */
// Giảm chuyển động theo hệ điều hành hoặc theo Cài đặt (tắt hiệu ứng / giảm chuyển động trên <html>).
function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  query.addEventListener('change', onChange)
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-animations', 'data-reduce-motion'],
  })
  return () => {
    query.removeEventListener('change', onChange)
    observer.disconnect()
  }
}

function getReducedMotion() {
  const root = document.documentElement.dataset
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    root.animations === 'false' ||
    root.reduceMotion === 'true'
  )
}
