#!/usr/bin/env node
// voucher-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { buildAll, buildPreview, OUTPUTS, OUTPUT_KEYS, paperFor } from './lib/build.mjs';
import { PAPER_IDS, FORMATS } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';
import { recipientsFromCsv, parseCsv } from './lib/csv.mjs';
import { verifyCode, normalizeCode } from './lib/codes.mjs';
import { voucherCount } from './lib/issue.mjs';

export const VERSION = '0.1.0';

const HELP = `voucher-md ${VERSION}: gift vouchers with unique codes, and a list of who redeemed what

Usage:
  voucher-md validate <voucher.json> [--recipients guests.csv]
  voucher-md render   <voucher.json> [--theme <id>] [--paper a4|letter] [--out-dir <dir>] [--only a,b]
                      [--recipients guests.csv] [--secret <text> | --secret-file <file>] [--seed <text>] [--no-qr]
  voucher-md preview  <voucher.json> [--themes a,b,c] [--format dl|a6|insert] [--out previews.html]
  voucher-md verify   <CODE> [--secret <text> | --secret-file <file>] [--register register.csv]
  voucher-md pdf      <file.html> [--out file.pdf]      (needs Playwright)
  voucher-md themes
  voucher-md help | --version

Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Paper:  ${PAPER_IDS.join(', ')} (default: from the voucher locale; Letter in North America, else A4)
Output: --only takes any of ${OUTPUT_KEYS.join(', ')} (default: all)
Secret: --secret, --secret-file, or the VOUCHER_MD_SECRET variable. With none, render makes one
        and saves it as secret.txt in --out-dir. Keep it private: it makes the check characters.
Options:
  --no-webfonts   Do not link Google Fonts; use local fonts only.
  --no-qr         Print the code as text only, without a QR code.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'no-qr', 'json']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readText(file, what) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${what || 'file'} ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
}

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };

/** Read the JSON, then fill in the two things that live in other files: the logo and the recipients CSV. */
export function readDoc(file, { recipients } = {}) {
  if (!file) throw new UsageError('Missing the voucher JSON file.');
  const text = readText(file, 'the voucher file');
  let doc;
  try {
    doc = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return doc;
  const dir = path.dirname(path.resolve(file));
  const logo = doc.business?.logo;
  if (typeof logo === 'string' && !/^(https:|data:)/i.test(logo)) {
    const ext = path.extname(logo).toLowerCase();
    if (!MIME[ext]) throw new Error(`business.logo "${logo}" is not an https address or a png, jpg, webp, gif or svg file`);
    const p = path.resolve(dir, logo);
    let buf;
    try {
      buf = fs.readFileSync(p);
    } catch {
      throw new Error(`cannot read the logo ${p}: no such file`);
    }
    doc = { ...doc, business: { ...doc.business, logo: `data:${MIME[ext]};base64,${buf.toString('base64')}` } };
  }
  const csvPath = typeof recipients === 'string' ? path.resolve(recipients) : typeof doc.recipients === 'string' ? path.resolve(dir, doc.recipients) : null;
  if (csvPath) {
    try {
      doc = { ...doc, recipients: recipientsFromCsv(readText(csvPath, 'the recipients CSV')) };
    } catch (e) {
      throw new Error(e.message.startsWith('cannot read') ? e.message : `${csvPath}: ${e.message}`);
    }
  }
  return doc;
}

/** Validate and print warnings; throw with every error listed. */
function checked(file, opts) {
  const doc = readDoc(file, opts);
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(file, content, mode) {
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, content, mode ? { mode } : undefined);
}

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

function list(value, allowed, name) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new UsageError(`--${name} needs a comma-separated list: ${allowed.join(', ')}`);
  const items = value.split(',').map((s) => s.trim()).filter(Boolean);
  for (const i of items) option(i, allowed, name);
  return items;
}

/** The secret: a flag, a file, the environment, or the one saved in the output folder. */
function findSecret(args, outDir) {
  if (typeof args.secret === 'string') return { secret: args.secret, source: 'flag' };
  if (typeof args['secret-file'] === 'string') return { secret: readText(args['secret-file'], 'the secret file').trim(), source: 'file' };
  if (process.env.VOUCHER_MD_SECRET) return { secret: process.env.VOUCHER_MD_SECRET, source: 'env' };
  const saved = path.join(outDir, 'secret.txt');
  if (fs.existsSync(saved)) return { secret: fs.readFileSync(saved, 'utf8').trim(), source: 'saved' };
  return { secret: '', source: 'none' };
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const doc = checked(file, { recipients: args.recipients });
      process.stdout.write(`ok: ${file} is valid (${voucherCount(doc)} voucher${voucherCount(doc) === 1 ? '' : 's'})\n`);
      return;
    }
    case 'render': {
      const doc = checked(file, { recipients: args.recipients });
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const paper = option(args.paper, PAPER_IDS, 'paper');
      const only = list(args.only, OUTPUT_KEYS, 'only');
      const outDir = typeof args['out-dir'] === 'string' ? args['out-dir'] : path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + '-vouchers');
      let { secret, source } = findSecret(args, outDir);
      let made = false;
      if (!secret) {
        secret = randomBytes(24).toString('base64url');
        made = true;
      }
      let seed = typeof args.seed === 'string' ? args.seed : undefined;
      const issueFile = path.join(outDir, 'issue.json');
      if (!seed && !doc.codes?.seed && source === 'saved' && fs.existsSync(issueFile)) {
        try {
          seed = JSON.parse(fs.readFileSync(issueFile, 'utf8')).seed;
        } catch {
          /* a damaged issue.json: make a new seed */
        }
      }
      if (!seed && !doc.codes?.seed) seed = randomBytes(9).toString('base64url');
      const built = buildAll(doc, { theme, paper, secret, seed, webfonts, only, qr: args['no-qr'] ? false : undefined });
      for (const [name, content] of Object.entries(built.files)) write(path.join(outDir, name), content);
      if (made) write(path.join(outDir, 'secret.txt'), secret + '\n', 0o600);
      write(issueFile, JSON.stringify({ seed: built.seed, count: built.issued.length, prefix: doc.codes?.prefix || '', codes: built.issued.map((v) => v.code) }, null, 2) + '\n');
      const names = Object.keys(built.files);
      process.stdout.write(`wrote ${names.length} file${names.length === 1 ? '' : 's'} in ${outDir}: theme ${theme}, paper ${built.paper === 'a4' ? 'A4' : 'US Letter'}, ${built.issued.length} voucher${built.issued.length === 1 ? '' : 's'}\n`);
      for (const n of names) process.stdout.write(`  ${n}\n`);
      if (made) process.stdout.write(`made a secret and saved it as ${path.join(outDir, 'secret.txt')}. Keep it private: it makes the check characters of every code.\n`);
      process.stdout.write('Keep this folder private: till.html and register.csv list every code.\n');
      return;
    }
    case 'preview': {
      const doc = checked(file, { recipients: args.recipients });
      const themes = list(args.themes, THEME_IDS, 'themes') || THEME_IDS;
      const format = option(args.format, ['dl', 'a6', 'insert'], 'format') || 'dl';
      const out = typeof args.out === 'string' ? args.out : path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + '-previews.html');
      write(out, buildPreview(doc, { themes, format, webfonts }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')}) in ${FORMATS[format].label}. The codes are samples.\n`);
      return;
    }
    case 'verify': {
      if (!file) throw new UsageError('Missing the code to check.');
      const { secret } = findSecret(args, typeof args['out-dir'] === 'string' ? args['out-dir'] : '.');
      if (!secret) throw new UsageError('verify needs the secret: --secret, --secret-file, or VOUCHER_MD_SECRET.');
      const res = verifyCode(file, secret);
      if (!res.ok) {
        process.stdout.write(`not valid: ${res.reason}\n`);
        process.exitCode = 1;
        return;
      }
      let line = `valid: ${res.code} carries the right check characters for this secret`;
      if (typeof args.register === 'string') {
        const rows = parseCsv(readText(args.register, 'the register'));
        const head = rows[0].map((h) => h.trim().toLowerCase());
        const ci = head.indexOf('code');
        const ri = head.indexOf('redeemed_on');
        const row = rows.slice(1).find((r) => normalizeCode(r[ci]) === normalizeCode(res.code));
        if (!row) {
          process.stdout.write(`${line}\nbut it is not in ${args.register}\n`);
          process.exitCode = 1;
          return;
        }
        line += `\nlisted in ${args.register}` + (ri !== -1 && (row[ri] || '').trim() ? `, redeemed on ${row[ri].trim()}` : ', not redeemed yet');
      }
      process.stdout.write(line + '\n');
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const listing = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(listing, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(8)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
