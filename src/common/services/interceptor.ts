export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'common.unknownError'
}
export function isNotFoundError(error: unknown): boolean {
  return error instanceof Error && (error as Error & { status?: number }).status === 404
}
export function withRequestLogging<TArgs extends unknown[], TResult>(
  request: (...args: TArgs) => Promise<TResult>,
) {
  return async (...args: TArgs) => {
    try {
      return await request(...args)
    } catch (error) {
      console.error('[API]', getErrorMessage(error))
      throw error
    }
  }
}
