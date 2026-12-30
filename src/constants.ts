import { ProjectFormatType } from '@/schemas'

import { Selector } from './selector'

export const projectFormatToSelector = new Map<ProjectFormatType, Selector>([
  [
    'docker-compose',
    new Selector([
      { pattern: '**/compose.{yml,yaml}', scheme: 'file' },
      { pattern: '**/compose.*.{yml,yaml}', scheme: 'file' },
      { pattern: '**/docker-compose.{yml,yaml}', scheme: 'file' },
      { pattern: '**/docker-compose.*.{yml,yaml}', scheme: 'file' },
    ]),
  ],
  [
    'dockerfile',
    new Selector([
      { pattern: '**/Dockerfile', scheme: 'file' },
      { pattern: '**/Dockerfile.*', scheme: 'file' },
      { pattern: '**/*.Dockerfile', scheme: 'file' },
      { pattern: '**/Containerfile', scheme: 'file' },
    ]),
  ],
  [
    'github-actions-workflow',
    new Selector([{ pattern: '**/.github/workflows/*.{yml,yaml}', scheme: 'file' }]),
  ],
  [
    'pre-commit-config',
    new Selector({ pattern: '**/.pre-commit-config.{yml,yaml}', scheme: 'file' }),
  ],
  ['gemspec', new Selector({ pattern: '**/*.gemspec', scheme: 'file' })],
  ['gemfile', new Selector({ pattern: '**/Gemfile', scheme: 'file' })],
  [
    'pip-requirements',
    new Selector([
      {
        pattern:
          '**/{requirements.txt,requirements-*.txt,*-requirements.txt,*.requirements.txt,constraints.txt}',
        scheme: 'file',
      },
    ]),
  ],
  ['pyproject', new Selector({ pattern: '**/pyproject.toml', scheme: 'file' })],
  ['pep723', new Selector({ language: 'python', scheme: 'file' }, /^#\s*\/\/\/\s*script\s*$/m)],
  ['shards', new Selector({ pattern: '**/shard.yml', scheme: 'file' })],
  ['npm', new Selector({ pattern: '**/package.json', scheme: 'file' })],
])

export const ExtID = 'vscode-mogami'
export const EnableCodeLensKey = 'enableCodeLens'
export const ConcurrencyKey = 'concurrency'
export const usePrivateSourceKey = 'usePrivateSource'
export const showPrerelease = 'showPrerelease'
export const DisableHoverKey = 'disableHover'
export const DisableCodeLensKey = 'disableCodeLens'

export const GitHubAuthProviderId = 'github'
// An empty list would match any stored GitHub session (whatever extension created it),
// so ask for one explicit, read-only scope to get a session of Mogami's own.
export const GitHubAuthScopes: readonly string[] = ['read:user']

export const SignInToGitHubKey = 'signInToGitHub'
export const SignInToGitHubCommand = `${ExtID}.${SignInToGitHubKey}`

export const ReauthenticateGitHubKey = 'reauthenticateGitHub'
export const ReauthenticateGitHubCommand = `${ExtID}.${ReauthenticateGitHubKey}`

export const OnClearCacheKey = 'clearCache'
export const OnClearCacheCommand = `${ExtID}.${OnClearCacheKey}`

export const OnUpdateDependencyClickKey = 'suggestions.updateDependencyClick'
export const OnUpdateDependencyClickCommand = `${ExtID}.${OnUpdateDependencyClickKey}`

export const OnBumpDependencyClickKey = 'suggestions.bumpDependencyClick'
export const OnBumpDependencyClickCommand = `${ExtID}.${OnBumpDependencyClickKey}`

export const OnHideClickKey = `icons.hide`
export const OnHideClickCommand = `${ExtID}.${OnHideClickKey}`

export const OnShowClickKey = `icons.show`
export const OnShowClickCommand = `${ExtID}.${OnShowClickKey}`

export const OnShowingProgressKey = `icons.showingProgress`
export const OnShowingProgressCommand = `${ExtID}.${OnShowingProgressKey}`

export const ProviderActiveStateKey = `${ExtID}.providerActive`
export const ProviderBusyStateKey = `${ExtID}.providerBusy`
export const ShowStateKey = `${ExtID}.show`
