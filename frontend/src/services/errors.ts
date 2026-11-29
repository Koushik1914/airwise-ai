/** Typed error representing a non-OK HTTP response or network failure from the API. */
export class ApiError extends Error {
  readonly status: number
  readonly detail: string

  constructor(message: string, status = 0, detail = message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

/** Extract a safe, readable error message for UI presentation. */
export function toUserErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.detail || error.message || fallback
  if (error instanceof Error && error.message) return error.message
  return fallback
}
