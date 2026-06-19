// Password hashing wrapper (spec.md FR-012 / NFR-Sec-1).
// bcrypt cost >= 12. Plaintext is never stored, returned, or logged.
import bcrypt from 'bcryptjs';

const MIN_COST = 12;

function resolveCost(): number {
  const fromEnv = Number(process.env.BCRYPT_COST);
  if (Number.isFinite(fromEnv) && fromEnv >= MIN_COST) return fromEnv;
  return MIN_COST;
}

/** Hash a plaintext password with a per-password salt. */
export async function hashPassword(plaintext: string): Promise<string> {
  const salt = await bcrypt.genSalt(resolveCost());
  return bcrypt.hash(plaintext, salt);
}

/** Constant-time-ish comparison of plaintext against a stored hash. */
export async function verifyPassword(plaintext: string, hash: string): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(plaintext, hash);
}
