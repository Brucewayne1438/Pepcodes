/*
 * Vendors whose main coupon code starts with one of these are pinned to the top of the vendor list
 * (default "Trending" order on the Vendors, Coupons and Home pages). Inside the pinned group, and
 * below it, vendors are ordered by popularity: Trustpilot reviews in the last 12 months (trend score),
 * then Visit clicks on this site.
 *
 * Add or remove a prefix here to change which codes get pinned (matching ignores upper/lower case).
 */
export const PRIORITY_CODE_PREFIXES = ['BRUCE', 'WELLCOME'];

export function isPriorityVendor(brand) {
  const codes = [brand?.primary?.code, brand?.bestCode?.code].filter(Boolean).map((c) => c.toUpperCase());
  return codes.some((c) => PRIORITY_CODE_PREFIXES.some((p) => c.startsWith(p.toUpperCase())));
}
