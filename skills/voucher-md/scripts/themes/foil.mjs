// Foil: boutique. Deep bottle-green card, gold foil lettering, a Didone face and tracked capitals.
// Everything is centred and framed by a double gold rule, like a stamped gift card.
// Sizes are in em: inside a voucher 1em is one millimetre at full size.

const T = '.theme-foil';
const GOLD = 'linear-gradient(112deg,#98722c 0%,#f2dd9d 20%,#c69a43 40%,#fff0bd 56%,#b78933 76%,#8a6a2a 100%)';
const FOIL_TEXT = `background-image:${GOLD};-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent`;
const DISPLAY = '"Bodoni Moda","Playfair Display","Didot","Bodoni 72",Georgia,"Amiri","Noto Naskh Arabic",serif';
const LABEL = '"Jost","Futura","Avenir Next","Noto Naskh Arabic",system-ui,sans-serif';
const MONO = '"DM Mono","SF Mono",ui-monospace,Menlo,Consolas,monospace';

export default {
  id: 'foil',
  label: 'Boutique foil',
  mood: 'Bottle-green card, gold foil, a Didone face and wide-set capitals. Gift-shop, jeweller, studio.',
  fonts: ['Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..600', 'Jost:wght@400;500', 'DM+Mono:wght@400;500'],
  fontsRtl: ['Amiri:ital,wght@0,400;0,700;1,400'],
  swatch: { accent: '#0f2b25', tillInk: '#f0dda0', display: '"Bodoni Moda",Georgia,serif', qr: { dark: '#0c211c', light: '#fff' } },
  css: `
${T}{background:radial-gradient(130% 150% at 18% 0%,#17392f 0%,#0d261f 58%,#08181a 100%);color:#e9dfc4;font-family:${LABEL};--perf:#c9a24d;--bg-perf:#0b211b}
${T}[dir=rtl] *{letter-spacing:0!important;text-transform:none!important}
${T} .v-main::before{content:"";position:absolute;inset:3.2em;border:.3em solid transparent;border-image:${GOLD} 1;pointer-events:none}
${T} .v-main::after{content:"";position:absolute;inset:4.8em;border:.1em solid rgba(214,177,92,.5);pointer-events:none}
${T} .v-top{justify-content:center}
${T} .v-biz{${FOIL_TEXT};font:500 2.7em/1.15 ${LABEL};letter-spacing:.36em;text-transform:uppercase;text-align:center}
${T} .v-logo{filter:grayscale(1) brightness(1.6) contrast(.9)}
${T} .v-body{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:1.5em}
${T} .v-kind{font:500 2.4em/1 ${LABEL};letter-spacing:.42em;text-transform:uppercase;color:#cdaa5e}
${T} .v-value{justify-content:center;align-items:baseline;column-gap:.5em}
${T} .v-num{${FOIL_TEXT};font-family:${DISPLAY};font-weight:500;letter-spacing:-.01em;padding:0 .08em}
${T} .v-tail{font:italic 400 5.2em/1 ${DISPLAY};color:#e8cf93}
${T} .v-desc{font:italic 400 3em/1.2 ${DISPLAY};color:#d8cdae}
${T} .v-who{display:flex;gap:2.8em;justify-content:center;flex-wrap:wrap;font:500 2.3em/1.2 ${LABEL};letter-spacing:.22em;text-transform:uppercase;color:#bda26a}
${T} .v-who i{font-style:normal}
${T} .v-who b{font:italic 400 1.5em/1.1 ${DISPLAY};letter-spacing:0;text-transform:none;color:#f3e9cd;margin-inline-start:.4em}
${T} .v-msg{font:italic 400 3.15em/1.3 ${DISPLAY};color:#efe5cb;max-width:92%}
${T} .v-qrbox{align-self:end}
${T} .v-qrbox svg{outline:.3em solid #c9a24d;outline-offset:.5em;margin:.6em}
${T} .v-codebox{display:flex;flex-direction:column;align-items:center;gap:.3em}
${T}.v-a6 .v-qrbox{justify-content:center;gap:5em}
${T}.v-a6 .v-codebox{align-items:flex-start}
${T} .v-codelab{font:500 1.9em/1 ${LABEL};letter-spacing:.34em;text-transform:uppercase;color:#bda26a}
${T} .v-code{font:500 2.3em/1.2 ${MONO};letter-spacing:.04em;color:#f6e8b4}
${T} .v-foot{text-align:center;display:flex;flex-direction:column;gap:.9em}
${T} .v-expiry{font:500 2.3em/1.2 ${LABEL};letter-spacing:.24em;text-transform:uppercase;color:#e1c680}
${T} .v-terms{font:400 2.15em/1.3 ${LABEL};color:#a9a085}
${T} .v-contact{font:400 2.2em/1.3 ${LABEL};letter-spacing:.06em;color:#c9b27a}
${T} .v-contact em{font-style:normal;color:#8b7a4c}
${T} .v-no{font:500 2em/1 ${MONO};color:#bda26a}
${T} .v-how{font:italic 400 2.5em/1.25 ${DISPLAY};color:#d8cdae}
${T} .v-stub{background:#091b17;color:#e3d6b0;text-align:center;align-items:center;justify-content:center}
${T} .v-stub-biz{font:500 2.3em/1.2 ${LABEL};letter-spacing:.28em;text-transform:uppercase;color:#d9bb72}
${T} .v-stub-label{font:400 1.8em/1.2 ${LABEL};letter-spacing:.2em;text-transform:uppercase;color:#8d825f}
${T} .v-stub-value{${FOIL_TEXT};font-family:${DISPLAY};font-weight:500}
${T} .v-stub-code .v-code{font-size:2.1em;color:#f2e2ac}
${T} .v-stub-to{font:italic 400 2.9em/1.15 ${DISPLAY};color:#efe5cb}
${T} .v-stub-exp{font:400 1.9em/1.25 ${LABEL};letter-spacing:.1em;color:#a99f80}
${T} .v-tick{color:#c9a24d;font:400 2em/1 ${LABEL}}
`,
};
