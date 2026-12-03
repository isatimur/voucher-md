# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-03

First release.

### Added

- Agent skill `voucher-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a JSON file, validates it, shows theme previews and renders every file.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `verify`, `pdf` and `themes`.
- Voucher types: fixed amount (currency and locale), percentage off, and a named experience. The user's expiry text and terms print exactly as given; the tool adds no legal wording.
- Unique codes: random from a seed, with an HMAC-SHA-256 check made with the user's secret (`node:crypto`). The check lets a shop verify issuance. It does not prevent copying.
- Optional QR code of the voucher code. The encoder comes from menu-md, with its jsQR decode test.
- Output: DL and A6 vouchers with a tear-off stub, sheets of 3 (DL) and 4 (A6) on A4 or Letter with cut marks, envelope inserts, a redemption register (CSV and a printable table with tick boxes) and an offline till page that marks codes redeemed in localStorage.
- Recipients from the JSON file or a CSV file (to, from, message). Spreadsheet formulas in the register CSV are neutralised.
- Five themes: `foil`, `kraft`, `calm`, `bright` and `gallery`.
- Labels in English, Portuguese, Arabic, Spanish, French and German. Right-to-left pages for Arabic and Hebrew. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/voucher-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/voucher-md/releases/tag/v0.1.0
