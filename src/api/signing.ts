import { request, requestBlob } from './http'
import type {
  CreateSessionRequest,
  CreateSessionResponse,
  EnvelopeRequest,
  EnvelopeResponse,
  PrepareSigningRequest,
  PrepareSigningResponse,
  SignResponse,
  VerifySessionResponse,
  VerifySignatureResponse,
} from './types'

const docPath = (id: string) => `/document/${encodeURIComponent(id)}`

export const signingApi = {
  sendEnvelope: (id: string, body: EnvelopeRequest, signal?: AbortSignal) =>
    request<EnvelopeResponse>(`${docPath(id)}/envelope`, { method: 'POST', body, signal }),

  createSession: (id: string, body: CreateSessionRequest, signal?: AbortSignal) =>
    request<CreateSessionResponse>(`${docPath(id)}/session`, { method: 'POST', body, signal }),

  // The signer is not signed in: the magic-link token is their only credential, so these calls send nothing else.
  verifySession: (id: string, sessionToken: string, signal?: AbortSignal) =>
    request<VerifySessionResponse>(`${docPath(id)}/session/verify`, {
      method: 'POST',
      body: { sessionToken },
      signal,
      anonymous: true,
    }),

  /** The newest copy of the PDF, for the signer who holds the token. */
  content: (id: string, sessionToken: string, signal?: AbortSignal) =>
    requestBlob(`${docPath(id)}/session/content`, {
      method: 'POST',
      body: { sessionToken },
      signal,
      anonymous: true,
    }),

  prepare: (id: string, body: PrepareSigningRequest, signal?: AbortSignal) =>
    request<PrepareSigningResponse>(`${docPath(id)}/sign/prepare`, {
      method: 'POST',
      body,
      signal,
      anonymous: true,
    }),

  signOnClient: (id: string, sessionId: string, signatureHex: string, signal?: AbortSignal) =>
    request<SignResponse>(`${docPath(id)}/sign/client`, {
      method: 'POST',
      body: { sessionId, signatureHex },
      signal,
      anonymous: true,
    }),

  signOnServer: (id: string, sessionId: string, signal?: AbortSignal) =>
    request<SignResponse>(`${docPath(id)}/sign/server`, {
      method: 'POST',
      body: { sessionId },
      signal,
      anonymous: true,
    }),

  verifySignature: (id: string, pdf: Blob, signal?: AbortSignal) => {
    const form = new FormData()
    form.append('pdf', pdf)
    return request<VerifySignatureResponse>(`${docPath(id)}/sign/verify`, {
      method: 'POST',
      body: form,
      signal,
    })
  },
}