import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * Mỗi khối dashboard tải và báo lỗi riêng: một API lỗi không làm mất các khối còn lại.
 * Không dùng dữ liệu của khóa cũ (tài khoản/ngày cũ) để hiển thị cho khóa mới.
 */
export function useDashboardResource<T>(key: string, enabled: boolean, fetcher: () => Promise<T>) {
  const latest = useRef(fetcher)
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<{
    key: string
    data: T | null
    pending: boolean
    error: boolean
  }>({ key: '', data: null, pending: true, error: false })
  useLayoutEffect(() => {
    latest.current = fetcher
  })
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      setState({ key, data: null, pending: true, error: false })
      latest.current().then(
        (data) => {
          if (!cancelled) setState({ key, data, pending: false, error: false })
        },
        () => {
          if (!cancelled) setState({ key, data: null, pending: false, error: true })
        },
      )
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [key, enabled, version])
  const current = state.key === key ? state : { data: null, pending: true, error: false }
  return {
    data: enabled ? current.data : null,
    pending: enabled && current.pending,
    error: enabled && current.error,
    allowed: enabled,
    reload: () => setVersion((value) => value + 1),
  }
}
