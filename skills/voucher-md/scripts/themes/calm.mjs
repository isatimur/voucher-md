// Calm: spa. A pale mist-green card with water ripples, light type with room to breathe,
// a pill for the code and a rounded pebble for the stub. Everything is quiet and low in contrast.

const T = '.theme-calm';
const INK = '#1e4044';
const SOFT = '#4f7377';
const SERIF = '"Fraunces","Cormorant Garamond","Iowan Old Style",Georgia,"Tajawal","Noto Naskh Arabic",serif';
const SANS = '"Outfit","Avenir Next","Helvetica Neue","Tajawal","Noto Naskh Arabic",system-ui,sans-serif';
const RIPPLE = 'repeating-radial-gradient(circle at var(--rx,100%) var(--ry,100%),transparent 0,transparent 7.5mm,rgba(47,106,108,.13) 7.5mm,rgba(47,106,108,.13) 7.8mm)';

export default {
  id: 'calm',
  label: 'Spa calm',
  mood: 'Mist green, water ripples, light type and plenty of air. Spas, massage, yoga, wellbeing.',
  fonts: ['Fraunces:opsz,wght@9..144,300;9..144,400', 'Outfit:wght@300;400;500'],
  fontsRtl: ['Tajawal:wght@300;400;500'],
  swatch: { accent: '#2f6a6c', tillInk: '#fff', display: '"Fraunces",Georgia,serif', qr: { dark: '#1e4044', light: '#fff' } },
  css: `
${T}{background:${RIPPLE},linear-gradient(160deg,#eef5f2 0%,#dfeceb 55%,#cfe2e2 100%);color:${INK};font-family:${SANS};--rx:96%;--ry:112%;--perf:#6f9a9a;--bg-perf:#e3eeed}
${T}.v-a6{--rx:110%;--ry:92%}
${T}[dir=rtl]{--rx:4%}
${T}[dir=rtl] *{letter-spacing:0!important;text-transform:none!important}
${T} .v-main{padding-inline-start:10em}
${T}.v-insert .v-main{padding-inline-start:8em}
${T} .v-top{justify-content:flex-start}
${T} .v-biz{font:300 2.6em/1.2 ${SANS};letter-spacing:.32em;text-transform:uppercase;color:${SOFT}}
${T} .v-logo{opacity:.85}
${T} .v-body{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1.7em}
${T} .v-kind{font:300 2.5em/1 ${SANS};letter-spacing:.3em;text-transform:lowercase;color:${SOFT}}
${T} .v-value{align-items:baseline;column-gap:.5em}
${T} .v-num{font-family:${SERIF};font-weight:300;letter-spacing:-.03em;color:${INK}}
${T} .v-tail{font:300 italic 5em/1 ${SERIF};color:#2f6a6c}
${T} .v-desc{font:300 3em/1.25 ${SERIF};color:${SOFT}}
${T} .v-who{display:flex;gap:3em;flex-wrap:wrap;font:300 2.5em/1.25 ${SANS};color:${SOFT}}
${T} .v-who i{font-style:normal;letter-spacing:.2em;text-transform:lowercase;margin-inline-end:.4em}
${T} .v-who b{font:400 1.2em/1.1 ${SERIF};color:${INK}}
${T} .v-msg{font:300 italic 3.2em/1.4 ${SERIF};color:${INK};max-width:96%}
${T} .v-qrbox{align-self:end}
${T} .v-qrbox svg{border-radius:1.6em;box-shadow:0 .2em 1.2em rgba(30,64,68,.18)}
${T} .v-codebox{display:flex;flex-direction:column;align-items:center;gap:.8em}
${T}.v-a6 .v-codebox{align-items:flex-start}
${T} .v-codelab{font:300 1.9em/1 ${SANS};letter-spacing:.3em;text-transform:lowercase;color:${SOFT}}
${T} .v-code{display:inline-block;background:rgba(255,255,255,.7);border:.2em solid rgba(47,106,108,.4);border-radius:3em;padding:.7em 1.8em;font:400 2.2em/1.2 ${SANS};letter-spacing:.1em;color:${INK}}
${T} .v-foot{display:flex;flex-direction:column;gap:.8em}
${T} .v-expiry{font:400 2.4em/1.2 ${SANS};letter-spacing:.12em;color:#2f6a6c}
${T} .v-terms{font:300 2.15em/1.35 ${SANS};color:${SOFT}}
${T} .v-contact{font:300 2.2em/1.3 ${SANS};letter-spacing:.04em;color:${SOFT}}
${T} .v-contact em{font-style:normal;opacity:.6}
${T} .v-no{font:300 2em/1 ${SANS};letter-spacing:.2em;color:${SOFT}}
${T} .v-how{font:300 italic 2.6em/1.3 ${SERIF};color:${SOFT}}
${T} .v-stub{background:rgba(255,255,255,.55);color:${INK};align-items:flex-start;justify-content:center;border-radius:4em 0 0 4em;margin:3.5em 0 3.5em 0}
${T}.v-a6 .v-stub{border-radius:4em 4em 0 0;margin:0 3.5em}
${T}[dir=rtl].v-dl .v-stub{border-radius:0 4em 4em 0}
${T} .v-stub-biz{font:300 2.3em/1.2 ${SANS};letter-spacing:.26em;text-transform:uppercase;color:${SOFT}}
${T} .v-stub-label{font:300 1.8em/1.2 ${SANS};letter-spacing:.2em;color:${SOFT}}
${T} .v-stub-value{font-family:${SERIF};font-weight:300;color:${INK}}
${T} .v-stub-code .v-code{font-size:1.9em;padding:.5em 1.2em}
${T} .v-stub-to{font:300 italic 3em/1.15 ${SERIF}}
${T} .v-stub-exp{font:300 1.9em/1.25 ${SANS};letter-spacing:.08em;color:${SOFT}}
${T} .v-tick{color:#2f6a6c;font:300 2em/1 ${SANS}}
`,
};
