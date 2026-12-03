// Voucher codes: seeded, unique, checked with HMAC-SHA-256.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { makeCodes, verifyCode, normalizeCode, ALPHABET, randomPart, checkPart, MAX_VOUCHERS } from '../skills/voucher-md/scripts/lib/codes.mjs';

const opts = { seed: 'seed-1', secret: 'secret-1', prefix: 'KILN' };

test('a code has a prefix, eight random characters and four check characters', () => {
  for (const c of makeCodes({ ...opts, count: 20 })) assert.match(c, /^KILN-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.match(makeCodes({ ...opts, prefix: '', count: 1 })[0], /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.ok(!/[01IO]/.test(ALPHABET), 'no look-alike characters');
  assert.equal(ALPHABET.length, 32);
});

test('the same seed gives the same codes; another seed or secret changes them', () => {
  const a = makeCodes({ ...opts, count: 10 });
  assert.deepEqual(makeCodes({ ...opts, count: 10 }), a);
  assert.deepEqual(makeCodes({ ...opts, count: 5 }), a.slice(0, 5));
  assert.notEqual(makeCodes({ ...opts, seed: 'seed-2', count: 1 })[0], a[0]);
  const other = makeCodes({ ...opts, secret: 'secret-2', count: 1 })[0];
  assert.equal(other.slice(0, 14), a[0].slice(0, 14), 'the random part ignores the secret');
  assert.notEqual(other, a[0], 'the check characters need the secret');
});

test('the largest batch has no repeated code', () => {
  const codes = makeCodes({ ...opts, count: MAX_VOUCHERS });
  assert.equal(new Set(codes).size, MAX_VOUCHERS);
});

test('the check characters are the start of an HMAC-SHA-256 of the prefix and the random part', () => {
  const body = randomPart('seed-1', 1);
  const mac = createHmac('sha256', 'secret-1').update(`voucher-md/v1\nKILN\n${body}`).digest();
  const want = [...Array(4)].map((_, i) => ALPHABET[(((mac[0] << 16) | (mac[1] << 8) | mac[2]) >> (24 - 5 * (i + 1))) & 31]).join('');
  assert.equal(checkPart('secret-1', 'KILN', body), want);
});

test('verify: right secret passes; wrong secret, a typo and junk fail', () => {
  const code = makeCodes({ ...opts, count: 1 })[0];
  assert.deepEqual(verifyCode(code, 'secret-1'), { ok: true, code });
  assert.equal(verifyCode(code.toLowerCase().replaceAll('-', ' '), 'secret-1').ok, true);
  assert.equal(verifyCode(code, 'secret-2').ok, false);
  const typo = code.slice(0, 6) + (code[6] === 'A' ? 'B' : 'A') + code.slice(7);
  assert.equal(verifyCode(typo, 'secret-1').ok, false);
  assert.match(verifyCode('ABC', 'secret-1').reason, /too short/);
  assert.match(verifyCode('KILN-0000-0000-0000', 'secret-1').reason, /characters a voucher code never uses/);
  assert.equal(normalizeCode(' kiln-7qx4 m2pd_c9rt '), 'KILN7QX4M2PDC9RT');
});

test('a changed prefix breaks the check', () => {
  const code = makeCodes({ ...opts, count: 1 })[0];
  assert.equal(verifyCode(code.replace('KILN', 'KILM'), 'secret-1').ok, false);
});

test('bad input is refused with a clear message', () => {
  assert.throws(() => makeCodes({ ...opts, secret: '', count: 1 }), /secret is needed/);
  assert.throws(() => makeCodes({ ...opts, seed: '', count: 1 }), /seed is needed/);
  assert.throws(() => makeCodes({ ...opts, count: 0 }), /1 to 500/);
  assert.throws(() => makeCodes({ ...opts, count: 501 }), /1 to 500/);
});
