import { appConfig } from '../../config'
import type { RequestOptions } from '../types'
export async function httpClient<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')

  if (options.token) headers.set('Authorization', `Bearer ${options.token}`)

  const response = await fetch(`${appConfig.apiUrl}${path}`, { ...options, headers })

  if (!response.ok) throw new Error(`Yêu cầu thất bại (${response.status})`)
  return response.json() as Promise<T>
}
