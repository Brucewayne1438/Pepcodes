import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { fillTokens, fmtDate } from '../../lib/util.js';
import { Crumbs, Seo, Loading } from '../components/Bits.jsx';

export default function Guides() {
  const { settings } = useSite();
  const { data: posts, loading } = useFetch('/api/posts');
  if (loading || !settings || !posts) return <Loading />;

  return (
    <>
      <Seo title={fillTokens(settings.seo.guidesTitle)} description={fillTokens(settings.seo.guidesDescription)} />
      <div className="wrap" style={{ paddingBottom: 96 }}>
        <Crumbs items={[{ label: 'Guides' }]} />
        <header style={{ padding: '32px 0 48px' }}>
          <h1 className="display h-xl" style={{ margin: '0 0 16px' }}>Buying <em>guides</em></h1>
          <p className="lede">Short, practical reads on getting the most out of a discount — and knowing when it isn’t worth it.</p>
          <p className="muted" style={{ maxWidth: '72ch', marginTop: 14 }}>
            Peptide prices, coupon codes and lab reports can be confusing. These guides explain how to compare research peptide prices by the milligram instead of by the vial,
            why a discount code sometimes fails at checkout and how to fix it, and what the difference is between coupon codes, promo codes and automatic deals.
            Each guide links to the live tools on this site — the <Link to="/peptides?sort=permg">price-per-mg comparison</Link>, the <Link to="/best-coupon-codes">best coupon codes</Link> ranked by saving,
            and every <Link to="/vendors">vendor review</Link> with COAs, shipping and payment methods.
          </p>
        </header>
        <div className="guide-grid">
          {posts.map((p) => (
            <Link to={`/guides/${p.slug}`} className="guide-card" key={p._id}>
              {p.coverImage && <img className="cover" src={p.coverImage} alt="" loading="lazy" />}
              <span className="eyebrow">{p.readingMinutes} min read</span>
              <h3>{p.title}</h3>
              <p>{p.excerpt}</p>
              <span className="arrow-link">Read guide <span>→</span></span>
            </Link>
          ))}
        </div>
        {!posts.length && <p className="muted">No guides published yet.</p>}
      </div>
    </>
  );
}
