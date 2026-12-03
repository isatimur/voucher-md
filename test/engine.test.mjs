// Engine tests: validation, formats, rendering, sheets, register, till, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, TYPES } from '../skills/voucher-md/scripts/lib/validate.mjs';
import { buildAll, buildPreview, OUTPUTS } from '../skills/voucher-md/scripts/lib/build.mjs';
import { readDoc } from '../skills/voucher-md/scripts/voucher-md.mjs';
import { langDir, textDir, esc } from '../skills/voucher-md/scripts/lib/text.mjs';
import { PAPER_IDS, paperForLocale, sheetGeometry, SHEETS, REGISTER_ROWS } from '../skills/voucher-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/voucher-md/scripts/themes/index.mjs';
import { formatAmount, formatPercent, formatDate, isIsoDate, expiryLine } from '../skills/voucher-md/scripts/lib/format.mjs';
import { labelsFor, LABELS, LABEL_KEYS } from '../skills/voucher-md/scripts/lib/i18n.mjs';
import { parseCsv, recipientsFromCsv, csvCell } from '../skills/voucher-md/scripts/lib/csv.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const examples = fs.readdirSync(exDir).filter((f) => f.endsWith('.json'));
const load = (f) => readDoc(path.join(exDir, f));
const SECRET = 'test-secret';
const base = {
  business: { name: 'Test Shop' },
  voucher: { type: 'amount', value: 50, currency: 'GBP' },
  expiry: '2099-01-01',
  terms: 'Terms.',
  count: 4,
  codes: { prefix: 'TEST', seed: 's1' },
};
const count = (html, re) => (html.match(re) || []).length;

test('there are at least five examples and every one is valid', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f), { today: new Date('2026-12-01') }).errors, [], f);
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base, { today: new Date('2026-12-01') }), { errors: [], warnings: [] });
  const err = (patch) => validate({ ...base, ...patch }).errors.join('\n');
  assert.match(validate({}).errors.join(), /"business" is required/);
  assert.match(err({ business: { address: 'x' } }), /"business.name" is required/);
  assert.match(err({ voucher: { type: 'gift', value: 1 } }), /"voucher.type" is "gift"/);
  assert.match(err({ voucher: { type: 'amount', value: 50 } }), /currency/);
  assert.match(err({ voucher: { type: 'amount', value: -5, currency: 'GBP' } }), /above 0/);
  assert.match(err({ voucher: { type: 'amount', value: 5, currency: 'XXXX' } }), /currency/);
  assert.match(err({ voucher: { type: 'percent', value: 120 } }), /up to 100/);
  assert.match(err({ voucher: { type: 'experience', value: 5 } }), /must be text/);
  assert.match(err({ voucher: { ...base.voucher, locale: 'not a locale' } }), /locale/);
  assert.match(err({ expiry: '2027-02-30' }), /real date/);
  assert.match(err({ expiry: undefined }), /"expiry" is required/);
  assert.match(err({ count: undefined }), /give "count"/);
  assert.match(err({ count: 501 }), /1 to 500/);
  assert.match(err({ recipients: [{ to: 'A' }] }), /"count" is 4 but "recipients" has 1/);
  assert.match(err({ count: undefined, recipients: [{ message: 'x'.repeat(241) }] }), /241 characters; the limit is 240/);
  assert.match(err({ codes: { prefix: 'kiln' } }), /codes.prefix/);
  assert.match(err({ theme: 'neon' }), /"theme" is "neon"/);
  assert.match(err({ paper: 'a3' }), /"paper" is "a3"/);
  assert.match(err({ lang: 'english!' }), /"lang"/);
  assert.match(err({ colour: 'red' }), /unknown field "colour"/);
  assert.match(err({ labels: { nope: 'x' } }), /unknown field "labels.nope"/);
  assert.match(err({ business: { name: 'x', logo: 'javascript:alert(1)' } }), /logo/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.equal(validate({ ...base, terms: undefined }).warnings.filter((w) => /no "terms"/.test(w)).length, 1);
  assert.equal(validate({ ...base, expiry: '2001-01-01' }).warnings.filter((w) => /past/.test(w)).length, 1);
  assert.deepEqual(validate({ ...base, expiry: 'none' }, { today: new Date('2026-12-01') }).errors, []);
});

test('limits count characters, not UTF-16 units', () => {
  const rec = (n) => ({ ...base, count: undefined, recipients: [{ to: '🌱'.repeat(n) }] });
  assert.deepEqual(validate(rec(80)).errors, []);
  assert.equal(validate(rec(81)).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/voucher-md.schema.json'), 'utf8');
  assert.equal(fs.readFileSync(path.join(root, 'skills/voucher-md/schema.json'), 'utf8'), a);
  const s = JSON.parse(a);
  assert.deepEqual(s.properties.theme.enum, THEME_IDS);
  assert.deepEqual(s.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(s.properties.voucher.properties.type.enum, TYPES);
  assert.deepEqual(s.required, ['business', 'voucher', 'expiry']);
  assert.equal(s.properties.terms.maxLength, LIMITS.terms);
  assert.equal(s.properties.expiryText.maxLength, LIMITS.expiryText);
  assert.equal(s.properties.recipients.items.properties.message.maxLength, LIMITS.message);
  assert.equal(s.properties.business.properties.name.maxLength, LIMITS.businessName);
  assert.equal(s.properties.voucher.properties.description.maxLength, LIMITS.description);
});

test('format: amount, percent, date, expiry line', () => {
  assert.equal(formatAmount(50, 'GBP', 'en-GB'), '£50');
  assert.equal(formatAmount(12.5, 'USD', 'en-US'), '$12.50');
  assert.match(formatAmount(60, 'EUR', 'pt-PT'), /60\s?€/);
  assert.equal(formatPercent(20, 'en-GB'), '20%');
  assert.equal(formatDate('2027-06-30', 'en-GB'), '30 June 2027');
  assert.equal(isIsoDate('2027-02-29'), false);
  assert.equal(isIsoDate('2028-02-29'), true);
  const L = labelsFor('en');
  assert.equal(expiryLine({ expiry: '2027-06-30' }, 'en-GB', L), 'Valid until 30 June 2027');
  assert.equal(expiryLine({ expiry: 'none' }, 'en-GB', L), 'No expiry date');
  assert.equal(expiryLine({ expiry: '2027-06-30', expiryText: 'Use it before the summer ends' }, 'en-GB', L), 'Use it before the summer ends');
});

test('labels: every language has every key; unknown languages fall back to English', () => {
  for (const [lang, set] of Object.entries(LABELS)) assert.deepEqual(Object.keys(set).sort(), [...LABEL_KEYS].sort(), lang);
  assert.equal(labelsFor('xx').voucher, 'Gift voucher');
  assert.equal(labelsFor('pt-BR').voucher, 'Vale-presente');
  assert.equal(labelsFor('en', { voucher: 'Gift card' }).voucher, 'Gift card');
});

test('csv: quotes, semicolons, BOM, header names, formula guard', () => {
  assert.deepEqual(parseCsv('a,b\n"x, y","say ""hi"""\n'), [['a', 'b'], ['x, y', 'say "hi"']]);
  assert.deepEqual(parseCsv('﻿a;b\n1;2'), [['a', 'b'], ['1', '2']]);
  assert.deepEqual(recipientsFromCsv('Name,From,Message\nAnn,Bo,Hi\n,,\nCy,,'), [{ to: 'Ann', from: 'Bo', message: 'Hi' }, { to: 'Cy' }]);
  assert.throws(() => recipientsFromCsv('x,y\n1,2'), /column names/);
  assert.throws(() => parseCsv('a,"b'), /never closes/);
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(csvCell('-1+1'), "'-1+1");
  assert.equal(csvCell('plain'), 'plain');
});

test('the CLI reads the recipients CSV named in an example', () => {
  const doc = load('marginalia-books.json');
  assert.equal(doc.recipients.length, 8);
  assert.equal(doc.recipients[3].to, 'Mr. & Mrs. Alvarez, Unit 4');
});

test('build: every output exists; pages and counts are right in every theme', () => {
  for (const theme of THEME_IDS) {
    const { files, issued, paper } = buildAll(base, { theme, secret: SECRET, paper: 'a4' });
    assert.deepEqual(Object.keys(files), Object.values(OUTPUTS));
    assert.equal(paper, 'a4');
    assert.equal(issued.length, 4);
    assert.equal(count(files['vouchers-dl.html'], /<article class="v v-dl/g), 4);
    assert.equal(count(files['vouchers-dl.html'], /data-page/g), 4);
    assert.match(files['vouchers-dl.html'], /@page\{size:210mm 99mm;margin:0\}/);
    assert.match(files['vouchers-a6.html'], /@page\{size:105mm 148mm;margin:0\}/);
    assert.equal(count(files['sheet-3up.html'], /data-page/g), 2);
    assert.equal(count(files['sheet-4up.html'], /data-page/g), 1);
    assert.equal(count(files['inserts-8up.html'], /<article class="v v-insert/g), 4);
    assert.match(files['sheet-3up.html'], /@page\{size:210mm 297mm/);
    assert.match(files['vouchers-dl.html'], new RegExp(`theme-${theme}`));
    assert.match(files['vouchers-dl.html'], /data-fit="pending"/);
  }
});

test('build: letter paper and the default paper from the locale', () => {
  assert.match(buildAll(base, { secret: SECRET, paper: 'letter' }).files['sheet-3up.html'], /@page\{size:215.9mm 279.4mm/);
  assert.equal(paperForLocale('en-US'), 'letter');
  assert.equal(paperForLocale('pt-PT'), 'a4');
  assert.equal(paperForLocale('en'), 'a4');
  assert.equal(buildAll({ ...base, voucher: { ...base.voucher, locale: 'en-US' } }, { secret: SECRET }).paper, 'letter');
  assert.throws(() => buildAll(base, { secret: SECRET, paper: 'a3' }), /unknown paper/);
  assert.throws(() => buildAll(base, { secret: SECRET, theme: 'neon' }), /unknown theme/);
});

test('sheets: vouchers fit the page with room for cut marks', () => {
  for (const id of Object.keys(SHEETS)) {
    for (const p of PAPER_IDS) {
      const g = sheetGeometry(id, p);
      assert.ok(g.x0 >= 5 && g.y0 >= 5, `${id}/${p}: margin for cut marks`);
      assert.ok(g.x0 + g.cw * g.sheet.cols <= g.paper.w - 5);
      assert.ok(g.y0 + g.ch * g.sheet.rows <= g.paper.h - 5);
      assert.ok(g.scale > 0.8 && g.scale <= 1, `${id}/${p}: scale ${g.scale}`);
    }
  }
  const html = buildAll({ ...base, count: 7 }, { secret: SECRET, paper: 'a4' }).files['sheet-4up.html'];
  assert.equal(count(html, /data-page/g), 2);
  assert.equal(count(html, /<svg class="cuts"/g), 2);
  assert.equal(count(html, /<line /g), 2 * 12); // 3 + 3 lines, a tick at each end, on 2 pages
});

test('the same seed and secret give the same files; a new seed gives new codes', () => {
  const a = buildAll(base, { secret: SECRET });
  const b = buildAll(base, { secret: SECRET });
  assert.equal(a.files['till.html'], b.files['till.html']);
  const c = buildAll({ ...base, codes: { ...base.codes, seed: 's2' } }, { secret: SECRET });
  assert.notDeepEqual(a.issued.map((v) => v.code), c.issued.map((v) => v.code));
  assert.throws(() => buildAll(base, { secret: '' }), /secret is needed/);
  assert.throws(() => buildAll({ ...base, codes: { prefix: 'TEST' } }, { secret: SECRET }), /seed is needed/);
});

test('the terms and the expiry text print exactly as written', () => {
  const terms = 'Valid  only on Tuesdays,   weather permitting.';
  const expiryText = 'Until the last day of the fair';
  const { files } = buildAll({ ...base, terms, expiryText }, { secret: SECRET });
  assert.ok(files['vouchers-dl.html'].includes(`>${terms}</p>`));
  assert.ok(files['vouchers-dl.html'].includes(`>${expiryText}</p>`));
  assert.doesNotMatch(files['vouchers-dl.html'], /Valid until/);
  const none = buildAll({ ...base, terms: undefined }, { secret: SECRET }).files['vouchers-dl.html'];
  assert.doesNotMatch(none, /class="v-terms/);
});

test('voucher types: amount, percent and experience', () => {
  const dl = (voucher) => buildAll({ ...base, voucher }, { secret: SECRET }).files['vouchers-dl.html'];
  assert.match(dl({ type: 'amount', value: 50, currency: 'EUR', locale: 'pt-PT' }), /50\s?€/);
  assert.match(dl({ type: 'percent', value: 20 }), /20%<\/span><span class="v-tail" dir="auto">off</);
  assert.match(dl({ type: 'experience', value: 'One two-hour pottery class for two' }), /data-len="long"/);
});

test('qr: on by default, off with qr:false, the code stays as text', () => {
  const on = buildAll(base, { secret: SECRET }).files['vouchers-dl.html'];
  const off = buildAll(base, { secret: SECRET, qr: false }).files['vouchers-dl.html'];
  assert.match(on, /<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 \d+ \d+"[^>]*class="qr-svg"/);
  assert.doesNotMatch(off, /qr-svg/);
  assert.match(off, /class="v-code">TEST-/);
});

test('register: CSV rows, tick boxes and pages', () => {
  const doc = { ...base, count: undefined, recipients: Array.from({ length: 20 }, (_, i) => ({ to: `Guest ${i + 1}`, from: i === 0 ? '=cmd|x' : '' })) };
  const { files, issued } = buildAll(doc, { secret: SECRET, paper: 'a4' });
  const rows = parseCsv(files['register.csv']);
  assert.deepEqual(rows[0], ['number', 'code', 'recipient', 'from', 'value', 'expires', 'redeemed_on', 'staff']);
  assert.equal(rows.length, 21);
  assert.equal(rows[1][1], issued[0].code);
  assert.equal(rows[1][3], "'=cmd|x");
  assert.equal(rows[1][4], '£50');
  assert.ok(files['register.csv'].startsWith('﻿'));
  assert.equal(count(files['register.html'], /data-page/g), Math.ceil(20 / REGISTER_ROWS.a4));
  assert.equal(count(files['register.html'], /class="rg-box"/g), 20);
  assert.match(files['register.html'], /@page\{size:297mm 210mm/);
});

test('till: offline single file with the issued codes and no secret', () => {
  const { files, issued } = buildAll(base, { secret: SECRET });
  const t = files['till.html'];
  assert.doesNotMatch(t, new RegExp(SECRET));
  assert.doesNotMatch(t, /https?:\/\/(?!www\.w3\.org)/);
  assert.equal(count(t, /<script/g), 2);
  const data = JSON.parse(t.match(/<script type="application\/json" id="till-data">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(data.vouchers.map((v) => v.code), issued.map((v) => v.code));
  assert.match(t, /localStorage/);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-PT'), 'ltr');
  const doc = load('yasmine-bakery.json');
  assert.deepEqual(validate(doc, { today: new Date('2026-12-01') }).errors, []);
  const { files } = buildAll(doc, { secret: SECRET });
  assert.match(files['vouchers-dl.html'], /<html lang="ar" dir="rtl"/);
  assert.match(files['vouchers-dl.html'], /<article class="v v-dl v-single theme-foil" dir="rtl"/);
  assert.match(files['vouchers-dl.html'], /فرن الياسمين/);
  assert.match(files['vouchers-dl.html'], /Amiri/);
  assert.match(files['till.html'], /<html lang="ar" dir="rtl"/);
  const jp = buildAll({ ...base, business: { name: '陶芸スタジオ' }, count: 1, lang: 'ja' }, { secret: SECRET }).files['vouchers-dl.html'];
  assert.match(jp, /陶芸スタジオ/);
  assert.match(buildAll({ ...base, count: 1, lang: 'pt-PT', business: { name: 'Água Mansa' } }, { secret: SECRET }).files['vouchers-dl.html'], /Vale-presente/);
});

test('preview: one voucher per theme with sample codes', () => {
  const html = buildPreview({ ...base, codes: { prefix: 'TEST', seed: 'real-seed' } });
  assert.equal(count(html, /<figure class="preview">/g), THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal(count(buildPreview(base, { themes: ['calm', 'kraft', 'foil'] }), /<figure/g), 3);
  const real = buildAll({ ...base, codes: { prefix: 'TEST', seed: 'real-seed' } }, { secret: SECRET }).issued[0].code;
  assert.ok(!html.includes(real));
});

test('every theme has an id, label, mood, fonts, swatch and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && Array.isArray(t.fontsRtl));
    assert.ok(t.swatch.accent && t.swatch.qr.dark);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});
