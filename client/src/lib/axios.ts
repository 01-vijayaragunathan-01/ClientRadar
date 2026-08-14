// ─── Axios instance ───────────────────────────────────────────────────────────

import axios from 'axios';

/** An API failure, carrying the HTTP status and machine-readable code. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 0, code = 'UNKNOWN') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Normalises an axios failure into an ApiError carrying the message the API
 * actually sent, so callers can surface it without digging through
 * `response.data.error` at every call site.
 */
export function toApiError(error: unknown, fallback = 'Something went wrong.'): ApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const apiError = error.response?.data?.error;

    if (apiError && typeof apiError.message === 'string') {
      return new ApiError(apiError.message, status, apiError.code ?? 'UNKNOWN');
    }
    if (error.code === 'ECONNABORTED') {
      return new ApiError('The request timed out. Try again.', status, 'TIMEOUT');
    }
    if (!error.response) {
      return new ApiError(
        'Cannot reach the API. Is the server running on port 4000?',
        0,
        'NETWORK'
      );
    }
    return new ApiError(fallback, status, 'UNKNOWN');
  }

  return new ApiError(error instanceof Error ? error.message : fallback);
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api',
  timeout: 20000,
  // The session is an HTTP-only cookie, so it is never readable from JS and
  // must be sent by the browser. Without this every authenticated call 401s.
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const path = window.location.pathname;

    // Bounce to sign-in on an expired session, but not when the 401 came from
    // the "who am I" probe that runs on public pages — that would trap a
    // logged-out visitor in a redirect loop on the landing page.
    const isSessionProbe = error.config?.url?.includes('/auth/me');
    const onPublicPage = ['/', '/login', '/register'].includes(path);

    if (status === 401 && !isSessionProbe && !onPublicPage) {
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);
