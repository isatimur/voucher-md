// Paper sizes in millimetres, portrait. Voucher sizes are in FORMATS.

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';

// Countries that print on US Letter. Used to pick the default paper from a locale.
const LETTER_REGIONS = new Set(['US', 'CA', 'MX', 'PH', 'CL', 'CO', 'VE', 'CR', 'GT', 'PA', 'DO', 'PR']);

/** The paper a locale usually prints on: Letter in North America, A4 elsewhere. */
export function paperForLocale(locale) {
  const region = String(locale || '').split('-').find((p, i) => i > 0 && /^[A-Za-z]{2}$/.test(p));
  return region && LETTER_REGIONS.has(region.toUpperCase()) ? 'letter' : DEFAULT_PAPER;
}

// Voucher formats, in millimetres. "stub" is the tear-off part the shop keeps.
//   dl  landscape 210 x 99, stub on the end side
//   a6  portrait 105 x 148, stub at the foot
//   insert  A7 landscape 105 x 74, the card that goes in the gift envelope
export const FORMATS = {
  dl: { id: 'dl', w: 210, h: 99, label: 'DL', stub: 'side' },
  a6: { id: 'a6', w: 105, h: 148, label: 'A6', stub: 'foot' },
  insert: { id: 'insert', w: 105, h: 74, label: 'Envelope insert', stub: 'none' },
};

// Sheet layouts: how many of a format sit on one page, in a grid.
export const SHEETS = {
  sheet3: { format: 'dl', cols: 1, rows: 3, label: '3 per sheet (DL)' },
  sheet4: { format: 'a6', cols: 2, rows: 2, label: '4 per sheet (A6)' },
  inserts: { format: 'insert', cols: 2, rows: 4, label: '8 per sheet (inserts)' },
};

export const MARGIN = 12; // mm kept free around a sheet grid, for the cut marks

/** Scale and grid position for a sheet. All numbers in millimetres. */
export function sheetGeometry(sheetId, paperId) {
  const sheet = SHEETS[sheetId];
  const f = FORMATS[sheet.format];
  const p = PAPERS[paperId];
  const scale = Math.min((p.w - 2 * MARGIN) / (sheet.cols * f.w), (p.h - 2 * MARGIN) / (sheet.rows * f.h));
  const cw = f.w * scale;
  const ch = f.h * scale;
  const x0 = (p.w - sheet.cols * cw) / 2;
  const y0 = (p.h - sheet.rows * ch) / 2;
  return { sheet, format: f, paper: p, scale, cw, ch, x0, y0, perPage: sheet.cols * sheet.rows };
}

// Rows of the printable register on each page (landscape paper).
export const REGISTER_ROWS = { a4: 17, letter: 16 };
