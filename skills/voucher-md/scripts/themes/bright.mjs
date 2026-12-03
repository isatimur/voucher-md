// Bright: kids' activities. Sunny yellow, cobalt and coral, fat rounded type, black outlines
// and hard offset shadows, like a sticker book. The value sits on a tilted sticker.

const T = '.theme-bright';
const BLACK = '#14121f';
const YELLOW = '#ffd23c';
const BLUE = '#2748ff';
const CORAL = '#ff5a5f';
const MINT = '#3fd9a3';
const ROUND = '"Fredoka","Baloo 2","Baloo Bhaijaan 2","Nunito","Arial Rounded MT Bold",system-ui,sans-serif';
const FAT = '"Baloo 2","Fredoka","Baloo Bhaijaan 2","Arial Rounded MT Bold",system-ui,sans-serif';
const CONFETTI = `radial-gradient(circle at 12% 18%,${CORAL} 0 1.1mm,transparent 1.2mm),radial-gradient(circle at 88% 12%,${BLUE} 0 .9mm,transparent 1mm),radial-gradient(circle at 46% 6%,${MINT} 0 .9mm,transparent 1mm),radial-gradient(circle at 70% 88%,${CORAL} 0 1mm,transparent 1.1mm),radial-gradient(circle at 40% 24%,${MINT} 0 1.2mm,transparent 1.3mm),radial-gradient(circle at 56% 92%,${BLUE} 0 .8mm,transparent .9mm)`;

export default {
  id: 'bright',
  label: "Kids' activity bright",
  mood: 'Sunny yellow, cobalt and coral with fat rounded type and sticker outlines. Climbing, clubs, parties, play.',
  fonts: ['Fredoka:wght@400;500;600;700', 'Baloo+2:wght@600;800'],
  fontsRtl: ['Baloo+Bhaijaan+2:wght@500;800'],
  swatch: { accent: '#2748ff', tillInk: '#fff', display: '"Fredoka",system-ui,sans-serif', qr: { dark: '#14121f', light: '#fff' } },
  css: `
${T}{background:${CONFETTI},${YELLOW};color:${BLACK};font-family:${ROUND};--perf:${BLACK};--bg-perf:${YELLOW}}
${T}[dir=rtl] *{letter-spacing:0!important;text-transform:none!important}
${T} .v-main::before{content:"";position:absolute;inset-inline-end:-9em;top:-9em;width:30em;height:30em;border-radius:50%;background:${MINT};border:.6em solid ${BLACK};pointer-events:none;z-index:0}
${T}.v-a6 .v-main::before{width:26em;height:26em;top:-8em;inset-inline-end:-8em}
${T}.v-insert .v-main::before{width:20em;height:20em;top:-6em;inset-inline-end:-6em}
${T} .v-main>*{position:relative;z-index:1}
${T} .v-top{justify-content:flex-start}
${T} .v-biz{font:700 3.3em/1.05 ${FAT};letter-spacing:.01em;background:#fff;border:.45em solid ${BLACK};border-radius:1.6em;padding:.2em .8em;box-shadow:.5em .5em 0 ${BLACK};transform:rotate(-1.5deg)}
${T} .v-body{display:flex;flex-direction:column;align-items:flex-start;gap:1.4em}
${T} .v-kind{font:600 2.5em/1 ${ROUND};text-transform:uppercase;letter-spacing:.14em;background:${CORAL};color:#fff;padding:.5em 1.1em;border:.35em solid ${BLACK};border-radius:2em}
${T} .v-value{display:inline-flex;align-items:baseline;column-gap:.5em;background:${BLUE};color:#fff;border:.6em solid ${BLACK};border-radius:2.6em;padding:.4em 1.4em .6em;box-shadow:1em 1em 0 ${BLACK};transform:rotate(-2.5deg);margin:.5em 0 1em .3em;max-width:calc(100% - 1.4em)}
${T} .v-num{font-family:${FAT};font-weight:800;letter-spacing:-.01em}
${T} .v-tail{font:700 4.6em/1 ${ROUND};color:${YELLOW}}
${T} .v-desc{font:500 3em/1.2 ${ROUND}}
${T} .v-who{display:flex;gap:1.4em;flex-wrap:wrap;font:500 2.5em/1.2 ${ROUND}}
${T} .v-who span{background:#fff;border:.3em solid ${BLACK};border-radius:2em;padding:.2em .8em}
${T} .v-who i{font-style:normal;font-weight:600;text-transform:uppercase;font-size:.8em;letter-spacing:.1em;margin-inline-end:.3em}
${T} .v-who b{font-weight:700}
${T} .v-msg{font:500 3.1em/1.3 ${ROUND};max-width:96%}
${T} .v-qrbox svg{border:.5em solid ${BLACK};border-radius:1.6em;box-shadow:.7em .7em 0 ${BLACK}}
${T} .v-codebox{display:flex;flex-direction:column;align-items:center;gap:1em}
${T}.v-a6 .v-codebox{align-items:flex-start}
${T} .v-codelab{font:600 1.9em/1 ${ROUND};text-transform:uppercase;letter-spacing:.2em}
${T} .v-code{display:inline-block;background:#fff;border:.4em dashed ${BLACK};border-radius:1.6em;padding:.5em 1em;font:700 2.2em/1.2 ${FAT};letter-spacing:.04em}
${T} .v-foot{display:flex;flex-direction:column;gap:.7em}
${T} .v-expiry{font:700 2.6em/1.15 ${FAT}}
${T} .v-terms{font:400 2.1em/1.3 ${ROUND}}
${T} .v-contact{font:600 2.3em/1.3 ${ROUND}}
${T} .v-contact em{font-style:normal;opacity:.5}
${T} .v-no{font:700 2.2em/1 ${FAT}}
${T} .v-how{font:500 2.6em/1.25 ${ROUND}}
${T} .v-stub{background:${BLUE};color:#fff;align-items:flex-start;justify-content:center;gap:1.3em}
${T} .v-stub-biz{font:700 2.8em/1.1 ${FAT};color:${YELLOW}}
${T} .v-stub-label{font:600 1.8em/1.2 ${ROUND};text-transform:uppercase;letter-spacing:.12em;color:#cfd7ff}
${T} .v-stub-value{font-family:${FAT};font-weight:800;color:#fff}
${T} .v-stub-code .v-code{font-size:1.9em;color:${BLACK}}
${T} .v-stub-to{font:600 2.8em/1.1 ${ROUND}}
${T} .v-stub-exp{font:500 1.9em/1.25 ${ROUND};color:#e1e6ff}
${T} .v-tick{font:500 2em/1 ${ROUND};color:#fff}
${T} .v-tick i{background:#fff;border-color:${BLACK};border-radius:.8em}
${T} .v-perf{border-color:${BLACK}}
`,
};
