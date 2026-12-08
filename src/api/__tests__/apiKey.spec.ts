import { afterEach, describe, expect, it, vi } from 'vite-plus/test'

vi.mock('@/config', () => ({
  config: { apiBaseUrl: '', apiKey: 'secret-key', organizationId: 'acme', userId: 'user-1' },
}))

import { documentsApi, signingApi } from '@/api'

/** ofetch hands fetch a Headers instance; compare it as a plain object with lower-case names. */
const headersOf = (init?: RequestInit) => Object.fromEntries(new Headers(init?.headers))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('x-api-key', () => {
  it('is sent on every request when the app is configured with a key', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(
        new Response(JSON.stringify({ id: 'd1' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    await documentsApi.get('d1')
    await documentsApi.void('d1', 'No longer needed')

    expect(headersOf(fetchMock.mock.calls[0]?.[1])).toMatchObject({ 'x-api-key': 'secret-key' })
    expect(headersOf(fetchMock.mock.calls[1]?.[1])).toMatchObject({
      'x-api-key': 'secret-key',
      'content-type': 'application/json',
    })
  })

  it('is never sent by a signer, whose link token is the only credential', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ isValid: true })))
    vi.stubGlobal('fetch', fetchMock)

    await signingApi.verifySession('d1', 'token')
    await signingApi.prepare('d1', { sessionToken: 'token' } as never)
    await signingApi.signOnServer('d1', 'session-1')

    expect(fetchMock.mock.calls).toHaveLength(3)
    for (const call of fetchMock.mock.calls) {
      const headers = headersOf(call[1])
      expect(headers).not.toHaveProperty('x-api-key')
      expect(headers).not.toHaveProperty('x-org-id')
      expect(headers).not.toHaveProperty('x-user-id')
    }
  })

  it('scopes every request to the organization and the acting user', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ id: 'd1' })))
    vi.stubGlobal('fetch', fetchMock)

    await documentsApi.get('d1')

    expect(headersOf(fetchMock.mock.calls[0]?.[1])).toMatchObject({
      'x-org-id': 'acme',
      'x-user-id': 'user-1',
    })
  })
})