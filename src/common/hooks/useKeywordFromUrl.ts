import { useState } from 'react'
import { useSearchParams } from 'react-router'

/**
 * Nhận từ khóa từ tham số `?q=` trên URL (vd. bấm "Xem tất cả" ở ô tìm kiếm nhanh) và đổ vào ô tìm
 * của trang. Chạy lại mỗi khi `q` đổi, kể cả khi đang đứng sẵn ở trang đó.
 */
export function useKeywordFromUrl(apply: (keyword: string) => void) {
  const [searchParams] = useSearchParams()
  const keyword = searchParams.get('q')
  const [applied, setApplied] = useState<string | null>(null)
  // Cập nhật trong lúc render (không dùng effect) để trang tải dữ liệu đúng từ khóa ngay lần đầu.
  if (keyword !== null && keyword !== applied) {
    setApplied(keyword)
    apply(keyword)
  }
}
