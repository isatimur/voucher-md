# The voucher file

One JSON file describes one batch. The machine-readable version is [schema.json](../schema.json). Check a file with `node "ENGINE" validate voucher.json`.

## Fields

| Field | Required | Meaning |
| --- | --- | --- |
| `business.name` | yes | The shop name, up to 60 characters. |
| `business.address`, `business.contact` | no | Printed at the foot, exactly as written. |
| `business.logo` | no | An https address, an image data URI, or a path to a png, jpg, webp, gif or svg file next to the JSON. |
| `voucher.type` | yes | `amount`, `percent` or `experience`. |
| `voucher.value` | yes | `amount`: a number. `percent`: a number up to 100. `experience`: text such as `"One pottery class"`. |
| `voucher.currency` | for `amount` | A three-letter code: `GBP`, `EUR`, `USD`, `AED`. |
| `voucher.locale` | no | How numbers and dates read: `en-GB`, `pt-PT`, `ar-AE`. Defaults to `lang`. Also picks Letter for North America. |
| `voucher.title` | no | Replaces the words "Gift voucher". |
| `voucher.description` | no | One line under the value. |
| `expiry` | yes | `YYYY-MM-DD`, or `"none"`. |
| `expiryText` | no | The user's own expiry wording. Printed exactly as written, instead of the formatted date. |
| `terms` | no | The user's terms. Printed exactly as written. |
| `count` or `recipients` | one of them | `count`: blank vouchers. `recipients`: a list of `{ "to", "from", "message" }`, or a path to a CSV with those column names. Up to 500. |
| `codes.prefix` | no | One to six capitals or digits at the start of each code. |
| `codes.seed` | no | The same seed gives the same codes. Left out, the CLI makes one and saves it in `issue.json`. |
| `qr` | no | `true` (default) prints a QR code of the code. |
| `theme` | no | `foil`, `kraft`, `calm`, `bright`, `gallery`. |
| `paper` | no | `a4` or `letter` for sheets. |
| `lang` | no | `en`, `pt`, `ar`, `es`, `fr` or `de` get built-in labels. Arabic runs right to left. |
| `labels` | no | Override any printed label. Keys: voucher, to, from, validUntil, noExpiry, code, off, shopCopy, redeemedOn, redeemHow, registerTitle, number, recipient, value, expires, redeemed, date, staff, page, plus the till words. |

## Words you must never write for the user

The tool prints `terms` and `expiryText` exactly as the user gave them. If the user gives none, it prints none. Do not write terms, refund rules or legal wording. Gift-card rules differ by country (expiry limits, cash-back, unclaimed-balance rules), so the shop owner must supply the wording their law needs.

## Recipients CSV

```csv
to,from,message
Hannah,Grandpa Joe,"Read something wonderful."
```

The first row names the columns. Commas or semicolons both work. Quote a cell that holds a comma.

## Example

```json
{
  "business": { "name": "Kiln & Clay Studio", "address": "12 Cobblers Row", "contact": "hello@kilnandclay.example" },
  "voucher": { "type": "experience", "value": "One wheel-throwing class" },
  "expiry": "2027-06-30",
  "terms": "Book at least 48 hours ahead.",
  "recipients": [{ "to": "Maya", "from": "Dad", "message": "Have fun!" }],
  "codes": { "prefix": "KILN" },
  "theme": "gallery",
  "lang": "en-GB"
}
```
