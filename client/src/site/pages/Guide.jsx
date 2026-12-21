import { siteOrigin } from '../../lib/ssr.js';
import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { md, fmtDate } from '../../lib/util.js';
import { Crumbs, Seo, Loading } from '../components/Bits.jsx';
import NotFound from './NotFound.jsx';

export default function Guide() {
  const { slug } = useParams();
  const { settings } = useSite();
  const { data, loading, error } = useFetch(`/api/posts/${slug}`);
  if (error?.status === 404) return <NotFound />;
  if (loading || !data) return <Loading />;

  const { post, more } = data;
  const suffix = settings?.seo?.titleSuffix ? ` ${settings.seo.titleSuffix}` : '';
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: post.author ? { '@type': 'Person', name: post.author } : undefined,
    image: post.coverImage ? new URL(post.coverImage, siteOrigin() || 'http://localhost').href : undefined,
  };

  return (
    <>
      <Seo
        title={(post.seo?.title || post.title) + suffix}
        description={post.seo?.description || post.excerpt}
        image={post.seo?.ogImage || post.coverImage}
        noindex={post.seo?.noindex}
        canonical={post.seo?.canonical || undefined}
      >
        <script type="application/ld+json">{JSON.stringify(ld)}</script>
      </Seo>
      <article className="wrap wrap-narrow" style={{ paddingBottom: 96 }}>
        <Crumbs items={[{ label: 'Guides', to: '/guides' }, { label: post.title }]} />
        <header className="article-head">
          <h1 className="display h-lg">{post.title}</h1>
          {post.excerpt && <p className="lede">{post.excerpt}</p>}
          <div className="article-meta" style={{ marginTop: 20 }}>
            {post.author && <span>{post.author}</span>}
            <span>{post.readingMinutes} min read</span>
          </div>
        </header>
        {post.coverImage && <img className="article-cover" src={post.coverImage} alt="" />}
        <div className="prose" dangerouslySetInnerHTML={md(post.content)} />
      </article>

      {more.length > 0 && (
        <section className="section">
          <div className="wrap">
            <h2 className="display h-md" style={{ marginBottom: 28 }}>Keep reading</h2>
            <div className="guide-grid">
              {more.map((p) => (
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
    </>
  );
}
