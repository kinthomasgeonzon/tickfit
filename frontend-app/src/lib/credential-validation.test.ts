import { describe, expect, it } from 'vitest';
import { isStrongPassword, isValidEmail, validateAuthForm } from './credential-validation';

describe('isValidEmail', () => {
  it.each(['kin@example.com', 'a.b+tag@sub.domain.co'])('accepts %s', (e) => {
    expect(isValidEmail(e)).toBe(true);
  });
  it.each(['', 'no-at', 'a@b', '@x.com'])('rejects %s', (e) => {
    expect(isValidEmail(e)).toBe(false);
  });
});

describe('isStrongPassword', () => {
  it('accepts 8+ chars with a letter and a number', () => {
    expect(isStrongPassword('Move1234')).toBe(true);
  });
  it('rejects short / letters-only / numbers-only', () => {
    expect(isStrongPassword('Move12')).toBe(false);
    expect(isStrongPassword('movement')).toBe(false);
    expect(isStrongPassword('12345678')).toBe(false);
  });
});

describe('validateAuthForm', () => {
  it('passes a valid sign-up', () => {
    expect(validateAuthForm('register', 'kin@example.com', 'Move1234', 'Move1234')).toEqual({});
  });
  it('flags a confirm mismatch on sign-up', () => {
    const errors = validateAuthForm('register', 'kin@example.com', 'Move1234', 'Nope1234');
    expect(errors.confirm).toBeDefined();
  });
  it('only requires a non-empty password on log in', () => {
    expect(validateAuthForm('login', 'kin@example.com', 'x', '')).toEqual({});
    expect(validateAuthForm('login', 'kin@example.com', '', '').password).toBeDefined();
  });
});
