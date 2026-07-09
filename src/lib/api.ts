/**
 * api.ts — VCM HTTP client
 *
 * Thin wrapper around fetch that:
 *  - Reads the auth token from localStorage
 *  - Attaches Authorization: Bearer <token> when present
 *  - On 401: clears token + redirects to /login
 *  - On non-2xx: throws an Error with the server's detail message
 *  - Exposes a DEMO_MODE flag so UI can swap in mock data
 */

// ─── Token helpers ────────────────────────────────────────────────────────────

function getToken(): string | null {
  return localStorage.getItem('vcm_token')
}

/** True when running against demo/mock data instead of a real API */
export const DEMO_MODE: boolean = getToken() === 'demo'

// ─── Error type ───────────────────────────────────────────────────────────────

export interface ApiError {
  status: number
  detail: string
}

/** Typed API error thrown by every failed request */
export class VcmApiError extends Error implements ApiError {
  status: number
  detail: string

  constructor(status: number, detail: string) {
    super(detail)
    this.name = 'VcmApiError'
    this.status = status
    this.detail = detail
  }
}

// ─── Base URL ─────────────────────────────────────────────────────────────────

/**
 * In development the Vite proxy forwards /api → 8001, so we use an empty
 * base (same origin). In production the build artifact is served alongside
 * the API, or you can set VITE_API_BASE_URL in the environment.
 */
const BASE_URL: string = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''

// ─── Core fetch wrapper ───────────────────────────────────────────────────────

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

interface RequestOptions {
  method: Method
  path: string
  params?: Record<string, string | number | boolean | undefined | null>
  body?: unknown
}

async function request<T>(opts: RequestOptions): Promise<T> {
  const token = getToken()

  // In demo mode skip all network calls — callers catch and render demo data
  if (token === 'demo' || DEMO_MODE) {
    throw new VcmApiError(0, 'Demo mode — using local data')
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  // Build query string
  let url = `${BASE_URL}${opts.path}`
  if (opts.params) {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(opts.params)) {
      if (v !== undefined && v !== null) {
        qs.set(k, String(v))
      }
    }
    const qsStr = qs.toString()
    if (qsStr) url = `${url}?${qsStr}`
  }

  const init: RequestInit = {
    method: opts.method,
    headers,
  }

  if (opts.body !== undefined) {
    init.body = JSON.stringify(opts.body)
  }

  const res = await fetch(url, init)

  // 204 No Content — return empty object
  if (res.status === 204) return {} as T

  // 401 Unauthorized — clear session and redirect to login
  if (res.status === 401) {
    localStorage.removeItem('vcm_token')
    window.location.href = '/login'
    throw new VcmApiError(401, 'Session expired. Please log in again.')
  }

  // Parse response body (may be JSON or plain text)
  let data: unknown
  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    data = await res.json()
  } else {
    data = await res.text()
  }

  if (!res.ok) {
    // Extract FastAPI-style detail message
    let detail = `Request failed with status ${res.status}`
    if (data && typeof data === 'object' && 'detail' in data) {
      const d = (data as Record<string, unknown>).detail
      detail = typeof d === 'string' ? d : JSON.stringify(d)
    } else if (typeof data === 'string' && data.length > 0) {
      detail = data
    }
    throw new VcmApiError(res.status, detail)
  }

  return data as T
}

// ─── Public API surface ───────────────────────────────────────────────────────

export const api = {
  /** GET /path?params */
  get<T>(
    path: string,
    params?: Record<string, string | number | boolean | undefined | null>,
  ): Promise<T> {
    return request<T>({ method: 'GET', path, params })
  },

  /** POST /path with JSON body */
  post<T>(path: string, body?: unknown): Promise<T> {
    return request<T>({ method: 'POST', path, body })
  },

  /** PATCH /path with JSON body */
  patch<T>(path: string, body?: unknown): Promise<T> {
    return request<T>({ method: 'PATCH', path, body })
  },

  /** PUT /path with JSON body */
  put<T>(path: string, body?: unknown): Promise<T> {
    return request<T>({ method: 'PUT', path, body })
  },

  /** DELETE /path */
  delete(path: string): Promise<void> {
    return request<void>({ method: 'DELETE', path })
  },
}

// ─── How this file works — plain English ──────────────────────────────────────
//
// This is the ONLY file the frontend uses to talk to the backend.
// Every page that needs real data will call api.get(), api.post(), etc.
//
// HOW THE TOKEN WORKS:
//   1. User logs in → backend returns a JWT token
//   2. Frontend stores it in localStorage under the key 'vcm_token'
//   3. This file reads that token and attaches it to every request automatically
//      as:  Authorization: Bearer <token>
//   4. If the token expires, the backend returns 401 → this file clears the
//      token and redirects the user to /login automatically
//
// HOW TO CONNECT THE BACKEND:
//   Create a file called .env.local in the frontend root folder and add:
//     VITE_API_BASE_URL=https://your-backend-url.com
//   That's all — every api.get/post/patch call will point there automatically.
//
// DEMO MODE:
//   If the token is the string 'demo', all network calls are skipped and
//   pages fall back to their hardcoded mock data (DEMO_ENTRIES etc.).
//   This lets the UI run without a backend for stakeholder demos.
//   To switch off demo mode: log in with a real account.
//
// WHAT THE BACKEND TEAM NEEDS TO BUILD:
//   POST   /api/visitors/invite                    → create visitor invitation(s)
//   GET    /api/visitors/invitations               → list all invitations
//   POST   /api/visitors/invitations/:id/resend    → resend an invitation
//   PATCH  /api/visitors/invitations/:id           → cancel { status: 'cancelled' }
//   POST   /api/contractors/invite                 → send contractor pre-registration
//   GET    /api/contractors                        → list contractors + status
//   GET    /api/contractors/:id/documents          → list docs, each with status:
//                                                    'uploaded' | 'verification_pending' | 'not_verified'
//   POST   /api/contractors/:id/induction/invite   → send pre-induction form
//   GET    /api/users?role=host,manager            → internal staff for attendee picker
//
// Full request/response shapes are in: frontend/vcm-command-center/TECH_STACK.md
