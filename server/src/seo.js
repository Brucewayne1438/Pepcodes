import Brand from './models/Brand.js';
import Post from './models/Post.js';
import Page from './models/Page.js';
import Peptide from './models/Peptide.js';
import Settings from './models/Settings.js';
import { liveCouponsFor, brandCard } from './services/catalog.js';
import { fillTokens, escapeHtml } from './utils.js';

const siteUrl = () => (process.env.SITE_URL || '').replace(/\/$/, '');

/* ---------- Every public page address (used by the sitemap and the HTML page generator) ---------- */
export async function sitePaths({ includeNoindex = false } = {}) {
  const ni = includeNoindex ? {} : { 'seo.noindex': { $ne: true } };
  const [brands, posts, pages, peptides] = await Promise.all([
    Brand.find({ active: true, ...ni }).select('slug').lean(),
    Post.find({ published: true, ...ni }).select('slug').lean(),
    Page.find({ published: true, ...ni }).select('slug').lean(),
    Peptide.find({ active: true, ...ni }).select('slug').lean(),
  ]);
  return [
    '/', '/best-coupon-codes', '/peptide-coupons', '/vendors', '/peptides', '/guides', '/list-your-store',
    ...peptides.map((p) => `/peptides/${p.slug}`),
    ...brands.map((b) => `/coupons/${b.slug}-discount-code`),
    ...brands.map((b) => `/vendors/${b.slug}`),
    ...posts.map((p) => `/guides/${p.slug}`),
    ...pages.map((p) => `/${p.slug}`),
  ];
}

/* ---------- sitemap.xml ---------- */
export async function sitemap(_req, res) {
  const base = siteUrl();
  const [brands, posts, pages, peptides] = await Promise.all([
    Brand.find({ active: true, 'seo.noindex': { $ne: true } }).select('slug updatedAt').lean(),
    Post.find({ published: true, 'seo.noindex': { $ne: true } }).select('slug updatedAt').lean(),
    Page.find({ published: true, 'seo.noindex': { $ne: true } }).select('slug updatedAt').lean(),
    Peptide.find({ active: true, 'seo.noindex': { $ne: true } }).select('slug updatedAt').lean(),
  ]);
  const urls = [
    { loc: '/', priority: '1.0', freq: 'daily' },
    { loc: '/best-coupon-codes', priority: '0.9', freq: 'daily' },
    { loc: '/peptide-coupons', priority: '0.9', freq: 'daily' },
    { loc: '/vendors', priority: '0.8', freq: 'weekly' },
    { loc: '/peptides', priority: '0.9', freq: 'daily' },
    ...peptides.map((p) => ({ loc: `/peptides/${p.slug}`, lastmod: p.updatedAt, priority: '0.7', freq: 'weekly' })),
    { loc: '/guides', priority: '0.6', freq: 'weekly' },
    { loc: '/list-your-store', priority: '0.5', freq: 'monthly' },
    ...brands.map((b) => ({ loc: `/coupons/${b.slug}-discount-code`, lastmod: b.updatedAt, priority: '0.8', freq: 'daily' })),
    ...brands.map((b) => ({ loc: `/vendors/${b.slug}`, lastmod: b.updatedAt, priority: '0.8', freq: 'weekly' })),
    ...posts.map((p) => ({ loc: `/guides/${p.slug}`, lastmod: p.updatedAt, priority: '0.6', freq: 'monthly' })),
    ...pages.map((p) => ({ loc: `/${p.slug}`, lastmod: p.updatedAt, priority: '0.3', freq: 'yearly' })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${base}${u.loc}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : ''}<changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
}

/* ---------- robots.txt ---------- */
export async function robots(_req, res) {
  const s = await Settings.getSite();
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /go/\nDisallow: /api/\n${s.seo.robotsExtra || ''}\n\nSitemap: ${siteUrl()}/sitemap.xml\n`
  );
}

/* ---------- Site-wide <head> extras: analytics and search-console verification ---------- */
export async function siteHeadExtras() {
  const s = await Settings.getSite();
  let out = '';
  if (s.seo.googleVerification) out += `<meta name="google-site-verification" content="${escapeHtml(s.seo.googleVerification)}">`;
  if (s.seo.bingVerification) out += `<meta name="msvalidate.01" content="${escapeHtml(s.seo.bingVerification)}">`;
  if (s.seo.gaId) {
    const id = escapeHtml(s.seo.gaId);
    out += `<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');</script>`;
  }
  if (s.seo.headScripts) out += s.seo.headScripts;
  return out;
}

/* ---------- Server-side <head> tags for crawlers (fallback when a page can't be rendered) ---------- */
export async function headFor(urlPath) {
  const s = await Settings.getSite();
  const site = s.general.siteName;
  const suffix = s.seo.titleSuffix ? ` ${s.seo.titleSuffix}` : '';
  let title = fillTokens(s.seo.homeTitle) || site;
  let description = fillTokens(s.seo.homeDescription);
  let image = s.seo.ogImage;
  let noindex = false;
  let canonical = urlPath;

  const brandMatch = urlPath.match(/^\/coupons\/([a-z0-9-]+)-discount-code\/?$/);
  const vendorMatch = urlPath.match(/^\/vendors\/([a-z0-9-]+)\/?$/);
  const guideMatch = urlPath.match(/^\/guides\/([a-z0-9-]+)\/?$/);
  const peptideMatch = urlPath.match(/^\/peptides\/([a-z0-9-]+)\/?$/);
  const pageMatch = urlPath.match(/^\/([a-z0-9-]+)\/?$/);

  if (urlPath.startsWith('/admin')) {
    return { title: `Admin · ${site}`, tags: '<meta name="robots" content="noindex,nofollow">' };
  } else if (urlPath === '/peptide-coupons') {
    title = fillTokens(s.seo.couponsTitle) || title;
    description = fillTokens(s.seo.couponsDescription) || description;
  } else if (urlPath === '/vendors') {
    title = fillTokens(s.seo.brandsTitle) || `All vendors${suffix}`;
    description = fillTokens(s.seo.brandsDescription) || description;
  } else if (urlPath === '/best-coupon-codes') {
    title = `Best Peptide Coupon Codes Right Now – Top Discount Codes Ranked${suffix}`;
    description = 'The best peptide coupon codes right now, ranked by saving. Every code checked by hand, with terms and how to use it.';
  } else if (urlPath === '/list-your-store') {
    title = `List Your Peptide Store – Vendor Listing & Updates${suffix}`;
    description = 'Get your peptide store listed on Peptide Codes for free, or update your vendor listing: discount codes, shipping, payment methods, COAs and product count.';
  } else if (urlPath === '/peptides') {
    title = `All Peptides: Prices, Sizes & Vendor Codes${suffix}`;
    description = 'Compare research peptides across vendors: sizes, prices, price per mg, and the best working discount code for each.';
  } else if (peptideMatch) {
    const p = await Peptide.findOne({ slug: peptideMatch[1], active: true }).lean();
    if (p) {
      title = p.seo?.title || `${p.name} Price Comparison & Discount Codes${suffix}`;
      description = p.seo?.description || p.tagline || `Compare ${p.name} prices, sizes and price per mg across vendors, with discount codes applied.`;
      image = p.seo?.ogImage || p.image || image;
      noindex = !!p.seo?.noindex;
      canonical = p.seo?.canonical || canonical;
    }
  } else if (urlPath === '/guides') {
    title = fillTokens(s.seo.guidesTitle) || `Guides${suffix}`;
    description = fillTokens(s.seo.guidesDescription) || description;
  } else if (brandMatch) {
    const brand = await Brand.findOne({ slug: brandMatch[1], active: true }).lean();
    if (brand) {
      const card = brandCard(brand, await liveCouponsFor(brand._id));
      const ctx = { brand: brand.name, discount: card.headline || card.best || 'Deal', count: card.couponCount };
      title = fillTokens(brand.seo?.title || s.seo.brandTitleTemplate || '{brand} Discount Code', ctx);
      description = fillTokens(brand.seo?.description || s.seo.brandDescriptionTemplate || '', ctx);
      image = brand.seo?.ogImage || brand.logo || image;
      noindex = !!brand.seo?.noindex;
      canonical = brand.seo?.canonical || canonical;
    }
  } else if (vendorMatch) {
    const brand = await Brand.findOne({ slug: vendorMatch[1], active: true }).lean();
    if (brand) {
      title = brand.reviewSeo?.title || `${brand.name} Review & Prices${suffix}`;
      description = brand.reviewSeo?.description || `${brand.name} review: products, prices, price per mg, COAs, shipping and payment options.`;
      image = brand.reviewSeo?.ogImage || brand.logo || image;
      noindex = !!brand.reviewSeo?.noindex;
    }
  } else if (guideMatch) {
    const post = await Post.findOne({ slug: guideMatch[1], published: true }).lean();
    if (post) {
      title = (post.seo?.title || post.title) + suffix;
      description = post.seo?.description || post.excerpt;
      image = post.seo?.ogImage || post.coverImage || image;
      noindex = !!post.seo?.noindex;
    }
  } else if (pageMatch) {
    const page = await Page.findOne({ slug: pageMatch[1], published: true }).lean();
    if (page) {
      title = (page.seo?.title || page.title) + suffix;
      description = page.seo?.description || description;
      noindex = !!page.seo?.noindex;
    }
  }

  const base = siteUrl();
  const abs = (u) => (u && u.startsWith('/') ? base + u : u);
  const canonicalUrl = canonical.startsWith('http') ? canonical : base + canonical;
  const tags = [
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`,
    `<meta property="og:site_name" content="${escapeHtml(site)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
    `<meta property="og:type" content="website">`,
    image ? `<meta property="og:image" content="${escapeHtml(abs(image))}">` : '',
    `<meta name="twitter:card" content="summary_large_image">`,
    noindex ? '<meta name="robots" content="noindex,follow">' : '',
    s.seo.googleVerification ? `<meta name="google-site-verification" content="${escapeHtml(s.seo.googleVerification)}">` : '',
    s.seo.bingVerification ? `<meta name="msvalidate.01" content="${escapeHtml(s.seo.bingVerification)}">` : '',
  ].filter(Boolean).map((t) => t.replace(/^<(meta|link)/, '<$1 data-ssr'));

  let scripts = '';
  if (s.seo.gaId) {
    const id = escapeHtml(s.seo.gaId);
    scripts += `<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');</script>`;
  }
  if (s.seo.headScripts) scripts += s.seo.headScripts;

  return { title, tags: tags.join('\n    ') + scripts };
}
