// Client for the auth-gated /api/progress endpoints (TickFit core loop).
import type { ProgressState } from '../types';
import { API_BASE } from './api-base';

export type ProgressResult =
  | { ok: true; state: ProgressState }
  | { ok: false; code?: string; message?: string };

async function call(
  path: 'today' | 'complete',
  method: 'GET' | 'POST',
  token: string,
): Promise<ProgressResult> {
  try {
    const res = await fetch(`${API_BASE}/api/progress/${path}`, {
      method,
      headers: { authorization: `Bearer ${token}` },
      credentials: 'include',
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, state: body as ProgressState };
    return { ok: false, code: body?.error?.code, message: body?.error?.message };
  } catch {
    return { ok: false, code: 'NETWORK' };
  }
}

export const getToday = (token: string) => call('today', 'GET', token);
export const completeExercise = (token: string) => call('complete', 'POST', token);
