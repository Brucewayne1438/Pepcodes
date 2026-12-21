import './env.js';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { connectDB } from './db.js';
import publicRoutes from './routes/public.js';
import adminRoutes, { UPLOAD_DIR } from './routes/admin.js';
import Brand from './models/Brand.js';
import Coupon from './models/Coupon.js';
import Peptide from './models/Peptide.js';
import { sitemap, robots, headFor, siteHeadExtras } from './seo.js';
import { asyncH, escapeHtml } from './utils.js';
import { ensureSeed } from './seed.js';
import { importSnapshotIfEmpty } from './snapshot.js';
import { exportStatic } from './static-export.js';
import { fileForPath, generatePages, makeScheduler } from './pages.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';

if (!process.env.JWT_SECRET) {
  if (isProd) throw new Error('JWT_SECRET is required');
  process.env.JWT_SECRET = 'dev-only-secret';
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(morgan(isProd ? 'tiny' : 'dev'));
if (!isProd) app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d' }));
// Any content change in the admin rebuilds the static page files (production)
let schedulePages = () => {};
app.use('/api/admin', (req, res, next) => {
  if (req.method !== 'GET' && !req.path.startsWith('/auth') && !req.path.startsWith('/messages')) {
    res.on('finish', () => { if (res.statusCode < 400) schedulePages(); });
  }
  next();
});
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);

/* Outbound affiliate redirects, with click counting */
app.get('/go/:slug', asyncH(async (req, res) => {
  const brand = await Brand.findOneAndUpdate({ slug: req.params.slug }, { $inc: { clicks: 1 } }).lean();
  if (!brand) return res.redirect('/');
  let target = brand.affiliateUrl || brand.website;
  if (req.query.c) {
    const coupon = await Coupon.findById(req.query.c).lean().catch(() => null);
    if (coupon?.url) target = coupon.url;
  }
  // A peptide listing's product page
  if (req.query.l) {
    const p = await Peptide.findOne({ 'listings._id': req.query.l }, { 'listings.$': 1 }).lean().catch(() => null);
    const listing = p?.listings?.[0];
    if (listing?.url && String(listing.brand) === String(brand._id)) target = listing.url;
  }
  res.set('X-Robots-Tag', 'noindex, nofollow');
  res.redirect(302, target || '/');
}));

/* Old coupon page addresses moved under /coupons/ — permanent redirects keep links and rankings */
app.get(/^\/([a-z0-9-]+)-discount-code\/?$/, (req, res) => res.redirect(301, `/coupons/${req.params[0]}-discount-code`));
app.get(/^\/coupons\/?$/, (_req, res) => res.redirect(301, '/peptide-coupons'));

app.get('/sitemap.xml', asyncH(sitemap));
app.get('/robots.txt', asyncH(robots));

/* Production: every page is rendered to complete HTML on the server (content, title, description, links),
   so each URL is its own page for Google. The browser then takes over for fast navigation. */
// STATIC_EXPORT=1 renders the GitHub Pages build (client/dist-static-client + dist-static-server) instead
const STATIC_EXPORT = !!process.env.STATIC_EXPORT;
const dist = path.resolve(__dirname, STATIC_EXPORT ? '../../client/dist-static-client' : '../../client/dist');
const ssrEntry = path.resolve(__dirname, STATIC_EXPORT ? '../../client/dist-static-server/entry-server.js' : '../../client/dist-server/entry-server.js');
const port = Number(process.env.PORT) || 5000;

let htmlFor = null;
if (isProd && fs.existsSync(dist)) {
  const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const { render } = fs.existsSync(ssrEntry) ? await import(pathToFileURL(ssrEntry).href) : {};
  if (!render) console.warn('[ssr] client/dist-server missing: run `npm run build`. Serving pages without server rendering.');

  // Hashed build files never change: cache for a year. Everything else (icons, manifest): one day.
  app.use('/assets', express.static(path.join(dist, 'assets'), { index: false, immutable: true, maxAge: '365d' }));
  app.use(express.static(dist, { index: false, maxAge: '1d' }));
  const originFor = (req) => (process.env.SITE_URL || (req ? `${req.protocol}://${req.get('host')}` : `http://localhost:${port}`)).replace(/\/$/, '');

  /** Complete HTML for one address: content, title, description, canonical, links. */
  htmlFor = async (url, origin) => {
    const extras = await siteHeadExtras();
    const page = await renderPage(render, url, origin);
    const html = template
      .replace(/<title>.*?<\/title>/, page.head.includes('<title') ? '' : '<title>Peptide Codes</title>')
      .replace('<!--app-head-->', `${page.head}\n    ${extras}`)
      .replace('<div id="root"></div>', `<div id="root">${page.html}</div><script>window.__DATA__=${safeJson(page.data)}</script>`);
    return { status: page.status, html, data: page.data };
  };
  if (!render) htmlFor = null;

  app.get('*', asyncH(async (req, res) => {
    // Admin and missing build: plain shell
    if (!render || req.path.startsWith('/admin')) {
      const head = await headFor(req.path);
      const html = template
        .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(head.title)}</title>`)
        .replace('<!--app-head-->', head.tags);
      return res.type('html').send(html);
    }

    // Every page has its own HTML file (client/dist-pages/<address>/index.html): send it as-is
    const file = Object.keys(req.query).length === 0 ? fileForPath(req.path) : null;
    if (file && fs.existsSync(file)) {
      res.set('Cache-Control', 'public, max-age=0, must-revalidate');
      res.set('X-Page-Source', 'static-file');
      return res.sendFile(file);
    }

    // Addresses with search terms (e.g. /search?q=bpc) or not yet generated: render now
    const out = await htmlFor(req.originalUrl, originFor(req));
    res.status(out.status).type('html').send(out.html);
  }));
}
/** JSON that is safe to place inside a <script> tag. */
function safeJson(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(new RegExp('\\u2028', 'g'), '\\\\u2028').replace(new RegExp('\\u2029', 'g'), '\\\\u2029');
}

/**
 * Renders a page, fetching whatever API data its components ask for, then rendering again,
 * until nothing new is requested (usually two passes).
 */
async function renderPage(render, url, origin) {
  const data = {};
  let out;
  let ctx;
  for (let pass = 0; pass < 5; pass++) {
    ctx = { data, pending: new Set(), status: 200 };
    globalThis.__SSR_ORIGIN__ = origin;
    out = render(url, ctx);
    if (!ctx.pending.size) break;
    await Promise.all([...ctx.pending].map(async (u) => {
      try {
        const r = await fetch(`http://127.0.0.1:${port}${u}`);
        const body = await r.json().catch(() => ({}));
        data[u] = r.ok ? { data: body } : { error: { status: r.status, message: body.error || `Request failed (${r.status})` } };
      } catch (e) {
        data[u] = { error: { status: 500, message: `Unavailable (${e.cause?.code || e.cause?.message || e.message})` } };
      }
    }));
  }
  return { ...out, status: ctx.status, data };
}

app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.code === 11000) return res.status(400).json({ error: `That ${Object.keys(err.keyValue || {})[0] || 'value'} is already in use` });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid id' });
  if (err.name === 'MulterError' || /Only image/.test(err.message)) return res.status(400).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

await connectDB();
// First start on a new database (e.g. MongoDB Atlas): load the exported site content before any starter data
await importSnapshotIfEmpty();
await ensureSeed();
app.listen(port, async () => {
  console.log(`[server] http://localhost:${port}`);
  if (!htmlFor) return;
  if (STATIC_EXPORT) {
    const origin = (process.env.SITE_URL || `http://localhost:${port}`).replace(/\/$/, '');
    await exportStatic({ htmlFor, origin, port, distDir: dist }).catch((e) => { console.error('[static] export failed:', e); process.exitCode = 1; });
    process.exit();
  }
  // Build one HTML file per page at start-up, then again after each content change
  const origin = (process.env.SITE_URL || `http://localhost:${port}`).replace(/\/$/, '');
  const run = () => generatePages((url) => htmlFor(url, origin));
  schedulePages = makeScheduler(run);
  await run().catch((e) => console.error('[pages] generation failed:', e.message));
  if (process.env.GENERATE_PAGES_ONLY) process.exit(0);
});
