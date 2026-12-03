// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and output;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAll, buildPreview } from '../skills/voucher-md/scripts/lib/build.mjs';
import { validate } from '../skills/voucher-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/voucher-md/scripts/themes/index.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</script><script>alert(1)</script>',
  '<b onmouseover=alert(1)>x</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const SECRET = 'xss-secret';

/** The only scripts are the fit script and, on the till, the data block and the till script. */
function assertSafe(html, label, { scripts }) {
  assert.equal((html.match(/<script\b/gi) || []).length, scripts, `${label}: script count`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<iframe\b|<svg[^>]*\sonload|<img[^>]*\sonerror|<b\sonmouse/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
}

function check(doc, label, theme) {
  const { files } = buildAll(doc, { theme, secret: SECRET, paper: 'a4' });
  for (const [name, html] of Object.entries(files)) {
    if (name.endsWith('.csv')) continue;
    assertSafe(html, `${label}/${name}`, { scripts: name === 'till.html' ? 2 : 1 });
    assert.doesNotMatch(html, /<img\b/i, `${label}/${name}: no <img> without a logo`);
  }
  // The till keeps user text in a JSON block: it must not be able to close the block early.
  assert.equal((files['till.html'].match(/<\/script>/gi) || []).length, 2, `${label}: till script blocks`);
}

const mk = (patch) => ({
  business: { name: 'Shop', address: 'Street', contact: 'a@b.example' },
  voucher: { type: 'experience', value: 'One class' },
  expiry: '2099-01-01',
  terms: 'Terms',
  recipients: [{ to: 'A', from: 'B', message: 'M' }],
  codes: { prefix: 'XSS', seed: 'x' },
  ...patch,
});

test('attack strings in every text field, theme and output are escaped', () => {
  for (const attack of ATTACKS) {
    const docs = {
      name: mk({ business: { name: attack } }),
      address: mk({ business: { name: 'S', address: attack } }),
      contact: mk({ business: { name: 'S', contact: attack } }),
      experience: mk({ voucher: { type: 'experience', value: attack } }),
      title: mk({ voucher: { type: 'experience', value: 'V', title: attack.slice(0, 40) } }),
      description: mk({ voucher: { type: 'experience', value: 'V', description: attack } }),
      terms: mk({ terms: attack }),
      expiryText: mk({ expiryText: attack }),
      to: mk({ recipients: [{ to: attack }] }),
      from: mk({ recipients: [{ from: attack }] }),
      message: mk({ recipients: [{ message: attack }] }),
      label: mk({ labels: { voucher: attack, redeemHow: attack, tillHint: attack } }),
      prefix: mk({ codes: { prefix: 'XSS', seed: attack } }),
    };
    for (const [field, doc] of Object.entries(docs)) {
      assert.deepEqual(validate(doc).errors, [], `${field}: ${attack}`);
      for (const theme of THEME_IDS) check(doc, `${field}/${theme}`, theme);
    }
  }
});

test('the lang attribute and the currency cannot break out of their places', () => {
  const html = buildAll(mk({ lang: 'en" onload="alert(1)' }), { secret: SECRET }).files['vouchers-dl.html'];
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang', { scripts: 1 });
  assert.match(validate(mk({ lang: 'en" onload="x' })).errors.join(), /"lang"/);
  assert.match(validate(mk({ voucher: { type: 'amount', value: 5, currency: '<b>' } })).errors.join(), /currency/);
});

test('logo: only an https address or an image data URI becomes an <img>', () => {
  const bad = ['javascript:alert(1)', 'http://x.example/a.png', 'data:text/html;base64,PHNjcmlwdD4=', 'https://x.example/a.png" onerror="alert(1)', 'data:image/svg+xml;utf8,<svg onload=alert(1)>'];
  for (const logo of bad) assert.ok(validate(mk({ business: { name: 'S', logo } })).errors.length > 0, logo);
  // Even if a bad value reaches the renderer, it is dropped.
  for (const logo of bad) assert.doesNotMatch(buildAll(mk({ business: { name: 'S', logo } }), { secret: SECRET }).files['vouchers-dl.html'], /<img\b/);
  const good = 'data:image/png;base64,iVBORw0KGgo=';
  assert.deepEqual(validate(mk({ business: { name: 'S', logo: good } })).errors, []);
  assert.match(buildAll(mk({ business: { name: 'S', logo: good } }), { secret: SECRET }).files['vouchers-dl.html'], /<img class="v-logo" src="data:image\/png;base64,iVBORw0KGgo=" alt="">/);
});

test('preview escapes too', () => {
  const html = buildPreview(mk({ business: { name: ATTACKS[0] }, recipients: [{ to: ATTACKS[1], message: ATTACKS[2] }] }));
  assertSafe(html, 'preview', { scripts: 1 });
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', ',', ';', '=1+1', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261203;
  const CASES = 120;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = mk({
      business: { name: text(6), address: text(8), contact: text(8) },
      voucher: { type: 'experience', value: text(8), title: text(4), description: text(8) },
      terms: text(12),
      expiryText: text(6),
      recipients: [{ to: text(6), from: text(6), message: text(20) }],
    });
    try {
      check(doc, `case ${i}`, THEME_IDS[i % THEME_IDS.length]);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
