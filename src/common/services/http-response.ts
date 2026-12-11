import type { ApiError } from '../types/http.type'

export function retryAfterSeconds(value: string | null, now = Date.now()): number | undefined {
  if (value == null || !value.trim()) return undefined
  const seconds = /^\d+$/.test(value.trim())
    ? Number(value)
    : Math.ceil((Date.parse(value) - now) / 1000)
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined
}

export function invalidRefreshCredentials(error: unknown) {
  const status = (error as ApiError | null)?.status
  return status === 401 || status === 403
}

export async function parseHttpResponse<T>(
  response: Response,
  options: { responseType?: 'blob'; translateAuthErrors?: boolean } = {},
): Promise<T> {
  if (response.ok && options.responseType === 'blob') return (await response.blob()) as T
  if (response.ok && response.status === 204) return undefined as T
  const body = response.headers.get('content-type')?.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '')
  if (response.ok) return body as T
  // 403 nghiệp vụ (có mã lỗi, vd. COHORT_NOT_ELIGIBLE) giữ nguyên lời nhắn của server;
  // chỉ 403 của tầng phân quyền (không mã) mới đổi thành "Không có quyền truy cập".
  const businessCode = body && typeof body === 'object' && typeof body.code === 'string'
  const message =
    options.translateAuthErrors && response.status === 403 && !businessCode
      ? 'common.requestForbidden'
      : options.translateAuthErrors && response.status === 401
        ? 'common.sessionExpired'
        : body && typeof body === 'object' && typeof body.message === 'string'
          ? body.message
          : `Yêu cầu thất bại (${response.status})`
  const error = new Error(message) as ApiError
  error.status = response.status
  error.retryAfterSeconds = retryAfterSeconds(response.headers.get('Retry-After'))
  error.requestId = response.headers.get('X-Request-ID') ?? undefined
  if (body && typeof body === 'object') {
    if (typeof body.code === 'string') error.code = body.code
    if (typeof body.actionPath === 'string') error.actionPath = body.actionPath
  }
  throw error
}
