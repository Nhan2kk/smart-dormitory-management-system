import { useCallback, useEffect, useState } from 'react'
import { useNotifyRefresh } from '../../../common/hooks/useNotifyRefresh'
import type { ApiError, DepartureCheck } from '../../../common/types'
import { myRequestsApi } from '../api/my-requests.api'

/**
 * Việc sinh viên còn phải xử lý trước khi gửi yêu cầu chuyển/trả phòng. Chỉ tải khi form đang mở (`active`);
 * có thông báo mới (bạn cùng phòng nhận bàn giao, đóng tiền...) thì tự kiểm tra lại.
 */
export function useDepartureCheck(active: boolean) {
  const [check, setCheck] = useState<DepartureCheck | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  /** Đã kiểm tra xong lần đầu (kể cả lỗi); trước đó form hiện khung chờ. */
  const [checked, setChecked] = useState(false)

  const reload = useCallback(async () => {
    setIsLoading(true)
    try {
      setCheck(await myRequestsApi.departureCheck())
    } catch {
      // Không kiểm tra được thì không chặn ở FE, server vẫn kiểm tra khi gửi.
      setCheck(null)
    } finally {
      setIsLoading(false)
      setChecked(true)
    }
  }, [])

  useEffect(() => {
    if (!active) return
    const timer = window.setTimeout(() => void reload(), 0)
    return () => {
      window.clearTimeout(timer)
      setCheck(null)
      setChecked(false)
    }
  }, [active, reload])

  useNotifyRefresh(['/student'], () => {
    if (active) void reload()
  })

  return {
    /** Việc còn phải xử lý; null khi đã đủ điều kiện hoặc không kiểm tra được. */
    blockers: check && !check.ready ? check : null,
    isChecking: active && !checked,
    isLoading,
    reload,
  }
}

/** Server từ chối vì chưa bàn giao trưởng phòng hoặc còn công nợ. */
export function isDepartureNotReady(error: unknown) {
  return (error as ApiError).code === 'DEPARTURE_NOT_READY'
}
