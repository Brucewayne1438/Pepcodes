import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { md, fmtDate } from '../../lib/util.js';
import { Crumbs, Seo, Loading } from '../components/Bits.jsx';
import NotFound from './NotFound.jsx';
import ContactForm from '../components/ContactForm.jsx';

export default function StaticPage({ slug }) {
  const { settings } = useSite();
  const { data: page, loading, error } = useFetch(`/api/pages/${slug}`);
  if (error?.status === 404) return <NotFound />;
  if (loading || !page) return <Loading rows={2} />;
  const suffix = settings?.seo?.titleSuffix ? ` ${settings.seo.titleSuffix}` : '';
  // No description set in the admin: use the opening of the page text (about 155 characters)
  const autoDesc = String(page.content || '')
    .replace(/[#>*_`[\]()!-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(.{0,155})(\s.*)?$/, (m, a, b) => (b ? `${a.trim()}…` : a));

  return (
    <>
      <Seo
        title={(page.seo?.title || page.title) + suffix}
        description={page.seo?.description || autoDesc}
        noindex={page.seo?.noindex}
        canonical={page.seo?.canonical || undefined}
      />
      <article className="wrap wrap-narrow" style={{ paddingBottom: 96 }}>
        <Crumbs items={[{ label: page.title }]} />
        <header className="article-head">
          <h1 className="display h-lg">{page.title}</h1>
        </header>
        <div className="prose" dangerouslySetInnerHTML={md(page.content)} />
        {slug === 'contact' && <ContactForm />}
      </article>
    </>
  );
}
