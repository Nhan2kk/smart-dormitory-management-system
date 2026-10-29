/** Lỗi do `httpClient` ném ra; `code` / `actionPath` chỉ có khi BE trả kèm (ví dụ DORM_DEBT_UNSETTLED). */
export type ApiError = Error & {
  status?: number
  code?: string
  actionPath?: string
  retryAfterSeconds?: number
  requestId?: string
}

export type RequestOptions = RequestInit & {
  token?: string
  skipAuthRefresh?: boolean
  /** Đọc phản hồi thành công dưới dạng file (Blob) thay vì JSON/text, ví dụ khi tải file. */
  responseType?: 'blob'
}
