// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>.html          the DL vouchers of each example, in its own theme
//   site/examples/<example>-sheet.html    the same vouchers, 3 per sheet with cut marks
//   site/examples/<example>-till.html     a working till for the example's codes
//   site/examples/<example>-register.html the printable register
//   site/shots/*.jpg                      screenshots of that output, taken in Chromium
//   site/sitemap.xml                      the home page plus every example page
// The codes in the examples come from a public demo secret. They are samples, not real vouchers.
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildAll } from '../skills/voucher-md/scripts/lib/build.mjs';
import { validate } from '../skills/voucher-md/scripts/lib/validate.mjs';
import { readDoc } from '../skills/voucher-md/scripts/voucher-md.mjs';

const SITE_URL = 'https://isatimur.github.io/voucher-md/';
export const DEMO_SECRET = 'demo-secret-not-for-real-use';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const names = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const built = [];
const pages = [];
for (const file of names) {
  const name = path.basename(file, '.json');
  const doc = readDoc(path.join(root, 'examples', file));
  const { errors } = validate(doc, { today: new Date('2026-12-01') });
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const b = buildAll(doc, { secret: DEMO_SECRET });
  const out = { 'vouchers-dl.html': `${name}.html`, 'sheet-3up.html': `${name}-sheet.html`, 'till.html': `${name}-till.html`, 'register.html': `${name}-register.html` };
  for (const [from, to] of Object.entries(out)) {
    writeFileSync(path.join(exDir, to), b.files[from]);
    pages.push(to);
  }
  built.push({ name, doc, ...b, files: Object.fromEntries(Object.entries(b.files).map(([k, v]) => [k, v])) });
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${p}</loc></url>`));
writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1300, height: 1300 }, deviceScaleFactor: 2 });
  const tmp = path.join(root, '.cache', 'site-build');
  mkdirSync(tmp, { recursive: true });
  const shoot = async (html, selector, file, { nth = 0, quality = 88 } = {}) => {
    const f = path.join(tmp, `${path.basename(file, '.jpg')}.html`);
    writeFileSync(f, html);
    await openCard(page, f);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: the text does not fit`);
    await (await page.$$(selector))[nth].screenshot({ path: path.join(shotDir, file), type: 'jpeg', quality });
    console.log(`shot site/shots/${file}`);
  };
  for (const b of built) {
    await shoot(b.files['vouchers-dl.html'], '.page', `${b.theme}-dl.jpg`);
    await shoot(b.files['vouchers-a6.html'], '.page', `${b.theme}-a6.jpg`);
  }
  // Sheets, inserts, register: from the examples that show them best.
  const by = (n) => built.find((b) => b.name === n);
  const kraft = buildAll(by('marginalia-books').doc, { secret: DEMO_SECRET, paper: 'letter' });
  await shoot(kraft.files['sheet-4up.html'], '.page', 'sheet.jpg');
  await shoot(by('agua-mansa-spa').files['inserts-8up.html'], '.page', 'inserts.jpg');
  await shoot(by('kiln-and-clay').files['register.html'], '.page', 'register.jpg');
  // The till, used for real: type a code and look at the answer.
  const till = by('kiln-and-clay');
  const tf = path.join(tmp, 'till.html');
  writeFileSync(tf, till.files['till.html']);
  const tp = await browser.newPage({ viewport: { width: 520, height: 760 }, deviceScaleFactor: 2 });
  await tp.goto(pathToFileURL(tf).href);
  await tp.fill('#code', till.issued[0].code.toLowerCase());
  await tp.click('text=Mark as redeemed');
  await tp.fill('#code', till.issued[2].code);
  await tp.waitForSelector('.card.ok');
  await tp.screenshot({ path: path.join(shotDir, 'till.jpg'), type: 'jpeg', quality: 88 });
  console.log('shot site/shots/till.jpg');
  await browser.close();
}
