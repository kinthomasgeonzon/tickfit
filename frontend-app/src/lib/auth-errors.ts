// Map a BFF AuthError code to a placed, friendly message (spec FR-010, NFR-Usab-1).
import type { FieldErrors } from './credential-validation';

export interface MappedError {
  fieldErrors: FieldErrors; // per-field inline messages
  formMessage?: string; // top-of-form banner
}

export function mapServerError(code?: string, message?: string): MappedError {
  switch (code) {
    case 'DUPLICATE_EMAIL':
      return { fieldErrors: { email: 'That email is already registered. Try logging in instead.' } };
    case 'WEAK_PASSWORD':
      return {
        fieldErrors: { password: 'Use at least 8 characters, including a letter and a number.' },
      };
    case 'INVALID_CREDENTIALS':
      return { fieldErrors: {}, formMessage: 'Email or password is incorrect.' };
    case 'SESSION_EXPIRED':
      return { fieldErrors: {}, formMessage: 'Your session expired. Please log in again.' };
    default:
      return { fieldErrors: {}, formMessage: message || 'Something went wrong. Please try again.' };
  }
}
