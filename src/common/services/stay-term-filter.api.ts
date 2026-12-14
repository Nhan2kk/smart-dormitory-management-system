import type { StayTermFilterOptions } from '../types'
import { httpClient } from './axios'

/** Ô lọc kỳ lưu trú dùng chung cho các màn quản lý. Đọc dữ liệu dùng POST, không dùng GET. */
export const stayTermFilterApi = {
  options: () =>
    httpClient<StayTermFilterOptions>('/management/stay-term-filter/options', { method: 'POST' }),
}
