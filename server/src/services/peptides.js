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
