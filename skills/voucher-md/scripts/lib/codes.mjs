// Voucher codes. Uses node:crypto only.
//
// A code looks like  KILN-7QX4-M2PD-C9RT  (prefix, 8 random characters, 4 check characters).
//   * The 8 random characters come from SHA-256 of the seed and the voucher number.
//     The same seed always gives the same codes; a new seed gives new ones.
//   * The 4 check characters are the start of HMAC-SHA-256(secret, prefix + random part).
//     Only someone with the secret can make a code whose check characters are right.
//
// What the check proves: this shop issued the code (or someone who holds the secret did).
// What it does not prove: that the voucher is the original. A photo or a copy carries the
// same code. A code works once because the till (or the register) marks it redeemed.

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

// 32 characters with no 0, 1, I or O, so a code is easy to read aloud and to type.
export const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const BODY_LENGTH = 8;
export const CHECK_LENGTH = 4;
export const MAX_VOUCHERS = 500;

/** Encode the first bytes as characters of the alphabet, five bits each. */
function encode(bytes, length) {
  let bits = 0n;
  for (const b of bytes) bits = (bits << 8n) | BigInt(b);
  const total = BigInt(bytes.length * 8);
  let out = '';
  for (let i = 0; i < length; i++) {
    const shift = total - BigInt(5 * (i + 1));
    out += ALPHABET[Number((bits >> shift) & 31n)];
  }
  return out;
}

/** The random part for voucher number n (1-based). The attempt number breaks a rare tie. */
export function randomPart(seed, n, attempt = 0) {
  const digest = createHash('sha256').update(`voucher-md/v1\n${seed}\n${n}\n${attempt}`).digest();
  return encode(digest.subarray(0, 5), BODY_LENGTH);
}

/** The check characters for a prefix and a random part. */
export function checkPart(secret, prefix, body) {
  const mac = createHmac('sha256', String(secret)).update(`voucher-md/v1\n${prefix}\n${body}`).digest();
  return encode(mac.subarray(0, 3), CHECK_LENGTH);
}

/** Put the parts together with dashes. */
export function formatCode(prefix, body, check) {
  return [prefix, body.slice(0, 4), body.slice(4), check].filter(Boolean).join('-');
}

/** Upper-case a code and drop spaces, dashes and other marks: "kiln 7qx4-m2pd c9rt" -> "KILN7QX4M2PDC9RT". */
export function normalizeCode(text) {
  return String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Make `count` unique codes. Throws when the secret or seed is missing. */
export function makeCodes({ seed, secret, prefix = '', count }) {
  if (!secret) throw new Error('a secret is needed to make the check characters (--secret or VOUCHER_MD_SECRET)');
  if (seed === undefined || seed === '') throw new Error('a seed is needed to make the random characters');
  if (!Number.isInteger(count) || count < 1 || count > MAX_VOUCHERS) {
    throw new Error(`the number of vouchers must be a whole number from 1 to ${MAX_VOUCHERS}`);
  }
  const seen = new Set();
  const codes = [];
  for (let n = 1; n <= count; n++) {
    let attempt = 0;
    let body = randomPart(seed, n, attempt);
    while (seen.has(body)) body = randomPart(seed, n, ++attempt);
    seen.add(body);
    codes.push(formatCode(prefix, body, checkPart(secret, prefix, body)));
  }
  return codes;
}

/** Check a typed code against the secret. Returns { ok, reason, code }. */
export function verifyCode(text, secret) {
  const norm = normalizeCode(text);
  if (norm.length < BODY_LENGTH + CHECK_LENGTH) return { ok: false, reason: 'too short to be a voucher code' };
  const check = norm.slice(-CHECK_LENGTH);
  const body = norm.slice(-(BODY_LENGTH + CHECK_LENGTH), -CHECK_LENGTH);
  const prefix = norm.slice(0, -(BODY_LENGTH + CHECK_LENGTH));
  if ([...body].some((c) => !ALPHABET.includes(c)) || [...check].some((c) => !ALPHABET.includes(c))) {
    return { ok: false, reason: 'holds characters a voucher code never uses' };
  }
  const want = Buffer.from(checkPart(secret, prefix, body));
  const got = Buffer.from(check);
  const ok = want.length === got.length && timingSafeEqual(want, got);
  return ok
    ? { ok: true, code: formatCode(prefix, body, check) }
    : { ok: false, reason: 'the check characters do not match this secret' };
}
