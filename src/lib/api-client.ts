import axios, { AxiosError } from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.split('=')[1];
}

// Echo the double-submit CSRF token on unsafe methods.
api.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toLowerCase();
  if (!['get', 'head', 'options'].includes(method)) {
    const csrf = readCookie('sa_csrf');
    if (csrf) config.headers.set('x-csrf-token', csrf);
  }
  return config;
});

export interface Problem { status: number; code: string; title: string; detail?: string; errors?: Array<{ field: string; message: string }> }

let refreshing: Promise<unknown> | null = null;
api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError<Problem>) => {
    const original = error.config;
    // one silent refresh attempt on 401 (rotating refresh cookie)
    if (error.response?.status === 401 && original && !(original as { _retry?: boolean })._retry && !original.url?.includes('/auth/')) {
      (original as { _retry?: boolean })._retry = true;
      try {
        refreshing ??= api.post('/auth/refresh');
        await refreshing;
        refreshing = null;
        return api(original);
      } catch {
        refreshing = null;
      }
    }
    return Promise.reject(error.response?.data ?? { status: error.response?.status ?? 0, code: 'NETWORK', title: 'Network error', detail: error.message });
  },
);
