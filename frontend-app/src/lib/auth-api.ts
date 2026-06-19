// Thin client for the BFF auth endpoints (spec.md §6). In dev, Vite proxies /api
// to the BFF on :4000, so requests are same-origin (cookies work, no CORS).
import type { AuthMode, PublicUser } from '../types';
import { API_BASE } from './api-base';

export type AuthResult =
  | { ok: true; user: PublicUser; accessToken: string }
  | { ok: false; offline: true }
  | { ok: false; offline: false; code?: string; message?: string };

interface AuthBody {
  user?: PublicUser;
  accessToken?: string;
  error?: { code?: string; message?: string };
}

export async function authenticate(
  mode: AuthMode,
  email: string,
  password: string,
): Promise<AuthResult> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/${mode}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const body: AuthBody = await res.json().catch(() => ({}));

    if (res.ok && body.user && body.accessToken) {
      return { ok: true, user: body.user, accessToken: body.accessToken };
    }
    return { ok: false, offline: false, code: body.error?.code, message: body.error?.message };
  } catch {
    return { ok: false, offline: true };
  }
}
