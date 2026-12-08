import type { Access } from '@/domain/access'

import { ApiError, request } from './http'

/** Who the API says is calling: the answer of `GET /api/access`, the same in every service. */
export interface Profile {
  organization: { id: string; slug: string }
  /** The Organization Member; `userId` is the Notion User page it links to. */
  member: { id: string; userId: string | null; name: string | null; role: string | null }
  role: 'client' | 'team'
}

/**
 * Checks the entered details against the server before they are saved, sent with the typed key,
 * organization and member rather than the configured ones.
 */
export async function verifyAccess(access: Access, signal?: AbortSignal): Promise<Profile> {
  try {
    return await request<Profile>('/access', {
      headers: {
        'x-api-key': access.apiKey.trim(),
        'x-org-id': access.organizationId.trim(),
        'x-user-id': access.userId.trim(),
      },
      signal,
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new ApiError(401, 'The server rejected this API key. Check it and try again.')
    }
    throw error
  }
}