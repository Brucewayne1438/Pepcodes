import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { fillTokens, md, mdInline, fmtDate, brandPath } from '../../lib/util.js';
import { pageUrl } from '../../lib/ssr.js';
import { Crumbs, Faq, Seo, Loading } from '../components/Bits.jsx';
import CouponTable from '../components/CouponTable.jsx';

export default function AllCoupons() {
  const { settings } = useSite();
  const { data, loading } = useFetch('/api/brands');
  if (loading || !settings || !data) return <Loading />;

  const cp = settings.couponsPage;
  const ctx = { count: data.brands.filter((b) => b.primary).length };

  return (
    <>
      <Seo title={fillTokens(settings.seo.couponsTitle, ctx)} description={fillTokens(settings.seo.couponsDescription, ctx)}>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org', '@type': 'ItemList', name: 'Peptide promo codes',
          itemListElement: data.brands.filter((b) => b.primary).map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: `${b.name} discount code${b.primary.code ? `: ${b.primary.code}` : ''}`, url: pageUrl(brandPath(b.slug)) })),
        })}</script>
      </Seo>
      <div className="wrap">
        <Crumbs items={[{ label: fillTokens(cp.title, ctx) }]} />
        <header style={{ padding: '32px 0 40px' }}>
          <h1 className="display h-xl" style={{ margin: '16px 0 18px' }} dangerouslySetInnerHTML={mdInline(fillTokens(cp.title, ctx))} />
          {cp.intro && <p className="lede">{fillTokens(cp.intro, ctx)}</p>}
        </header>
        <CouponTable brands={data.brands} />
      </div>

      {cp.body && (
        <section className="section">
          <div className="wrap wrap-narrow">
            <div className="prose" dangerouslySetInnerHTML={md(fillTokens(cp.body, ctx))} />
          </div>
        </section>
      )}

      {cp.faqs?.length > 0 && (
        <section className="section">
          <div className="wrap two-col">
            <h2 className="display h-md">Frequently asked</h2>
            <Faq items={cp.faqs} />
          </div>
        </section>
      )}
      {!cp.body && !cp.faqs?.length && <div style={{ height: 96 }} />}
    </>
  );
}
