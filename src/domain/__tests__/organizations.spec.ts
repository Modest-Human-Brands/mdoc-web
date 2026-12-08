import { describe, expect, it } from 'vite-plus/test'

import {
  forgetOrganization,
  fromProfile,
  listOrganizations,
  organizationKey,
  rememberOrganization,
} from '../organizations'

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  }
}

const KEY = 'test:organizations'
const ORG_A = '3d7ee3b0-289a-80d4-8f0e-c55b44df80a6'
const ORG_B = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const MEMBER = '11111111-1111-4111-8111-111111111111'
const access = (organizationId: string) => ({ organizationId, userId: MEMBER, apiKey: 'key' })
const profile = (slug: string) => ({
  organization: { id: 'x', slug },
  member: { id: MEMBER, userId: 'user-page', name: 'Ada' },
})

describe('organizations', () => {
  it('keys an entry by organization and member, ignoring dashes and case', () => {
    expect(organizationKey({ organizationId: ORG_A.toUpperCase(), userId: MEMBER })).toBe(
      organizationKey({ organizationId: ORG_A.split('-').join(''), userId: MEMBER }),
    )
  })

  it('builds an entry from the access details and the profile', () => {
    expect(fromProfile(access(ORG_A), profile('acme'))).toEqual({
      ...access(ORG_A),
      slug: 'acme',
      memberName: 'Ada',
      userPageId: 'user-page',
    })
  })

  it('adds new organizations and refreshes known ones in place', () => {
    const storage = memoryStorage()
    rememberOrganization(KEY, fromProfile(access(ORG_A), profile('acme')), storage)
    rememberOrganization(KEY, fromProfile(access(ORG_B), profile('other')), storage)
    rememberOrganization(KEY, fromProfile(access(ORG_A), profile('acme-renamed')), storage)
    expect(listOrganizations(KEY, storage).map((entry) => entry.slug)).toEqual([
      'acme-renamed',
      'other',
    ])
  })

  it('forgets one organization and keeps the rest', () => {
    const storage = memoryStorage()
    rememberOrganization(KEY, fromProfile(access(ORG_A), profile('acme')), storage)
    rememberOrganization(KEY, fromProfile(access(ORG_B), profile('other')), storage)
    expect(forgetOrganization(KEY, access(ORG_A), storage).map((entry) => entry.slug)).toEqual([
      'other',
    ])
  })

  it('ignores a corrupted or foreign list', () => {
    const storage = memoryStorage()
    storage.setItem(KEY, '{not json')
    expect(listOrganizations(KEY, storage)).toEqual([])
    storage.setItem(KEY, JSON.stringify([{ organizationId: 1 }, 'x']))
    expect(listOrganizations(KEY, storage)).toEqual([])
  })
})