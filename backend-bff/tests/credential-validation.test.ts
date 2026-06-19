// Unit tests for pure credential validation (spec AC-2, EC-1, EC-3).
import { describe, expect, it } from 'vitest';
import {
  isStrongPassword,
  isValidEmail,
  normalizeEmail,
  validateRegistration,
} from '../src/lib/credential-validation.js';

describe('normalizeEmail (EC-1)', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  Kin@Example.com ')).toBe('kin@example.com');
  });
});

describe('isValidEmail', () => {
  it.each(['kin@example.com', 'a.b+tag@sub.domain.co'])('accepts %s', (e) => {
    expect(isValidEmail(e)).toBe(true);
  });
  it.each(['', 'no-at', 'a@b', 'a@b.', '@example.com', 'spaces @x.com'])('rejects %s', (e) => {
    expect(isValidEmail(e)).toBe(false);
  });
});

describe('isStrongPassword (AC-2 / EC-3)', () => {
  it('accepts exactly 8 chars with a letter and a number', () => {
    expect(isStrongPassword('Move1234')).toBe(true);
    expect(isStrongPassword('abcdefg1')).toBe(true); // boundary: 8 chars, one number
  });
  it('rejects too short, letters-only, numbers-only', () => {
    expect(isStrongPassword('Move123')).toBe(false); // 7 chars
    expect(isStrongPassword('movement')).toBe(false); // no number
    expect(isStrongPassword('12345678')).toBe(false); // no letter
  });
});

describe('validateRegistration', () => {
  it('returns no errors for a valid payload', () => {
    expect(validateRegistration('kin@example.com', 'Move1234')).toEqual({});
  });
  it('flags both fields when both invalid', () => {
    const errors = validateRegistration('bad', 'short');
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
  });
});
