import { Router } from 'express';
import Brand from '../models/Brand.js';
import Coupon from '../models/Coupon.js';
import Post from '../models/Post.js';
import Page from '../models/Page.js';
import Settings from '../models/Settings.js';
import { asyncH, escapeRegex } from '../utils.js';
import { brandCards, brandCard, couponJSON, liveCouponsFor, expiredCouponsFor } from '../services/catalog.js';
import { peptideCards, peptideDetail, vendorPrices, homePeptides } from '../services/peptides.js';
import Peptide from '../models/Peptide.js';
import Message, { TOPICS } from '../models/Message.js';
import rateLimit from 'express-rate-limit';

const r = Router();

r.get('/settings', asyncH(async (_req, res) => {
  const s = await Settings.getSite();
  const pages = await Page.find({ published: true, showInFooter: true }).select('title slug').sort({ title: 1 }).lean();
  res.json({ ...s.toObject(), footerPages: pages });
}));

function stats(cards) {
  const withCode = cards.filter((c) => c.primary);
  const pcts = withCode.filter((c) => c.primary.discountType === 'percent').map((c) => c.primary.discountValue);
  return {
    brands: cards.length,
    maxPercent: pcts.length ? Math.max(...pcts) : 0,
    sitewide: withCode.filter((c) => c.primary.appliesTo === 'sitewide').length,
    codes: cards.reduce((n, c) => n + c.codeCount, 0),
    updatedAt: cards.reduce((d, c) => (c.verifiedAt && (!d || c.verifiedAt > d) ? c.verifiedAt : d), null),
  };
}

r.get('/home', asyncH(async (_req, res) => {
  const cards = await brandCards();
  const posts = await Post.find({ published: true }).sort({ publishedAt: -1 }).limit(3)
    .select('title slug excerpt coverImage publishedAt readingMinutes').lean();
  const [lc, lb] = await Promise.all([Coupon.findOne().sort({ updatedAt: -1 }).select('updatedAt').lean(), Brand.findOne().sort({ updatedAt: -1 }).select('updatedAt').lean()]);
  const contentUpdatedAt = [lc?.updatedAt, lb?.updatedAt].filter(Boolean).sort((a, b) => b - a)[0] || null;
  res.json({ brands: cards, stats: { ...stats(cards), contentUpdatedAt }, posts, peptides: await homePeptides() });
}));

r.get('/brands', asyncH(async (_req, res) => {
  const cards = await brandCards();
  res.json({ brands: cards, stats: stats(cards) });
}));

r.get('/brands/:slug', asyncH(async (req, res) => {
  const brand = await Brand.findOne({ slug: req.params.slug, active: true }).lean();
  if (!brand) return res.status(404).json({ error: 'Brand not found' });

  const [live, expired, all] = await Promise.all([
    liveCouponsFor(brand._id),
    expiredCouponsFor(brand._id),
    brandCards(),
  ]);
  const card = brandCard(brand, live);

  // Comparison against every other vendor
  const ranked = all.filter((b) => b.primary).sort((a, b) => b.bestRank - a.bestRank);
  const rank = ranked.findIndex((b) => String(b._id) === String(brand._id)) + 1;
  const pcts = ranked.filter((b) => b.primary.discountType === 'percent').map((b) => b.primary.discountValue).sort((a, b) => a - b);
  const median = pcts.length ? pcts[Math.floor(pcts.length / 2)] : 0;
  const coaList = all.map((b) => b.coaCount || 0).sort((a, b) => a - b);
  const coaMedian = coaList.length ? coaList[Math.floor(coaList.length / 2)] : 0;

  const others = all.filter((b) => String(b._id) !== String(brand._id) && b.primary);
  const related = [...others]
    .sort((a, b) => Math.abs(a.bestRank - card.bestRank) - Math.abs(b.bestRank - card.bestRank))
    .slice(0, 3);
  const popular = [...others].sort((a, b) => b.bestRank - a.bestRank).slice(0, 6);
  const prices = await vendorPrices(card);

  res.json({
    prices,
    brand,
    summary: card,
    coupons: live.map(couponJSON),
    expired: expired.map(couponJSON),
    compare: { rank, total: ranked.length, median, coaMedian },
    related,
    popular,
  });
}));

r.get('/posts', asyncH(async (_req, res) => {
  const posts = await Post.find({ published: true }).sort({ publishedAt: -1 })
    .select('title slug excerpt coverImage publishedAt readingMinutes').lean();
  res.json(posts);
}));

r.get('/posts/:slug', asyncH(async (req, res) => {
  const post = await Post.findOne({ slug: req.params.slug, published: true }).lean();
  if (!post) return res.status(404).json({ error: 'Guide not found' });
  const more = await Post.find({ published: true, _id: { $ne: post._id } }).sort({ publishedAt: -1 }).limit(3)
    .select('title slug excerpt publishedAt readingMinutes').lean();
  res.json({ post, more });
}));

r.get('/pages/:slug', asyncH(async (req, res) => {
  const page = await Page.findOne({ slug: req.params.slug, published: true }).lean();
  if (!page) return res.status(404).json({ error: 'Page not found' });
  res.json(page);
}));

r.get('/search', asyncH(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 80);
  if (!q) return res.json({ brands: [], posts: [], peptides: [] });
  const rx = new RegExp(escapeRegex(q), 'i');
  const codeMatches = await Coupon.find({ active: true, code: rx }).distinct('brand');
  const cards = await brandCards({ $or: [{ name: rx }, { tagline: rx }, { _id: { $in: codeMatches } }] });
  const posts = await Post.find({ published: true, $or: [{ title: rx }, { excerpt: rx }] }).limit(5)
    .select('title slug excerpt').lean();
  const peptides = await Peptide.find({ active: true, $or: [{ name: rx }, { aka: rx }, { benefits: rx }] })
    .limit(8).select('name slug aka tagline').lean();
  res.json({ brands: cards, posts, peptides });
}));

/* ---------- Peptide catalog ---------- */
r.get('/peptides', asyncH(async (_req, res) => {
  res.json({ peptides: await peptideCards() });
}));

r.get('/peptides/:slug', asyncH(async (req, res) => {
  const detail = await peptideDetail(req.params.slug);
  if (!detail) return res.status(404).json({ error: 'Peptide not found' });
  const all = await peptideCards({ _id: { $ne: detail.peptide._id } });
  const tags = new Set(detail.peptide.benefits || []);
  const related = all
    .map((c) => ({ c, n: c.benefits.filter((b) => tags.has(b)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || b.c.vendorCount - a.c.vendorCount)
    .slice(0, 4)
    .map((x) => x.c);
  res.json({ ...detail, related });
}));

/* ---------- Contact form ---------- */
const contactLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many messages. Please try again in a few minutes.' } });
r.get('/contact/topics', (_req, res) => res.json({ topics: TOPICS }));
r.post('/contact', contactLimiter, asyncH(async (req, res) => {
  const b = req.body || {};
  // Spam trap: a hidden field people never see. Bots fill it; pretend success.
  if (b.website) return res.json({ ok: true });
  const str = (v, n) => String(v ?? '').slice(0, n);
  await Message.create({
    name: str(b.name, 120), email: str(b.email, 200), topic: TOPICS.includes(b.topic) ? b.topic : 'General question',
    vendor: str(b.vendor, 120), message: str(b.message, 5000), pageUrl: str(b.pageUrl, 300),
  });
  res.status(201).json({ ok: true });
}));

/* ---------- Vendor listing / update requests (/list-your-store) ---------- */
const PAY_OPTIONS = ['Visa', 'Mastercard', 'American Express', 'Discover', 'Apple Pay', 'Google Pay', 'PayPal', 'Venmo', 'Zelle', 'Cash App', 'Bank transfer', 'Crypto'];
r.post('/vendor-listing', contactLimiter, asyncH(async (req, res) => {
  const b = req.body || {};
  if (b.website2) return res.json({ ok: true }); // spam trap
  const str = (v, n) => String(v ?? '').trim().slice(0, n);
  const url = (v) => { const s = str(v, 300); if (!s) return ''; const u = /^https?:\/\//i.test(s) ? s : `https://${s}`; try { return new URL(u).href; } catch { return null; } };
  const request = b.request === 'update' ? 'update' : 'new';
  const storeName = str(b.storeName, 120);
  const storeUrl = url(b.storeUrl);
  if (!storeName) return res.status(400).json({ error: 'Store name is required' });
  if (!storeUrl) return res.status(400).json({ error: 'Enter a valid store website' });
  const LINK_NAMES = { coaUrl: 'COA page', shippingUrl: 'shipping policy', affiliateUrl: 'affiliate program' };
  for (const [k, label] of Object.entries(LINK_NAMES)) if (url(b[k]) === null) return res.status(400).json({ error: `Check the ${label} link: it isn't a valid web address` });

  const codes = (Array.isArray(b.codes) ? b.codes : []).slice(0, 5)
    .map((c) => ({ code: str(c.code, 40), discount: str(c.discount, 60), terms: str(c.terms, 200), expires: str(c.expires, 40) }))
    .filter((c) => c.code || c.discount);
  const details = {
    request, storeName, storeUrl,
    role: str(b.role, 80),
    codes,
    shipsFrom: str(b.shipsFrom, 120), shipsTo: str(b.shipsTo, 200), deliveryTime: str(b.deliveryTime, 80), freeShipping: str(b.freeShipping, 120),
    payments: (Array.isArray(b.payments) ? b.payments : []).filter((p) => PAY_OPTIONS.includes(p)),
    otherPayments: str(b.otherPayments, 120),
    coaUrl: url(b.coaUrl) || '', testingLabs: str(b.testingLabs, 200), productCount: Math.max(0, Math.min(100000, parseInt(b.productCount, 10) || 0)) || '',
    shippingUrl: url(b.shippingUrl) || '', affiliateUrl: url(b.affiliateUrl) || '',
    changes: str(b.changes, 3000),
  };
  const lines = [
    `${request === 'update' ? 'UPDATE to existing listing' : 'NEW listing request'}: ${storeName} (${storeUrl})`,
    codes.length ? `Codes: ${codes.map((c) => `${c.code || '(no code)'} ${c.discount}${c.terms ? ` — ${c.terms}` : ''}${c.expires ? ` (ends ${c.expires})` : ''}`).join('; ')}` : '',
    details.changes ? `\n${details.changes}` : '',
  ].filter(Boolean);
  await Message.create({
    name: str(b.name, 120), email: str(b.email, 200), topic: 'Vendor update / listing', vendor: storeName,
    message: lines.join('\n').padEnd(10, '.'), pageUrl: '/list-your-store', details,
  });
  res.status(201).json({ ok: true });
}));

// Counts a "copy code" action
r.post('/coupons/:id/use', asyncH(async (req, res) => {
  await Coupon.updateOne({ _id: req.params.id }, { $inc: { uses: 1 } }).catch(() => {});
  res.json({ ok: true });
}));

export default r;
