// CSV in and out. Reading handles quotes, a byte order mark, and comma or semicolon
// separators. Writing guards against spreadsheet formulas.

/** Parse CSV text to an array of rows (arrays of strings). Blank lines are skipped. */
export function parseCsv(text) {
  let src = String(text ?? '');
  if (src.charCodeAt(0) === 0xfeff) src = src.slice(1);
  const firstLine = src.split(/\r?\n/, 1)[0];
  const sep = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (quoted) throw new Error('the CSV has a quote that never closes');
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

const HEADERS = {
  to: ['to', 'name', 'recipient', 'recipient name', 'para', 'destinatário', 'destinatario', 'pour', 'für', 'إلى', 'المستلم'],
  from: ['from', 'sender', 'de', 'von', 'من'],
  message: ['message', 'note', 'mensagem', 'mensaje', 'nachricht', 'رسالة'],
};

/** Read recipients from CSV text. The first row names the columns: to, from, message. */
export function recipientsFromCsv(text) {
  const rows = parseCsv(text);
  if (!rows.length) throw new Error('the recipients CSV is empty');
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = {};
  for (const [key, names] of Object.entries(HEADERS)) col[key] = head.findIndex((h) => names.includes(h));
  if (Object.values(col).every((i) => i === -1)) {
    throw new Error('the recipients CSV needs a first row with column names: to, from, message');
  }
  return rows.slice(1).map((r) => {
    const out = {};
    for (const [key, i] of Object.entries(col)) if (i !== -1 && (r[i] ?? '').trim() !== '') out[key] = r[i].trim();
    return out;
  });
}

/** One CSV cell. A cell that starts with = + - @ gets a leading apostrophe so a spreadsheet shows it as text. */
export function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Rows to CSV text, with a byte order mark so Excel reads UTF-8 and CRLF line ends. */
export function toCsv(rows) {
  return '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
