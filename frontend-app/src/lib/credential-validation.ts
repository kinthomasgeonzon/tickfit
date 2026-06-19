// Pure client-side validation — mirrors the BFF's src/lib/credential-validation.ts
// so users get instant feedback before any request (spec FR-002, EC-1/EC-3).
import type { AuthMode } from '../types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  const v = email.trim().toLowerCase();
  return v.length > 0 && v.length <= 254 && EMAIL_RE.test(v);
}

/** Password policy: >= 8 chars, <= 64, at least one letter and one number. */
export function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    password.length <= 64 &&
    /[a-zA-Z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

export interface FieldErrors {
  email?: string;
  password?: string;
  confirm?: string;
}

/** Validate the auth form for the active mode; empty object means valid. */
export function validateAuthForm(
  mode: AuthMode,
  email: string,
  password: string,
  confirm: string,
): FieldErrors {
  const errors: FieldErrors = {};

  if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (mode === 'register') {
    if (!isStrongPassword(password)) {
      errors.password = 'Use at least 8 characters, including a letter and a number.';
    }
    if (confirm.length === 0 || confirm !== password) {
      errors.confirm = 'Passwords don’t match.';
    }
  } else if (password.length === 0) {
    errors.password = 'Enter your password.';
  }

  return errors;
}
