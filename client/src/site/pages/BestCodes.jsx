import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { brandPath, APPLIES } from '../../lib/util.js';
import { BrandLogo, CodeTicket, VisitLink, Crumbs, Faq, Seo, Loading } from '../components/Bits.jsx';
import { PayIcons } from '../components/CouponTable.jsx';
import { Ico } from '../components/Icons.jsx';

const FILTERS = [
  ['all', 'All codes'],
  ['percent', '% off codes'],
  ['top', 'One per vendor'],
];

/** /best-coupon-codes — every working peptide coupon code on the site, biggest saving first. */
export default function BestCodes() {
  const { settings } = useSite();
  const { data, loading } = useFetch('/api/best-codes');
  const [filter, setFilter] = useState('all');

  const codes = data?.codes || [];
  const shown = useMemo(() => {
    if (filter === 'percent') return codes.filter((c) => c.discountType === 'percent' || c.discountType === 'amount');
    if (filter === 'top') { const seen = new Set(); return codes.filter((c) => (seen.has(c.brand.slug) ? false : seen.add(c.brand.slug))); }
    return codes;
  }, [codes, filter]);

  const top = codes[0];
  const vendors = new Set(codes.map((c) => c.brand.slug)).size;
  const pctCodes = codes.filter((c) => c.discountType === 'percent');
  const suffix = settings?.seo?.titleSuffix ? ` ${settings.seo.titleSuffix}` : '';

  const faqs = [
    top && { q: 'What is the best peptide coupon code right now?', a: `The biggest saving on our list is ${top.code} at ${top.brand.name}, worth ${top.label}${top.discountType === 'text' ? '' : ' off'} ${top.appliesTo === 'sitewide' ? 'sitewide' : `(${(APPLIES[top.appliesTo] || '').toLowerCase()})`}.` },
    { q: 'How are these codes ranked?', a: 'By the size of the discount: percentage codes first (largest first), then fixed-amount codes, then promo codes whose value the vendor does not publish. When two codes are worth the same, the vendor\'s own main code and the most actively reviewed vendor come first.' },
    { q: 'Are these coupon codes verified?', a: 'Every code on this page is checked by hand against the vendor\'s checkout and re-checked regularly. Codes that stop working are updated or removed. Vendors can still change terms at any time, so confirm the discount in your cart before paying.' },
    { q: 'Can I use more than one code per order?', a: 'Usually not. Most peptide vendors accept one code per order and many codes cannot be combined with sales. If a vendor has more than one code here, pick the one that saves you the most on your cart.' },
    { q: 'Why does a code show "Promo code" instead of a percentage?', a: 'Some vendors do not publish how much their code takes off. We show those codes without a percentage rather than guess; the discount appears in your cart at checkout.' },
  ].filter(Boolean);

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Best peptide coupon codes right now',
    itemListElement: codes.slice(0, 20).map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: `${c.brand.name} ${c.code} – ${c.label}${c.discountType === 'text' ? '' : ' off'}`, url: brandPath(c.brand.slug) })),
  };

  return (
    <>
      <Seo
        title={top?.discountType === 'percent' ? `Best Peptide Coupon Codes Right Now – Up to ${top.label} Off` : 'Best Peptide Coupon Codes Right Now, Ranked'}
        description={top
          ? `The best peptide coupon codes right now, ranked by saving: ${codes.slice(0, 2).map((c) => `${c.brand.name} ${c.code} (${c.label}${c.discountType === 'text' ? '' : ' off'})`).join(', ')} and more. Every code checked by hand.`
          : 'The best peptide coupon codes right now, ranked by saving. Every code checked by hand.'}
      >
        <script type="application/ld+json">{JSON.stringify(ld)}</script>
      </Seo>

      <div className="wrap" style={{ paddingBottom: 96 }}>
        <Crumbs items={[{ label: 'Best coupon codes' }]} />

        <header className="bc-hero">
          <div>
            <span className="lys-kicker">Checked by hand · ranked by saving</span>
            <h1 className="display h-xl">Best peptide coupon codes <em>right now</em></h1>
            <p className="lede">Every working peptide discount code on the site in one list, ranked by how much it saves. Copy a code, open the store, and paste it at checkout.</p>
          </div>
          {top && (
            <article className="bc-top" aria-label={`Best code: ${top.brand.name}`}>
              <span className="bc-top-label"><Ico name="award" size={15} /> #1 best code</span>
              <div className="bc-top-head">
                <BrandLogo brand={top.brand} size={44} />
                <Link to={brandPath(top.brand.slug)} className="bc-top-name">{top.brand.name}</Link>
              </div>
              <div className={`bc-top-off num ${top.discountType === 'text' ? 'is-text' : ''}`}>{top.label}{top.discountType !== 'text' && <small> off</small>}</div>
              <CodeTicket coupon={top} large />
              <VisitLink slug={top.brand.slug} couponId={top._id} className="btn btn-primary">Use at {top.brand.name}</VisitLink>
            </article>
          )}
        </header>

        {codes.length > 0 && (
          <div className="bc-stats">
            <div><b className="num">{codes.length}</b><span>working codes</span></div>
            <div><b className="num">{vendors}</b><span>vendors</span></div>
            <div><b className="num">{top?.discountType === 'percent' ? top.label : '—'}</b><span>biggest saving</span></div>
            <div><b className="num">{pctCodes.length}</b><span>% off codes</span></div>
          </div>
        )}

        <div className="bc-filters" role="tablist" aria-label="Filter codes">
          {FILTERS.map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={filter === v} className={`schip ${filter === v ? 'on' : ''}`} onClick={() => setFilter(v)}>{label}</button>
          ))}
        </div>

        {loading && !data ? <Loading rows={4} /> : (
          <ol className="bc-list">
            {shown.map((c, i) => (
              <li key={c._id} className={`bc-row ${i < 3 && filter !== 'percent' ? `bc-top-${i + 1}` : ''}`}>
                <span className={`rank ${i < 3 ? `rank-${i + 1}` : ''}`} aria-label={`Rank ${i + 1}`}>{i + 1}</span>
                <div className="bc-vendor">
                  <BrandLogo brand={c.brand} size={44} />
                  <div className="bc-vendor-text">
                    <Link to={brandPath(c.brand.slug)} className="bc-name">{c.brand.name}</Link>
                    <span className="bc-title">{c.title}</span>
                  </div>
                </div>
                <div className={`bc-off num ${c.discountType === 'text' ? 'is-text' : ''}`}>
                  {c.label}{c.discountType !== 'text' && <small>off</small>}
                </div>
                <div className="bc-code"><CodeTicket coupon={c} /></div>
                <div className="bc-meta">
                  <span><Ico name="tag" size={14} /> {APPLIES[c.appliesTo] || 'Sitewide'}{c.minOrder ? ` · min ${c.minOrder}` : ''}</span>
                  {c.brand.deliveryTime && <span><Ico name="truck" size={14} /> {c.brand.deliveryTime}</span>}
                  {c.brand.paymentMethods.length > 0 && <span className="bc-pays"><PayIcons methods={c.brand.paymentMethods} max={4} /></span>}
                </div>
                <div className="bc-actions">
                  <Link to={brandPath(c.brand.slug)} className="btn btn-ghost btn-sm">Details</Link>
                  <VisitLink slug={c.brand.slug} couponId={c._id} className="btn btn-primary btn-sm">Get deal</VisitLink>
                </div>
              </li>
            ))}
          </ol>
        )}
        {data && !shown.length && <p className="muted">No codes match this filter right now.</p>}

        <section className="lys-section lys-two">
          <div>
            <h2 className="display h-md">How to use a code</h2>
            <ol className="lys-steps">
              <li><b>Copy the code</b> with the Copy button.</li>
              <li><b>Open the store</b> with "Get deal" — some links apply the code for you.</li>
              <li><b>Paste it at checkout</b> in the coupon or discount box and press Apply.</li>
              <li><b>Check your cart total</b> before paying — terms can change.</li>
            </ol>
          </div>
          <div>
            <h2 className="display h-md">Compare before you buy</h2>
            <p className="muted" style={{ marginTop: 0 }}>The biggest percentage isn't always the cheapest order. Compare the final price per milligram and shipping too.</p>
            <ul className="lys-checks">
              <li><Link to="/peptides?sort=permg">Peptide prices by price per mg</Link></li>
              <li><Link to="/vendors">Vendor reviews: COAs, shipping and payments</Link></li>
              <li><Link to="/peptide-coupons">Every coupon and deal, by vendor</Link></li>
            </ul>
          </div>
        </section>

        <section className="lys-section">
          <h2 className="display h-md">Best coupon codes FAQ</h2>
          <Faq items={faqs} />
        </section>

        <p className="small muted" style={{ marginTop: 32 }}>Some links are affiliate links; we may earn a commission at no extra cost to you. Products are sold by the vendors for research use only. See our <Link to="/disclaimer">Disclaimer</Link>.</p>
      </div>
    </>
  );
}
