export class HttpError extends Error {
  readonly response: { status: number; headers: Record<string, string> }

  constructor(status: number, message: string, headers: Record<string, string> = {}) {
    super(message)
    this.name = 'HttpError'
    this.response = { status, headers }
  }
}

export function isHttpError(err: unknown): err is HttpError {
  return err instanceof HttpError
}
