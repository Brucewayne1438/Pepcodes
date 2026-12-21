export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Replaces {month} {year} {brand} {discount} {count} style tokens. */
export function fillTokens(str, ctx = {}) {
  // The site shows no dates: {month} and {year} resolve to nothing, and leftover separators are tidied
  const base = { month: '', year: '', ...ctx };
  return String(str || '')
    .replace(/\{(\w+)\}/g, (m, k) => (base[k] != null ? String(base[k]) : m))
    .replace(/\(\s*\)/g, '')
    .replace(/\s+[–—-]\s*(?=$|[|:])/g, '')
    .replace(/\s+([,):|])/g, (m, c) => (c === '|' ? ' |' : c))
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const asyncH = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Best discount label for a list of coupons, e.g. "30%" */
export function bestLabel(coupons) {
  const pct = coupons.filter((c) => c.discountType === 'percent').sort((a, b) => b.discountValue - a.discountValue)[0];
  if (pct) return `${pct.discountValue}%`;
  const amt = coupons.filter((c) => c.discountType === 'amount').sort((a, b) => b.discountValue - a.discountValue)[0];
  if (amt) return `$${amt.discountValue}`;
  return coupons[0]?.discountText || '';
}
