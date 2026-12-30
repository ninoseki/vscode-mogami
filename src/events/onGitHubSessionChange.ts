import * as vscode from 'vscode'

import { resetGitHubAuthNotifications } from '@/auth/github'
import { CodeLensProvider } from '@/codeLens/codeLensProvider'
import { GitHubAuthProviderId } from '@/constants'

export class OnGitHubSessionChange {
  disposable: vscode.Disposable

  constructor(private codeLensProviders: CodeLensProvider[]) {
    this.disposable = vscode.authentication.onDidChangeSessions(this.execute, this)
  }

  execute(e: vscode.AuthenticationSessionsChangeEvent): void {
    if (e.provider.id !== GitHubAuthProviderId) {
      return
    }

    resetGitHubAuthNotifications()

    this.codeLensProviders.forEach((provider) => {
      if (provider.isActive()) {
        provider.reloadCodeLenses()
      }
    })
  }

  dispose() {
    this.disposable.dispose()
  }
}
