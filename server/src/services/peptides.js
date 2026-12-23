import Peptide from '../models/Peptide.js';
import { brandCards } from './catalog.js';

const round2 = (n) => Math.round(n * 100) / 100;

/** Price after the vendor's main code, when that code is a percentage. */
function withCode(price, card) {
  const p = card?.primary;
  if (!price || !p?.code || p.discountType !== 'percent' || !p.discountValue) return null;
  return round2(price * (1 - p.discountValue / 100));
}

function sizeSort(a, b) {
  return (a.mg || parseFloat(a.size) || 0) - (b.mg || parseFloat(b.size) || 0);
}

/** Listings of one peptide joined with their (active) vendor cards. */
function joinListings(peptide, cardsById) {
  return (peptide.listings || [])
    .map((l) => {
      const card = cardsById.get(String(l.brand));
      if (!card) return null; // vendor removed or hidden
      const codePrice = withCode(l.price, card);
      const effective = codePrice ?? l.price;
      return {
        _id: l._id,
        size: l.size,
        mg: l.mg,
        price: l.price,
        codePrice,
        perMg: l.mg && effective ? round2(effective / l.mg) : null,
        inStock: l.inStock !== false,
        hasUrl: !!l.url,
        brand: card,
      };
    })
    .filter(Boolean);
}

export function peptideCard(p, cardsById) {
  const listings = joinListings(p, cardsById);
  const live = listings.filter((l) => l.inStock && l.price > 0);
  const vendors = [];
  const seen = new Set();
  for (const l of listings) {
    const id = String(l.brand._id);
    if (seen.has(id)) continue;
    seen.add(id);
    vendors.push({ _id: l.brand._id, name: l.brand.name, slug: l.brand.slug, logo: l.brand.logo });
  }
  const sizes = [...new Map(listings.filter((l) => l.size).sort(sizeSort).map((l) => [l.size.toLowerCase(), l.size])).values()];
  const prices = live.map((l) => l.codePrice ?? l.price);
  const perMg = live.map((l) => l.perMg).filter((x) => x != null);
  return {
    _id: p._id,
    name: p.name,
    slug: p.slug,
    aka: p.aka,
    image: p.image,
    tagline: p.tagline,
    benefits: p.benefits || [],
    intake: p.intake || [],
    forms: p.forms || [],
    coaCount: p.coaCount || 0,
    featured: !!p.featured,
    sortOrder: p.sortOrder || 0,
    vendors,
    vendorCount: vendors.length,
    sizes,
    fromPrice: prices.length ? Math.min(...prices) : null,
    bestPerMg: perMg.length ? Math.min(...perMg) : null,
    listingCount: listings.length,
  };
}

async function cardsMap() {
  const cards = await brandCards();
  return new Map(cards.map((c) => [String(c._id), c]));
}

export async function peptideCards(extra = {}) {
  const [peptides, byId] = await Promise.all([
    Peptide.find({ active: true, ...extra }).sort({ featured: -1, sortOrder: 1, name: 1 }).lean(),
    cardsMap(),
  ]);
  return peptides.map((p) => peptideCard(p, byId));
}

/** Every peptide listing one vendor sells, with its code price and price per mg (for the vendor review page). */
export async function vendorPrices(card) {
  const peptides = await Peptide.find({ active: true, 'listings.brand': card._id }).sort({ sortOrder: 1, name: 1 }).lean();
  const rows = [];
  for (const p of peptides) {
    for (const l of p.listings) {
      if (String(l.brand) !== String(card._id)) continue;
      const codePrice = withCode(l.price, card);
      const effective = codePrice ?? l.price;
      rows.push({
        _id: l._id,
        peptide: { name: p.name, slug: p.slug, image: p.image },
        size: l.size,
        mg: l.mg,
        price: l.price,
        codePrice,
        perMg: l.mg && effective ? round2(effective / l.mg) : null,
        inStock: l.inStock !== false,
      });
    }
  }
  rows.sort((a, b) => a.peptide.name.localeCompare(b.peptide.name) || sizeSort(a, b));
  const priced = rows.filter((r) => r.price > 0);
  const prices = priced.map((r) => r.codePrice ?? r.price);
  return {
    rows,
    productCount: new Set(rows.map((r) => r.peptide.slug)).size,
    minPrice: prices.length ? Math.min(...prices) : null,
    maxPrice: prices.length ? Math.max(...prices) : null,
  };
}

export async function peptideDetail(slug) {
  const p = await Peptide.findOne({ slug, active: true }).lean();
  if (!p) return null;
  const byId = await cardsMap();
  const listings = joinListings(p, byId).sort(
    (a, b) => (b.inStock - a.inStock) || ((a.perMg ?? 1e9) - (b.perMg ?? 1e9)) || ((a.codePrice ?? a.price) - (b.codePrice ?? b.price))
  );
  const { listings: _raw, ...rest } = p;
  return { peptide: rest, summary: peptideCard(p, byId), listings };
}

/**
 * Home page data: peptide shortcuts, popular goals (benefits) and a "price per mg after code" preview for the
 * most-compared compounds. Prices come from the same listings as the peptide pages (best in-stock $/mg).
 */
const HOME_TOP = ['bpc-157', 'retatrutide', 'tirzepatide', 'semaglutide', 'ghk-cu', 'tb-500', 'nad', 'mots-c'];
export async function homePeptides() {
  const [peptides, byId] = await Promise.all([Peptide.find({ active: true }).lean(), cardsMap()]);
  const cards = peptides.map((p) => ({ p, card: peptideCard(p, byId), listings: joinListings(p, byId) }));

  // Vials only: tablets/capsules aren't comparable per mg with injectable vials
  const isVial = (l) => !/tablet|capsule|caps\b|softgel|spray|nasal/i.test(l.size || '');
  const best = (listings) => listings.filter((l) => l.inStock && l.perMg != null && isVial(l)).sort((a, b) => a.perMg - b.perMg)[0];
  const priceRows = HOME_TOP
    .map((slug) => cards.find((c) => c.p.slug === slug))
    .filter(Boolean)
    .map(({ p, card, listings }) => {
      const l = best(listings);
      if (!l) return null;
      return {
        peptide: p.name, slug: p.slug, vendorCount: card.vendorCount,
        vendor: l.brand.name, vendorSlug: l.brand.slug, size: l.size,
        price: l.price, codePrice: l.codePrice, perMg: l.perMg,
        code: l.codePrice != null ? l.brand.primary?.code || '' : '',
      };
    })
    .filter(Boolean)
    .slice(0, 6);

  const shortcuts = cards
    .filter((c) => c.card.vendorCount > 0)
    .sort((a, b) => (HOME_TOP.indexOf(a.p.slug) + 1 || 99) - (HOME_TOP.indexOf(b.p.slug) + 1 || 99) || b.card.vendorCount - a.card.vendorCount)
    .slice(0, 10)
    .map(({ p, card, listings }) => ({ name: p.name, slug: p.slug, vendorCount: card.vendorCount, bestPerMg: best(listings)?.perMg ?? null }));

  const goalCount = new Map();
  for (const { p, card } of cards) if (card.vendorCount) for (const b of p.benefits || []) goalCount.set(b, (goalCount.get(b) || 0) + 1);
  const goals = [...goalCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([benefit, count]) => ({ benefit, count }));

  // "5 mg vs 10 mg": same vendor, same compound, in stock — smaller vial cheaper in total, bigger vial cheaper per mg
  const sizeCompare = (() => {
    for (const slug of HOME_TOP) {
      const c = cards.find((x) => x.p.slug === slug);
      if (!c) continue;
      const vials = c.listings.filter((l) => l.inStock && l.perMg != null && l.mg && isVial(l));
      const pairs = [];
      for (const s of vials) for (const b of vials) {
        if (s.brand.slug !== b.brand.slug || b.mg !== s.mg * 2) continue;
        const sp = s.codePrice ?? s.price, bp = b.codePrice ?? b.price;
        if (sp < bp && b.perMg < s.perMg) pairs.push({ s, b, gap: s.perMg - b.perMg, pref: s.mg === 5 ? 0 : 1 });
      }
      pairs.sort((x, y) => x.pref - y.pref || y.gap - x.gap);
      const hit = pairs[0];
      if (!hit) continue;
      const vial = (l) => ({ size: l.size, mg: l.mg, price: l.price, codePrice: l.codePrice, perMg: l.perMg });
      return {
        peptide: c.p.name, slug: c.p.slug, vendor: hit.s.brand.name, vendorSlug: hit.s.brand.slug,
        code: hit.s.codePrice != null ? hit.s.brand.primary?.code || '' : '',
        small: vial(hit.s), big: vial(hit.b),
        savePct: Math.round((1 - hit.b.perMg / hit.s.perMg) * 100),
      };
    }
    return null;
  })();

  return { priceRows, shortcuts, goals, sizeCompare };
}
