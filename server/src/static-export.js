import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Brand from './models/Brand.js';
import Coupon from './models/Coupon.js';
import Peptide from './models/Peptide.js';
import Post from './models/Post.js';
import { sitePaths } from './seo.js';
import { brandCards } from './services/catalog.js';

/*
 * Static export for GitHub Pages (or any static host): no server needed.
 *
 *   client/dist-static/
 *     index.html, vendors/index.html, coupons/<x>-discount-code/index.html …   every page, fully rendered
 *     404.html                                                                  also the fallback for old/redirected addresses
 *     api/**.json                                                               the data each page loads when browsing
 *     api/search-index.json                                                     search runs in the browser
 *     go/<vendor>/index.html                                                    Visit / Get deal / Buy → your affiliate links
 *     sitemap.xml, robots.txt, assets/, icons, .nojekyll
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STATIC_DIR = path.resolve(__dirname, '../../client/dist-static');

const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonPath = (u) => `${u.split('?')[0].replace(/\/$/, '')}.json`;
/**
 * GitHub Pages serves every page at "/path/" and redirects "/path" there. Point internal links at the final
 * address so crawlers never follow a redirect (the app's router accepts both forms).
 */
const slashLinks = (html) => html.replace(/href="(\/(?!go\/|api\/|assets\/|admin)[a-z0-9\-/]*[a-z0-9-])(\?[^"]*)?"/gi, (m, p, q = '') => `href="${p}/${q}"`);
const slashSitemap = (xml) => xml.replace(/<loc>(https?:\/\/[^<]+?)<\/loc>/g, (m, u) => {
  const { pathname } = new URL(u);
  return pathname === '/' || pathname.endsWith('/') || /\.[a-z0-9]+$/i.test(pathname) ? m : `<loc>${u}/</loc>`;
});
/** Same page without pre-rendered content: the browser renders it fresh for whatever address was requested */
// Search results depend on what the visitor types: give the shell a title and keep it out of the index
const searchShell = (html) => html
  .replace(/<title[^>]*>[\s\S]*?<\/title>/, '')
  .replace('</head>', '<title>Search vendors &amp; codes | Peptide Codes</title><meta name="description" content="Search peptide vendors and coupon codes."><meta name="robots" content="noindex, follow"></head>');
const shell = (html) => html.replace(/<div id="root">[\s\S]*?<\/div><script>window\.__DATA__=/, '<div id="root"></div><script>window.__DATA__=');

function goPage(name, map) {
  // Redirects instantly to the vendor (code- or product-specific link when the Visit button passes ?c= or ?l=)
  const data = JSON.stringify(map).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer-when-downgrade">
<title>Opening ${esc(name)}…</title>
<noscript><meta http-equiv="refresh" content="0;url=${esc(map.default)}"></noscript>
<script>(function(){var m=${data};var q=new URLSearchParams(location.search);var t=(q.get('c')&&m.coupons[q.get('c')])||(q.get('l')&&m.listings[q.get('l')])||m.default;location.replace(t);})();</script>
</head><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center">
<p>Opening ${esc(name)}… <a href="${esc(map.default)}" rel="nofollow sponsored">Continue</a></p>
</body></html>
`;
}

export async function exportStatic({ htmlFor, origin, port, distDir, log = console.log }) {
  const started = Date.now();
  const out = STATIC_DIR;
  fs.rmSync(out, { recursive: true, force: true, maxRetries: 5 });
  fs.mkdirSync(out, { recursive: true });

  // 1. Built assets and icons (the template index.html is replaced by real pages)
  for (const f of fs.readdirSync(distDir)) {
    if (f === 'index.html') continue;
    fs.cpSync(path.join(distDir, f), path.join(out, f), { recursive: true });
  }

  // 2. Every page as its own HTML file, collecting the data each one used
  const data = {};
  const paths = [...new Set([...(await sitePaths({ includeNoindex: true })), '/search'])];
  let pages = 0;
  for (const p of paths) {
    let r;
    try { r = await htmlFor(p, origin); } catch (e) { log(`[static] failed to render ${p}: ${e.message}`); continue; }
    if (r.status !== 200) {
      const errs = Object.entries(r.data || {}).filter(([, v]) => v?.error).map(([k, v]) => `${k} → ${v.error.status} ${v.error.message}`);
      log(`[static] skipped ${p} (${r.status})${errs.length ? `: ${errs.join('; ')}` : ''}`);
      continue;
    }
    // /search depends on the ?q= typed by the visitor, so it is built in the browser (empty shell + data)
    write(path.join(out, p.replace(/\/+$/, ''), 'index.html'), p === '/search' ? searchShell(shell(r.html)) : slashLinks(r.html));
    Object.assign(data, r.data || {});
    pages++;
  }
  // 404.html is also GitHub Pages' fallback for old addresses (e.g. /coupons → /peptide-coupons), which the
  // app redirects in the browser, so it is an empty shell too (title/meta kept for the real not-found case)
  const nf = await htmlFor('/__page-not-found__', origin);
  write(path.join(out, '404.html'), shell(nf.html));

  // 3. Data files used while browsing (client-side navigation)
  let jsonFiles = 0;
  for (const [u, entry] of Object.entries(data)) {
    if (!u.startsWith('/api/') || u.includes('?') || !entry?.data) continue;
    write(path.join(out, jsonPath(u)), JSON.stringify(entry.data));
    jsonFiles++;
  }

  // 4. Search index (search runs in the visitor's browser)
  const cards = await brandCards();
  const codes = await Coupon.find({ active: true, code: { $nin: ['', null] } }).select('brand code').lean();
  const codesBy = codes.reduce((m, c) => ((m[String(c.brand)] ||= []).push(c.code), m), {});
  const posts = await Post.find({ published: true }).select('title slug excerpt').lean();
  const peptides = await Peptide.find({ active: true }).select('name slug aka tagline benefits').lean();
  write(path.join(out, 'api/search-index.json'), JSON.stringify({
    brands: cards.map((b) => ({ ...b, codes: codesBy[String(b._id)] || [] })),
    posts, peptides,
  }));

  // 5. Visit / Get deal / Buy redirect pages → affiliate links
  const brands = await Brand.find({ active: true }).select('name slug affiliateUrl website').lean();
  const coupons = await Coupon.find({ url: { $nin: ['', null] } }).select('brand url').lean();
  const listings = await Peptide.find({}).select('listings').lean();
  let goPages = 0;
  for (const b of brands) {
    const target = b.affiliateUrl || b.website;
    if (!target) continue;
    const map = { default: target, coupons: {}, listings: {} };
    for (const c of coupons) if (String(c.brand) === String(b._id)) map.coupons[String(c._id)] = c.url;
    for (const p of listings) for (const l of p.listings || []) if (String(l.brand) === String(b._id) && l.url) map.listings[String(l._id)] = l.url;
    write(path.join(out, 'go', b.slug, 'index.html'), goPage(b.name, map));
    goPages++;
  }

  // 6. sitemap.xml and robots.txt (use the public address)
  for (const f of ['sitemap.xml', 'robots.txt']) {
    const res = await fetch(`http://127.0.0.1:${port}/${f}`);
    if (res.ok) write(path.join(out, f), f === 'sitemap.xml' ? slashSitemap(await res.text()) : await res.text());
  }

  // 7. Tell GitHub Pages to serve files as-is (no Jekyll processing)
  write(path.join(out, '.nojekyll'), '');

  log(`[static] ${pages} pages, ${jsonFiles} data files, ${goPages} redirect pages → client/dist-static (${Date.now() - started} ms)`);
  return { pages, jsonFiles, goPages };
}
