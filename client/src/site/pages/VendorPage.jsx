import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { siteOrigin } from '../../lib/ssr.js';
import { useFetch } from '../../lib/useFetch.js';
import { md, fmtDate, brandPath, vendorPath, fillTokens, APPLIES, goListingPath } from '../../lib/util.js';
import { BrandLogo, CodeTicket, VisitLink, Crumbs, Faq, Seo, Loading } from '../components/Bits.jsx';
import { Ico, Flag } from '../components/Icons.jsx';
import { GradeBadge, PayIcons } from '../components/CouponTable.jsx';
import { peptidePath, money } from '../components/PeptideBits.jsx';
import NotFound from './NotFound.jsx';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const domainOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
};

/**
 * Vendor review & prices page (/vendors/:slug).
 * Targets "brand review", "is brand legit", "brand prices", "brand COA", "brand shipping".
 * Its sister page, /coupons/:slug-discount-code, targets the coupon / discount-code searches.
 */
export default function VendorPage({ slug }) {
  const { data, loading, error } = useFetch(`/api/brands/${slug}`);
  const [q, setQ] = useState('');

  const rows = data?.prices?.rows || [];
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? rows.filter((r) => r.peptide.name.toLowerCase().includes(t)) : rows;
  }, [rows, q]);

  if (error?.status === 404) return <NotFound />;
  if (loading || !data) return <Loading rows={4} />;

  const { brand, summary, prices, related } = data;
  const primary = summary.primary;
  const now = new Date();
  const when = `${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  const domain = domainOf(brand.website);
  // Catalog size as the vendor states it (same figure as the vendor list); "tracked" = prices we list here
  const products = brand.productCount || prices.productCount || 0;
  const tracked = prices.productCount || 0;
  const range = prices.minPrice != null ? (prices.minPrice === prices.maxPrice ? money(prices.minPrice) : `${money(prices.minPrice)} – ${money(prices.maxPrice)}`) : '';
  const shipsTo = (brand.shipsTo || []).join(', ');
  const headline = summary.headline || summary.best;
  const couponUrl = brandPath(brand.slug);

  const tokens = { brand: brand.name, discount: headline || 'Deal', count: products };
  const title = brand.reviewSeo?.title ? fillTokens(brand.reviewSeo.title, tokens) : (`${brand.name} Review & Prices – COAs, Shipping & Codes`.length <= 60 ? `${brand.name} Review & Prices – COAs, Shipping & Codes` : `${brand.name} Review & Prices – COAs & Codes`);
  const description = brand.reviewSeo?.description
    ? fillTokens(brand.reviewSeo.description, tokens)
    : `${brand.name} review: ${products ? `${products} products${range ? ` from ${money(prices.minPrice)}` : ''}, ` : ''}price per mg, COAs, shipping${brand.deliveryTime ? ` (${brand.deliveryTime})` : ''} and payment options${/\d/.test(headline || '') ? `, plus our ${headline} off code` : primary?.code ? `, plus discount code ${primary.code}` : ''}.`;

  // Auto FAQ from facts we hold; admin-written questions come first
  const autoFaqs = [
    brand.shipsFrom && { q: `Where does ${brand.name} ship from?`, a: `${brand.name} ships from ${brand.shipsFrom}${shipsTo ? ` to ${shipsTo}` : ''}.${brand.deliveryTime ? ` Typical shipping: ${brand.deliveryTime}.` : ''}` },
    brand.paymentMethods?.length && { q: `What payment methods does ${brand.name} accept?`, a: `${brand.name} accepts ${brand.paymentMethods.join(', ')}.` },
    products > 0 && { q: `How much do ${brand.name} peptides cost?`, a: `${brand.productCount ? `${brand.name} lists about ${brand.productCount} products. ` : ''}We track prices for ${tracked || 'none'} of them${range ? `, from ${range} with our code applied` : ''}. See the full price list above.` },
    primary?.code && { q: `Does ${brand.name} have a discount code?`, a: `Yes. ${primary.discountType === 'text' ? `Use code **${primary.code}** at checkout${primary.appliesTo === 'sitewide' ? ' (sitewide)' : ''}.` : `Code **${primary.code}** takes ${primary.label} off${primary.appliesTo === 'sitewide' ? ' sitewide' : ''}.`} See the [${brand.name} discount code page](${couponUrl}) for details.` },
  ].filter(Boolean);
  const faqs = [...(brand.reviewFaqs || []), ...autoFaqs.filter((f) => !(brand.reviewFaqs || []).some((x) => x.q === f.q))];

  const ld = {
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
        image={brand.reviewSeo?.ogImage || brand.logo}
        noindex={brand.reviewSeo?.noindex}
        canonical={brand.reviewSeo?.canonical || undefined}
      >
        {brand.reviewSeo?.keywords && <meta name="keywords" content={brand.reviewSeo.keywords} />}
        <script type="application/ld+json">{JSON.stringify(ld)}</script>
      </Seo>

      <div className="wrap">
        <Crumbs items={[{ label: 'Vendors', to: '/vendors' }, { label: brand.name }]} />

        <div className="vp-layout">
          <div className="vp-main">
            <header className="vp-head">
              <BrandLogo brand={brand} size={112} />
              <div className="vp-head-body">
                <div className="vp-badges">
                  {brand.rating > 0 && <span className="vp-pill">★ {brand.rating.toFixed(1)} · {brand.reviewCount} reviews</span>}
                  {brand.grade && <span className="vp-pill vp-pill-grade"><GradeBadge grade={brand.grade} score={brand.score} /></span>}
                  {brand.country && <span className="vp-pill"><Flag country={brand.country} size={16} /> {brand.country}</span>}
                </div>
                <h1 className="display h-xl vp-h1">{brand.name} Review &amp; Prices</h1>
              </div>
            </header>

            <p className="vp-intro">
              {brand.name} is a{brand.country ? ` ${brand.country === 'United States' ? 'U.S.' : brand.country}-based` : ''} research peptide supplier
              {domain && <> operating at <a href={brand.website} target="_blank" rel="nofollow noopener">{domain}</a></>}.
              {brand.testingLab ? ` It publishes COAs with testing by ${brand.testingLab}.` : ''}
              {' '}This page brings together its current <a href="#prices">prices</a>, sizes, price per mg, shipping, payment options
              {primary ? <> and our <Link to={couponUrl}>{brand.name} discount code</Link></> : ''} in one place.
            </p>

            <div className="vp-stats">
              <div className="vp-stat">
                <span className="vp-stat-ico"><Ico name="box" size={20} /></span>
                <div><small>Products</small><b>{products ? `${products} products` : 'Not tracked yet'}</b><span>{tracked ? `${tracked} priced here${range ? ` · ${range}` : ''}` : '—'}</span></div>
              </div>
              <div className="vp-stat">
                <span className="vp-stat-ico"><Ico name="flask" size={20} /></span>
                <div title="Total lab reports (COAs) the vendor publishes on its COA page, across all batches including older lots"><small>Lab reports (all batches)</small><b>{brand.coaCount ? `${brand.coaCount} COAs` : (brand.testingLab || brand.links?.coa ? 'COAs published' : '—')}</b><span title={brand.testingLab}>{brand.testingLab || (brand.links?.coa ? 'COA library available' : '—')}</span></div>
              </div>
              <div className="vp-stat">
                <span className="vp-stat-ico"><Ico name="truck" size={20} /></span>
                <div><small>Ships from</small><b>{brand.shipsFrom || '—'}</b><span title={brand.deliveryTime}>{brand.deliveryTime || '—'}</span></div>
              </div>
            </div>

            {(brand.review || brand.about) && (
              <section className="block">
                <h2 className="block-title">Our {brand.name} review</h2>
                <div className="prose" dangerouslySetInnerHTML={md(brand.review || brand.about)} />
              </section>
            )}

            {(brand.pros?.length > 0 || brand.cons?.length > 0) && (
              <section className="block vp-proscons">
                {brand.pros?.length > 0 && (
                  <div className="vp-pc vp-pros"><h3>What we like</h3><ul>{brand.pros.map((p) => <li key={p}>{p}</li>)}</ul></div>
                )}
                {brand.cons?.length > 0 && (
                  <div className="vp-pc vp-cons"><h3>Watch out for</h3><ul>{brand.cons.map((p) => <li key={p}>{p}</li>)}</ul></div>
                )}
              </section>
            )}

            <section className="block" id="prices">
              <div className="vp-sec-head">
                <h2 className="block-title" style={{ margin: 0 }}>{brand.name} prices</h2>
                {rows.length > 6 && (
                  <label className="fsearch vp-search">
                    <Ico name="flask" size={15} />
                    <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a peptide…" aria-label={`Search ${brand.name} products`} />
                  </label>
                )}
              </div>
              {rows.length ? (
                <>
                  <div className="otable vp-prices">
                    <div className="ot-head"><span>Peptide</span><span>Size</span><span>Price</span><span>Per mg</span><span /></div>
                    {shown.map((r) => (
                      <div className={`ot-row ${!r.inStock ? 'is-out' : ''}`} key={r._id}>
                        <div className="ot-vendor"><Link to={peptidePath(r.peptide.slug)} className="ot-name">{r.peptide.name}</Link>{!r.inStock && <span className="ot-out">Out of stock</span>}</div>
                        <div className="ot-size"><span className="spill">{r.size || '—'}</span></div>
                        <div className="ot-price">
                          {r.codePrice != null ? <><b className="num">{money(r.codePrice)}</b><s className="num">{money(r.price)}</s></> : r.price ? <b className="num">{money(r.price)}</b> : <span className="vl-none">—</span>}
                        </div>
                        <div className="ot-mg num">{r.perMg != null ? money(r.perMg) : '—'}</div>
                        <div className="ot-go">
                          <a className="btn btn-primary ot-buy" href={goListingPath(brand.slug, r._id)} target="_blank" rel="nofollow sponsored noopener">Buy <Ico name="arrowRight" size={14} /></a>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="small muted" style={{ marginTop: 10 }}>
                    {primary?.code && primary.discountType === 'percent' ? `Prices include code ${primary.code} (${primary.label} off). ` : ''}Checked by hand; the vendor’s checkout shows the final price.
                  </p>
                </>
              ) : (
                <p className="muted">We haven’t added {brand.name} prices yet.</p>
              )}
            </section>

            <section className="block">
              <h2 className="block-title">{brand.name} shipping &amp; payment</h2>
              <div className="kv">
                <div><div className="k">Ships from</div><div className="v">{brand.shipsFrom || '—'}</div></div>
                <div><div className="k">Ships to</div><div className="v">{shipsTo || '—'}</div></div>
                <div><div className="k">Shipping time</div><div className="v">{brand.deliveryTime || '—'}</div></div>
                {brand.location && <div><div className="k">Based in</div><div className="v">{brand.location}</div></div>}
              </div>
              <div className="vp-pay">
                <span className="k">Payment methods</span>
                <PayIcons methods={brand.paymentMethods || []} max={12} />
              </div>
              {(brand.links?.coa || brand.links?.shipping || brand.links?.returns) && (
                <div className="fact-links">
                  {brand.links.coa && <a className="badge" href={brand.links.coa} target="_blank" rel="nofollow noopener">COA library ↗</a>}
                  {brand.links.shipping && <a className="badge" href={brand.links.shipping} target="_blank" rel="nofollow noopener">Shipping policy ↗</a>}
                  {brand.links.returns && <a className="badge" href={brand.links.returns} target="_blank" rel="nofollow noopener">Returns policy ↗</a>}
                </div>
              )}
            </section>

            {faqs.length > 0 && (
              <section className="block">
                <h2 className="block-title">{brand.name} FAQ</h2>
                <Faq items={faqs} />
              </section>
            )}

            {related?.length > 0 && (
              <section className="block">
                <h2 className="block-title">Other vendors to compare</h2>
                <div className="vp-others">
                  {related.map((b) => (
                    <Link to={vendorPath(b.slug)} className="mini-brand" key={b._id}>
                      <BrandLogo brand={b} size={32} />
                      <span className="n">{b.name} review</span>
                      <span className="o num">{b.headline || b.best}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Coupon card → sister coupon page */}
          <aside className="vp-aside">
            <div className="vp-code-card">
              {primary ? (
                <>
                  <div className="vp-code-top">
                    <span className="eyebrow">{primary.exclusive ? 'Exclusive code' : 'Current offer'}</span>
                    <Ico name="tag" size={26} />
                  </div>
                  <div className="vp-code-off">
                    <span className="num">{primary.label}</span>{primary.discountType !== 'text' && <small>off</small>}
                  </div>
                  <div className="small muted" style={{ marginBottom: 8 }}>{primary.code ? 'Your coupon code' : APPLIES[primary.appliesTo]}</div>
                  {primary.code ? <CodeTicket coupon={primary} large /> : <span className="no-code">No code needed</span>}
                  <VisitLink slug={brand.slug} couponId={primary._id} className="btn btn-primary vp-visit">Visit {brand.name}</VisitLink>
                  <div className="vp-code-foot">
                    <Link to={couponUrl}>All coupons <Ico name="arrowRight" size={13} /></Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="muted">No working {brand.name} code right now.</p>
                  <VisitLink slug={brand.slug} className="btn btn-primary vp-visit">Visit {brand.name}</VisitLink>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
      <div style={{ height: 96 }} />
    </>
  );
}
