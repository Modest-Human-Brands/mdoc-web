import { FetchError, ofetch, type FetchResponse } from 'ofetch'
import { config } from '@/config'

export interface FieldError {
  field: string
  message: string
  code?: string
}

export class ApiError extends Error {
  readonly status: number
  readonly fields: FieldError[]

  constructor(status: number, message: string, fields: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

const baseUrl = config.apiBaseUrl.replace(/\/+$/, '')

export function apiUrl(path: string): string {
  return `${baseUrl}/api${path}`
}

export function resolveApiUrl(path: string): string {
  return /^https?:\/\//.test(path) ? path : `${baseUrl}${path}`
}

type Query = Record<string, string | number | boolean | undefined>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  query?: Query
  body?: unknown
  headers?: Record<string, string>
  signal?: AbortSignal
  /** Sends no API key and no identity headers: for people who are not signed in, such as a signer on a magic link. */
  anonymous?: boolean
}

interface ErrorBody {
  statusMessage?: string
  message?: string
  data?: { errors?: FieldError[] }
}

/** Fired when the API rejects the saved access details; `detail` is the server's reason. */
export const UNAUTHORIZED_EVENT = 'mdoc:unauthorized'

/** Error codes of the identity headers that mean the saved details are wrong, not the request. */
const ACCESS_CODES = new Set([
  'required',
  'invalid_format',
  'organization_not_found',
  'not_a_member',
])
const ACCESS_FIELDS = new Set(['x-api-key', 'x-org-id', 'x-user-id'])

/** True when the API rejected who is calling (sign out), not what was asked. */
export function isAccessRejected(status: number, data: unknown): boolean {
  if (status === 401) return true
  const error = (data as ErrorBody | null)?.data?.errors?.[0]
  return !!error && ACCESS_FIELDS.has(error.field) && ACCESS_CODES.has(error.code ?? '')
}

function toApiError(status: number, statusText: string, data: unknown): ApiError {
  let message = statusText || `Request failed (${status})`
  let fields: FieldError[] = []
  if (data && typeof data === 'object') {
    const body = data as ErrorBody
    fields = (body.data?.errors ?? []).filter((e) => typeof e.field === 'string')
    const first = fields[0]
    if (first) {
      message = fields.length > 1 ? `${first.message} (+${fields.length - 1} more)` : first.message
    } else {
      const detail = body.statusMessage ?? body.message
      if (detail) message = detail
    }
  }
  if (status === 401) {
    message = 'The server rejected this app’s API key. Check the frontend configuration.'
  }
  return new ApiError(status, message, fields)
}

/**
 * The app's one HTTP client. ofetch serialises JSON bodies, builds the query string, parses the
 * answer and throws FetchError on a non-2xx status. Its default retry stays: one retry for
 * GET/HEAD only, never for writes. `api` below is the same client pointed at the MDoc API.
 */
export const http = ofetch.create({
  timeout: 60_000,
  onRequestError({ error }) {
    // Callers tell a cancelled request apart by its DOMException, so let it through unwrapped.
    if (error.name === 'AbortError' || error.name === 'TimeoutError') throw error
  },
})

/** The MDoc API; failures are mapped to ApiError in `send`. */
export const api = http.create({ baseURL: `${baseUrl}/api` })

async function send<R extends 'json' | 'blob'>(
  path: string,
  options: RequestOptions,
  responseType: R,
): Promise<FetchResponse<R extends 'blob' ? Blob : unknown>> {
  const { method = 'GET', query, body, signal } = options
  const headers: Record<string, string> = { ...options.headers }
  if (!options.anonymous) {
    if (config.apiKey && !headers['x-api-key']) headers['x-api-key'] = config.apiKey
    // The API scopes every request to an organization and the acting member (Notion page IDs).
    if (config.organizationId && !headers['x-org-id']) headers['x-org-id'] = config.organizationId
    if (config.userId && !headers['x-user-id']) headers['x-user-id'] = config.userId
  }

  try {
    return (await api.raw(path, {
      method,
      query,
      headers,
      signal,
      responseType,
      body: body as BodyInit | Record<string, unknown> | undefined,
    })) as FetchResponse<R extends 'blob' ? Blob : unknown>
  } catch (error) {
    if (!(error instanceof FetchError)) throw error
    if (!error.response) {
      throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
    }
    const apiError = toApiError(error.response.status, error.response.statusText, error.data)
    // Only the saved details are signed out; details being tried on the setup screen carry their own key.
    if (
      !options.anonymous &&
      !options.headers?.['x-api-key'] &&
      isAccessRejected(error.response.status, error.data)
    ) {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail: apiError.message }))
    }
    throw apiError
  }
}

/** A web page or other non-JSON answer means the request never reached the MDoc API. */
export function notAnApiAnswer(): ApiError {
  const where = baseUrl || 'this site'
  return new ApiError(
    502,
    `The MDoc API did not answer at ${where}. Ask your admin to check the API address (VITE_MDOC_WEB_API_URL) or the /api proxy.`,
  )
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  // Parsed by content type: a web page comes back as a string, which is not an API answer.
  const response = await send(path, options, 'json')
  const contentType = response.headers.get('content-type') ?? ''
  const data = response._data
  if (contentType.includes('text/html') || data === undefined || typeof data === 'string') {
    throw notAnApiAnswer()
  }
  return data as T
}

export async function requestBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
  const response = await send(path, options, 'blob')
  return response._data ?? new Blob()
}