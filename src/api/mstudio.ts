/**
 * MStudio is a desktop app that reaches the USB signing token. It listens only on this computer,
 * so these requests carry no API key and never go through the MDoc server.
 */
import { FetchError, type FetchOptions } from 'ofetch'
import { http } from './http'

export const MSTUDIO_URL = 'http://127.0.0.1:8720/api'

const QUICK_TIMEOUT = 8000

export interface TokenCertificate {
  index: number
  subject: string
  issuer: string
  certificateDerHex: string
  certificateChainDerHex: string[]
}

export class MStudioError extends Error {
  /** False when nothing answered: the app is closed, or it does not allow this website. */
  readonly reachable: boolean

  constructor(message: string, reachable = true) {
    super(message)
    this.name = 'MStudioError'
    this.reachable = reachable
  }
}

/** Derived from the app's client; no retries, because a signature must never be asked for twice. */
const mstudio = http.create({ baseURL: MSTUDIO_URL, timeout: 0, retry: 0 })

async function call<T>(path: string, options: FetchOptions<'json'> = {}): Promise<T> {
  let data: unknown
  try {
    data = await mstudio(path, options)
  } catch (error) {
    // No answer at all (closed app, blocked origin, timeout): MStudio is not reachable.
    if (!(error instanceof FetchError) || !error.response) {
      throw new MStudioError('Couldn’t reach MStudio on this computer.', false)
    }
    const message = typeof error.data === 'string' ? error.data.trim() : ''
    throw new MStudioError(message || `MStudio answered with ${error.response.status}.`)
  }
  if (!data || typeof data !== 'object') {
    throw new MStudioError('MStudio sent an answer this app can’t read.')
  }
  return data as T
}

export const mstudioApi = {
  async certificates(): Promise<TokenCertificate[]> {
    const response = await call<{ certificates?: TokenCertificate[] }>('/certificates', {
      signal: AbortSignal.timeout(QUICK_TIMEOUT),
    })
    return response.certificates ?? []
  },

  /** No timeout: Windows waits for the signer to type the token PIN. */
  async signHash(digestHex: string, certificateIndex: number): Promise<string> {
    const response = await call<{ signatureHex?: string }>('/sign-hash', {
      method: 'POST',
      query: { digest_hex: digestHex, cert_index: certificateIndex },
    })
    if (!response.signatureHex) throw new MStudioError('MStudio returned no signature.')
    return response.signatureHex
  },
}