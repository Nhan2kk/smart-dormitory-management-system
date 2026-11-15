import { useEffect, useState } from 'react'

/**
 * Thời điểm hiện tại, tự cập nhật mỗi `intervalMs` khi `enabled` — để các nhãn "… giây/phút trước" không
 * đứng yên. Tắt (`enabled = false`) thì không chạy đồng hồ, tránh render lại khi phần đó đang ẩn.
 */
export function useNow(intervalMs: number, enabled = true): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (!enabled) return
    const refresh = () => setNow(new Date())
    const first = window.setTimeout(refresh, 0)
    const timer = window.setInterval(refresh, intervalMs)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [enabled, intervalMs])
  return now
}
