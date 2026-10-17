import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useAppStore } from '../../app/store'
import { getErrorMessage } from '../services/interceptor'
import type { PaginatedResponse } from '../types'

/**
 * Gọi API khi `key` (chuỗi mô tả tham số) đổi; không gọi khi `enabled` là false (tab đang ẩn).
 * Lỗi hiện qua toast; giữ dữ liệu cũ cho tới khi có kết quả mới.
 */
export function useRemoteResource<T>(key: string, enabled: boolean, fetch: () => Promise<T>) {
  const { notify } = useAppStore()
  const [data, setData] = useState<T | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  // Lần gọi đầu đã xong (thành công hoặc lỗi): trước đó màn hình hiện khung chờ toàn trang.
  const [settled, setSettled] = useState(false)
  const [version, setVersion] = useState(0)

  // `fetch` là hàm mới mỗi lần render; chỉ gọi lại khi key/enabled/version đổi.
  const fetcher = useRef(fetch)
  useLayoutEffect(() => {
    fetcher.current = fetch
  })

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      setIsLoading(true)
      fetcher
        .current()
        .then((result) => {
          if (!cancelled) setData(result)
        })
        .catch((error: unknown) => {
          if (!cancelled) notify(getErrorMessage(error), 'error')
        })
        .finally(() => {
          if (!cancelled) {
            setIsLoading(false)
            setSettled(true)
          }
        })
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [key, enabled, version, notify])

  const reload = useCallback(() => setVersion((value) => value + 1), [])
  return { data, isLoading, settled, reload }
}

/** Một trang dữ liệu phân trang trên server. */
export function usePagedResource<T>(
  key: string,
  enabled: boolean,
  fetchPage: () => Promise<PaginatedResponse<T>>,
) {
  const { data, isLoading, settled, reload } = useRemoteResource(key, enabled, fetchPage)
  return {
    settled,
    items: data?.content ?? [],
    totalElements: data?.totalElements ?? 0,
    isLoading,
    reload,
  }
}
