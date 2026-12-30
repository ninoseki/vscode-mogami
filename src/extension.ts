import * as vscode from 'vscode'

import { registerGitHubAuthCommands } from '@/auth/github'
import { CodeLensManager } from '@/codeLens/codeLensManager'
import { ExtID } from '@/constants'
import { HoverManager } from '@/hover/hoverManager'
import { PackageResultsStore } from '@/project/packageResultsStore'

import { OnClearCache } from './events/onCacheClear'
import { OnGitHubSessionChange } from './events/onGitHubSessionChange'

export async function activate(context: vscode.ExtensionContext) {
  const store = new PackageResultsStore()
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(ExtID)) {
        store.clear()
      }
    }),
  )

  const codeLensManager = new CodeLensManager(store)
  await codeLensManager.activate(context)

  const hoverLensManager = new HoverManager(store)
  hoverLensManager.activate(context)

  new OnClearCache(codeLensManager.codeLensProviders, hoverLensManager.hoverProviders, store)

  registerGitHubAuthCommands(context)
  context.subscriptions.push(new OnGitHubSessionChange(codeLensManager.codeLensProviders, store))
}

export function deactivate() {}
