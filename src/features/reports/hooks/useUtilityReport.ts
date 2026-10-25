import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type { UtilityReportData } from '../../../common/types'
import { utilityReportApi } from '../api/utility-report.api'

/** Tải thống kê điện nước theo năm; bỏ qua kết quả của request cũ khi đổi năm liên tục. */
export function useUtilityReport(year: number) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [data, setData] = useState<UtilityReportData>({ year, availableYears: [], rows: [] })
  const [loading, setLoading] = useState(true)
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const current = ++requestId.current
    setLoading(true)
    try {
      const report = await utilityReportApi.getReport(year)
      if (current === requestId.current) setData(report)
    } catch {
      if (current === requestId.current) {
        setData((previous) => ({ ...previous, year, rows: [] }))
        notify(t('utilityReport.messages.loadFailed'), 'error')
      }
    } finally {
      if (current === requestId.current) setLoading(false)
    }
  }, [year, notify, t])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  return { data, loading, reload: load }
}
