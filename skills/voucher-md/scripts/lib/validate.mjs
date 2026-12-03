// Validate a voucher document. Zero dependencies: this mirrors schema/voucher-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS } from './papers.mjs';
import { charCount } from './text.mjs';
import { LABEL_KEYS } from './i18n.mjs';
import { MAX_VOUCHERS } from './codes.mjs';
import { isIsoDate, isLocale, isCurrency } from './format.mjs';

export const LIMITS = {
  businessName: 60, address: 160, contact: 120, logo: 400000,
  title: 40, description: 120, experience: 80,
  expiryText: 80, terms: 400, to: 80, from: 80, message: 240, seed: 100, label: 120,
};
export const TYPES = ['amount', 'percent', 'experience'];
export const TOP = ['$schema', 'business', 'voucher', 'expiry', 'expiryText', 'terms', 'count', 'recipients', 'codes', 'qr', 'theme', 'paper', 'lang', 'labels'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const PREFIX = /^[A-Z0-9]{1,6}$/;
const LOGO = /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+)$/;

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc, { today = new Date() } = {}) {
  const errors = [];
  const warnings = [];
  if (!isObject(doc)) return { errors: ['the file must hold one JSON object'], warnings };
  const err = (m) => errors.push(m);
  const text = (obj, key, where, max, required = false) => {
    const v = obj[key];
    if (v === undefined) {
      if (required) err(`"${where}${key}" is required`);
      return;
    }
    if (typeof v !== 'string') return err(`"${where}${key}" must be text`);
    if (required && v.trim() === '') return err(`"${where}${key}" is required and must be non-empty text`);
    if (charCount(v) > max) err(`"${where}${key}" has ${charCount(v)} characters; the limit is ${max}`);
  };
  const only = (obj, allowed, where) => {
    for (const k of Object.keys(obj)) if (!allowed.includes(k)) err(`unknown field "${where}${k}" (allowed: ${allowed.filter((a) => a !== '$schema').join(', ')})`);
  };

  only(doc, TOP, '');
  if (doc.$schema !== undefined && typeof doc.$schema !== 'string') err('"$schema" must be text');

  // business
  if (!isObject(doc.business)) err('"business" is required: an object with at least a "name"');
  else {
    const b = doc.business;
    only(b, ['name', 'address', 'contact', 'logo'], 'business.');
    text(b, 'name', 'business.', LIMITS.businessName, true);
    text(b, 'address', 'business.', LIMITS.address);
    text(b, 'contact', 'business.', LIMITS.contact);
    text(b, 'logo', 'business.', LIMITS.logo);
    if (typeof b.logo === 'string' && b.logo.length <= LIMITS.logo && !LOGO.test(b.logo)) {
      err('"business.logo" must be an https address or an image data URI (the CLI also reads a png, jpg, webp, gif or svg file path)');
    }
  }

  // voucher
  const lang = typeof doc.lang === 'string' ? doc.lang : 'en';
  if (!isObject(doc.voucher)) err('"voucher" is required: an object with "type" and "value"');
  else {
    const v = doc.voucher;
    only(v, ['type', 'value', 'currency', 'locale', 'title', 'description'], 'voucher.');
    if (!TYPES.includes(v.type)) err(`"voucher.type" is ${JSON.stringify(v.type)}; use one of: ${TYPES.join(', ')}`);
    else if (v.type === 'amount') {
      if (typeof v.value !== 'number' || !(v.value > 0) || v.value > 1e6) err('"voucher.value" must be a number above 0 and up to 1000000 for an amount');
      if (!isCurrency(v.currency)) err('"voucher.currency" is required for an amount: a three-letter code such as "GBP", "EUR" or "AED"');
    } else if (v.type === 'percent') {
      if (typeof v.value !== 'number' || !(v.value > 0) || v.value > 100) err('"voucher.value" must be a number above 0 and up to 100 for a percentage');
      if (v.currency !== undefined) warnings.push('"voucher.currency" is not used for a percentage');
    } else {
      if (typeof v.value !== 'string' || v.value.trim() === '') err('"voucher.value" must be text for an experience, such as "One pottery class"');
      else if (charCount(v.value) > LIMITS.experience) err(`"voucher.value" has ${charCount(v.value)} characters; the limit is ${LIMITS.experience}`);
    }
    text(v, 'title', 'voucher.', LIMITS.title);
    text(v, 'description', 'voucher.', LIMITS.description);
    if (v.locale !== undefined && (typeof v.locale !== 'string' || !isLocale(v.locale))) err(`"voucher.locale" is ${JSON.stringify(v.locale)}; use a language tag such as "en-GB", "pt-PT" or "ar-AE"`);
    if (v.type === 'amount' && v.locale === undefined && !isLocale(lang)) warnings.push('"voucher.locale" is not set; amounts use the "lang" setting');
  }

  // expiry and terms
  if (doc.expiry === undefined) err('"expiry" is required: a date as YYYY-MM-DD, or "none" for a voucher that does not expire');
  else if (doc.expiry !== 'none') {
    if (typeof doc.expiry !== 'string' || !isIsoDate(doc.expiry)) err(`"expiry" is ${JSON.stringify(doc.expiry)}; use a real date as YYYY-MM-DD, or "none"`);
    else if (doc.expiry < today.toISOString().slice(0, 10)) warnings.push(`"expiry" ${doc.expiry} is in the past`);
  }
  text(doc, 'expiryText', '', LIMITS.expiryText);
  text(doc, 'terms', '', LIMITS.terms);
  if (doc.terms === undefined) warnings.push('no "terms" text: the voucher prints none. Gift-card rules differ by country; add the wording your shop must show.');

  // how many
  const rec = doc.recipients;
  if (rec !== undefined && !Array.isArray(rec)) err('"recipients" must be a list of { "to", "from", "message" }, or a path to a CSV file (the CLI reads it)');
  if (doc.count !== undefined && (!Number.isInteger(doc.count) || doc.count < 1 || doc.count > MAX_VOUCHERS)) err(`"count" must be a whole number from 1 to ${MAX_VOUCHERS}`);
  if (Array.isArray(rec)) {
    if (!rec.length) err('"recipients" is empty; give at least one recipient or use "count"');
    if (rec.length > MAX_VOUCHERS) err(`"recipients" has ${rec.length} entries; the limit is ${MAX_VOUCHERS}`);
    rec.forEach((r, i) => {
      if (!isObject(r)) return err(`recipients[${i}] must be an object`);
      only(r, ['to', 'from', 'message'], `recipients[${i}].`);
      text(r, 'to', `recipients[${i}].`, LIMITS.to);
      text(r, 'from', `recipients[${i}].`, LIMITS.from);
      text(r, 'message', `recipients[${i}].`, LIMITS.message);
    });
    if (Number.isInteger(doc.count) && doc.count !== rec.length) err(`"count" is ${doc.count} but "recipients" has ${rec.length} entries; drop "count" or make them match`);
  } else if (rec === undefined && doc.count === undefined) err('give "count" (how many blank vouchers) or "recipients" (one voucher each)');

  // codes
  if (doc.codes !== undefined) {
    if (!isObject(doc.codes)) err('"codes" must be an object: { "prefix", "seed" }');
    else {
      only(doc.codes, ['prefix', 'seed'], 'codes.');
      if (doc.codes.prefix !== undefined && (typeof doc.codes.prefix !== 'string' || !PREFIX.test(doc.codes.prefix))) err('"codes.prefix" must be 1 to 6 capital letters or digits, such as "KILN"');
      text(doc.codes, 'seed', 'codes.', LIMITS.seed);
    }
  }

  if (doc.qr !== undefined && typeof doc.qr !== 'boolean') err('"qr" must be true or false');
  for (const key of ['theme', 'paper', 'lang']) if (doc[key] !== undefined && typeof doc[key] !== 'string') err(`"${key}" must be text`);
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) err(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) err(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) err(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-PT" or "ar"`);
  if (doc.labels !== undefined) {
    if (!isObject(doc.labels)) err('"labels" must be an object of label overrides');
    else {
      only(doc.labels, LABEL_KEYS, 'labels.');
      for (const k of Object.keys(doc.labels)) if (LABEL_KEYS.includes(k)) text(doc.labels, k, 'labels.', LIMITS.label);
    }
  }
  return { errors, warnings };
}
