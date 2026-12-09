import { describe, expect, it } from 'vite-plus/test'

import { pickConfig, readConfig } from '../config'

describe('pickConfig', () => {
  it('returns the first non-blank value, trimmed', () => {
    expect(pickConfig(undefined, '  ', ' abc ', 'later')).toBe('abc')
  })

  it('is an empty string when nothing is set', () => {
    expect(pickConfig()).toBe('')
    expect(pickConfig(undefined, '')).toBe('')
  })
})

describe('readConfig', () => {
  it('reads Vite variables during development (no runtime config)', () => {
    const config = readConfig(undefined, { apiBaseUrl: '/api-from-build' })

    expect(config.apiBaseUrl).toBe('/api-from-build')
  })

  it('prefers the runtime config written by the container over build-time values', () => {
    const config = readConfig(
      { apiBaseUrl: 'https://api.example.com' },
      { apiBaseUrl: '/api-from-build' },
    )

    expect(config.apiBaseUrl).toBe('https://api.example.com')
  })

  it('falls back to the build-time value when the runtime value is blank (empty config.js)', () => {
    const config = readConfig({ apiBaseUrl: '' }, { apiBaseUrl: '/api-from-build' })

    expect(config.apiBaseUrl).toBe('/api-from-build')
    expect(config.organizationId).toBe('')
  })

  it('takes the user only from the details saved at sign-in', () => {
    expect(readConfig({}, {}, { userId: ' u1 ' }).userId).toBe('u1')
    expect(readConfig({}, {}).userId).toBe('')
  })

  it('takes the organization only from the details saved at sign-in', () => {
    expect(readConfig({}, {}, { organizationId: ' acme ' }).organizationId).toBe('acme')
    expect(readConfig({}, {}).organizationId).toBe('')
  })
})