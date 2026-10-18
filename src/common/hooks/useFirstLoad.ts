import { useState } from 'react'

/**
 * Lần tải đầu đã xong chưa: true sau khi `loading` đã bật rồi tắt (hoặc bắt đầu bằng true rồi tắt).
 * Trước đó màn hình hiện khung chờ toàn trang; các lần tải lại sau chỉ hiện trạng thái tải cục bộ.
 */
export function useFirstLoad(loading: boolean) {
  const [started, setStarted] = useState(loading)
  const [done, setDone] = useState(false)
  if (loading && !started) setStarted(true)
  if (started && !loading && !done) setDone(true)
  return done
}
