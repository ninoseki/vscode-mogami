import { err } from 'neverthrow'

import { createPackageSuggestions } from '@/codeLens/utils'
import { ReauthenticateGitHubCommand, SignInToGitHubCommand } from '@/constants'
import { HttpError } from '@/httpError'
import { satisfies, validateRange } from '@/versioning/utils'

import { GitHubAuthError, isGitHubAuthError, toGitHubError } from './githubAuthError'

const rateLimitHeaders = { 'x-ratelimit-remaining': '0' }

describe('toGitHubError', () => {
  it('maps 401 with a token to an expired auth error', () => {
    const got = toGitHubError(new HttpError(401, 'x'), { authenticated: true })
    expect(isGitHubAuthError(got) && got.issue).toBe('expired')
  })

  it('keeps 401 without a token as is', () => {
    const original = new HttpError(401, 'x')
    expect(toGitHubError(original, { authenticated: false })).toBe(original)
  })

  it.each([
    [403, rateLimitHeaders],
    [429, {}],
  ])('maps anonymous rate limiting (%i) to a rate-limited auth error', (status, headers) => {
    const got = toGitHubError(new HttpError(status, 'x', headers), { authenticated: false })
    expect(isGitHubAuthError(got) && got.issue).toBe('rateLimited')
  })

  it('maps authenticated rate limiting to a plain error', () => {
    const got = toGitHubError(new HttpError(403, 'x', rateLimitHeaders), { authenticated: true })
    expect(isGitHubAuthError(got)).toBe(false)
    expect((got as Error).message).toBe('GitHub API rate limit exceeded')
  })

  it('keeps 403 without rate limit headers as is', () => {
    const original = new HttpError(403, 'x', { 'x-ratelimit-remaining': '42' })
    expect(toGitHubError(original, { authenticated: false })).toBe(original)
  })

  it('keeps non-HTTP errors as is', () => {
    const original = new Error('boom')
    expect(toGitHubError(original, { authenticated: true })).toBe(original)
  })
})

describe('createPackageSuggestions with GitHub auth errors', () => {
  it.each([
    ['expired', ReauthenticateGitHubCommand],
    ['rateLimited', SignInToGitHubCommand],
  ] as const)('links %s to its command', (issue, command) => {
    const pkgResult = err(new GitHubAuthError(issue)) // eslint-disable-line neverthrow/must-use-result
    const [suggestion] = createPackageSuggestions({
      dependency: { name: 'actions/checkout', specifier: 'v4' },
      pkgResult,
      satisfies,
      validateRange,
    })
    expect(suggestion.command).toBe(command)
    expect(suggestion.title.startsWith('🔴')).toBe(true)
  })
})
