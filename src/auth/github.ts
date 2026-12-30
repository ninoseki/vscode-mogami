import * as vscode from 'vscode'

import {
  GitHubAuthProviderId,
  GitHubAuthScopes,
  ReauthenticateGitHubCommand,
  SignInToGitHubCommand,
} from '@/constants'
import { Logger } from '@/logger'

import { type GitHubAuthIssue, isGitHubAuthError } from './githubAuthError'

export async function getGitHubToken(): Promise<string | undefined> {
  try {
    const session = await vscode.authentication.getSession(GitHubAuthProviderId, GitHubAuthScopes, {
      silent: true,
    })
    if (!session) {
      Logger.debug('GitHub session: none (anonymous requests)')
      return undefined
    }
    Logger.debug(`GitHub session: signed in as ${session.account.label}`)
    return session.accessToken
  } catch (err) {
    // e.g. the GitHub authentication provider is not available (some remote setups)
    Logger.debug(`Failed to get a GitHub session: ${err}`)
    return undefined
  }
}

async function signIn(options: vscode.AuthenticationGetSessionOptions): Promise<void> {
  try {
    const session = await vscode.authentication.getSession(
      GitHubAuthProviderId,
      GitHubAuthScopes,
      options,
    )
    if (session) {
      vscode.window.showInformationMessage(`Signed in to GitHub as ${session.account.label}.`)
    }
  } catch (err) {
    // the user cancelled the sign-in flow, or the provider is not available
    Logger.warn(`GitHub sign-in did not complete: ${err}`)
  }
}

const signInToGitHub = () => signIn({ createIfNone: true })

const reauthenticateGitHub = () =>
  signIn({
    forceNewSession: { detail: 'GitHub rejected the current token. Sign in again to refresh it.' },
  })

const notifications: Record<GitHubAuthIssue, { message: string; action: string; command: string }> =
  {
    expired: {
      message: 'Mogami: GitHub rejected the token (expired or revoked).',
      action: 'Re-authenticate',
      command: ReauthenticateGitHubCommand,
    },
    rateLimited: {
      message:
        'Mogami: GitHub API rate limit exceeded. Signing in to GitHub raises the limit to 5,000 requests per hour.',
      action: 'Sign in to GitHub',
      command: SignInToGitHubCommand,
    },
  }

const notifiedIssues = new Set<GitHubAuthIssue>()

export function notifyGitHubAuthIssues(errors: unknown[]): void {
  const issue = errors
    .filter(isGitHubAuthError)
    .map((err) => err.issue)
    .find((i) => !notifiedIssues.has(i))
  if (issue === undefined) {
    return
  }
  notifiedIssues.add(issue)

  const { message, action, command } = notifications[issue]
  vscode.window.showWarningMessage(message, action).then((choice) => {
    if (choice === action) {
      vscode.commands.executeCommand(command)
    }
  })
}

export function resetGitHubAuthNotifications(): void {
  notifiedIssues.clear()
}

export function registerGitHubAuthCommands(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand(SignInToGitHubCommand, signInToGitHub),
    vscode.commands.registerCommand(ReauthenticateGitHubCommand, reauthenticateGitHub),
  )
}
