// The till page: one HTML file that works offline. Type a code, see the voucher, mark it
// redeemed. Marks live in this browser's localStorage, on this device only.
//
// The page holds the list of issued codes so it can tell a real code from a typo. It does not
// hold the secret. Keep the file private: anyone who opens it can read every code.

import { createHash } from 'node:crypto';
import { esc } from './text.mjs';
import { normalizeCode } from './codes.mjs';

const UI_KEYS = ['tillTitle', 'tillHint', 'check', 'clear', 'valid', 'notFound', 'alreadyRedeemed', 'expiredOn', 'redeem', 'redeemAnyway', 'undo', 'justRedeemed', 'progress', 'redeemedList', 'nothingYet', 'exportCsv', 'reset', 'resetConfirm', 'noStorage', 'deviceNote', 'code', 'to', 'from', 'value', 'expires'];

/** A short id for this batch: the same codes always give the same id, so marks survive a re-render. */
export function batchId(issued) {
  return createHash('sha256').update(issued.map((v) => v.code).join('\n')).digest('hex').slice(0, 12);
}

/** JSON that is safe inside a <script> element. */
function scriptJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

const CSS = `
:root{--bg:#f6f5f1;--ink:#17181b;--accent:#1f5fbf;--muted:#5c5f66;--card:#fff;--line:#d9d7d0;--ok:#16794a;--warn:#a15c00;--bad:#b3261e}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.45 system-ui,-apple-system,"Segoe UI","Noto Naskh Arabic",sans-serif}
header{background:var(--accent);color:#fff;padding:18px 20px}
header h1{margin:0;font-size:20px;line-height:1.2}
header p{margin:2px 0 0;opacity:.85;font-size:14px}
main{max-width:640px;margin:0 auto;padding:20px 16px 48px}
form{display:flex;gap:8px}
input[type=text]{flex:1;min-width:0;font:600 22px/1.2 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.06em;text-transform:uppercase;padding:14px 14px;border:2px solid var(--ink);border-radius:8px;background:#fff;direction:ltr;text-align:start}
button{font:600 16px/1 inherit;font-family:inherit;padding:14px 18px;border-radius:8px;border:2px solid var(--ink);background:var(--ink);color:#fff;cursor:pointer}
button.quiet{background:#fff;color:var(--ink)}
button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.hint{color:var(--muted);font-size:14px;margin:8px 2px 16px}
#result{min-height:2px}
.card{background:var(--card);border:1px solid var(--line);border-inline-start:8px solid var(--muted);border-radius:8px;padding:16px 18px;margin:0 0 16px}
.card.ok{border-inline-start-color:var(--ok)}.card.warn{border-inline-start-color:var(--warn)}.card.bad{border-inline-start-color:var(--bad)}
.card .status{font-weight:700;font-size:19px}
.card.ok .status{color:var(--ok)}.card.warn .status{color:var(--warn)}.card.bad .status{color:var(--bad)}
.card dl{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:12px 0 4px}
.card dt{color:var(--muted);font-size:14px}.card dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.card .acts{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
.bar{height:8px;background:var(--line);border-radius:4px;overflow:hidden;margin:8px 0 4px}.bar i{display:block;height:100%;background:var(--accent);width:0}
h2{font-size:16px;margin:28px 0 8px}
ul{list-style:none;padding:0;margin:0}
li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line);font-size:15px}
li code{font:600 14px ui-monospace,Menlo,Consolas,monospace;direction:ltr;unicode-bidi:isolate}
li span{color:var(--muted);text-align:end}
.tools{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}
.note{color:var(--muted);font-size:13px;margin-top:14px}
.warnbar{background:#fff1d6;border:1px solid #e3b85c;border-radius:8px;padding:10px 12px;margin:0 0 14px;font-size:14px}
`;

const SCRIPT = `(function(){
var D=JSON.parse(document.getElementById('till-data').textContent);
var L=D.labels,KEY='voucher-md:'+D.id,store=null,mem={};
try{localStorage.setItem(KEY+':t','1');localStorage.removeItem(KEY+':t');store=localStorage;}catch(e){}
var $=function(id){return document.getElementById(id);};
function norm(s){return String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');}
function load(){if(!store)return mem;try{return JSON.parse(store.getItem(KEY)||'{}')||{};}catch(e){return {};}}
function save(m){if(store){store.setItem(KEY,JSON.stringify(m));}else{mem=m;}}
var byCode={};D.vouchers.forEach(function(v){byCode[norm(v.code)]=v;});
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function when(iso){try{return new Date(iso).toLocaleString(D.locale);}catch(e){return iso;}}
function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function row(dl,k,v){if(!v)return;dl.appendChild(el('dt',0,k));dl.appendChild(el('dd',0,v));}
var current=null;
function show(){
  var res=$('result');res.textContent='';
  var typed=norm($('code').value);
  if(!typed){return;}
  var v=byCode[typed],m=load();
  var card=el('div','card');res.appendChild(card);
  if(!v){card.className='card bad';card.appendChild(el('div','status',L.notFound));current=null;return;}
  current=v;
  var done=m[norm(v.code)];
  var expired=D.expiry!=='none'&&today()>D.expiry;
  var st=el('div','status');card.appendChild(st);
  if(done){card.className='card bad';st.textContent=L.alreadyRedeemed+' '+when(done);}
  else if(expired){card.className='card warn';st.textContent=L.expiredOn+' '+D.expiryDate;}
  else{card.className='card ok';st.textContent=L.valid;}
  var dl=el('dl');card.appendChild(dl);
  row(dl,L.code,v.code);row(dl,L.value,D.valueLine);row(dl,L.to,v.to);row(dl,L.from,v.from);row(dl,L.expires,D.expiryLine);
  var acts=el('div','acts');card.appendChild(acts);
  if(!done){var b=el('button',0,expired?L.redeemAnyway:L.redeem);b.type='button';b.onclick=function(){var mm=load();mm[norm(v.code)]=new Date().toISOString();save(mm);list();show();var ok=el('div','status',L.justRedeemed);ok.style.marginTop='8px';$('result').appendChild(ok);};acts.appendChild(b);}
  else{var u=el('button','quiet',L.undo);u.type='button';u.onclick=function(){var mm=load();delete mm[norm(v.code)];save(mm);list();show();};acts.appendChild(u);}
}
function list(){
  var m=load(),ul=$('done');ul.textContent='';
  var rows=D.vouchers.filter(function(v){return m[norm(v.code)];}).sort(function(a,b){return m[norm(b.code)]<m[norm(a.code)]?-1:1;});
  rows.forEach(function(v){var li=el('li');li.appendChild(el('code',0,v.code));li.appendChild(el('span',0,(v.to?v.to+' · ':'')+when(m[norm(v.code)])));ul.appendChild(li);});
  if(!rows.length){var li=el('li');li.appendChild(el('span',0,L.nothingYet));ul.appendChild(li);}
  $('count').textContent=L.progress.replace('{n}',rows.length).replace('{total}',D.vouchers.length);
  $('fill').style.width=(100*rows.length/D.vouchers.length)+'%';
}
function cell(s){s=String(s==null?'':s);if(/^[=+\\-@\\t\\r]/.test(s))s="'"+s;return /[",\\n\\r;]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function exportCsv(){
  var m=load(),out=[['number','code','recipient','from','value','redeemed_at']];
  D.vouchers.forEach(function(v){var t=m[norm(v.code)];if(t)out.push([v.n,v.code,v.to,v.from,D.valueLine,t]);});
  var text='\\uFEFF'+out.map(function(r){return r.map(cell).join(',');}).join('\\r\\n')+'\\r\\n';
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));a.download='redeemed.csv';document.body.appendChild(a);a.click();a.remove();
}
$('form').addEventListener('submit',function(e){e.preventDefault();show();});
var lens={};D.vouchers.forEach(function(v){lens[norm(v.code).length]=1;});
$('code').addEventListener('input',function(){if(lens[norm(this.value).length])show();else $('result').textContent='';});
$('clear').onclick=function(){$('code').value='';$('result').textContent='';$('code').focus();};
$('export').onclick=exportCsv;
$('reset').onclick=function(){if(confirm(L.resetConfirm)){save({});list();show();}};
if(!store){$('nostore').hidden=false;}
list();$('code').focus();
})();`;

/** The till page. `theme.swatch` colours the header; there are no web fonts, so it works offline. */
export function renderTill(ctx, issued, theme) {
  const L = ctx.labels;
  const data = {
    id: batchId(issued),
    locale: ctx.locale,
    labels: Object.fromEntries(UI_KEYS.map((k) => [k, L[k]])),
    valueLine: ctx.line,
    expiry: ctx.doc.expiry,
    expiryDate: ctx.doc.expiry === 'none' ? '' : ctx.doc.expiry,
    expiryLine: ctx.expiry,
    vouchers: issued.map((v) => ({ n: v.n, code: v.code, to: v.to, from: v.from })),
  };
  const accent = theme.swatch?.accent || '#1f5fbf';
  const ink = theme.swatch?.tillInk || '#fff';
  // The accent colour is set by the theme, never by the user.
  return `<!doctype html>
<html lang="${esc(ctx.lang)}" dir="${ctx.dir}" data-fit="ok">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(ctx.doc.business.name)} · ${esc(L.tillTitle)}</title>
<style>${CSS}
:root{--accent:${accent}}header{color:${ink}}</style>
</head>
<body>
<header><h1 dir="auto">${esc(ctx.doc.business.name)} · ${esc(L.tillTitle)}</h1><p dir="auto">${esc(ctx.title)} · ${esc(ctx.line)}</p></header>
<main>
<div id="nostore" class="warnbar" hidden>${esc(L.noStorage)}</div>
<form id="form" autocomplete="off"><input id="code" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="${esc(L.code)}" placeholder="${esc(issued[0]?.code.replace(/[A-Z0-9]/g, 'X') || '')}"><button type="submit">${esc(L.check)}</button><button type="button" class="quiet" id="clear">${esc(L.clear)}</button></form>
<p class="hint">${esc(L.tillHint)}</p>
<div id="result" aria-live="polite"></div>
<h2>${esc(L.redeemedList)}</h2>
<p id="count"></p><div class="bar" aria-hidden="true"><i id="fill"></i></div>
<ul id="done"></ul>
<div class="tools"><button type="button" class="quiet" id="export">${esc(L.exportCsv)}</button><button type="button" class="quiet" id="reset">${esc(L.reset)}</button></div>
<p class="note">${esc(L.deviceNote)}</p>
</main>
<script type="application/json" id="till-data">${scriptJson(data)}</script>
<script>${SCRIPT}</script>
</body>
</html>
`;
}

export { normalizeCode };
