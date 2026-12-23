import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { md, vendorPath, goListingPath } from '../../lib/util.js';
import { Crumbs, Seo, Loading, Faq, BrandLogo, CodeTicket } from '../components/Bits.jsx';
import { Ico } from '../components/Icons.jsx';
import NotFound from './NotFound.jsx';
import {
  VialArt, BenefitTags, IntakeChips, SizePills, VendorStack, PriceCell, CoaBadge, PeptideViewLink, peptidePath, money,
} from '../components/PeptideBits.jsx';

export default function PeptidePage({ slug }) {
  const { data, loading, error } = useFetch(`/api/peptides/${slug}`);
  const [size, setSize] = useState('all');

  const listings = data?.listings || [];
  const sizes = data?.summary?.sizes || [];
  const shown = useMemo(
    () => (size === 'all' ? listings : listings.filter((l) => (l.size || '').toLowerCase() === size.toLowerCase())),
    [listings, size]
  );

  if (error) return <NotFound />;
  if (loading || !data) return <Loading />;
  const { peptide: p, summary: s, related } = data;
  const cheapest = listings.find((l) => l.inStock && l.perMg != null);
  const vendorCount = new Set(listings.map((l) => l.brand?.slug || l.brand?._id)).size;

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.tagline || undefined,
    ...(s.fromPrice != null && {
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'USD',
        lowPrice: s.fromPrice,
        offerCount: listings.length,
      },
    }),
  };

  return (
    <>
      <Seo
        title={p.seo?.title || `${p.name} Price Comparison & Discount Codes`}
        description={p.seo?.description || `Compare ${p.name} prices from ${vendorCount} vendor${vendorCount === 1 ? '' : 's'}: sizes, price per mg${cheapest ? ` (from $${cheapest.perMg.toFixed(2)}/mg)` : ''}, COAs and working discount codes. ${p.tagline || ''}`.trim()}
        image={p.seo?.ogImage || p.image}
        noindex={p.seo?.noindex}
        canonical={p.seo?.canonical}
      >
        <script type="application/ld+json">{JSON.stringify(ld)}</script>
      </Seo>

      <div className="wrap">
        <Crumbs items={[{ label: 'All peptides', to: '/peptides' }, { label: p.name }]} />

        <section className="phero">
          <VialArt peptide={p} size={168} />
          <div className="phero-body">
            <div className="eyebrow">Peptide</div>
            <div className="phero-title">
              <h1 className="display h-xl">{p.name}</h1>
              <CoaBadge n={p.coaCount} />
            </div>
            {p.aka && <p className="phero-aka">Also known as {p.aka}</p>}
            {p.tagline && <p className="lede">{p.tagline}</p>}
            <BenefitTags tags={p.benefits} max={8} />
            <div className="phero-stats">
              <div><span>Vendors</span><b className="num">{s.vendorCount || '—'}</b></div>
              <div><span>Sizes</span><b className="num">{s.sizes.length || '—'}</b></div>
              <div><span>From</span><b className="num">{s.fromPrice != null ? money(s.fromPrice) : '—'}</b></div>
              <div><span>Best per mg</span><b className="num pos">{s.bestPerMg != null ? money(s.bestPerMg) : '—'}</b></div>
            </div>
          </div>
        </section>

        <section className="pbuy">
          <div className="section-head" style={{ marginBottom: 16 }}>
            <div>
              <h2 className="display h-md">Where to buy {p.name}</h2>
              <p className="muted" style={{ marginTop: 6 }}>
                {cheapest
                  ? <>Best value right now: <b>{cheapest.brand.name}</b>, {cheapest.size} at {money(cheapest.perMg)}/mg{cheapest.codePrice != null && ' with our code'}.</>
                  : 'Sorted by price per mg, with each vendor’s percentage code applied.'}
              </p>
            </div>
          </div>

          {sizes.length > 1 && (
            <div className="size-filter" role="group" aria-label="Filter by size">
              <button type="button" className={`schip ${size === 'all' ? 'on' : ''}`} onClick={() => setSize('all')}>All sizes</button>
              {sizes.map((x) => (
                <button type="button" key={x} className={`schip ${size === x ? 'on' : ''}`} onClick={() => setSize(x)}>{x}</button>
              ))}
            </div>
          )}

          {shown.length ? (
            <div className="otable">
              <div className="ot-head">
                <span>Vendor</span><span>Size</span><span>Price</span><span>Per mg</span><span>Code</span><span />
              </div>
              {shown.map((l, i) => (
                <div className={`ot-row ${!l.inStock ? 'is-out' : ''} ${i === 0 && l.inStock && size === 'all' ? 'is-best' : ''}`} key={l._id}>
                  <div className="ot-vendor">
                    <BrandLogo brand={l.brand} size={40} />
                    <div>
                      <Link to={vendorPath(l.brand.slug)} className="ot-name">{l.brand.name}</Link>
                      {i === 0 && l.inStock && size === 'all' && <span className="ot-best">Best value</span>}
                      {!l.inStock && <span className="ot-out">Out of stock</span>}
                    </div>
                  </div>
                  <div className="ot-size"><span className="spill">{l.size || '—'}</span></div>
                  <div className="ot-price">
                    {l.codePrice != null ? (
                      <><b className="num">{money(l.codePrice)}</b><s className="num">{money(l.price)}</s></>
                    ) : l.price ? <b className="num">{money(l.price)}</b> : <span className="vl-none">—</span>}
                  </div>
                  <div className="ot-mg num">{l.perMg != null ? `${money(l.perMg)}` : '—'}</div>
                  <div className="ot-code">
                    {l.brand.primary?.code
                      ? <CodeTicket coupon={l.brand.primary} />
                      : <span className="vl-none">No code</span>}
                  </div>
                  <div className="ot-go">
                    <a className="btn btn-primary ot-buy" href={goListingPath(l.brand.slug, l._id)} target="_blank" rel="nofollow sponsored noopener">
                      Buy <Ico name="arrowRight" size={14} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="table-empty">No vendor listings for {p.name} yet.</div>
          )}
          <p className="small muted" style={{ marginTop: 10 }}>
            Prices are checked by hand and can change. The final price is shown at the vendor’s checkout. For research use only.
          </p>
        </section>

        <section className="pinfo">
          <div className="pinfo-main">
            {p.about ? (
              <>
                <h2 className="display h-md" style={{ marginBottom: 14 }}>About {p.name}</h2>
                <div className="prose" dangerouslySetInnerHTML={md(p.about)} />
              </>
            ) : null}
            {/* Buying checklist: useful on every peptide page, and gives thin pages real substance */}
            <div style={{ marginTop: p.about ? 40 : 0 }}>
              <h2 className="display h-md" style={{ marginBottom: 14 }}>How to compare {p.name} prices</h2>
              <div className="prose">
                <p>
                  {vendorCount > 1 ? `${vendorCount} vendors on our list sell ${p.name}` : `${p.name} is listed by ${vendorCount || 'one'} vendor so far`}
                  {cheapest ? `, with the lowest in-stock price at $${cheapest.perMg.toFixed(2)} per mg after discount.` : '.'} Before you order, compare these four things:
                </p>
                <ul>
                  <li><strong>Price per mg, not price per vial.</strong> A larger vial often costs less per milligram — the table above converts every size for you.</li>
                  <li><strong>The coupon code.</strong> Prices above already include each vendor&apos;s best working code; check the code&apos;s terms (first order, minimum spend) on its coupon page.</li>
                  <li><strong>Lab testing.</strong> Prefer vendors that publish a certificate of analysis (COA) for each lot, from a named independent lab.</li>
                  <li><strong>Shipping and payment.</strong> Delivery time, free-shipping thresholds and accepted payment methods differ by vendor — see each vendor&apos;s review page.</li>
                </ul>
                <p>For research use only. Always confirm the final price and terms on the vendor&apos;s website.</p>
              </div>
            </div>
            {p.faqs?.length > 0 && (
              <div style={{ marginTop: 40 }}>
                <h2 className="display h-md" style={{ marginBottom: 14 }}>Frequently asked</h2>
                <Faq items={p.faqs} />
              </div>
            )}
          </div>
          <aside className="pinfo-side">
            <div className="card pfacts">
              <h3>At a glance</h3>
              <dl>
                <dt>Intake &amp; form</dt><dd><IntakeChips intake={p.intake} forms={p.forms} /></dd>
                <dt>Sizes</dt><dd><SizePills sizes={s.sizes} max={10} /></dd>
                <dt>Sold by</dt><dd><VendorStack vendors={s.vendors} max={6} /></dd>
                <dt>COAs listed</dt><dd>{p.coaCount || '—'}</dd>
              </dl>
            </div>
          </aside>
        </section>

        {related?.length > 0 && (
          <section className="section" style={{ paddingBottom: 0 }}>
            <h2 className="display h-md" style={{ marginBottom: 18 }}>Related peptides</h2>
            <div className="vgrid">
              {related.map((r) => (
                <article className="vcard pcard" key={r._id}>
                  <div className="pcard-head">
                    <VialArt peptide={r} size={56} />
                    <div className="pt-info">
                      <Link to={peptidePath(r.slug)} className="pt-name">{r.name}</Link>
                      <CoaBadge n={r.coaCount} />
                    </div>
                  </div>
                  <BenefitTags tags={r.benefits} max={3} />
                  <div className="pcard-foot"><PriceCell p={r} /><PeptideViewLink slug={r.slug} /></div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
      <div style={{ height: 96 }} />
    </>
  );
}
