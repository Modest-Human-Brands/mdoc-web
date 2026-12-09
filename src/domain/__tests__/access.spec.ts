import { describe, expect, it } from 'vite-plus/test'

import { readConfig } from '@/config'

import {
  ACCESS_KEY,
  accessErrors,
  clearAccess,
  isConnected,
  loadAccess,
  safeNext,
  saveAccess,
} from '../access'

function memory(initial: Record<string, string> = {}) {
  const data = { ...initial }
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => void (data[key] = value),
    removeItem: (key: string) => {
      delete data[key]
    },
  }
}

describe('access storage', () => {
  it('round-trips trimmed details', () => {
    const store = memory()
    saveAccess({ organizationId: ' acme ', userId: 'u1', apiKey: ' k ' }, store)

    expect(loadAccess(store)).toEqual({ organizationId: 'acme', userId: 'u1', apiKey: 'k' })
    clearAccess(store)
    expect(store.data[ACCESS_KEY]).toBeUndefined()
  })

  it('is empty for missing or corrupt data', () => {
    expect(loadAccess(memory()).apiKey).toBe('')
    expect(loadAccess(memory({ [ACCESS_KEY]: '{oops' })).userId).toBe('')
  })
})

describe('accessErrors', () => {
  it('requires the organization, user id and API key', () => {
    const errors = accessErrors({ organizationId: '', userId: ' ', apiKey: '' })

    expect(Object.keys(errors).sort()).toEqual(['apiKey', 'organizationId', 'userId'])
  })

  it('takes the member id as a Notion page id: 32 characters, dashes optional', () => {
    const base = { organizationId: '307ee3b0-289a-8116-afb0-f6a1795a27a0', apiKey: 'k' }
    expect(accessErrors({ ...base, userId: 'u1' }).userId).toMatch(/valid member ID/)
    expect(
      accessErrors({ ...base, userId: '3f2ee3b0-289a-80a1-b2c3-d4e5f6a7b8c9' }).userId,
    ).toBeUndefined()
  })

  it('takes the organization as a Notion page id, not a slug', () => {
    const base = { userId: '3f2ee3b0-289a-80a1-b2c3-d4e5f6a7b8c9', apiKey: 'k' }
    expect(accessErrors({ ...base, organizationId: 'modest-human-brands' }).organizationId).toMatch(
      /valid organization ID/,
    )
    expect(
      accessErrors({ ...base, organizationId: '307ee3b0289a8116afb0f6a1795a27a0' }).organizationId,
    ).toBeUndefined()
  })
})

describe('isConnected and safeNext', () => {
  it('needs both a user id and a key', () => {
    expect(isConnected({ userId: 'u', apiKey: 'k' })).toBe(true)
    expect(isConnected({ userId: 'u', apiKey: '' })).toBe(false)
  })

  it('only returns to same-app paths', () => {
    expect(safeNext('/documents?x=1')).toBe('/documents?x=1')
    expect(safeNext('//evil.example')).toBe('/documents')
    expect(safeNext('https://evil.example')).toBe('/documents')
    expect(safeNext('/setup')).toBe('/documents')
    expect(safeNext(undefined)).toBe('/documents')
  })
})

describe('config precedence', () => {
  it('prefers the user saved in this browser over runtime and build values', () => {
    const config = readConfig(
      { userId: 'runtime' },
      { userId: 'build' },
      { userId: 'saved', apiKey: 'typed-key', organizationId: '' },
    )

    expect(config.userId).toBe('saved')
    expect(config.apiKey).toBe('typed-key')
  })

  it('takes the API key only from the details typed on Setup', () => {
    const config = readConfig(
      { apiKey: 'runtime-key' },
      { apiKey: 'build-key' },
      { userId: 'saved', apiKey: '', organizationId: '' },
    )

    expect(config.apiKey).toBe('')
  })
})