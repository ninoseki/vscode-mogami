import { TTLCache } from '@isaacs/ttlcache'
import type { Result } from 'neverthrow'

import { isHttpError } from '@/httpError'
import { DEFAULT_TTL } from '@/package/cache'
import type { PackageType } from '@/schemas'

export type PackageResults = Result<PackageType, unknown>[]

type Entry = { version: number; results: Promise<PackageResults> }

const MAX_DOCUMENTS = 64

export function isTransientError(err: unknown): boolean {
  if (isHttpError(err)) {
    const { status } = err.response
    return status >= 500 || status === 408 || status === 429
  }
  if (err instanceof TypeError) return true // fetch() network failure
  return err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')
}

export function documentKey(format: string, uri: string): string {
  return `${format}:${uri}`
}

export class PackageResultsStore {
  private entries = new TTLCache<string, Entry>({ max: MAX_DOCUMENTS, ttl: DEFAULT_TTL })

  peek(key: string, version: number): Promise<PackageResults> | undefined {
    const entry = this.entries.get(key)
    return entry !== undefined && entry.version === version ? entry.results : undefined
  }

  getOrLoad(
    key: string,
    version: number,
    load: () => Promise<PackageResults>,
  ): Promise<PackageResults> {
    const existing = this.peek(key, version)
    if (existing !== undefined) return existing

    const entry: Entry = { version, results: load() }
    this.entries.set(key, entry)
    entry.results.then(
      (results) => {
        if (results.some((r) => r.isErr() && isTransientError(r.error))) this.evict(key, entry)
      },
      () => this.evict(key, entry),
    )
    return entry.results
  }

  clear(): void {
    this.entries.clear()
  }

  private evict(key: string, entry: Entry): void {
    if (this.entries.get(key) === entry) this.entries.delete(key)
  }
}
