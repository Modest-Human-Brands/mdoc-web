/**
 * The organizations this browser has connected to, so the top bar can switch between them.
 * The same file lives in every M* web app; only the storage key passed in differs.
 */
export interface SavedOrganization {
  /** Notion page ID of the organization, sent as `x-org-id`. */
  organizationId: string
  /** Notion page ID of the member, sent as `x-user-id`. */
  userId: string
  apiKey: string
  /** The organization's slug from `/api/access`, shown in the switcher. */
  slug: string
  /** The member's name from `/api/access`. */
  memberName: string
  /** The member's linked Notion User page, for apps that keep it. */
  userPageId?: string
}

/** The part of `GET /api/access` the switcher needs. */
export interface AccessProfile {
  organization: { id: string; slug: string }
  member: { id: string; userId?: string | null; name: string | null }
}

const compact = (value: string) => value.trim().replaceAll('-', '').toLowerCase()

/** One entry per organization and member: the same member ID in two organizations is two entries. */
export function organizationKey(entry: { organizationId: string; userId: string }): string {
  return `${compact(entry.organizationId)}:${compact(entry.userId)}`
}

export function fromProfile(
  access: { organizationId: string; userId: string; apiKey: string },
  profile: AccessProfile,
): SavedOrganization {
  return {
    organizationId: access.organizationId.trim(),
    userId: access.userId.trim(),
    apiKey: access.apiKey.trim(),
    slug: profile.organization.slug,
    memberName: profile.member.name ?? '',
    ...(profile.member.userId ? { userPageId: profile.member.userId } : {}),
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

const isEntry = (value: unknown): value is SavedOrganization => {
  const entry = value as Partial<SavedOrganization> | null
  return (
    typeof entry?.organizationId === 'string' &&
    typeof entry.userId === 'string' &&
    typeof entry.apiKey === 'string' &&
    typeof entry.slug === 'string' &&
    typeof entry.memberName === 'string'
  )
}

export function listOrganizations(
  key: string,
  storage: Pick<Storage, 'getItem'> | undefined = safeStorage(),
): SavedOrganization[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(key) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isEntry) : []
  } catch {
    return []
  }
}

function write(key: string, list: SavedOrganization[], storage: Storage | undefined) {
  try {
    storage?.setItem(key, JSON.stringify(list))
  } catch {
    // Storage blocked (private window): the list lasts for this page only.
  }
}

/** Adds the organization, or refreshes it in place if this browser already has it. */
export function rememberOrganization(
  key: string,
  entry: SavedOrganization,
  storage: Storage | undefined = safeStorage(),
): SavedOrganization[] {
  const list = listOrganizations(key, storage)
  const at = list.findIndex((saved) => organizationKey(saved) === organizationKey(entry))
  if (at === -1) list.push(entry)
  else list[at] = entry
  write(key, list, storage)
  return list
}

export function forgetOrganization(
  key: string,
  entry: { organizationId: string; userId: string },
  storage: Storage | undefined = safeStorage(),
): SavedOrganization[] {
  const list = listOrganizations(key, storage).filter(
    (saved) => organizationKey(saved) !== organizationKey(entry),
  )
  write(key, list, storage)
  return list
}