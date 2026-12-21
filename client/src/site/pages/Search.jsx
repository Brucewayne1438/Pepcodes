import { Link, useSearchParams } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { brandPath } from '../../lib/util.js';
import { Seo, Loading } from '../components/Bits.jsx';
import CouponTable from '../components/CouponTable.jsx';

export default function Search() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const res = useFetch(`/api/search?q=${encodeURIComponent(q)}`, [q]);
  const loading = res.loading;
  // Never crash on a failed or not-yet-arrived result: show 'no matches' instead
  const data = res.data || { brands: [], posts: [], peptides: [] };

  return (
    <>
      <Seo title={`Search: ${q}`} noindex />
      <div className="wrap" style={{ padding: '56px 24px 96px' }}>
        <div className="eyebrow">Search results</div>
        <h1 className="display h-lg" style={{ margin: '14px 0 36px' }}>“{q}”</h1>
        {loading ? (
          <Loading rows={2} />
        ) : (
          <>
            {data.brands.length > 0 ? (
              <CouponTable brands={data.brands} />
            ) : (
              <p className="muted">No vendors match that search. Try a shorter name, or <Link to="/vendors" className="arrow-link">browse all vendors <span>→</span></Link></p>
            )}
            {data.brands.length > 0 && data.brands.some((b) => !b.primary) && (
              <p className="small muted" style={{ marginTop: 12 }}>
                Also matched without an active code:{' '}
                {data.brands.filter((b) => !b.primary).map((b, i) => (
                  <span key={b._id}>{i > 0 && ', '}<Link to={brandPath(b.slug)}>{b.name}</Link></span>
                ))}
              </p>
            )}
            {data.posts.length > 0 && (
              <div style={{ marginTop: 56 }}>
                <h2 className="display h-sm" style={{ marginBottom: 16 }}>Guides</h2>
                <div className="guide-grid">
                  {data.posts.map((p) => (
                    <Link to={`/guides/${p.slug}`} className="guide-card" key={p._id}>
                      <h3>{p.title}</h3>
                      <p>{p.excerpt}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
