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

export function brandCard(b, coupons) {
  const primary = pickPrimary(coupons);
  // `best` = the biggest saving of any offer (shown as "Best discount").
  const top = [...coupons].sort((a, b) => rankValue(b) - rankValue(a))[0];
  const bestCoupon = rankValue(top) > rankValue(primary) ? top : primary;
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
    grade: b.grade || '',
    score: b.score || 0,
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
      const c = [...coupons].filter((x) => x.code).sort((a, b) => rankValue(b) - rankValue(a))[0];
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

/**
 * Every live coupon code across all active vendors, best saving first (percent codes, then $ amounts,
 * then codes without a published value). Ties: the vendor's own main code first, then the most trending vendor.
 * Feeds the /best-coupon-codes page.
 */
export async function bestCodes() {
  const brands = await Brand.find({ active: true }).lean();
  const byId = new Map(brands.map((b) => [String(b._id), b]));
  const coupons = await Coupon.find({ ...liveFilter(), brand: { $in: brands.map((b) => b._id) }, code: { $nin: ['', null] } }).lean();
  return coupons
    .map((c) => {
      const b = byId.get(String(c.brand));
      return {
        ...couponJSON(c),
        rank: rankValue(c),
        brand: {
          _id: b._id, name: b.name, slug: b.slug, logo: b.logo, tagline: b.tagline,
          deliveryTime: b.deliveryTime, shipsTo: b.shipsTo || [], coaCount: b.coaCount || 0,
          paymentMethods: b.paymentMethods || [], trendScore: b.trendScore || 0,
        },
      };
    })
    .sort((a, b) => b.rank - a.rank || Number(b.isPrimary) - Number(a.isPrimary) || b.brand.trendScore - a.brand.trendScore || a.brand.name.localeCompare(b.brand.name));
}