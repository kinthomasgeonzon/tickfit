// Pure credential validation (spec.md NFR-Maint-1: pure logic lives in lib/, unit-tested).
// No I/O, no framework deps — just deterministic functions over strings.

/** Password policy (spec.md FR-002 / OQ6): >= 8 chars, >= 1 letter, >= 1 number. */
export const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 8 characters and include at least one letter and one number';

// Pragmatic email shape check: non-empty local part, "@", domain with a dot.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Normalize an email for storage/lookup (spec.md EC-1: trim + lowercase). */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  if (normalized.length === 0 || normalized.length > 254) return false;
  return EMAIL_RE.test(normalized);
}

/** True when the password satisfies the policy (>= 8 chars, >= 1 letter + 1 number). */
export function isStrongPassword(password: string): boolean {
  if (typeof password !== 'string' || password.length < 8 || password.length > 64) {
    return false;
  }
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  return hasLetter && hasNumber;
}

export interface CredentialErrors {
  email?: string;
  password?: string;
}

/** Validate a registration payload; returns per-field messages (empty object = valid). */
export function validateRegistration(email: unknown, password: unknown): CredentialErrors {
  const errors: CredentialErrors = {};
  if (typeof email !== 'string' || !isValidEmail(email)) {
    errors.email = 'Enter a valid email address';
  }
  if (typeof password !== 'string' || !isStrongPassword(password)) {
    errors.password = PASSWORD_POLICY_MESSAGE;
  }
  return errors;
}
