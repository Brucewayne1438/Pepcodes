import { siteOrigin } from '../../lib/ssr.js';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { fillTokens, md, brandPath, vendorPath, goPath, fmtDate, freshness, APPLIES, copyText } from '../../lib/util.js';
import { api } from '../../lib/api.js';
import { BrandLogo, CodeTicket, VisitLink, Verified, Crumbs, Faq, Seo, Loading } from '../components/Bits.jsx';
import NotFound from './NotFound.jsx';

const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

export default function BrandPage({ slug }) {
  const { settings } = useSite();
  const { data, loading, error } = useFetch(`/api/brands/${slug}`);
  const [tab, setTab] = useState('all');
  const [reveal, setReveal] = useState(null);

  if (error?.status === 404) return <NotFound />;
  if (loading || !settings || !data) return <Loading rows={4} />;

  const { brand, summary, coupons, expired, compare, related, popular } = data;
  const primary = summary.primary;
  const headline = summary.headline || summary.best;
  const numeric = /\d/.test(headline || '');
  const ctx = { brand: brand.name, discount: headline || 'Deal', count: coupons.length, code: primary?.code || '' };
  // A code with no published percentage: name the code instead of writing "Promo code Off"
  const title = fillTokens(brand.seo?.title || (numeric ? settings.seo.brandTitleTemplate : primary?.code ? '{brand} Discount Code: {code}' : '{brand} Discount Codes & Deals') || '{brand} Discount Code', ctx);
  const description = fillTokens(brand.seo?.description || (numeric ? settings.seo.brandDescriptionTemplate : primary?.code ? 'Use {brand} code {code} at checkout. Checked by hand, with how to apply it and every current {brand} deal.' : 'Current {brand} deals, checked by hand, with terms and how to use them.'), ctx);
  const howTo = brand.howToUse?.length ? brand.howToUse : settings.brandDefaults.howToUse;
  const before = brand.beforeYouOrder?.length ? brand.beforeYouOrder : settings.brandDefaults.beforeYouOrder;
  const others = coupons.filter((c) => !primary || c._id !== primary._id);
  const shown = others.filter((c) => tab === 'all' || c.kind === tab);
  const copiesTotal = coupons.reduce((n, c) => n + (c.uses || 0), 0);

  const openOffer = async (c) => {
    window.open(goPath(brand.slug, c._id), '_blank', 'noopener');
    if (c.code) {
      await copyText(c.code);
      api.post(`/api/coupons/${c._id}/use`).catch(() => {});
    }
    setReveal(c);
  };

  const orgLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: brand.name,
    url: brand.website || undefined,
    logo: brand.logo ? new URL(brand.logo, siteOrigin() || 'http://localhost').href : undefined,
    ...(brand.rating && brand.reviewCount
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: brand.rating, reviewCount: brand.reviewCount, bestRating: 5 } }
      : {}),
  };

  return (
    <>
      <Seo
        title={title}
        description={description}
        image={brand.seo?.ogImage || brand.logo}
        noindex={brand.seo?.noindex}
        canonical={brand.seo?.canonical || undefined}
      >
        {brand.seo?.keywords && <meta name="keywords" content={brand.seo.keywords} />}
        <script type="application/ld+json">{JSON.stringify(orgLd)}</script>
      </Seo>

      <section className="brand-hero">
        <div className="wrap">
          <Crumbs items={[{ label: 'Coupons', to: '/peptide-coupons' }, { label: brand.name }]} />

          <div className="brand-id">
            <BrandLogo brand={brand} size={64} />
            <div>
              <div className="brand-id-name">{brand.name}</div>
              <div className="brand-id-meta">
                {primary && <Verified date={primary.verifiedAt} />}
                {brand.rating > 0 && <span>★ {brand.rating.toFixed(1)} · {brand.reviewCount} reviews</span>}
                {brand.tagline && <span>{brand.tagline}</span>}
              </div>
            </div>
          </div>

          <h1 className="display h-lg brand-h1">
            {brand.name} Discount Code{headline ? <>: <em>{numeric ? `${headline} off` : primary?.code || headline}</em></> : ''}
          </h1>
          <p className="brand-answer">
            {primary ? (
              primary.code ? (
                <>The current {brand.name} code is <strong>{primary.code}</strong>
                  {primary.discountType === 'text'
                    ? <>{primary.exclusive ? ', our exclusive code' : ''} — enter it at checkout to apply your discount.</>
                    : <>, which takes {primary.label} off {primary.appliesTo === 'sitewide' ? 'your whole order' : APPLIES[primary.appliesTo].toLowerCase()}.</>}
</>
              ) : (
                <>{brand.name} is running {primary.title.toLowerCase()} — no code needed.</>
              )
            ) : (
              <>There’s no working {brand.name} code right now. We re-check regularly — the latest will appear here.</>
            )}
          </p>

          <div className="stat-strip">
            <div><div className="v num">{coupons.length}</div><div className="k">Offers available</div></div>
            <div><div className="v num">{summary.best || '—'}</div><div className="k">Best discount</div></div>
            <div><div className="v num">{summary.codeCount}</div><div className="k">Coupon codes</div></div>
            <div><div className="v num">{copiesTotal.toLocaleString()}</div><div className="k">Codes copied</div></div>
          </div>
        </div>
      </section>

      <div className="wrap brand-layout">
        <div>
          {/* Headline coupon */}
          {primary && (
            <section className="hero-coupon" id="hero-coupon" aria-label="Current code">
              <div className="hero-coupon-off">
                <span className="unit">{APPLIES[primary.appliesTo]}</span>
                <div>
                  <div className={`big num ${primary.discountType === 'text' ? 'is-text' : ''}`}>{primary.label}</div>
                  {primary.discountType !== 'text' && <span className="unit">off</span>}
                </div>
              </div>
              <div className="hero-coupon-body">
                <h2>{primary.title}</h2>
                {primary.code ? <CodeTicket coupon={primary} large /> : <span className="no-code">Applied automatically at checkout</span>}
                <div className="hero-coupon-actions">
                  <VisitLink slug={brand.slug} couponId={primary._id} className="btn btn-primary">Visit {brand.name}</VisitLink>
                  {primary.expiresAt && <span className="small muted">Expires {fmtDate(primary.expiresAt)}</span>}
                </div>
              </div>
            </section>
          )}

          {/* Offer details */}
          {primary && (
            <section className="block">
              <div className="kv">
                <div><div className="k">Code</div><div className="v mono">{primary.code || 'Not needed'}</div></div>
                <div><div className="k">You save</div><div className="v">{primary.label}</div></div>
                <div><div className="k">Covers</div><div className="v">{APPLIES[primary.appliesTo]}</div></div>
                <div><div className="k">Open to</div><div className="v">{primary.openTo || 'Not confirmed'}</div></div>
                <div><div className="k">Combinable</div><div className="v">{primary.combinable || 'Not confirmed'}</div></div>
                <div><div className="k">Minimum order</div><div className="v">{primary.minOrder || 'Not published'}</div></div>
                <div><div className="k">Expiry</div><div className="v">{primary.expiresAt ? fmtDate(primary.expiresAt) : 'None published'}</div></div>
                <div><div className="k">Delivery</div><div className="v">{brand.deliveryTime || '—'}</div></div>
                <div><div className="k">Ships from</div><div className="v">{brand.shipsFrom || brand.country || '—'}</div></div>
              </div>
              {(brand.offerNote || primary.description || primary.terms) && (
                <div className="prose" style={{ marginTop: 20 }}>
                  <div dangerouslySetInnerHTML={md(brand.offerNote || primary.description)} />
                  {primary.terms && <p className="small muted">{primary.terms}</p>}
                </div>
              )}
            </section>
          )}

          {/* More offers */}
          {others.length > 0 && (
            <section className="block">
              <h2 className="block-title">More {brand.name} offers</h2>
              <div className="tabs" role="tablist">
                {[
                  ['all', 'All', others.length],
                  ['code', 'Codes', others.filter((c) => c.kind === 'code').length],
                  ['deal', 'Deals', others.filter((c) => c.kind === 'deal').length],
                ].map(([k, label, n]) => (
                  <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
                    {label}<span>{n}</span>
                  </button>
                ))}
              </div>
              {shown.map((c) => (
                <Offer key={c._id} c={c} onOpen={() => openOffer(c)} />
              ))}
              {!shown.length && <p className="muted" style={{ padding: '24px 0' }}>Nothing in this tab right now.</p>}
            </section>
          )}

          {/* About */}
          {(brand.about || brand.location) && (
            <section className="block">
              <h2 className="block-title">About {brand.name}</h2>
              <div className="prose" dangerouslySetInnerHTML={md(brand.about)} />
              <p style={{ marginTop: 14 }}><Link to={vendorPath(brand.slug)} className="btn-link">Read our full {brand.name} review &amp; price list →</Link></p>
              <div className="kv" style={{ marginTop: 20 }}>
                {brand.location && <div><div className="k">Based in</div><div className="v">{brand.location}</div></div>}
                {brand.shipsFrom && <div><div className="k">Ships from</div><div className="v">{brand.shipsFrom}</div></div>}
                {brand.coaCount > 0 && <div><div className="k">COAs listed</div><div className="v num">{brand.coaCount}</div></div>}
                {brand.testingLab && <div><div className="k">Testing</div><div className="v">{brand.testingLab}</div></div>}
                {brand.paymentMethods?.length > 0 && <div><div className="k">Payment</div><div className="v">{brand.paymentMethods.join(', ')}</div></div>}
                {brand.deliveryTime && <div><div className="k">Typical delivery</div><div className="v">{brand.deliveryTime}</div></div>}
              </div>
              {(brand.links?.coa || brand.links?.shipping || brand.links?.returns) && (
                <div className="fact-links">
                  {brand.links.coa && <a className="badge" href={brand.links.coa} target="_blank" rel="nofollow noopener">COA library ↗</a>}
                  {brand.links.shipping && <a className="badge" href={brand.links.shipping} target="_blank" rel="nofollow noopener">Shipping policy ↗</a>}
                  {brand.links.returns && <a className="badge" href={brand.links.returns} target="_blank" rel="nofollow noopener">Returns policy ↗</a>}
                </div>
              )}
            </section>
          )}

          {/* How to use */}
          {howTo?.length > 0 && (
            <section className="block">
              <h2 className="block-title">How to use a {brand.name} code</h2>
              <ol className="ol-steps">{howTo.map((s, i) => <li key={i}>{s}</li>)}</ol>
            </section>
          )}

          {/* Compare */}
          {compare.rank > 0 && (
            <section className="block">
              <h2 className="block-title">How it compares</h2>
              <div className="compare-grid">
                <div className="compare-tile">
                  <div className="v num">{ordinal(compare.rank)}</div>
                  <div className="k">Discount rank</div>
                  <div className="c">of {compare.total} vendors</div>
                </div>
                <div className="compare-tile">
                  <div className="v num">{summary.best}</div>
                  <div className="k">Best discount</div>
                  <div className="c">Median across vendors: {compare.median}%</div>
                </div>
                <div className="compare-tile">
                  <div className="v num">{brand.coaCount || '—'}</div>
                  <div className="k">COAs listed</div>
                  <div className="c">Median: {compare.coaMedian}</div>
                </div>
                <div className="compare-tile">
                  <div className="v">{brand.deliveryTime || '—'}</div>
                  <div className="k">Delivery</div>
                  <div className="c">{brand.shipsFrom ? `Ships from ${brand.shipsFrom}` : ''}</div>
                </div>
              </div>
            </section>
          )}

          {/* Before you order */}
          {before?.length > 0 && (
            <section className="block">
              <h2 className="block-title">Before you order</h2>
              <ul className="ticks">{before.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </section>
          )}

          {/* Expired */}
          {expired.length > 0 && (
            <section className="block">
              <h2 className="block-title">Recently expired</h2>
              {expired.map((c) => <Offer key={c._id} c={c} expired />)}
            </section>
          )}

          {/* FAQ */}
          {brand.faqs?.length > 0 && (
            <section className="block">
              <h2 className="block-title">{brand.name} FAQ</h2>
              <Faq items={brand.faqs} />
            </section>
          )}

          {/* Related */}
          {related.length > 0 && (
            <section className="block">
              <h2 className="block-title">Vendors with a similar discount</h2>
              <div className="deal-grid">
                {related.map((b) => (
                  <Link to={brandPath(b.slug)} className="deal" key={b._id}>
                    <div className="deal-head">
                      <BrandLogo brand={b} size={36} />
                      <div>
                        <div className="deal-name">{b.name}</div>
                        <div className="deal-sub">{APPLIES[b.primary.appliesTo]}</div>
                      </div>
                    </div>
                    <div className={`deal-off num ${/\d/.test(b.headline || b.best) ? '' : 'is-text'}`}>{b.headline || b.best}{/\d/.test(b.headline || b.best) && <span>off</span>}</div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="aside">
          <div className="panel">
            <h3 className="panel-title">{brand.name} at a glance</h3>
            <dl className="panel-rows" style={{ margin: 0 }}>
              <div><dt>Total offers</dt><dd className="num">{coupons.length}</dd></div>
              <div><dt>Coupon codes</dt><dd className="num">{summary.codeCount}</dd></div>
              <div><dt>Deals</dt><dd className="num">{summary.dealCount}</dd></div>
              <div><dt>Best discount</dt><dd>{summary.best || '—'}</dd></div>
            </dl>
            <VisitLink slug={brand.slug} className="btn btn-primary" >Visit website</VisitLink>
            <Link to={vendorPath(brand.slug)} className="btn btn-ghost" style={{ marginTop: 8 }}>{brand.name} review &amp; prices</Link>
          </div>
          {popular.length > 0 && (
            <div className="panel">
              <h3 className="panel-title">Popular vendors</h3>
              {popular.map((b) => (
                <Link to={brandPath(b.slug)} className="mini-brand" key={b._id}>
                  <BrandLogo brand={b} size={32} />
                  <span className="n">{b.name}</span>
                  <span className="o num">{b.headline || b.best}</span>
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>

      {primary && <StickyDeal brand={brand} coupon={primary} />}
      {reveal && <RevealModal coupon={reveal} brand={brand} onClose={() => setReveal(null)} />}
    </>
  );
}

function Offer({ c, onOpen, expired }) {
  return (
    <div className={`offer ${expired ? 'expired' : ''}`}>
      <div className={`offer-off num ${c.discountType === 'text' ? 'is-text' : ''}`}>
        {c.label}
        <small>{c.kind === 'code' ? 'Code' : 'Deal'}</small>
      </div>
      <div>
        <h3>{c.title}</h3>
        <div className="offer-meta">
          {c.exclusive && <span className="badge badge-featured">Exclusive</span>}
          {!expired && <Verified date={c.verifiedAt} />}
          <span>{APPLIES[c.appliesTo]}</span>
          {c.expiresAt && <span>{expired ? 'Expired' : 'Expires'} {fmtDate(c.expiresAt)}</span>}
          {c.uses > 0 && <span>{c.uses} uses</span>}
        </div>
        {c.description && <p className="offer-desc">{c.description}</p>}
      </div>
      {!expired && (
        <button className={`btn btn-sm ${c.kind === 'code' ? 'btn-primary' : 'btn-ghost'}`} onClick={onOpen}>
          {c.kind === 'code' ? 'Get code' : 'Get deal'}
        </button>
      )}
    </div>
  );
}

// Phone-only bar that slides up (in place of the dock) once the headline coupon
// has scrolled out of view, so the code and the deal link stay one tap away.
function StickyDeal({ brand, coupon }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = document.getElementById('hero-coupon');
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.body.classList.toggle('has-deal-bar', show);
    return () => document.body.classList.remove('has-deal-bar');
  }, [show]);

  return (
    <div className={`deal-bar ${show ? 'on' : ''}`} aria-hidden={!show}>
      <div className="deal-bar-off num">
        <strong className={coupon.discountType === 'text' ? 'is-text' : ''}>{coupon.label}</strong>
        <span>{brand.name}</span>
      </div>
      {coupon.code && <CodeTicket coupon={coupon} />}
      <VisitLink slug={brand.slug} couponId={coupon._id} className="btn btn-primary btn-sm">
        {coupon.code ? 'Shop' : 'Get deal'}
      </VisitLink>
    </div>
  );
}

function RevealModal({ coupon, brand, onClose }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={coupon.title} onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
        <BrandLogo brand={brand} size={56} />
        <h3>{coupon.title}</h3>
        {coupon.code ? (
          <>
            <p>Code copied. Paste it at checkout on {brand.name}’s site, which just opened in a new tab.</p>
            <CodeTicket coupon={coupon} large />
          </>
        ) : (
          <p>No code needed — the discount applies automatically on {brand.name}’s site, which just opened in a new tab.</p>
        )}
        <div style={{ marginTop: 22 }}>
          <VisitLink slug={brand.slug} couponId={coupon._id} className="btn-link">Didn’t open? Go to {brand.name}</VisitLink>
        </div>
      </div>
    </div>
  );
}
