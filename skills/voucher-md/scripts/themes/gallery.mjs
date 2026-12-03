// Gallery: minimal. White, black, hairline rules and a lot of room, like the label beside a
// painting. A grotesque for facts, a serif italic for the message, one small red dot.

const T = '.theme-gallery';
const INK = '#111';
const MUTE = '#6d6d6d';
const RED = '#e5372a';
const SANS = '"Instrument Sans","Helvetica Neue","Arial","IBM Plex Sans Arabic","Noto Sans Arabic",system-ui,sans-serif';
const SERIF = '"Instrument Serif","Newsreader","Times New Roman","IBM Plex Sans Arabic",serif';
const MONO = '"IBM Plex Mono","SF Mono",ui-monospace,Menlo,Consolas,monospace';

export default {
  id: 'gallery',
  label: 'Gallery minimal',
  mood: 'White, black hairlines and one red dot, like a museum wall label. Galleries, studios, design shops.',
  fonts: ['Instrument+Sans:wght@400;500;600', 'Instrument+Serif:ital@0;1', 'IBM+Plex+Mono:wght@400;500'],
  fontsRtl: ['IBM+Plex+Sans+Arabic:wght@300;400;600'],
  swatch: { accent: '#111111', tillInk: '#fff', display: '"Instrument Sans",system-ui,sans-serif', qr: { dark: '#111', light: '#fff' } },
  css: `
${T}{background:#fff;color:${INK};font-family:${SANS};--perf:${INK};--bg-perf:#fff;outline:.15em solid #e3e3e3;outline-offset:-.15em}
${T}[dir=rtl] *{letter-spacing:0!important;text-transform:none!important}
${T} .v-top{justify-content:space-between;padding-bottom:2.4em;border-bottom:.15em solid ${INK}}
${T} .v-top::after{content:"";width:2.2em;height:2.2em;border-radius:50%;background:${RED};flex:none}
${T} .v-biz{font:600 2.7em/1.1 ${SANS};letter-spacing:.01em;margin-inline-end:auto}
${T} .v-logo{filter:grayscale(1)}
${T} .v-body{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1.4em}
${T} .v-kind{font:500 2.2em/1 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${MUTE}}
${T} .v-value{align-items:baseline;column-gap:.5em}
${T} .v-num{font-family:${SANS};font-weight:500;letter-spacing:-.055em;line-height:.95}
${T} .v-tail{font:400 italic 5em/1 ${SERIF};color:${MUTE}}
${T} .v-desc{font:400 italic 3.2em/1.2 ${SERIF};color:#333}
${T} .v-who{display:grid;grid-template-columns:auto 1fr;gap:.6em 2.4em;font:400 2.5em/1.25 ${SANS};align-items:baseline;padding-top:1.4em;border-top:.1em solid #bbb;min-width:50%}
${T} .v-who span{display:contents}
${T} .v-who i{font-style:normal;font-size:.8em;letter-spacing:.12em;text-transform:uppercase;color:${MUTE}}
${T} .v-who b{font-weight:500}
${T} .v-msg{font:400 italic 3.5em/1.25 ${SERIF};color:#222;max-width:94%}
${T} .v-qrbox{align-self:end}
${T} .v-codebox{display:flex;flex-direction:column;align-items:flex-start;gap:.6em}
${T} .v-codelab{font:500 1.9em/1 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${MUTE}}
${T} .v-code{font:500 2.2em/1.2 ${MONO};letter-spacing:.02em}
${T} .v-foot{display:flex;flex-direction:column;gap:.8em;padding-top:2em;border-top:.1em solid #bbb}
${T} .v-expiry{font:500 2.3em/1.2 ${SANS}}
${T} .v-terms{font:400 2.1em/1.35 ${SANS};color:${MUTE}}
${T} .v-contact{font:400 2.2em/1.3 ${SANS};color:#333}
${T} .v-contact em{font-style:normal;color:#aaa}
${T} .v-no{font:500 2em/1 ${MONO};color:${MUTE}}
${T} .v-how{font:400 italic 2.8em/1.25 ${SERIF};color:#333}
${T} .v-stub{background:#f4f4f2;color:${INK};align-items:flex-start;justify-content:flex-start;gap:1.5em}
${T} .v-stub-biz{font:600 2.4em/1.15 ${SANS}}
${T} .v-stub-label{font:500 1.8em/1.2 ${SANS};letter-spacing:.12em;text-transform:uppercase;color:${MUTE}}
${T} .v-stub-value{font-family:${SANS};font-weight:500;letter-spacing:-.04em}
${T} .v-stub-code .v-code{font-size:1.95em}
${T} .v-stub-to{font:400 italic 3.2em/1.1 ${SERIF}}
${T} .v-stub-exp{font:400 1.9em/1.25 ${SANS};color:${MUTE}}
${T} .v-tick{font:400 2em/1 ${SANS}}
`,
};
