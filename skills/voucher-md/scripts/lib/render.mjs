// Render vouchers to self-contained HTML pages. Every user string goes through esc().
//
// One voucher is an <article class="v v-dl|v-a6|v-insert theme-ID">. Its size comes from --k:
// 1em inside a voucher is k millimetres, so a theme sizes everything in em and the same CSS
// serves a single DL voucher, an A6 voucher, and a scaled copy on a sheet.
// A small inline script shrinks long messages and terms until they fit (data-fit on <html>).

import { esc, langDir } from './text.mjs';
import { FORMATS, SHEETS, PAPERS, sheetGeometry } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { labelsFor } from './i18n.mjs';
import { valueParts, valueLine, expiryLine, isLocale } from './format.mjs';
import { qrSvg } from './qr.mjs';

const mm = (n) => `${+n.toFixed(3)}mm`;

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#dad8d2;min-height:100vh;padding:32px 16px;font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.pages{display:flex;flex-wrap:wrap;gap:28px;justify-content:center;align-items:flex-start}
.page{position:relative;flex:none;background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.1),0 14px 36px rgba(0,0,0,.16)}
.cuts{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.cuts line{stroke:#000;stroke-width:.2;stroke-linecap:butt}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
.v{position:relative;display:flex;overflow:hidden;font-size:calc(var(--k,1)*1mm);line-height:1.3;overflow-wrap:anywhere;text-align:start;--vs:1}
.v-single{position:absolute;left:0;top:0}
.v-dl{flex-direction:row}
.v-a6{flex-direction:column;--vs:.84}
.v-insert{--vs:.5}
.v-main{flex:1 1 0;min-width:0;min-height:0;position:relative;overflow:hidden;display:grid;padding:7em 8em 6em;row-gap:3em}
.v-dl .v-main{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto 1fr auto;grid-template-areas:"top top" "body qr" "foot foot";column-gap:6em}
.v-a6 .v-main{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr auto auto;grid-template-areas:"top" "body" "qr" "foot";padding:7em 7em 5em}
.v-insert .v-main{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr auto;grid-template-areas:"top" "body" "foot";padding:6em 7em 5em;row-gap:2.4em}
.v-top{grid-area:top;display:flex;align-items:center;gap:3em;min-width:0}
.v-logo{height:8em;width:auto;max-width:22em;object-fit:contain;flex:none}
.v-body{grid-area:body;min-width:0;min-height:0}
.v-qrbox{grid-area:qr;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:1.6em}
.v-a6 .v-qrbox{flex-direction:row;justify-content:flex-start;align-items:center;gap:4em}
.v-qrbox svg{display:block;width:23em;height:23em;flex:none}
.v-a6 .v-qrbox svg{width:20em;height:20em}
.v-foot{grid-area:foot;min-width:0}
.v-num{font-size:calc(var(--vs)*20em);line-height:1}
.v-value[data-len=mid] .v-num{font-size:calc(var(--vs)*12.5em)}
.v-value[data-len=long] .v-num{font-size:calc(var(--vs)*7.2em);line-height:1.1}
.v-value{display:flex;align-items:baseline;flex-wrap:wrap;column-gap:.3em}
.v-code{direction:ltr;unicode-bidi:isolate;white-space:nowrap}
.v-stub{flex:none;position:relative;overflow:hidden;display:flex;flex-direction:column;gap:1.6em;padding:7em 5em 6em}
.v-dl .v-stub{width:46em}
.v-stub>*{min-width:0}
.v-stub-biz{font-size:2.6em;line-height:1.15}
.v-stub-label{font-size:1.9em;line-height:1.2}
.v-stub-value{font-size:5.6em;line-height:1.05}
.v-stub-value[data-len=mid]{font-size:3.8em}
.v-stub-value[data-len=long]{font-size:2.7em;line-height:1.15}
.v-stub-code .v-code{font-size:2.2em}
.v-stub-to{font-size:2.6em;line-height:1.15}
.v-stub-exp{font-size:2em;line-height:1.25}
.v-a6 .v-stub{height:38em;padding:4.5em 7em;display:grid;grid-template-columns:minmax(0,1fr) 27em;column-gap:6em;row-gap:.7em;align-content:center;justify-items:stretch}
.v-a6 .v-stub>*{grid-column:1}
.v-a6 .v-stub .v-tick{grid-column:2;grid-row:1/7;align-self:end;margin:0;grid-template-columns:minmax(0,1fr)}
.v-a6 .v-stub .v-tick i{grid-row:auto;width:4.6em;height:4.6em}
.v-a6 .v-stub .v-tick u{height:4em}
.v-perf{flex:none;position:relative;z-index:2}
.v-dl .v-perf{width:0;border-inline-start:.35em dashed var(--perf,currentColor)}
.v-a6 .v-perf{height:0;border-top:.35em dashed var(--perf,currentColor)}
.v-scissors{position:absolute;width:5em;height:5em;color:var(--perf,currentColor);background:var(--bg-perf,transparent);border-radius:50%;padding:.4em}
.v-dl .v-scissors{top:5em;inset-inline-start:-2.5em;transform:rotate(90deg)}
.v-a6 .v-scissors{inset-inline-start:7em;top:-2.5em}
.v-scissors svg{width:100%;height:100%;display:block}
.v-tick{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:end;gap:.6em 2em;margin-top:auto}
.v-tick i{display:block;grid-row:1/3;width:5.6em;height:5.6em;border:.35em solid currentColor}
.v-tick span{align-self:end}
.v-tick u{text-decoration:none;border-bottom:.3em solid currentColor;height:3.4em}
@media print{
  html,body{width:var(--page-w);height:auto}
  body{background:none;padding:0;min-height:0}
  .pages{display:block}
  .page{box-shadow:none}
  .page+.page{break-before:page}
  .screen-only{display:none}
}`;

// Shrink the long text (messages, terms, names) of each voucher until the voucher fits.
const FIT_SCRIPT = `(function(){function fit(){var bad=0,low=1;document.querySelectorAll('.v').forEach(function(v){var fits=v.querySelectorAll('.fit');var parts=[v.querySelector('.v-main'),v.querySelector('.v-stub')].filter(Boolean);function over(){return parts.some(function(p){var r=p.getBoundingClientRect(),cs=getComputedStyle(p),pb=parseFloat(cs.paddingBottom)*.4,ps=parseFloat(cs.paddingLeft)*.4;return Array.prototype.some.call(p.children,function(c){var q=c.getBoundingClientRect();return q.bottom>r.bottom-pb+1||q.right>r.right-ps+1||q.left<r.left+ps-1;});});}
fits.forEach(function(e){e.style.fontSize='';e.__b=parseFloat(getComputedStyle(e).fontSize);});var s=1;while(over()&&s>0.55&&fits.length){s=Math.round((s-0.04)*100)/100;fits.forEach(function(e){e.style.fontSize=(e.__b*s)+'px';});}
v.setAttribute('data-scale',String(s));if(s<low)low=s;if(over())bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');document.documentElement.setAttribute('data-min-scale',String(low));}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

export function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

export function pickPaper(id) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return paper;
}

/** The Google Fonts link for some themes. Arabic fonts are added only for right-to-left pages. */
export function fontLink(themes, rtl = false) {
  const families = [...new Set(themes.flatMap((t) => [...(t.fonts || []), ...(rtl ? t.fontsRtl || [] : [])]))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** Only an https address or an image data URI may become an <img> source. */
export function safeLogo(src) {
  return typeof src === 'string' && /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+)$/.test(src) ? src : '';
}

const SCISSORS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.6 7.6 20 18M8.6 16.4 20 6"/></svg>';

/** Everything the voucher markup needs, worked out once per document. */
export function makeContext(doc) {
  const lang = doc.lang || 'en';
  const locale = isLocale(doc.voucher.locale) ? doc.voucher.locale : isLocale(lang) ? lang : 'en';
  const labels = labelsFor(lang, doc.labels);
  const value = valueParts(doc.voucher, locale, labels);
  return {
    doc, lang, locale, labels, value,
    dir: langDir(lang),
    line: valueLine(doc.voucher, locale, labels),
    title: doc.voucher.title || labels.voucher,
    expiry: expiryLine(doc, locale, labels),
    qr: doc.qr !== false,
    logo: safeLogo(doc.business.logo),
  };
}

const lenClass = (s) => { const n = [...String(s)].length; return n <= 6 ? 'short' : n <= 18 ? 'mid' : 'long'; };
const pad = (n, total) => String(n).padStart(String(total).length < 2 ? 2 : String(total).length, '0');

/** One voucher. `v` is { n, code, to, from, message }. */
export function voucherHtml(ctx, v, formatId, theme, { k = 1, total = 1, style = '', single = false } = {}) {
  const { doc, labels, value } = ctx;
  const f = FORMATS[formatId];
  const biz = doc.business;
  const dark = theme.swatch?.qr?.dark || '#111';
  const light = theme.swatch?.qr?.light || '#fff';
  const qr = formatId === 'insert' ? '' : `<div class="v-qrbox">${ctx.qr ? qrSvg(v.code, { dark, light }) : ''}${qrCaption(ctx, v)}</div>`;
  const who = [
    v.to ? `<span class="v-to"><i>${esc(labels.to)}</i> <b class="fit" dir="auto">${esc(v.to)}</b></span>` : '',
    v.from ? `<span class="v-from"><i>${esc(labels.from)}</i> <b class="fit" dir="auto">${esc(v.from)}</b></span>` : '',
  ].join('');
  const contact = [biz.address, biz.contact].filter(Boolean).map((t) => `<span dir="auto">${esc(t)}</span>`).join('<em aria-hidden="true"> · </em>');
  const top = `<header class="v-top">${ctx.logo ? `<img class="v-logo" src="${esc(ctx.logo)}" alt="">` : ''}<span class="v-biz" dir="auto">${esc(biz.name)}</span></header>`;
  const kind = esc(ctx.title);
  const body = `<div class="v-body">
<p class="v-kind" dir="auto">${kind}</p>
<div class="v-value" data-len="${lenClass(value.main)}"><span class="v-num${lenClass(value.main) === 'long' ? ' fit' : ''}" dir="auto">${esc(value.main)}</span>${value.tail ? `<span class="v-tail" dir="auto">${esc(value.tail)}</span>` : ''}</div>
${doc.voucher.description ? `<p class="v-desc" dir="auto">${esc(doc.voucher.description)}</p>` : ''}
${who ? `<p class="v-who">${who}</p>` : ''}
${v.message ? `<p class="v-msg fit" dir="auto">${esc(v.message)}</p>` : ''}
</div>`;
  const codeLine = formatId === 'insert'
    ? `<p class="v-no">№ ${esc(pad(v.n, total))}</p><p class="v-how" dir="auto">${esc(labels.redeemHow)}</p>`
    : '';
  const foot = `<footer class="v-foot">
${formatId === 'insert' ? '' : `<p class="v-expiry" dir="auto">${esc(ctx.expiry)}</p>`}
${formatId === 'insert' ? '' : (doc.terms ? `<p class="v-terms fit" dir="auto">${esc(doc.terms)}</p>` : '')}
${codeLine}
${contact ? `<p class="v-contact">${contact}</p>` : ''}
</footer>`;
  const stub = f.stub === 'none' ? '' : `<div class="v-perf" aria-hidden="true"><span class="v-scissors">${SCISSORS}</span></div>
<aside class="v-stub">
<p class="v-stub-biz fit" dir="auto">${esc(biz.name)}</p>
<p class="v-stub-label">${esc(labels.shopCopy)} · № ${esc(pad(v.n, total))}</p>
<p class="v-stub-value" data-len="${lenClass(ctx.line)}" dir="auto">${esc(ctx.line)}</p>
<p class="v-stub-code"><span class="v-code">${esc(v.code)}</span></p>
${v.to ? `<p class="v-stub-to fit" dir="auto">${esc(labels.to)} ${esc(v.to)}</p>` : ''}
<p class="v-stub-exp" dir="auto">${esc(ctx.expiry)}</p>
<p class="v-tick"><i></i><span>${esc(labels.redeemedOn)}</span><u></u></p>
</aside>`;
  const cls = `v v-${formatId}${single ? ' v-single' : ''} theme-${theme.id}`;
  const w = f.w * k;
  const h = f.h * k;
  return `<article class="${cls}" dir="${ctx.dir}" lang="${esc(ctx.lang)}" data-code="${esc(v.code)}" style="--k:${+k.toFixed(4)};width:${mm(w)};height:${mm(h)}${style}">
<div class="v-main">${top}${body}${qr}${foot}</div>
${stub}
</article>`;
}

function qrCaption(ctx, v) {
  return `<p class="v-codebox"><span class="v-codelab">${esc(ctx.labels.code)}</span><span class="v-code">${esc(v.code)}</span></p>`;
}

/** The full HTML document around some pages. */
export function documentHtml({ ctx, themes, pageW, pageH, pageSize, body, webfonts = true, title }) {
  const css = themes.map((t) => t.css).join('\n');
  return `<!doctype html>
<html lang="${esc(ctx.lang)}" dir="${ctx.dir}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title || ctx.doc.business.name)}</title>
${webfonts ? fontLink(themes, ctx.dir === 'rtl') : ''}
<style>
@page{size:${pageSize || `${mm(pageW)} ${mm(pageH)}`};margin:0}
:root{--page-w:${mm(pageW)};--page-h:${mm(pageH)}}
${BASE_CSS}
${css}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** One voucher per page, at the real size of the format (DL or A6). */
export function renderSingles(ctx, issued, formatId, theme, { webfonts = true } = {}) {
  const f = FORMATS[formatId];
  const total = issued.length;
  const pages = issued.map((v) => `<section class="page" data-page style="width:${mm(f.w)};height:${mm(f.h)}">${voucherHtml(ctx, v, formatId, theme, { total, single: true })}</section>`);
  return documentHtml({ ctx, themes: [theme], pageW: f.w, pageH: f.h, body: `<main class="pages">\n${pages.join('\n')}\n</main>`, webfonts, title: `${ctx.doc.business.name} · ${f.label}` });
}

/** Cut marks for a grid: short ticks in the margin, in line with every cut. All in millimetres. */
function cutMarks(g) {
  const { sheet, cw, ch, x0, y0, paper } = g;
  const gap = 2.5;
  const len = 6;
  const xs = Array.from({ length: sheet.cols + 1 }, (_, i) => x0 + i * cw);
  const ys = Array.from({ length: sheet.rows + 1 }, (_, j) => y0 + j * ch);
  const lines = [];
  for (const x of xs) {
    lines.push([x, y0 - gap - len, x, y0 - gap]);
    lines.push([x, ys.at(-1) + gap, x, ys.at(-1) + gap + len]);
  }
  for (const y of ys) {
    lines.push([x0 - gap - len, y, x0 - gap, y]);
    lines.push([xs.at(-1) + gap, y, xs.at(-1) + gap + len, y]);
  }
  const l = lines.map(([a, b, c, d]) => `<line x1="${+a.toFixed(2)}" y1="${+b.toFixed(2)}" x2="${+c.toFixed(2)}" y2="${+d.toFixed(2)}"/>`).join('');
  return `<svg class="cuts" viewBox="0 0 ${paper.w} ${paper.h}" aria-hidden="true">${l}</svg>`;
}

/** A sheet of vouchers on A4 or Letter, with cut marks. Sheets fill left to right, top to bottom. */
export function renderSheets(ctx, issued, sheetId, paperId, theme, { webfonts = true } = {}) {
  const g = sheetGeometry(sheetId, paperId);
  const { sheet, paper } = g;
  const total = issued.length;
  const pages = [];
  for (let i = 0; i < issued.length; i += g.perPage) {
    const cells = issued.slice(i, i + g.perPage).map((v, j) => {
      const col = j % sheet.cols;
      const row = Math.floor(j / sheet.cols);
      return voucherHtml(ctx, v, sheet.format, theme, { k: g.scale, total, single: true, style: `;left:${mm(g.x0 + col * g.cw)};top:${mm(g.y0 + row * g.ch)}` });
    });
    pages.push(`<section class="page" data-page style="width:${mm(paper.w)};height:${mm(paper.h)}">${cutMarks(g)}\n${cells.join('\n')}\n</section>`);
  }
  return documentHtml({ ctx, themes: [theme], pageW: paper.w, pageH: paper.h, body: `<main class="pages">\n${pages.join('\n')}\n</main>`, webfonts, title: `${ctx.doc.business.name} · ${sheet.label}` });
}

/** The same first voucher in several themes, side by side, for choosing. */
export function renderPreview(ctx, issued, themeIds, formatId, { webfonts = true } = {}) {
  const themes = themeIds.map(pickTheme);
  const f = FORMATS[formatId];
  const first = issued[0];
  const body = `<main class="pages">\n${themes
    .map((t) => `<figure class="preview">${voucherHtml(ctx, first, formatId, t, { total: issued.length })}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n')}\n</main>`;
  return documentHtml({ ctx, themes, pageW: f.w, pageH: f.h, body, webfonts, title: `${ctx.doc.business.name} · themes` });
}

export { DEFAULT_THEME, THEME_IDS, SHEETS };
