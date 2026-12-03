// The QR encoder is checked against an independent decoder, jsQR (a dev dependency).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qrMatrix, qrSvg } from '../skills/voucher-md/scripts/lib/qr.mjs';
import { makeCodes } from '../skills/voucher-md/scripts/lib/codes.mjs';

let jsQR = null;
try {
  jsQR = (await import('jsqr')).default;
} catch {
  /* jsqr not installed: the decode tests skip */
}

function decode(matrix, scale = 4) {
  const quiet = 4;
  const n = (matrix.length + quiet * 2) * scale;
  const px = new Uint8ClampedArray(n * n * 4).fill(255);
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (!dark) return;
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const i = (((y + quiet) * scale + dy) * n + (x + quiet) * scale + dx) * 4;
        px[i] = px[i + 1] = px[i + 2] = 0;
      }
    }
  }));
  return jsQR(px, n, n);
}

// The encoder is copied from menu-md (github.com/isatimur/menu-md), with its jsQR test.
// Voucher codes are the samples that matter here.
const SAMPLES = [
  ...makeCodes({ seed: 'qr', secret: 's', prefix: 'KILN', count: 3 }),
  ...makeCodes({ seed: 'qr', secret: 's', prefix: '', count: 2 }),
  'https://x.co',
  'https://lune-basse.example/menu',
  'https://isatimur.github.io/menu-md/examples/izakaya-kumo-web.html',
  'Café · menu · 日本語',
  `https://menu.example/${'a'.repeat(120)}`,
  `https://menu.example/${'b'.repeat(190)}`,
];

for (const text of SAMPLES) {
  test(`QR decodes back to the same text (${text.length} chars)`, { skip: !jsQR && 'jsqr not installed' }, () => {
    const m = qrMatrix(text);
    const result = decode(m);
    assert.ok(result, 'decoder found no QR code');
    assert.equal(result.data, text);
  });
}

test('QR picks the smallest version that fits', () => {
  assert.equal(qrMatrix('https://x.co').length, 21); // version 1
  assert.equal(qrMatrix(`https://menu.example/${'b'.repeat(190)}`).length, 57); // version 10
});

test('QR rejects text longer than version 10 holds', () => {
  assert.throws(() => qrMatrix('x'.repeat(214)), /too long/);
});

test('QR SVG has a quiet zone and a white tile', () => {
  const svg = qrSvg('https://x.co');
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('viewBox="0 0 29 29"'));
  assert.ok(svg.includes('fill="#fff"'));
});
