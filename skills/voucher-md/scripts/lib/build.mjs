// Build every output for one document: the files the CLI writes into --out-dir.

import { issue } from './issue.mjs';
import { makeContext, renderSingles, renderSheets, renderPreview } from './render.mjs';
import { registerCsv, renderRegister } from './register.mjs';
import { renderTill } from './till.mjs';
import { PAPER_IDS, paperForLocale } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { pickTheme, pickPaper } from './render.mjs';

/** Output keys, in the order they are written, with the file each one makes. */
export const OUTPUTS = {
  dl: 'vouchers-dl.html',
  a6: 'vouchers-a6.html',
  sheet3: 'sheet-3up.html',
  sheet4: 'sheet-4up.html',
  inserts: 'inserts-8up.html',
  register: 'register.html',
  csv: 'register.csv',
  till: 'till.html',
};
export const OUTPUT_KEYS = Object.keys(OUTPUTS);

/** The paper a document prints on: the option, the document, then the locale. */
export function paperFor(doc, paper) {
  const id = paper || doc.paper || paperForLocale(doc.voucher.locale || doc.lang);
  if (!PAPER_IDS.includes(id)) pickPaper(id);
  return id;
}

/**
 * Build the outputs. Returns { files: { name: text }, issued, seed, paper, theme }.
 * `secret` is required. `seed` is used when the document names none.
 */
export function buildAll(doc, { theme, paper, secret, seed, webfonts = true, only = OUTPUT_KEYS, qr } = {}) {
  const themeId = theme || doc.theme || DEFAULT_THEME;
  const t = pickTheme(themeId);
  const paperId = paperFor(doc, paper);
  const d = qr === undefined ? doc : { ...doc, qr };
  const ctx = makeContext(d);
  const { seed: usedSeed, vouchers } = issue(d, { secret, seed });
  const want = new Set(only);
  const files = {};
  const opt = { webfonts };
  if (want.has('dl')) files[OUTPUTS.dl] = renderSingles(ctx, vouchers, 'dl', t, opt);
  if (want.has('a6')) files[OUTPUTS.a6] = renderSingles(ctx, vouchers, 'a6', t, opt);
  if (want.has('sheet3')) files[OUTPUTS.sheet3] = renderSheets(ctx, vouchers, 'sheet3', paperId, t, opt);
  if (want.has('sheet4')) files[OUTPUTS.sheet4] = renderSheets(ctx, vouchers, 'sheet4', paperId, t, opt);
  if (want.has('inserts')) files[OUTPUTS.inserts] = renderSheets(ctx, vouchers, 'inserts', paperId, t, opt);
  if (want.has('register')) files[OUTPUTS.register] = renderRegister(ctx, vouchers, paperId, t, opt);
  if (want.has('csv')) files[OUTPUTS.csv] = registerCsv(ctx, vouchers);
  if (want.has('till')) files[OUTPUTS.till] = renderTill(ctx, vouchers, t);
  return { files, issued: vouchers, seed: usedSeed, paper: paperId, theme: themeId };
}

/** Theme previews: the first voucher in each chosen theme, side by side. */
export function buildPreview(doc, { themes = THEME_IDS, format = 'dl', secret = 'preview-only-secret', seed = 'preview', webfonts = true } = {}) {
  // Sample codes only: a fixed seed and secret, so a preview never shows a real code.
  const d = { ...doc, codes: { ...(doc.codes || {}), seed } };
  const ctx = makeContext(d);
  const { vouchers } = issue(d, { secret });
  return renderPreview(ctx, vouchers, themes, format, { webfonts });
}

export { THEMES, THEME_IDS };
