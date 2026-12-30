import * as vscode from 'vscode'

import { ExtensionComponent } from '@/extensionComponent'
import { ProjectParser, ProjectService } from '@/project'
import { documentKey, PackageResultsStore } from '@/project/packageResultsStore'
import { DependencyType, PackageType, ProjectFormatType } from '@/schemas'
import { Selector } from '@/selector'

export class HoverProvider implements vscode.HoverProvider, ExtensionComponent {
  private _onDidChangeConfiguration: vscode.EventEmitter<void> = new vscode.EventEmitter<void>()

  public readonly onDidChangeCodeLenses: vscode.Event<void> = this._onDidChangeConfiguration.event

  private projectParser: ProjectParser | undefined
  private registration: vscode.Disposable | undefined
  private configListener: vscode.Disposable

  constructor(
    private context: vscode.ExtensionContext,
    private selector: Selector,
    private projectFormat: ProjectFormatType,
    private store: PackageResultsStore,
  ) {
    this.configListener = vscode.workspace.onDidChangeConfiguration(() => {
      this._onDidChangeConfiguration.fire()
    })
  }

  private async getProjectParser(): Promise<ProjectParser> {
    if (this.projectParser) {
      return this.projectParser
    }
    this.projectParser = new ProjectParser(this.context, this.projectFormat)
    return this.projectParser
  }

  public async provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
  ): Promise<vscode.Hover | undefined> {
    if (!this.selector.hasPattern(document)) {
      return
    }

    const parser = await this.getProjectParser()
    const service = parser.parse(document)
    const got = service.getDependencyByPosition(position)
    if (!got) {
      return
    }
    const { index, dependency, range } = got

    try {
      const pkg = await this.lookupPackage(document, service, dependency, index)
      const sections = [pkg.summary, `Latest version: ${pkg.version}`, pkg.url].filter(
        (i): i is Exclude<typeof i, undefined> => i !== undefined,
      )
      const message = sections.join('\n\n')
      return new vscode.Hover(message, range)
    } catch {
      return
    }
  }

  private async lookupPackage(
    document: vscode.TextDocument,
    service: ProjectService,
    dependency: DependencyType,
    index: number,
  ): Promise<PackageType> {
    const shared = this.store.peek(
      documentKey(this.projectFormat, document.uri.toString(true)),
      document.version,
    )
    if (shared === undefined) {
      return service.getPackage(dependency)
    }

    const result = (await shared)[index]
    if (result === undefined) {
      return service.getPackage(dependency)
    }
    if (result.isErr()) {
      throw result.error
    }
    return result.value
  }

  public activate(_context: vscode.ExtensionContext) {
    this.registration = vscode.languages.registerHoverProvider(this.selector.documentSelector, this)
  }

  public dispose() {
    this.registration?.dispose()
    this.registration = undefined
    this.configListener.dispose()
    this._onDidChangeConfiguration.dispose()
  }
}
