import { siteOrigin } from '../../lib/ssr.js';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { fillTokens, md, mdInline, brandPath, fmtDate, APPLIES } from '../../lib/util.js';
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
  const withCodes = brands.filter((b) => b.primary);
  const spotlight = [...withCodes].sort((a, b) => b.bestRank - a.bestRank)[0];
  // Best codes right now: every vendor's biggest-saving code, largest first, trending breaks ties
  const featured = brands
    .filter((b) => b.bestCode && b._id !== spotlight?._id)
    .sort((a, b) => b.bestCode.rank - a.bestCode.rank || (b.trendScore || 0) - (a.trendScore || 0))
    .slice(0, 6)
    .map((b) => ({ ...b, primary: b.bestCode }));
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
        title={fillTokens(settings.seo.homeTitle, ctx)}
        description={vs
          ? `Peptide coupon codes up to ${vs.top}% off, checked by hand — bigger savings than the ${vs.competitor.percent}% Simple Peptide coupon code. Compare ${withCodes.length} vendors, COAs and prices.`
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
                  <strong className="hero-vs-top">{vs.top}% off</strong> — every code tested against the vendor's checkout and re-checked regularly.{' '}
                  <a href="#simple-peptide-coupon-code" className="hero-vs-link">See the comparison <Ico name="arrowRight" size={13} /></a>
                </p>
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

      {/* Top deals */}
      {featured.length > 0 && (
        <section className="section" id="deals">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2 className="display h-lg"><Link to="/best-coupon-codes" className="h-link" dangerouslySetInnerHTML={mdInline(fillTokens(h.topDealsTitle))} /></h2>
                {h.topDealsSubtitle && <p>{h.topDealsSubtitle}</p>}
              </div>
              <Link to="/best-coupon-codes" className="arrow-link">See all best codes <span>→</span></Link>
            </div>
            <div className="deal-grid">
              {featured.map((b) => (
                <article className="deal" key={b._id}>
                  <div className="deal-head">
                    <BrandLogo brand={b} size={40} />
                    <div>
                      <Link to={brandPath(b.slug)} className="deal-name">{b.name}</Link>
                      <div className="deal-sub">{APPLIES[b.primary.appliesTo]}</div>
                    </div>
                  </div>
                  <div className={`deal-off num ${b.primary.discountType === 'text' ? 'is-text' : ''}`}>{b.primary.label}{b.primary.discountType !== 'text' && <span>off</span>}</div>
                  <CodeTicket coupon={b.primary} />
                  <div className="deal-foot">
                    <span className="small muted">Verified code</span>
                    <VisitLink slug={b.slug} couponId={b.primary._id} className="btn-link">Visit site</VisitLink>
                  </div>
                </article>
              ))}
            </div>
            <div className="deals-more"><Link to="/best-coupon-codes" className="btn btn-primary">See all best coupon codes →</Link></div>
          </div>
        </section>
      )}

      {/* Simple Peptide coupon code comparison */}
      {vs && (
        <section className="section" id="simple-peptide-coupon-code">
          <div className="wrap">
            <div className="vs-card">
              <div className="vs-copy">
                <span className="lys-kicker">Compare before you buy</span>
                <h2 className="display h-lg">Simple Peptide coupon code <em>vs. our codes</em></h2>
                <p>
                  Looking for a <strong>Simple Peptide coupon code</strong>? Simple Peptide's public code is{' '}
                  <span className="vs-code">{vs.competitor.code}</span> — <strong>{vs.competitor.percent}% off</strong>, {vs.competitor.terms}.
                </p>
                <p>
                  The vendors on our list go further: <strong>codes from {vs.vendors} vendors beat it</strong>, with up to <strong>{vs.top}% off</strong> at {vs.ours[0].brand.name}.
                  Every code is checked by hand, with COAs, shipping and payment options side by side.
                </p>
                <div className="vs-cta">
                  <Link to="/best-coupon-codes" className="btn btn-primary">See codes that beat {vs.competitor.percent}% →</Link>
                  <Link to="/peptides?sort=permg" className="btn btn-ghost">Compare price per mg</Link>
                </div>
              </div>

              <div className="vs-chart" role="img" aria-label={`Discount comparison: our codes up to ${vs.top}% off versus Simple Peptide ${vs.competitor.percent}% off`}>
                {vs.ours.slice(0, 5).map(({ brand, value, code }) => (
                  <div className="vs-row" key={brand._id}>
                    <span className="vs-name"><BrandLogo brand={brand} size={24} /> {brand.name}</span>
                    <span className="vs-bar"><i style={{ width: `${(value / vs.top) * 100}%` }} /></span>
                    <span className="vs-val num">{value}%</span>
                    <span className="vs-codetag">{code.code}</span>
                  </div>
                ))}
                <div className="vs-row vs-row-them">
                  <span className="vs-name"><span className="vs-dot" aria-hidden="true" /> Simple Peptide</span>
                  <span className="vs-bar"><i style={{ width: `${(vs.competitor.percent / vs.top) * 100}%` }} /></span>
                  <span className="vs-val num">{vs.competitor.percent}%</span>
                  <span className="vs-codetag">{vs.competitor.code}</span>
                </div>
              </div>
            </div>
            <p className="vs-note">
              Simple Peptide is not affiliated with Peptide Codes. Its code and terms are as published on{' '}
              <a href={vs.competitor.source} target="_blank" rel="nofollow noopener">{vs.competitor.site}</a> and can change.
              The biggest percentage isn't always the cheapest order — compare the final price per mg and shipping too.
            </p>
          </div>
        </section>
      )}

      {/* All codes table */}
      <section className="section" id="codes">
        <div className="wrap">
          <div className="section-head">
            <h2 className="display h-lg" dangerouslySetInnerHTML={mdInline(fillTokens(h.tableTitle))} />
          </div>
          <CouponTable brands={brands} />
        </div>
      </section>

      {/* Explainer */}
      {h.explainer && (
        <section className="section">
          <div className="wrap two-col">
            <h2 className="display h-md" dangerouslySetInnerHTML={mdInline(h.explainerTitle)} />
            <div className="prose" dangerouslySetInnerHTML={md(h.explainer)} />
          </div>
        </section>
      )}

      {/* How to + method */}
      {(h.howToSteps?.length > 0 || h.methodSteps?.length > 0) && (
        <section className="section">
          <div className="wrap">
            {h.howToSteps?.length > 0 && (
              <>
                <h2 className="display h-md" style={{ marginBottom: 28 }}>{h.howToTitle}</h2>
                <div className="steps" style={{ '--cols': h.howToSteps.length }}>
                  {h.howToSteps.map((st, i) => (
                    <div className="step" key={i}><h3>{st.title}</h3><p>{st.body}</p></div>
                  ))}
                </div>
              </>
            )}
            {h.methodSteps?.length > 0 && (
              <div style={{ marginTop: 72 }}>
                <h2 className="display h-md" style={{ marginBottom: 28 }}>{h.methodTitle}</h2>
                <div className="steps" style={{ '--cols': h.methodSteps.length }}>
                  {h.methodSteps.map((st, i) => (
                    <div className="step" key={i}><h3>{st.title}</h3><p>{st.body}</p></div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Checklist */}
      {h.checklist?.length > 0 && (
        <section className="section">
          <div className="wrap two-col">
            <div>
              <h2 className="display h-md">{h.checklistTitle}</h2>
              <p className="muted" style={{ marginTop: 14 }}>
                A discount is only worth it from a vendor you trust. <Link to="/guides" className="arrow-link">Read the guides <span>→</span></Link>
              </p>
            </div>
            <div className="checklist">
              {h.checklist.map((c, i) => (
                <div key={i}><h4>{c.title}</h4><p>{c.body}</p></div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Guides */}
      {data.posts?.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <h2 className="display h-lg">Guides</h2>
              <Link to="/guides" className="arrow-link">All guides <span>→</span></Link>
            </div>
            <div className="guide-grid">
              {data.posts.map((p) => (
                <Link to={`/guides/${p.slug}`} className="guide-card" key={p._id}>
                  <span className="eyebrow">{p.readingMinutes} min read</span>
                  <h3>{p.title}</h3>
                  <p>{p.excerpt}</p>
                </Link>
              ))}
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
