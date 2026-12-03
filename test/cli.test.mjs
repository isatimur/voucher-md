// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/voucher-md/scripts/voucher-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'voucher-md.mjs');
const ENGINE = path.join(root, 'skills', 'voucher-md', 'scripts', 'voucher-md.mjs');
const example = path.join(root, 'examples', 'kiln-and-clay.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voucher-md-cli-'));
const env = { ...process.env, VOUCHER_MD_SECRET: '' };
const run = (args, bin = CLI, extra = {}) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp, env: { ...env, ...extra } });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const doc = (patch = {}) => ({
  business: { name: 'Shop' }, voucher: { type: 'percent', value: 10 }, expiry: 'none', count: 3, codes: { prefix: 'CLI', seed: 'a' }, ...patch,
});

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
  assert.equal(run(['--version'], ENGINE).stdout.trim(), VERSION);
});

test('themes lists five themes, as text and as JSON', () => {
  assert.equal(run(['themes']).stdout.trim().split('\n').length, 5);
  assert.equal(JSON.parse(run(['themes', '--json']).stdout).length, 5);
});

test('validate: good, bad, broken and missing files', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(6 vouchers\)/);
  const bad = run(['validate', write('bad.json', { business: {}, voucher: { type: 'x' }, extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /problems/);
  assert.match(bad.stderr, /business.name/);
  assert.equal(run(['validate', write('broken.json', '{ "title": ')]).status, 1);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
});

test('render writes every output; the secret is made once and reused', () => {
  const out = path.join(tmp, 'out1');
  const input = write('a.json', doc());
  const r = run(['render', input, '--out-dir', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /wrote 8 files/);
  assert.match(r.stdout, /made a secret/);
  for (const f of ['vouchers-dl.html', 'vouchers-a6.html', 'sheet-3up.html', 'sheet-4up.html', 'inserts-8up.html', 'register.html', 'register.csv', 'till.html', 'secret.txt', 'issue.json']) assert.ok(fs.existsSync(path.join(out, f)), f);
  assert.equal(fs.statSync(path.join(out, 'secret.txt')).mode & 0o077, 0, 'secret.txt is private');
  const csv1 = fs.readFileSync(path.join(out, 'register.csv'), 'utf8');
  const again = run(['render', input, '--out-dir', out]);
  assert.equal(again.status, 0);
  assert.doesNotMatch(again.stdout, /made a secret/);
  assert.equal(fs.readFileSync(path.join(out, 'register.csv'), 'utf8'), csv1, 'same codes on a second run');
  // verify accepts a real code and the saved secret, and refuses a wrong one.
  const code = csv1.split('\r\n')[1].split(',')[1];
  const secret = fs.readFileSync(path.join(out, 'secret.txt'), 'utf8').trim();
  assert.match(run(['verify', code, '--secret', secret, '--register', path.join(out, 'register.csv')]).stdout, /valid.*\nlisted in .*not redeemed yet/);
  assert.equal(run(['verify', code, '--secret', 'wrong']).status, 1);
});

test('render without a seed makes one and saves it; a seed in the file or on the flag is used', () => {
  const noSeed = write('b.json', doc({ codes: { prefix: 'CLI' } }));
  const out = path.join(tmp, 'out2');
  assert.equal(run(['render', noSeed, '--out-dir', out, '--only', 'csv']).status, 0);
  const issue = JSON.parse(fs.readFileSync(path.join(out, 'issue.json'), 'utf8'));
  assert.ok(issue.seed && issue.codes.length === 3);
  const a = run(['render', noSeed, '--out-dir', path.join(tmp, 'o3'), '--secret', 's', '--seed', 'fixed', '--only', 'csv']);
  const b = run(['render', noSeed, '--out-dir', path.join(tmp, 'o4'), '--secret', 's', '--seed', 'fixed', '--only', 'csv']);
  assert.equal(fs.readFileSync(path.join(tmp, 'o3', 'register.csv'), 'utf8'), fs.readFileSync(path.join(tmp, 'o4', 'register.csv'), 'utf8'));
  assert.equal(a.status + b.status, 0);
});

test('render options: theme, paper, only, no-qr, secret from the environment and a file', () => {
  const out = path.join(tmp, 'out5');
  const r = run(['render', example, '--out-dir', out, '--theme', 'bright', '--paper', 'letter', '--only', 'dl,sheet3'], CLI, { VOUCHER_MD_SECRET: 'env-secret' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(fs.readdirSync(out).sort(), ['issue.json', 'sheet-3up.html', 'vouchers-dl.html']);
  assert.match(fs.readFileSync(path.join(out, 'vouchers-dl.html'), 'utf8'), /theme-bright/);
  assert.match(fs.readFileSync(path.join(out, 'sheet-3up.html'), 'utf8'), /215.9mm 279.4mm/);
  const sf = write('s.txt', 'file-secret\n');
  const noqr = path.join(tmp, 'out6');
  assert.equal(run(['render', example, '--out-dir', noqr, '--secret-file', sf, '--no-qr', '--only', 'dl']).status, 0);
  assert.doesNotMatch(fs.readFileSync(path.join(noqr, 'vouchers-dl.html'), 'utf8'), /qr-svg/);
});

test('render reads the recipients CSV from a flag and a logo file', () => {
  const csv = write('guests.csv', 'to,from,message\nAnn,Bo,Hi\nCy,Di,Hello\n');
  fs.writeFileSync(path.join(tmp, 'logo.png'), Buffer.from('iVBORw0KGgo=', 'base64'));
  const input = write('c.json', doc({ count: undefined, business: { name: 'Shop', logo: 'logo.png' } }));
  const out = path.join(tmp, 'out7');
  const r = run(['render', input, '--out-dir', out, '--recipients', csv, '--secret', 's', '--only', 'dl']);
  assert.equal(r.status, 0, r.stderr);
  const html = fs.readFileSync(path.join(out, 'vouchers-dl.html'), 'utf8');
  assert.equal((html.match(/data-page/g) || []).length, 2);
  assert.match(html, /<img class="v-logo" src="data:image\/png;base64,/);
  assert.match(html, /Hello/);
  const missing = write('d.json', doc({ business: { name: 'S', logo: 'nope.png' } }));
  assert.match(run(['render', missing, '--secret', 's']).stderr, /cannot read the logo/);
});

test('preview writes the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'foil,kraft,calm', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
  assert.match(r.stdout, /codes are samples/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--only', 'nope']).status, 2);
  assert.equal(run(['verify']).status, 2);
  assert.equal(run(['verify', 'ABCD-EFGH-JKLM-NPQR']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
