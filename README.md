# voucher-md

[![CI](https://github.com/isatimur/voucher-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/voucher-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/voucher-md)](https://github.com/isatimur/voucher-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-17181b)](https://isatimur.github.io/voucher-md/)

Make gift vouchers with unique codes for your shop, café or studio, and keep a list of who redeemed what.

![Three vouchers: a gold-on-green foil voucher in Arabic, a kraft paper voucher with a green stamp, and a bright yellow climbing voucher](site/og.png)

voucher-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/voucher-md/

## What it does

- Takes your shop details, a voucher (an amount, a percentage off, or a named experience), an expiry date and your own terms.
- Gives every voucher a unique code, with an optional QR code.
- Writes DL and A6 vouchers with a tear-off stub, sheets of 3 or 4 with cut marks (A4 or Letter), and cards for the gift envelope.
- Writes a redemption register as CSV and as a printable table with tick boxes.
- Writes a till page: one file that works offline. Type a code and mark it redeemed. Marks stay in that browser.
- Five themes: boutique foil, café kraft, spa calm, kids' activity bright, gallery minimal.
- Escapes all text. Arabic and Hebrew run right to left. Labels come in English, Portuguese, Arabic, Spanish, French and German.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/voucher-md
/plugin install voucher-md@voucher-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/voucher-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/voucher-md render voucher.json --out-dir vouchers
```

## Ask your agent

> Make 12 gift vouchers for my pottery studio. One wheel-throwing class each, valid until 30 June 2027. Terms: book at least 48 hours ahead.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small JSON file and check it.
3. Show three themes side by side, so you can pick one.
4. Make the codes and write every file.
5. Tell you where the secret is, and how the till page works.

The skill never writes terms for you. Your terms and expiry wording print exactly as you give them. Gift-card rules differ by country (expiry limits, cash back, unclaimed balances), so check what your law asks you to show.

## Codes

A code looks like `KILN-8EHT-QPTR-8C6N`: a prefix, eight random characters from a seed, and four check characters. The check is the start of an HMAC-SHA-256 made with your secret (`node:crypto`).

The check lets you verify that your shop issued a code: `voucher-md verify CODE --secret ...`. It does not stop copying. A photo of a voucher carries the same code. The redeemed mark, in the till page or the register, is what stops a second use. Keep the secret and the output folder private. Details: [skills/voucher-md/references/codes.md](skills/voucher-md/references/codes.md).

## Themes

| | | |
| --- | --- | --- |
| ![Foil theme](site/shots/foil-a6.jpg) **foil**: gold on bottle green | ![Kraft theme](site/shots/kraft-a6.jpg) **kraft**: packing paper, rubber stamp | ![Calm theme](site/shots/calm-a6.jpg) **calm**: mist green, ripples |
| ![Bright theme](site/shots/bright-a6.jpg) **bright**: stickers, fat type | ![Gallery theme](site/shots/gallery-a6.jpg) **gallery**: hairlines, one red dot | |

More in [skills/voucher-md/references/themes.md](skills/voucher-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/voucher-md.mjs <command>`.

```text
voucher-md validate <voucher.json>
voucher-md render   <voucher.json> [--theme foil|kraft|calm|bright|gallery] [--paper a4|letter]
                    [--out-dir dir] [--only dl,a6,sheet3,sheet4,inserts,register,csv,till]
                    [--recipients guests.csv] [--secret text | --secret-file file] [--seed text] [--no-qr]
voucher-md preview  <voucher.json> [--themes a,b,c] [--format dl|a6|insert] [--out previews.html]
voucher-md verify   <CODE> --secret text [--register register.csv]
voucher-md pdf      <file.html> [--out file.pdf]    # only when Playwright is installed
voucher-md themes
```

The input format is in [skills/voucher-md/references/schema.md](skills/voucher-md/references/schema.md) and [schema/voucher-md.schema.json](schema/voucher-md.schema.json). The examples in [examples/](examples/) are fictional.

## Credits

The QR encoder in `skills/voucher-md/scripts/lib/qr.mjs` comes from [menu-md](https://github.com/isatimur/menu-md). Its test decodes every code with [jsQR](https://github.com/cozmo/jsQR).

## Develop

```bash
npm install          # only for the jsQR dev dependency used by the QR test
npm test             # engine, codes, QR, XSS, CLI and repo tests (node --test)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints on the right pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
