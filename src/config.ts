import { loadAccess } from '@/domain/access'

export interface RuntimeConfig {
  apiBaseUrl?: string
  siteUrl?: string
  userId?: string
  /** Typed on the Setup screen and kept in this browser; never set through the environment. */
  apiKey?: string
}

declare global {
  interface Window {
    __MDOC_CONFIG__?: RuntimeConfig
  }
}

export function pickConfig(...values: (string | undefined)[]): string {
  for (const value of values) {
    const trimmed = value?.trim()
    if (trimmed) return trimmed
  }
  return ''
}

export type BuildConfig = RuntimeConfig

function buildConfig(): BuildConfig {
  return {
    apiBaseUrl: import.meta.env.DEV ? undefined : import.meta.env.VITE_MDOC_WEB_API_URL,
    siteUrl: import.meta.env.VITE_MDOC_WEB_SITE_URL,
  }
}

export function readConfig(
  runtime: RuntimeConfig | undefined = typeof window === 'undefined'
    ? undefined
    : window.__MDOC_CONFIG__,
  build: BuildConfig = buildConfig(),
  saved: Pick<RuntimeConfig, 'userId' | 'apiKey'> & { organizationId?: string } = {},
) {
  return {
    apiBaseUrl: pickConfig(runtime?.apiBaseUrl, build.apiBaseUrl),
    siteUrl: pickConfig(runtime?.siteUrl, build.siteUrl),
    // Each person signs in to their own organization; there is no configured default.
    organizationId: pickConfig(saved.organizationId),
    userId: pickConfig(saved.userId),
    apiKey: pickConfig(saved.apiKey),
  }
}

function readSaved() {
  const access = loadAccess()
  return { organizationId: access.organizationId, userId: access.userId, apiKey: access.apiKey }
}

export const config = readConfig(undefined, undefined, readSaved())