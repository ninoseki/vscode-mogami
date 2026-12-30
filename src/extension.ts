import * as vscode from 'vscode'

import { registerGitHubAuthCommands } from '@/auth/github'
import { CodeLensManager } from '@/codeLens/codeLensManager'
import { HoverManager } from '@/hover/hoverManager'

import { OnClearCache } from './events/onCacheClear'
import { OnGitHubSessionChange } from './events/onGitHubSessionChange'

export async function activate(context: vscode.ExtensionContext) {
  const codeLensManager = new CodeLensManager()
  await codeLensManager.activate(context)

  const hoverLensManager = new HoverManager()
  hoverLensManager.activate(context)

  new OnClearCache(codeLensManager.codeLensProviders, hoverLensManager.hoverProviders)

  registerGitHubAuthCommands(context)
  context.subscriptions.push(new OnGitHubSessionChange(codeLensManager.codeLensProviders))
}

export function deactivate() {}
