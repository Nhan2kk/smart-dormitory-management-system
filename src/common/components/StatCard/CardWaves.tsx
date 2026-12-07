import { useId } from 'react'

/**
 * Nền sóng ba lớp (sau / giữa / trước) ở phần dưới thẻ, gradient nhạt bên trái đậm dần về bên phải.
 * Màu lấy từ `--card-wave-light` / `--card-wave-strong` do thẻ cha đặt (pha theo tone của thẻ).
 * Thẻ cha cần `position: relative; isolation: isolate; overflow: hidden`.
 */
export function CardWaves({ className = '' }: { className?: string }) {
  const id = `card-wave-${useId().replace(/:/g, '')}`
  const stop = (color: string, opacity: number) => ({ stopColor: color, stopOpacity: opacity })
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 440 155"
      preserveAspectRatio="none"
      className={`card-waves pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[68%] w-full ${className}`}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" style={stop('var(--card-wave-light)', 0.25)} />
          <stop offset="100%" style={stop('var(--card-wave-strong)', 0.55)} />
        </linearGradient>
      </defs>
      {/* Lớp sóng phía sau */}
      <path
        d="M0 155 C100 70 180 150 260 105 S380 45 440 35 L440 155 Z"
        style={{ fill: 'var(--card-wave-light)' }}
        opacity="0.6"
      />
      {/* Lớp sóng ở giữa */}
      <path
        d="M0 155 C100 50 190 155 270 125 S370 35 440 38 L440 155 Z"
        fill={`url(#${id})`}
        style={{ stroke: 'var(--card-wave-strong)' }}
        strokeOpacity="0.2"
      />
      {/* Lớp sóng phía trước */}
      <path
        d="M100 155 C200 120 245 165 320 120 S400 78 440 80 L440 155 Z"
        fill={`url(#${id})`}
      />
    </svg>
  )
}
