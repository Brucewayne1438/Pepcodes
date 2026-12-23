import { siteOrigin } from '../../lib/ssr.js';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { fillTokens, md, mdInline, brandPath, vendorPath, fmtDate, fmtDay, APPLIES } from '../../lib/util.js';
import { BrandLogo, CodeTicket, VisitLink, Verified, Faq, Seo, Loading } from '../components/Bits.jsx';
import CouponTable from '../components/CouponTable.jsx';
import { SearchIcon, Ico } from '../components/Icons.jsx';
import { beatsCompetitor } from '../compare.js';

const QUICK_LINKS = [
  { to: '/vendors', label: 'Vendors', sub: 'Top rated', icon: 'award' },
  { to: '/peptides', label: 'Peptides', sub: 'Full catalog', icon: 'vial' },
  { to: '/peptides?sort=permg', label: 'Prices', sub: 'Price per mg', icon: 'wallet' },
  { to: '/peptide-coupons', label: 'Coupons', sub: 'Verified codes', icon: 'tag' },
];

export default function Home() {
  const { settings } = useSite();
  const { data, loading } = useFetch('/api/home');
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  if (loading || !settings || !data) return <Loading />;

  const h = settings.home;
  const s = data.stats;
  const brands = data.brands;
  const pep = data.peptides; // home shortcuts + price-per-mg preview
  const withCodes = brands.filter((b) => b.primary);
  const spotlight = [...withCodes].sort((a, b) => b.bestRank - a.bestRank)[0];
  const ctx = { count: withCodes.length };
  // "simple peptide coupon code": live comparison with Simple Peptide's public code (null = nothing true to claim)
  const vs = beatsCompetitor(brands);
  const vsFaq = vs && {
    q: 'What is the Simple Peptide coupon code?',
    a: `Simple Peptide's public coupon code is ${vs.competitor.code}, worth ${vs.competitor.percent}% off (${vs.competitor.terms}). The vendors on our list offer bigger discounts: codes from ${vs.vendors} vendors beat it, up to ${vs.top}% off with ${vs.ours[0].code.code} at ${vs.ours[0].brand.name}.`,
  };
  const faqs = [...(vsFaq ? [vsFaq] : []), ...(h.faqs || [])];

  const brandLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.general.siteName || 'Peptide Codes',
    url: siteOrigin(),
    logo: `${siteOrigin()}/icon-512.png`,
    ...(settings.general.contactEmail ? { email: settings.general.contactEmail } : {}),
    description: 'Independent directory of peptide vendors, prices per mg and verified peptide coupon codes.',
  };
  const orgLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: settings.general.siteName,
    url: siteOrigin(),
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteOrigin()}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <>
      <Seo
        descMax={170}
        title={vs ? `Peptide Coupon & Discount Codes (Up to ${vs.top}% Off) — Beat Simple Peptide` : fillTokens(settings.seo.homeTitle, ctx)}
        description={vs
          ? `Compare verified peptide coupon codes up to ${vs.top}% off, beating Simple Peptide's ${vs.competitor.code} (${vs.competitor.percent}% off). Check COAs, shipping, and real price per mg across ${withCodes.length} US vendors.`
          : fillTokens(settings.seo.homeDescription, ctx)}
      >
        <script type="application/ld+json">{JSON.stringify(orgLd)}</script>
        <script type="application/ld+json">{JSON.stringify(brandLd)}</script>
      </Seo>

      {/* Hero */}
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            {vs ? (
              <>
                {/* Targets "simple peptide coupon code"; numbers are live and this falls back to the normal hero when the claim stops being true */}
                <h1 className="display h-xl hero-vs-title">
                  Codes that beat the <em>Simple Peptide coupon code</em>
                </h1>
                <p className="lede">
                  Simple Peptide's standard code takes <strong>{vs.competitor.percent}% off</strong>. The vendors on our list go up to{' '}
                  <strong className="hero-vs-top">{vs.top}% off</strong> — every code tested against the vendor's checkout and re-checked regularly.
                </p>
                {data.stats?.contentUpdatedAt && <p className="hero-updated">Updated {fmtDay(data.stats.contentUpdatedAt)}</p>}
              </>
            ) : (
              <>
                <h1 className="display h-xl" dangerouslySetInnerHTML={mdInline(fillTokens(h.heroTitle, ctx))} />
                <p className="lede">{fillTokens(h.heroSubtitle, ctx)}</p>
              </>
            )}
            <form
              className="hero-search"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
              }}
            >
              <input type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a vendor or code" aria-label="Find a vendor or code" />
              <button className="btn btn-primary" type="submit" aria-label="Find code"><SearchIcon /> <span className="hide-xs">Find code</span></button>
            </form>
            <nav className="quick-links" aria-label="Browse the site">
              {QUICK_LINKS.map((l) => (
                <Link key={l.label} to={l.to} className="quick-link">
                  <span className="quick-link-ico"><Ico name={l.icon} size={20} /></span>
                  <span className="quick-link-text"><b>{l.label}</b><small>{l.sub}</small></span>
                  <span className="quick-link-go"><Ico name="arrowRight" size={15} /></span>
                </Link>
              ))}
            </nav>
          </div>

          {spotlight && (
            <article className="spotlight" aria-label={`Top code: ${spotlight.name}`}>
              <div className="spotlight-ribbon"><span className="badge badge-featured">Top code</span></div>
              <div className="spotlight-top">
                <BrandLogo brand={spotlight} size={48} />
                <div>
                  <Link to={brandPath(spotlight.slug)} className="spotlight-name">{spotlight.name}</Link>
                  <div className="small muted">{spotlight.tagline}</div>
                </div>
              </div>
              <div className={`spotlight-off num ${spotlight.primary.discountType === 'text' ? 'is-text' : ''}`}>{spotlight.primary.label}{spotlight.primary.discountType !== 'text' && <small>off</small>}</div>
              <div className="spotlight-meta">
                {APPLIES[spotlight.primary.appliesTo]}
                {spotlight.shipsFrom && ` · Ships from ${spotlight.shipsFrom}`}
                {spotlight.coaCount ? ` · ${spotlight.coaCount} COAs listed` : ''}
              </div>
              <div className="spotlight-actions">
                <CodeTicket coupon={spotlight.primary} />
                <VisitLink slug={spotlight.slug} couponId={spotlight.primary._id} className="btn btn-primary btn-sm">Get deal</VisitLink>
              </div>
              <div style={{ marginTop: 18 }}><Verified date={spotlight.primary.verifiedAt} /></div>
            </article>
          )}
        </div>
      </section>

      {/* All codes table */}
      <section className="section" id="codes">
        <div className="wrap">
          <div className="section-head">
            <h2 className="display h-lg" dangerouslySetInnerHTML={mdInline(fillTokens(h.tableTitle))} />
          </div>
          <CouponTable brands={brands} />
        </div>
      </section>

      {/* Find by peptide or goal — jump straight to the vendors selling it */}
      {pep && (pep.shortcuts?.length > 0 || pep.goals?.length > 0) && (
        <section className="section home-find" aria-labelledby="find-title">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2 id="find-title" className="display h-lg">Find vendors by <em>peptide or goal</em></h2>
                <p>Pick a compound to compare every vendor selling it, with sizes, price per mg and the best working code.</p>
              </div>
              <Link to="/peptides" className="arrow-link">All peptides <span>→</span></Link>
            </div>
            {pep.shortcuts?.length > 0 && (
              <div className="find-chips" role="list" aria-label="Popular peptides">
                {pep.shortcuts.map((s) => (
                  <Link role="listitem" key={s.slug} to={`/peptides/${s.slug}`} className="find-chip">
                    <b>{s.name}</b>
                    <small>{`${s.vendorCount} ${s.vendorCount === 1 ? 'vendor' : 'vendors'}${s.bestPerMg != null ? ` · from ${s.bestPerMg.toFixed(2)}/mg` : ''}`}</small>
                  </Link>
                ))}
              </div>
            )}
            {pep.goals?.length > 0 && (
              <div className="find-goals" aria-label="Research goals">
                <span className="find-goals-label"><Ico name="star" size={14} /> By goal</span>
                {pep.goals.map((g) => (
                  <Link key={g.benefit} to={`/peptides?benefit=${encodeURIComponent(g.benefit)}`} className="find-goal">{g.benefit} <span>{g.count}</span></Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Price per mg after code — the real cost, not just the % off */}
      {pep?.priceRows?.length > 0 && (
        <section className="section home-ppm" aria-labelledby="ppm-title">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2 id="ppm-title" className="display h-lg">Price per mg <em>after code</em></h2>
                <p>The biggest discount isn&apos;t always the cheapest order. Here is the lowest in-stock price per milligram for the most-compared compounds, with each vendor&apos;s code applied.</p>
              </div>
              <Link to="/peptides?sort=permg" className="arrow-link">Compare all prices <span>→</span></Link>
            </div>
            <div className="ppm-table" role="table" aria-label="Lowest price per mg after discount code">
              <div className="ppm-head" role="row">
                <span role="columnheader">Peptide</span><span role="columnheader">Cheapest vendor</span><span role="columnheader">Size</span>
                <span role="columnheader">Price</span><span role="columnheader">Per mg</span><span role="columnheader"><span className="sr-only">Compare</span></span>
              </div>
              {pep.priceRows.map((r) => (
                <div className="ppm-row" role="row" key={r.slug}>
                  <span className="ppm-pep" role="cell"><Link to={`/peptides/${r.slug}`}>{r.peptide}</Link><small>{`${r.vendorCount} ${r.vendorCount === 1 ? 'vendor' : 'vendors'} compared`}</small></span>
                  <span className="ppm-vendor" role="cell"><Link to={vendorPath(r.vendorSlug)}>{r.vendor}</Link>{r.code && <small className="ppm-code">code {r.code}</small>}</span>
                  <span className="ppm-size" role="cell">{r.size}</span>
                  <span className="ppm-price num" role="cell">
                    {r.codePrice != null && r.codePrice < r.price ? <><s>${r.price.toFixed(2)}</s> <b>${r.codePrice.toFixed(2)}</b></> : <b>${r.price.toFixed(2)}</b>}
                  </span>
                  <span className="ppm-mg num" role="cell"><b>${r.perMg.toFixed(2)}</b><small>/mg</small></span>
                  <span className="ppm-go" role="cell"><Link to={`/peptides/${r.slug}`} className="btn btn-ghost btn-sm">Compare</Link></span>
                </div>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: 12 }}>Prices from vendor websites, checked by hand; confirm the final price at checkout. For research use only.</p>
          </div>
        </section>
      )}

      {/* Explainer */}
      {h.explainer && (
        <section className="section">
          <div className="wrap two-col">
            <h2 className="display h-md" dangerouslySetInnerHTML={mdInline(h.explainerTitle)} />
            <div className="prose" dangerouslySetInnerHTML={md(h.explainer)} />
            {pep?.sizeCompare && <SizeCompare d={pep.sizeCompare} />}
          </div>
        </section>
      )}

      {!h.explainerTitle && pep?.sizeCompare && (
        <section className="section"><div className="wrap"><SizeCompare d={pep.sizeCompare} /></div></section>
      )}

      {/* Browser extension — shows only when a store link is set in Admin → Settings */}
      {settings.general.extensionUrl && (
        <section className="section section-tight">
          <div className="wrap">
            <div className="ext-banner">
              <span className="ext-ico" aria-hidden="true"><Ico name="tag" size={20} /></span>
              <div className="ext-copy">
                <b>Peptide Coupon Code Finder</b>
                <span>Free browser extension that shows the working code when you shop. Works on Chrome, Edge, Brave and Opera.</span>
              </div>
              <a href={settings.general.extensionUrl} className="btn btn-primary ext-cta" target="_blank" rel="noopener">Add to Chrome — it&apos;s free</a>
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {faqs.length > 0 && (
        <section className="section">
          <div className="wrap two-col">
            <h2 className="display h-md">{h.faqTitle}</h2>
            <Faq items={faqs} />
          </div>
        </section>
      )}
      <Helmet><html lang="en" /></Helmet>
    </>
  );
}

/** Two vials of the same compound: the smaller one costs less in total, the bigger one less per mg */
function SizeCompare({ d }) {
  const money = (n) => `$${n.toFixed(2)}`;
  const Vial = ({ v, win, tag }) => (
    <div className={`sc-vial ${win}`}>
      <span className="sc-tag">{tag}</span>
      <b className="sc-size">{v.size}</b>
      <span className="sc-price num">
        {v.codePrice != null && v.codePrice < v.price && <s>{money(v.price)}</s>} {money(v.codePrice ?? v.price)}
        <small>{d.code ? ' after code' : ''}</small>
      </span>
      <span className="sc-permg num"><b>{money(v.perMg)}</b>/mg</span>
    </div>
  );
  return (
    <figure className="size-compare" aria-labelledby="sc-title">
      <figcaption>
        <h3 id="sc-title">{d.peptide}: {d.small.size} vs {d.big.size}</h3>
        <p>Same vendor ({d.vendor}{d.code ? <>, code <code>{d.code}</code></> : ''}). The smaller vial is cheaper to buy, but the bigger one costs <strong>{d.savePct}% less per mg</strong>. That is why we compare price per mg, not just the discount %.</p>
      </figcaption>
      <div className="sc-pair">
        <Vial v={d.small} win="is-total" tag="Lower total" />
        <span className="sc-vs" aria-hidden="true">vs</span>
        <Vial v={d.big} win="is-permg" tag="Lower per mg" />
      </div>
      <Link to={`/peptides/${d.slug}`} className="arrow-link">Compare every {d.peptide} vial <span>→</span></Link>
    </figure>
  );
}
