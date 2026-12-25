import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64);
  return salt + ':' + key.toString('hex');
}

export async function verifyPassword(password, hash) {
  if (typeof hash !== 'string') return false;
  const [salt, digest] = hash.split(':');
  if (!salt || !digest || !/^[a-f\d]{128}$/.test(digest)) return false;
  const expected = Buffer.from(digest, 'hex');
  const actual = await derive(password, salt, 64);
  return timingSafeEqual(actual, expected);
}
