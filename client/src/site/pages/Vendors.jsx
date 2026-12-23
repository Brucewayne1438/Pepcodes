import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { fillTokens, vendorPath } from '../../lib/util.js';
import { BrandLogo, Crumbs, Seo, Loading } from '../components/Bits.jsx';
import { pageUrl } from '../../lib/ssr.js';
import CouponTable from '../components/CouponTable.jsx';

const LETTERS = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function Vendors() {
  const { settings } = useSite();
  const { data, loading } = useFetch('/api/brands');
  if (loading || !settings || !data) return <Loading />;

  const groups = {};
  for (const b of [...data.brands].sort((a, b) => a.name.localeCompare(b.name))) {
    const ch = b.name[0].toUpperCase();
    const key = /[A-Z]/.test(ch) ? ch : '#';
    (groups[key] ||= []).push(b);
  }

  return (
    <>
      <Seo title={fillTokens(settings.seo.brandsTitle)} description={fillTokens(settings.seo.brandsDescription)}>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org', '@type': 'ItemList', name: 'Peptide vendors',
          itemListElement: data.brands.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: `${b.name} review`, url: pageUrl(vendorPath(b.slug)) })),
        })}</script>
      </Seo>
      <div className="wrap" style={{ paddingBottom: 96 }}>
        <Crumbs items={[{ label: 'Vendors' }]} />
        <header style={{ padding: '32px 0 36px' }}>
          <h1 className="display h-xl" style={{ margin: '0 0 16px' }}>Peptide <em>vendors</em></h1>
          <p className="lede">Every peptide vendor we track, ranked, with COAs, shipping, payment methods and the best discount we could verify.</p>
        </header>
        <CouponTable brands={data.brands} linkTo="vendor" />
        <h2 className="display h-md" style={{ margin: '56px 0 18px' }}>Vendors A–Z</h2>
        <nav className="az-nav" aria-label="Jump to letter">
          {LETTERS.map((l) => (groups[l] ? <a key={l} href={`#l-${l}`}>{l}</a> : <span key={l}>{l}</span>))}
        </nav>
        {LETTERS.filter((l) => groups[l]).map((l) => (
          <div className="az-group" id={`l-${l}`} key={l}>
            <div className="az-letter">{l}</div>
            <div className="az-list">
              {groups[l].map((b) => (
                <Link to={vendorPath(b.slug)} className="az-item" key={b._id}>
                  <BrandLogo brand={b} size={34} />
                  <div>
                    <div className="n">{b.name}</div>
                    <div className="o">{(b.headline || b.best) ? `${b.headline || b.best}${/\d/.test(b.headline || b.best) ? ' off' : ''} · ${b.couponCount} offer${b.couponCount === 1 ? '' : 's'}` : 'No active code'}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
