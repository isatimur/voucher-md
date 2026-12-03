// The redemption register: a CSV for a spreadsheet, and a printable table with tick boxes.

import { esc } from './text.mjs';
import { toCsv } from './csv.mjs';
import { PAPERS, REGISTER_ROWS } from './papers.mjs';
import { documentHtml } from './render.mjs';

/** CSV text. The column names stay in English so other tools can read the file. */
export function registerCsv(ctx, issued) {
  const rows = [['number', 'code', 'recipient', 'from', 'value', 'expires', 'redeemed_on', 'staff']];
  for (const v of issued) rows.push([v.n, v.code, v.to, v.from, ctx.line, ctx.doc.expiry === 'none' ? '' : ctx.doc.expiry, '', '']);
  return toCsv(rows);
}

const REGISTER_CSS = `
.theme-register{--ink:#1b1c1f;--rule:#c9c7c0;--accent:#333;font-family:system-ui,-apple-system,"Segoe UI","Noto Naskh Arabic",sans-serif;color:var(--ink);padding:11mm 12mm 9mm;display:flex;flex-direction:column;background:#fff}
.theme-register h1{font-size:15pt;font-weight:700;line-height:1.15;letter-spacing:.01em}
.theme-register .rg-head{display:flex;justify-content:space-between;align-items:flex-end;gap:8mm;padding-bottom:3mm;border-bottom:.7mm solid var(--accent);margin-bottom:2mm}
.theme-register .rg-meta{font-size:8.5pt;line-height:1.4;color:#4a4c52}
.theme-register .rg-pg{font-size:8.5pt;color:#4a4c52;white-space:nowrap}
.theme-register table{width:100%;border-collapse:collapse;table-layout:fixed}
.theme-register th{font-size:7.5pt;text-transform:uppercase;letter-spacing:.06em;text-align:start;font-weight:600;color:#4a4c52;padding:1.5mm 2mm;border-bottom:.3mm solid var(--ink)}
.theme-register td{height:9.2mm;padding:0 2mm;font-size:9.5pt;border-bottom:.2mm solid var(--rule);vertical-align:middle;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.theme-register td.rg-code{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-size:9.5pt;letter-spacing:.04em;direction:ltr;unicode-bidi:isolate;text-align:start}
.theme-register td.rg-n{color:#4a4c52;font-variant-numeric:tabular-nums}
.theme-register .rg-box{display:inline-block;width:5mm;height:5mm;border:.4mm solid var(--ink);vertical-align:middle}
.theme-register .rg-line{display:block;border-bottom:.25mm solid #8a8c92;height:4mm}
.theme-register td.rg-tick{text-align:center}
.theme-register th.rg-tickh{text-align:center}
`;

/** The printable register: landscape pages, a fixed number of rows each, tick boxes. */
export function renderRegister(ctx, issued, paperId, theme, { webfonts = true } = {}) {
  const p = PAPERS[paperId];
  const w = p.h; // landscape
  const h = p.w;
  const per = REGISTER_ROWS[paperId];
  const L = ctx.labels;
  const pages = Math.max(1, Math.ceil(issued.length / per));
  const accent = theme.swatch?.accent || '#333';
  const display = theme.swatch?.display || 'inherit';
  const sections = [];
  for (let pg = 0; pg < pages; pg++) {
    const rows = issued.slice(pg * per, (pg + 1) * per).map((v) => `<tr>
<td class="rg-tick"><span class="rg-box"></span></td><td class="rg-n">${esc(v.n)}</td><td class="rg-code">${esc(v.code)}</td><td dir="auto">${esc(v.to)}</td><td dir="auto">${esc(v.from)}</td><td dir="auto">${esc(ctx.line)}</td><td><span class="rg-line"></span></td><td><span class="rg-line"></span></td>
</tr>`).join('\n');
    sections.push(`<section class="page theme-register" data-page dir="${ctx.dir}" style="width:${w}mm;height:${h}mm;--accent:${esc(accent)}">
<div class="rg-head"><div><h1 dir="auto" style="font-family:${display}">${esc(ctx.doc.business.name)} · ${esc(L.registerTitle)}</h1>
<p class="rg-meta" dir="auto">${esc(ctx.title)} · ${esc(ctx.line)} · ${esc(ctx.expiry)} · ${issued.length}</p></div>
<p class="rg-pg">${esc(L.page)} ${pg + 1} / ${pages}</p></div>
<table><colgroup><col style="width:20mm"><col style="width:11mm"><col style="width:52mm"><col><col style="width:44mm"><col style="width:46mm"><col style="width:30mm"><col style="width:22mm"></colgroup>
<thead><tr><th class="rg-tickh">${esc(L.redeemed)}</th><th>${esc(L.number)}</th><th>${esc(L.code)}</th><th>${esc(L.recipient)}</th><th>${esc(L.from)}</th><th>${esc(L.value)}</th><th>${esc(L.date)}</th><th>${esc(L.staff)}</th></tr></thead>
<tbody>
${rows}
</tbody></table>
</section>`);
  }
  const reg = { id: 'register', css: REGISTER_CSS, fonts: [], fontsRtl: [] };
  return documentHtml({
    ctx, themes: [reg, { id: theme.id, css: '', fonts: theme.fonts, fontsRtl: theme.fontsRtl }], pageW: w, pageH: h,
    body: `<main class="pages">\n${sections.join('\n')}\n</main>`, webfonts, title: `${ctx.doc.business.name} · ${L.registerTitle}`,
  });
}
