import * as vscode from 'vscode'

import { resetGitHubAuthNotifications } from '@/auth/github'
import { CodeLensProvider } from '@/codeLens/codeLensProvider'
import { GitHubAuthProviderId } from '@/constants'
import { PackageResultsStore } from '@/project/packageResultsStore'

export class OnGitHubSessionChange {
  disposable: vscode.Disposable

  constructor(
    private codeLensProviders: CodeLensProvider[],
    private store: PackageResultsStore,
  ) {
    this.disposable = vscode.authentication.onDidChangeSessions(this.execute, this)
  }

  execute(e: vscode.AuthenticationSessionsChangeEvent): void {
    if (e.provider.id !== GitHubAuthProviderId) {
      return
    }

    resetGitHubAuthNotifications()
    // stored results may hold auth errors (token rejected / rate limited)
    this.store.clear()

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
