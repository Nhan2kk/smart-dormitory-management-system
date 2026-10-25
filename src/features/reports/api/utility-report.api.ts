import { httpClient } from '../../../common/services/axios'
import type { UtilityReportData } from '../../../common/types'

/** Đọc dữ liệu: POST (bộ lọc nằm trong body). Không dùng GET. */
export const utilityReportApi = {
  /** Các kỳ hóa đơn điện nước của mọi phòng trong năm được chọn. */
  getReport: (year: number) =>
    httpClient<UtilityReportData>('/management/reports/utilities', {
      method: 'POST',
      body: JSON.stringify({ year }),
    }),
}
