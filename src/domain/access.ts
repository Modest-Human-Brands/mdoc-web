export interface Access {
  organizationId: string
  userId: string
  apiKey: string
}

export const ACCESS_KEY = 'mdoc.access'

export function emptyAccess(): Access {
  return { organizationId: '', userId: '', apiKey: '' }
}

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function normalizeAccess(input: Partial<Access> | null | undefined): Access {
  return {
    organizationId: clean(input?.organizationId),
    userId: clean(input?.userId),
    apiKey: clean(input?.apiKey),
  }
}

export function loadAccess(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): Access {
  try {
    const raw = storage?.getItem(ACCESS_KEY)
    return raw ? normalizeAccess(JSON.parse(raw) as Partial<Access>) : emptyAccess()
  } catch {
    return emptyAccess()
  }
}

export function saveAccess(
  access: Access,
  storage: Pick<Storage, 'setItem'> | undefined = safeStorage(),
): void {
  try {
    storage?.setItem(ACCESS_KEY, JSON.stringify(normalizeAccess(access)))
  } catch {}
}

export function clearAccess(
  storage: Pick<Storage, 'removeItem'> | undefined = safeStorage(),
): void {
  try {
    storage?.removeItem(ACCESS_KEY)
  } catch {}
}

function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

export type AccessErrors = Partial<Record<keyof Access, string>>

/** A user id is a Notion page id: 32 hex characters, dashes optional. */
export function isNotionPageId(value: string): boolean {
  return /^[\da-f]{32}$/i.test(value.trim().replaceAll('-', ''))
}

export function accessErrors(access: Access): AccessErrors {
  const errors: AccessErrors = {}
  const org = access.organizationId.trim()
  if (!org) errors.organizationId = 'Enter your organization ID'
  else if (/\s/.test(org)) errors.organizationId = 'Use the organization slug, without spaces'
  if (access.userId.trim() === '') errors.userId = 'Enter your user ID'
  else if (!isNotionPageId(access.userId))
    errors.userId = 'Enter a valid user ID: 32 characters, dashes optional'
  if (access.apiKey.trim() === '') errors.apiKey = 'Enter your API key'
  return errors
}

export function isConnected(access: { userId?: string; apiKey?: string }): boolean {
  return Boolean(access.userId?.trim() && access.apiKey?.trim())
}

export const HOME_PATH = '/documents'

/** Only same-app paths are allowed as a return target after connecting; anything else lands on Documents. */
export function safeNext(value: unknown): string {
  return typeof value === 'string' && /^\/(?!\/)/.test(value) && !value.startsWith('/setup')
    ? value
    : HOME_PATH
}