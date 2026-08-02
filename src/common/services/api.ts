import { DEFAULT_API_DELAY } from '../constants'
export class ApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiError'
  }
}
export async function simulateRequest<T>(callback: () => T, delay = DEFAULT_API_DELAY): Promise<T> {
  await new Promise((resolve) => window.setTimeout(resolve, delay))
  return callback()
}
