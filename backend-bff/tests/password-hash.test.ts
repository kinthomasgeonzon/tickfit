// Unit tests for password hashing (spec AC-11, FR-012).
import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/auth/password-hash.js';

describe('password hashing', () => {
  it('never returns the plaintext (AC-11)', async () => {
    const hash = await hashPassword('Move1234');
    expect(hash).not.toContain('Move1234');
    expect(hash.startsWith('$2')).toBe(true); // bcrypt prefix
  });

  it('verifies a correct password and rejects a wrong one', async () => {
    const hash = await hashPassword('Move1234');
    await expect(verifyPassword('Move1234', hash)).resolves.toBe(true);
    await expect(verifyPassword('Wrong000', hash)).resolves.toBe(false);
  });

  it('produces distinct hashes for the same password (salted)', async () => {
    const [a, b] = await Promise.all([hashPassword('Move1234'), hashPassword('Move1234')]);
    expect(a).not.toBe(b);
  });
});
