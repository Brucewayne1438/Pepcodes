import Brand from '../models/Brand.js';
import Coupon from '../models/Coupon.js';

const liveFilter = () => ({
  active: true,
  $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
});

export function couponJSON(c) {
  let label = c.discountText || 'Deal';
  if (c.discountType === 'percent' && c.discountValue) label = `${c.discountValue}%`;
  if (c.discountType === 'amount' && c.discountValue) label = `$${c.discountValue}`;
  return {
    _id: c._id,
    title: c.title,
    code: c.code,
    kind: c.code ? 'code' : 'deal',
    discountType: c.discountType,
    discountValue: c.discountValue,
    discountText: c.discountText,
    label,
    appliesTo: c.appliesTo,
    description: c.description,
    terms: c.terms,
    minOrder: c.minOrder,
    combinable: c.combinable,
    openTo: c.openTo,
    expiresAt: c.expiresAt,
    verifiedAt: c.verifiedAt,
    isPrimary: c.isPrimary,
    exclusive: c.exclusive,
    uses: c.uses,
  };
}

/** Numeric value used for ranking discounts (percent first, then $ amounts). */
export function rankValue(c) {
  if (!c) return -1;
  if (c.discountType === 'percent') return 1000 + (c.discountValue || 0);
  if (c.discountType === 'amount') return c.discountValue || 0;
  return 0;
}

function pickPrimary(coupons) {
  if (!coupons.length) return null;
  const flagged = coupons.find((c) => c.isPrimary);
  if (flagged) return flagged;
  return [...coupons].sort((a, b) => rankValue(b) - rankValue(a))[0];
}

/*
 * Vendor score out of 10, from data shown on the site (published under the vendor table):
 *   Lab reports (COAs)  up to 3    – 150+ published reports earns the full 3
 *   Shipping speed      up to 2.5  – by the slowest day in the delivery window (same day = 2.5, 7 days ≈ 0.4)
 *   Payment options     up to 1.5  – 6+ ways to pay earns the full 1.5
 *   Code discount       up to 2    – 20% off or more earns the full 2
 *   Verified code       1          – an active, checked code
 * Tier: S at 8.0+, A at 6.5+, otherwise B. A grade/score set by hand in the admin overrides this.
 */
function slowestDay(text = '') {
  if (/same[- ]day/i.test(text)) return 1;
  const hrs = text.match(/(\d+)\s*(?:–|-|to)?\s*(\d+)?\s*h(?:ou)?rs?/i);
  if (hrs) return Math.max(1, Math.ceil(Number(hrs[2] || hrs[1]) / 24));
  const days = text.match(/(\d+)\s*(?:–|-|to)?\s*(\d+)?\s*(business )?days?/i);
  return days ? Number(days[2] || days[1]) : null;
}
export function vendorScore(b, primary) {
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const coa = 3 * clamp((b.coaCount || 0) / 150);
  const day = slowestDay(b.deliveryTime);
  const ship = day == null ? 1 : 2.5 * clamp((8 - day) / 7);
  const pay = 1.5 * clamp((b.paymentMethods?.length || 0) / 6);
  const pct = primary?.discountType === 'percent' ? primary.discountValue || 0 : 0;
  const disc = 2 * clamp(pct / 20);
  const verified = primary?.code && primary.active !== false ? 1 : 0;
  const score = Math.round((coa + ship + pay + disc + verified) * 10) / 10;
  return { score, grade: score >= 8 ? 'S' : score >= 6.5 ? 'A' : 'B' };
}

export function brandCard(b, coupons) {
  const primary = pickPrimary(coupons);
  // `best` = the biggest saving of any offer (shown as "Best discount").
  const top = [...coupons].sort((a, b) => rankValue(b) - rankValue(a))[0];
  // One code per vendor everywhere: when the main offer is a code, it is also the "best" shown in every place
  const bestCoupon = primary?.code ? primary : (rankValue(top) > rankValue(primary) ? top : primary);
  // Ranking and the headline follow the main code's own value when the main offer is a code,
  // so a no-code sale never lifts a vendor above a bigger code elsewhere.
  const headlineCoupon = primary?.code ? primary : bestCoupon;
  const latest = coupons.reduce((d, c) => (c.verifiedAt && (!d || c.verifiedAt > d) ? c.verifiedAt : d), null);
  return {
    _id: b._id,
    name: b.name,
    slug: b.slug,
    logo: b.logo,
    tagline: b.tagline,
    featured: b.featured,
    shipsFrom: b.shipsFrom,
    deliveryTime: b.deliveryTime,
    coaCount: b.coaCount,
    country: b.country || '',
    shipsTo: b.shipsTo || [],
    productCount: b.productCount || 0,
    ...(b.grade ? { grade: b.grade, score: b.score || 0 } : vendorScore(b, primary)),
    paymentMethods: b.paymentMethods || [],
    sortOrder: b.sortOrder || 0,
    trendScore: b.trendScore || 0,
    trendNote: b.trendNote || '',
    clicks: b.clicks || 0,
    rating: b.rating,
    reviewCount: b.reviewCount,
    couponCount: coupons.length,
    codeCount: coupons.filter((c) => c.code).length,
    dealCount: coupons.filter((c) => !c.code).length,
    best: bestCoupon ? couponJSON(bestCoupon).label : '',
    bestRank: rankValue(headlineCoupon),
    headline: headlineCoupon ? couponJSON(headlineCoupon).label : '',
    primary: primary ? couponJSON(primary) : null,
    // Biggest-saving code (with a code to copy) — feeds the home page "Best codes right now"
    bestCode: (() => {
      const c = primary?.code ? primary : [...coupons].filter((x) => x.code).sort((a, b) => rankValue(b) - rankValue(a))[0];
      return c ? { ...couponJSON(c), rank: rankValue(c) } : null;
    })(),
    verifiedAt: latest,
  };
}

/** All active brands with their live coupons summarised. */
export async function brandCards(extra = {}) {
  const brands = await Brand.find({ active: true, ...extra })
    .sort({ featured: -1, sortOrder: 1, name: 1 })
    .lean();
  const coupons = await Coupon.find({ ...liveFilter(), brand: { $in: brands.map((b) => b._id) } })
    .sort({ sortOrder: 1, createdAt: -1 })
    .lean();
  const byBrand = new Map();
  for (const c of coupons) {
    const k = String(c.brand);
    if (!byBrand.has(k)) byBrand.set(k, []);
    byBrand.get(k).push(c);
  }
  return brands.map((b) => brandCard(b, byBrand.get(String(b._id)) || []));
}

export async function liveCouponsFor(brandId) {
  return Coupon.find({ ...liveFilter(), brand: brandId }).sort({ isPrimary: -1, sortOrder: 1, createdAt: -1 }).lean();
}

export async function expiredCouponsFor(brandId) {
  return Coupon.find({ brand: brandId, expiresAt: { $lte: new Date() } }).sort({ expiresAt: -1 }).limit(10).lean();
}

