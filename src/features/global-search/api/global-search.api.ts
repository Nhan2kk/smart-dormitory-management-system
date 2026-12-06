import { httpClient } from '../../../common/services/axios'

/** Các nhóm dữ liệu backend trả về cho ô tìm kiếm nhanh. */
export type GlobalSearchType =
  | 'students'
  | 'rooms'
  | 'receivables'
  | 'roomTransfers'
  | 'roomCheckouts'
  | 'maintenance'
  | 'iotDevices'

/** Một kết quả: dòng chính, dòng phụ đã ghép sẵn, trạng thái gốc và số tiền (nhóm thanh toán). */
export type GlobalSearchItem = {
  id: string
  title: string
  subtitle: string | null
  status: string | null
  amount: number | null
}

export type GlobalSearchGroup = {
  type: GlobalSearchType
  total: number
  items: GlobalSearchItem[]
}

export type GlobalSearchResponse = {
  keyword: string
  groups: GlobalSearchGroup[]
}

/** Gọi API tìm kiếm nhanh; backend chỉ trả các nhóm người dùng có quyền xem. */
export const globalSearchApi = {
  search: (keyword: string, signal?: AbortSignal, limit = 5) =>
    httpClient<GlobalSearchResponse>('/management/search/global', {
      method: 'POST',
      body: JSON.stringify({ keyword, limit }),
      signal,
    }),
}
