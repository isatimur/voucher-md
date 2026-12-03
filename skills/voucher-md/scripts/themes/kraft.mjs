// Kraft: café. Brown packing paper, espresso ink, a green rubber stamp for the value,
// typewriter labels and a handwritten message. Left-aligned, like a tag on a parcel.

const T = '.theme-kraft';
const INK = '#2b1d12';
const GREEN = '#1d5a45';
const TAPE = '#f5efe2';
const FIBRE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .28 0 0 0 0 .17 0 0 0 0 .08 0 0 0 .34 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;
const SLAB = '"Zilla Slab","Rokkitt","Roboto Slab","Noto Kufi Arabic",Georgia,serif';
const TYPE = '"Courier Prime","Courier New","Noto Kufi Arabic",ui-monospace,monospace';
const HAND = '"Caveat","Segoe Print","Bradley Hand","Noto Kufi Arabic",cursive';

export default {
  id: 'kraft',
  label: 'Café kraft',
  mood: 'Brown packing paper, a green rubber stamp, typewriter labels and handwriting. Cafés, bakeries, markets.',
  fonts: ['Zilla+Slab:wght@500;700', 'Courier+Prime:wght@400;700', 'Caveat:wght@500;600'],
  fontsRtl: ['Noto+Kufi+Arabic:wght@400;700'],
  swatch: { accent: '#6d4a2b', tillInk: '#fff', display: '"Zilla Slab",Georgia,serif', qr: { dark: '#2b1d12', light: '#fff' } },
  css: `
${T}{background:${FIBRE},#c6a273;color:${INK};font-family:${TYPE};--perf:${INK};--bg-perf:#c6a273}
${T}[dir=rtl] *{letter-spacing:0!important;text-transform:none!important}
${T} .v-main::before{content:"";position:absolute;inset:3em;border:.28em dashed rgba(43,29,18,.5);border-radius:1.6em;pointer-events:none}
${T} .v-top{justify-content:flex-start}
${T} .v-biz{font:700 3em/1.1 ${SLAB};letter-spacing:.04em;color:${INK}}
${T} .v-body{display:flex;flex-direction:column;align-items:flex-start;gap:1.5em}
${T} .v-kind{background:${TAPE};padding:1em 2.4em;font:700 2.4em/1 ${TYPE};letter-spacing:.2em;text-transform:uppercase;transform:rotate(-1.6deg);box-shadow:0 .2em .5em rgba(43,29,18,.28)}
${T} .v-value{display:inline-flex;align-items:baseline;column-gap:.7em;color:${GREEN};border:.6em double ${GREEN};border-radius:1.4em;padding:.7em 1.8em .9em;transform:rotate(-2deg);mix-blend-mode:multiply;margin:.6em 0 .2em .4em;max-width:100%}
${T} .v-num{font-family:${SLAB};font-weight:700;letter-spacing:-.01em}
${T} .v-tail{font:700 4.4em/1 ${TYPE};text-transform:uppercase;letter-spacing:.06em}
${T} .v-desc{font:400 2.9em/1.25 ${TYPE};padding-inline-start:.4em}
${T} .v-who{display:flex;gap:2.6em;flex-wrap:wrap;font:400 2.7em/1.2 ${TYPE};padding-inline-start:.4em}
${T} .v-who i{font-style:normal;text-transform:uppercase;letter-spacing:.14em;font-size:.82em}
${T} .v-who b{font:700 1.15em/1.1 ${SLAB}}
${T} .v-msg{font:500 4.4em/1.02 ${HAND};padding-inline-start:.3em;max-width:96%}
${T} .v-qrbox svg{border-radius:.8em;box-shadow:0 .2em .5em rgba(43,29,18,.3)}
${T} .v-codebox{display:flex;flex-direction:column;align-items:center;gap:.6em}
${T}.v-a6 .v-codebox{align-items:flex-start}
${T} .v-codelab{font:700 1.9em/1 ${TYPE};letter-spacing:.24em;text-transform:uppercase}
${T} .v-code{background:${TAPE};padding:.5em 1em;font:700 2.2em/1.2 ${TYPE};letter-spacing:.03em;box-shadow:0 .2em .4em rgba(43,29,18,.25)}
${T} .v-foot{display:flex;flex-direction:column;gap:.8em}
${T} .v-expiry{font:700 2.4em/1.2 ${TYPE};text-transform:uppercase;letter-spacing:.12em}
${T} .v-terms{font:400 2.1em/1.3 ${TYPE};opacity:.88}
${T} .v-contact{font:600 2.3em/1.3 ${SLAB}}
${T} .v-contact em{font-style:normal;opacity:.6}
${T} .v-no{font:700 2em/1 ${TYPE}}
${T} .v-how{font:500 3.6em/1.05 ${HAND}}
${T} .v-stub{background:${FIBRE},#b58b5a;color:${INK};align-items:flex-start;justify-content:center}
${T} .v-stub-biz{font:700 2.6em/1.15 ${SLAB}}
${T} .v-stub-label{font:700 1.8em/1.2 ${TYPE};letter-spacing:.14em;text-transform:uppercase;opacity:.75}
${T} .v-stub-value{font-family:${SLAB};font-weight:700;color:${GREEN}}
${T} .v-stub-code .v-code{font-size:2em}
${T} .v-stub-to{font:500 3.3em/1 ${HAND}}
${T} .v-stub-exp{font:400 1.9em/1.25 ${TYPE}}
${T} .v-tick{font:400 2em/1 ${TYPE}}
`,
};
