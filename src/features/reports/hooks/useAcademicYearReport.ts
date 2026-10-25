import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'

type AcademicYearData = { academicYear: string; academicYears: string[] }

/**
 * Tải dữ liệu một màn thống kê theo năm học. Chuỗi rỗng là năm học hiện tại; sau lần tải đầu,
 * `academicYear` của kết quả cho biết năm học server đã chọn. Bỏ qua kết quả của request cũ.
 */
export function useAcademicYearReport<T extends AcademicYearData>(
  load: (academicYear: string) => Promise<T>,
  academicYear: string,
  empty: T,
  errorMessageKey: string,
) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [data, setData] = useState<T>(empty)
  const [loading, setLoading] = useState(true)
  const requestId = useRef(0)
  const emptyRef = useRef(empty)

  const reload = useCallback(async () => {
    const current = ++requestId.current
    setLoading(true)
    try {
      const report = await load(academicYear)
      if (current === requestId.current) setData(report)
    } catch {
      if (current === requestId.current) {
        setData((previous) => ({ ...emptyRef.current, academicYears: previous.academicYears }))
        notify(t(errorMessageKey), 'error')
      }
    } finally {
      if (current === requestId.current) setLoading(false)
    }
  }, [academicYear, errorMessageKey, load, notify, t])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void reload()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [reload])

  return { data, loading, reload }
}
