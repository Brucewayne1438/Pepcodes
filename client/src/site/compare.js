/*
 * Competitor comparison shown on the home page ("simple peptide coupon code").
 *
 * Simple Peptide's public code, as published on its own site. Keep this accurate:
 * when Simple Peptide changes or ends its code, update or remove it here.
 * The comparison hides itself automatically after `expires`, or if our codes stop beating it.
 */
export const COMPETITOR = {
  name: 'Simple Peptide',
  site: 'simplepeptide.com',
  source: 'https://simplepeptide.com/simple-life-science/',
  code: 'LIFESCIENCE5',
  percent: 5,
  terms: 'one use per customer, on an eligible non-sale order',
  expires: '2026-12-31T23:59:59-05:00', // "through December 31, 2026" per their page (US Eastern, Delray Beach FL)
};

/** Our percentage codes that beat the competitor's code, biggest first. Null when there's nothing true to claim. */
export function beatsCompetitor(brands, now = new Date()) {
  const c = COMPETITOR;
  if (!c?.percent || (c.expires && now > new Date(c.expires))) return null;
  const ours = (brands || [])
    .filter((b) => b.bestCode && b.bestCode.discountType === 'percent' && b.bestCode.discountValue > c.percent)
    .map((b) => ({ brand: b, value: b.bestCode.discountValue, code: b.bestCode }))
    .sort((a, b) => b.value - a.value || (b.brand.trendScore || 0) - (a.brand.trendScore || 0));
  if (!ours.length) return null;
  const top = ours[0].value;
  return { competitor: c, ours, top, multiple: Math.floor((top / c.percent) * 10) / 10, vendors: ours.length };
}
