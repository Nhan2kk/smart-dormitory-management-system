import { httpClient } from '../../../common/services/axios'
import type {
  DebtReportData,
  OccupancyReportData,
  RevenueReportData,
  RoomReportData,
} from '../../../common/types'

/** Đọc dữ liệu: POST (bộ lọc nằm trong body). Không dùng GET. */
const post = <T>(path: string, academicYear: string) =>
  httpClient<T>(`/management/reports/${path}`, {
    method: 'POST',
    body: JSON.stringify({ academicYear: academicYear || null }),
  })

/** Thống kê theo năm học (dạng 2025-2026; chuỗi rỗng là năm học hiện tại). */
export const reportApi = {
  rooms: (academicYear: string) => post<RoomReportData>('rooms', academicYear),
  occupancy: (academicYear: string) => post<OccupancyReportData>('occupancy', academicYear),
  revenue: (academicYear: string) => post<RevenueReportData>('revenue', academicYear),
  debts: (academicYear: string) => post<DebtReportData>('debts', academicYear),
}
