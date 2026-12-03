// Format the voucher value and the expiry date for a locale. Uses Intl only.

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True when the text is a real calendar date in YYYY-MM-DD form. */
export function isIsoDate(text) {
  const m = ISO_DATE.exec(String(text ?? ''));
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/** True for a locale tag Intl accepts. */
export function isLocale(tag) {
  try {
    return Intl.getCanonicalLocales(tag).length === 1;
  } catch {
    return false;
  }
}

/** True for a three-letter currency code Intl accepts. */
export function isCurrency(code) {
  if (!/^[A-Za-z]{3}$/.test(String(code ?? ''))) return false;
  try {
    new Intl.NumberFormat('en', { style: 'currency', currency: code });
    return true;
  } catch {
    return false;
  }
}

/** "£50", "50 €", "٥٠ د.إ.‏": whole amounts show no decimals. */
export function formatAmount(value, currency, locale) {
  const whole = Number.isInteger(value);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: whole ? 0 : undefined,
    maximumFractionDigits: whole ? 0 : undefined,
  }).format(value);
}

/** "20%" in the locale's digits. */
export function formatPercent(value, locale) {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }).format(value / 100);
}

/** "30 June 2027" in the locale. The date is read and shown as UTC, so no time zone shifts it. */
export function formatDate(iso, locale) {
  const m = ISO_DATE.exec(iso);
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(d);
}

/**
 * The text that states the value, split so a theme can style the parts.
 * amount: { main: "£50" }   percent: { main: "20%", tail: "off" }   experience: { main: "One pottery class" }
 */
export function valueParts(voucher, locale, labels) {
  if (voucher.type === 'amount') return { main: formatAmount(voucher.value, voucher.currency, locale) };
  if (voucher.type === 'percent') return { main: formatPercent(voucher.value, locale), tail: labels.off };
  return { main: String(voucher.value) };
}

/** One plain line for the register and the till: "£50", "20% off", "One pottery class". */
export function valueLine(voucher, locale, labels) {
  const p = valueParts(voucher, locale, labels);
  return p.tail ? `${p.main} ${p.tail}` : p.main;
}

/** The expiry line shown on a voucher. The user's own expiry text wins, word for word. */
export function expiryLine(doc, locale, labels) {
  if (doc.expiryText) return doc.expiryText;
  if (doc.expiry === 'none') return labels.noExpiry;
  return `${labels.validUntil} ${formatDate(doc.expiry, locale)}`;
}
