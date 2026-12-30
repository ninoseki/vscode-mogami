import * as vscode from 'vscode'

import { CodeLensProvider } from '@/codeLens/codeLensProvider'
import { OnClearCacheCommand } from '@/constants'
import { HoverProvider } from '@/hover/hoverProvider'
import { clearCache } from '@/package/cache'
import { PackageResultsStore } from '@/project/packageResultsStore'

export class OnClearCache {
  disposable: vscode.Disposable

  codeLensProviders: CodeLensProvider[]
  hoverProviders: HoverProvider[]

  constructor(
    codeLensProviders: CodeLensProvider[],
    hoverProviders: HoverProvider[],
    private store: PackageResultsStore,
  ) {
    this.codeLensProviders = codeLensProviders
    this.hoverProviders = hoverProviders

    this.disposable = vscode.commands.registerCommand(OnClearCacheCommand, this.execute, this)
  }

  execute(): void {
    clearCache()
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
