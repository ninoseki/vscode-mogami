import * as vscode from 'vscode'

import { CodeLensManager } from '@/codeLens/codeLensManager'
import { ExtID } from '@/constants'
import { HoverManager } from '@/hover/hoverManager'
import { PackageResultsStore } from '@/project/packageResultsStore'

import { OnClearCache } from './events/onCacheClear'
import { registerDeleteTokenCommand, registerSetTokenCommand } from './secrets'

export async function activate(context: vscode.ExtensionContext) {
  const store = new PackageResultsStore()
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(ExtID)) {
        store.clear()
      }
    }),
    context.secrets.onDidChange(() => store.clear()),
  )

  const codeLensManager = new CodeLensManager(store)
  await codeLensManager.activate(context)

  const hoverLensManager = new HoverManager(store)
  hoverLensManager.activate(context)

  new OnClearCache(codeLensManager.codeLensProviders, hoverLensManager.hoverProviders, store)

  registerSetTokenCommand(context)
  registerDeleteTokenCommand(context)
}

export function deactivate() {}
