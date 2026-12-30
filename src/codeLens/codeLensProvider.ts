import { ResultAsync } from 'neverthrow'
import * as vscode from 'vscode'

import { ExtensionComponent } from '@/extensionComponent'
import { Logger } from '@/logger'
import { ProjectParser } from '@/project'
import { documentKey, PackageResultsStore } from '@/project/packageResultsStore'
import { ProjectFormatType } from '@/schemas'
import { Selector } from '@/selector'

import { createCodeLenses } from './codeLensFactory'
import { CodeLensState } from './codeLensState'

export class CodeLensProvider implements vscode.CodeLensProvider, ExtensionComponent {
  private _onDidChangeCodeLenses: vscode.EventEmitter<void> = new vscode.EventEmitter<void>()

  public readonly onDidChangeCodeLenses: vscode.Event<void> = this._onDidChangeCodeLenses.event

  private projectParser: ProjectParser | undefined
  private registration: vscode.Disposable | undefined
  private configListener: vscode.Disposable

  constructor(
    private context: vscode.ExtensionContext,
    private selector: Selector,
    private projectFormat: ProjectFormatType,
    private concurrency: number,
    private state: CodeLensState,
    private store: PackageResultsStore,
    public name?: string,
  ) {
    this.configListener = vscode.workspace.onDidChangeConfiguration(() => {
      this._onDidChangeCodeLenses.fire()
    })
  }

  reloadCodeLenses() {
    // notify vscode to refresh code lenses
    this._onDidChangeCodeLenses.fire()
  }

  private getProjectParser(): ProjectParser {
    if (this.projectParser) {
      return this.projectParser
    }
    this.projectParser = new ProjectParser(this.context, this.projectFormat)
    return this.projectParser
  }

  public async provideCodeLenses(document: vscode.TextDocument) {
    if (!this.selector.hasPattern(document)) {
      return []
    }

    // Start (or join) the document's lookup before any await, so hovers arriving while the state
    // updates below are in progress share it instead of downloading packages themselves.
    const lookup = this.state.show.value ? this.lookup(document) : undefined

    await this.state.setProviderActive(this.name)

    if (lookup === undefined) {
      return []
    }

    await this.state.setProviderBusy()

    try {
      return await lookup.match(
        ({ service, results }) => createCodeLenses(document, service, results),
        (err) => {
          Logger.error(`Failed to provide code lenses for ${document.fileName}: ${err}`)
          return []
        },
      )
    } finally {
      await this.state.clearProviderBusy()
    }
  }

  private lookup(document: vscode.TextDocument) {
    return ResultAsync.fromPromise(this.loadResults(document), (e: unknown) => e)
  }

  private async loadResults(document: vscode.TextDocument) {
    const service = this.getProjectParser().parse(document)
    const results = await this.store.getOrLoad(
      documentKey(this.projectFormat, document.uri.toString(true)),
      document.version,
      () => service.getAllPackageResults({ concurrency: this.concurrency }),
    )
    return { service, results }
  }

  public isActive(): boolean {
    return this.state.providerActive.value === this.name
  }

  public activate(_context: vscode.ExtensionContext) {
    this.registration = vscode.languages.registerCodeLensProvider(
      this.selector.documentSelector,
      this,
    )
  }

  public dispose() {
    this.registration?.dispose()
    this.registration = undefined
    this.configListener.dispose()
    this._onDidChangeCodeLenses.dispose()
  }
}
