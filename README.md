# Peptide Codes — coupon site + admin dashboard (MERN)

MongoDB · Express · React (Vite) · Node.

## What's inside

**Public site**
- `/` — Homepage: hero with search and stats, a top-code spotlight, featured deals, a filterable table of every code, an explainer, how-to and method steps, a buyer checklist, guides and an FAQ
- `/peptide-coupons` — every code in one table (search, minimum %, applies-to, sort), with long-form content and an FAQ
- `/{brand}-discount-code` — brand page: breadcrumb, verified badge, an answer-first H1, a stats strip, the headline coupon ticket, offer details, more offers with All/Codes/Deals tabs and a reveal-code modal, About, how to use, how it compares, before you order, expired codes, FAQ, related vendors, and a sidebar with stats and popular vendors
- `/vendors` — A–Z index
- `/guides`, `/guides/{slug}` — articles
- `/{page}` — static pages (About, Disclaimer, Privacy, Contact…)
- `/go/{brand}` — affiliate redirect that counts clicks
- `/sitemap.xml`, `/robots.txt` — generated automatically

**Admin** (`/admin`)
- Overview: clicks, code copies, codes that need re-checking, codes expiring soon
- Brands: logo upload, affiliate link, facts, about text, how-to steps, FAQ and per-brand SEO, with that brand's coupons managed inline
- Coupons: code or deal, %/$/custom discount, coverage, expiry, verified date, headline flag, and bulk "mark verified today"
- Guides and Pages: markdown editor with preview, plus SEO
- Homepage: every heading, step, checklist item and FAQ on the homepage
- SEO: title and description templates with `{brand}` `{discount}` `{month}` `{year}` tokens, a live Google snippet preview, the share image, Search Console and Bing verification, GA4, robots rules and custom head code
- Settings: site name, logo, favicon, navigation, announcement bar and footer

**SEO**: per-page titles and meta tags, canonical URLs, Open Graph tags, and JSON-LD (FAQPage, BreadcrumbList, Organization, Article, WebSite search). In production the server writes the head tags into the HTML, so crawlers see them without running JavaScript.

## Run locally

Requires **Node.js 18+**.

```powershell
npm run install:all
copy server\.env.example server\.env
npm run dev
```

- Site: http://localhost:5173
- Admin: http://localhost:5173/admin, signed in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `server/.env`. Change the password under **Account** after you first sign in.

With `MONGO_URI` empty, development uses a built-in MongoDB that saves its data to `server/.data`. The first start downloads the MongoDB binary, which takes about a minute. To use your own database, set `MONGO_URI` (for example, a free MongoDB Atlas cluster).

The demo brands (Northwind Peptides, Halcyon Labs…) are **fictional** and use `DEMO…` codes. Delete them and add real vendors from the dashboard. To reset all content to the demo data, stop the server and run `npm run seed`.

## Deploy

1. Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` (a long random string), and `SITE_URL` (your real domain).
2. Run `npm run install:all`, then `npm run build`, then `npm start`.
3. The Express server serves the API and the built React app on one port (`PORT`, default 5000).
4. Uploaded images are saved to `server/uploads`. Use a persistent disk on your host.
