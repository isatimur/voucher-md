// Turn a validated document into the list of vouchers to print: number, code, recipient.

import { randomBytes } from 'node:crypto';
import { makeCodes } from './codes.mjs';

/** The number of vouchers a document asks for. */
export function voucherCount(doc) {
  return Array.isArray(doc.recipients) ? doc.recipients.length : doc.count;
}

/** A new random seed, for a batch that names none. */
export function newSeed() {
  return randomBytes(9).toString('base64url');
}

/**
 * Make the vouchers. The seed comes from the document ("codes.seed"), then from options.
 * Returns { seed, vouchers: [{ n, code, to, from, message }] }.
 */
export function issue(doc, { secret, seed } = {}) {
  const useSeed = doc.codes?.seed || seed;
  const count = voucherCount(doc);
  const codes = makeCodes({ seed: useSeed, secret, prefix: doc.codes?.prefix || '', count });
  const vouchers = codes.map((code, i) => {
    const r = Array.isArray(doc.recipients) ? doc.recipients[i] : {};
    return { n: i + 1, code, to: r.to || '', from: r.from || '', message: r.message || '' };
  });
  return { seed: useSeed, vouchers };
}
