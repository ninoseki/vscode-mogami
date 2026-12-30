import { HttpError, isHttpError } from '@/httpError'

export type GitHubAuthIssue = 'expired' | 'rateLimited'

const messages: Record<GitHubAuthIssue, string> = {
  expired: 'GitHub token rejected',
  rateLimited: 'GitHub API rate limit exceeded',
}

export class GitHubAuthError extends Error {
  constructor(readonly issue: GitHubAuthIssue) {
    super(messages[issue])
    this.name = 'GitHubAuthError'
  }
}

export function isGitHubAuthError(err: unknown): err is GitHubAuthError {
  return err instanceof GitHubAuthError
}

function isRateLimited(err: HttpError): boolean {
  const { status, headers } = err.response
  if (status === 429) {
    return true
  }
  return status === 403 && headers['x-ratelimit-remaining'] === '0'
}

export function toGitHubError(
  err: unknown,
  { authenticated }: { authenticated: boolean },
): unknown {
  if (!isHttpError(err)) {
    return err
  }
  if (err.response.status === 401 && authenticated) {
    return new GitHubAuthError('expired')
  }
  if (isRateLimited(err)) {
    return authenticated ? new Error(messages.rateLimited) : new GitHubAuthError('rateLimited')
  }
  return err
}
