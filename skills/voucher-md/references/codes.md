# Codes, the check, and the till

## What a code looks like

`KILN-8EHT-QPTR-8C6N`: a prefix, eight random characters, four check characters. The alphabet has no 0, 1, I or O, so a code is easy to read aloud.

- **Random part.** SHA-256 of the seed and the voucher number. The same seed always gives the same codes.
- **Check characters.** The start of HMAC-SHA-256 over the prefix and the random part, keyed with the shop's secret (`node:crypto`).

## What the check proves, and what it does not

- It lets the shop verify issuance: a code with the right check characters was made by someone who holds the secret. `node "ENGINE" verify CODE --secret ...` tells you.
- It does **not** prevent copying. A photo of a voucher carries the same code. What stops a second use is the redeemed mark: in the till page, or the tick in the register.
- Keep the secret private. Without it nobody can make a valid code. With it, anyone can.

## The secret

Use `--secret`, `--secret-file`, or the `VOUCHER_MD_SECRET` variable. If none is set, `render` makes a random one and saves it as `secret.txt` in the output folder (mode 600). Later runs in the same folder reuse it, and reuse the seed in `issue.json`, so the codes stay the same.

Never paste the secret into a chat or a repository. Tell the user where the file is.

## The till page

`till.html` is one file that works offline. It holds the issued codes (not the secret). The shop types or scans a code, sees the value, the recipient and the expiry, and marks it redeemed. Marks live in the browser's localStorage, on that device only. The page can download the redeemed list as CSV, and warns about codes that are unknown, already redeemed or past their date.

Keep the folder private: `till.html` and `register.csv` list every code.

## The register

`register.csv` has the columns `number, code, recipient, from, value, expires, redeemed_on, staff`. `register.html` is the same list as a printable table with a tick box per voucher. A cell that starts with `=`, `+`, `-` or `@` gets a leading apostrophe so a spreadsheet shows text, not a formula.
