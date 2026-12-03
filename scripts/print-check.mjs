// Prove the print layout: build every example in every theme on A4 and US Letter, print each
// printable file to PDF in Chromium, and require the exact page count with text that fits.
//   vouchers-dl / vouchers-a6   one page per voucher
//   sheet-3up / sheet-4up       ceil(n / 3) and ceil(n / 4) pages
//   inserts-8up                 ceil(n / 8) pages
//   register                    ceil(n / rows per page) landscape pages
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { buildAll } from '../skills/voucher-md/scripts/lib/build.mjs';
import { validate } from '../skills/voucher-md/scripts/lib/validate.mjs';
import { readDoc } from '../skills/voucher-md/scripts/voucher-md.mjs';
import { PAPER_IDS, REGISTER_ROWS } from '../skills/voucher-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/voucher-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });
const SECRET = 'demo-secret-not-for-real-use';
// Below this the fit script has shrunk the text too far to read.
const MIN_SCALE = 0.7;

const expected = (file, n, paper) => ({
  'vouchers-dl.html': n,
  'vouchers-a6.html': n,
  'sheet-3up.html': Math.ceil(n / 3),
  'sheet-4up.html': Math.ceil(n / 4),
  'inserts-8up.html': Math.ceil(n / 8),
  'register.html': Math.ceil(n / REGISTER_ROWS[paper]),
})[file];

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
for (const file of examples) {
  const doc = readDoc(path.join(root, 'examples', file));
  const { errors } = validate(doc, { today: new Date('2026-12-01') });
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const { files, issued } = buildAll(doc, { theme, paper, secret: SECRET });
      for (const [name, content] of Object.entries(files)) {
        const want = expected(name, issued.length, paper);
        if (want === undefined) continue; // csv and till are not printed pages
        if (paper !== PAPER_IDS[0] && /^vouchers-/.test(name)) continue; // single vouchers do not depend on the paper
        const label = `${path.basename(file, '.json')}-${theme}-${paper}-${name.replace('.html', '')}`;
        const html = path.join(outDir, `${label}.html`);
        writeFileSync(html, content);
        await openCard(page, html);
        await page.emulateMedia({ media: 'print' });
        const fit = await page.evaluate(() => ({
          fit: document.documentElement.dataset.fit,
          scale: Number(document.documentElement.dataset.minScale || 1),
          sections: document.querySelectorAll('[data-page]').length,
        }));
        const pdf = await page.pdf({ path: path.join(outDir, `${label}.pdf`), preferCSSPageSize: true, printBackground: true });
        await page.emulateMedia({ media: 'screen' });
        const pages = countPdfPages(pdf);
        const ok = pages === want && fit.sections === want && fit.fit === 'ok' && fit.scale >= MIN_SCALE;
        total++;
        if (!ok) failures++;
        if (!ok || process.env.VERBOSE) console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}: ${pages}/${want} pages, fit=${fit.fit}, scale=${fit.scale}`);
      }
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print on the expected pages at a readable size (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
