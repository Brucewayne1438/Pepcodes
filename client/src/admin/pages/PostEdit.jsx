import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { TopBar, useForm, useToast, Tabs, Input, Textarea, Markdown, ImageField, Toggle, SeoFields } from '../ui.jsx';

const SEO = { title: '', description: '', keywords: '', ogImage: '', canonical: '', noindex: false };

/** Shared editor for guides (kind="post") and static pages (kind="page"). */
export function ContentEdit({ kind }) {
  const { id } = useParams();
  const isNew = id === 'new';
  const isPost = kind === 'post';
  const endpoint = isPost ? '/api/admin/posts' : '/api/admin/pages';
  const base = isPost ? '/admin/guides' : '/admin/pages';
  const publicPath = (s) => (isPost ? `/guides/${s}` : `/${s}`);
  const blank = isPost
    ? { title: '', slug: '', excerpt: '', content: '', coverImage: '', author: '', published: true, publishedAt: new Date().toISOString().slice(0, 10), seo: SEO }
    : { title: '', slug: '', content: '', showInFooter: true, published: true, seo: SEO };

  const navigate = useNavigate();
  const toast = useToast();
  const form = useForm(blank);
  const [tab, setTab] = useState('content');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const v = form.values;

  useEffect(() => {
    if (isNew) return;
    api.get(`${endpoint}/${id}`).then((d) => {
      form.reset({ ...blank, ...d, seo: { ...SEO, ...(d.seo || {}) }, ...(isPost ? { publishedAt: (d.publishedAt || '').slice(0, 10) } : {}) });
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async () => {
    if (!v.title.trim()) return toast('Title is required', 'err');
    setBusy(true);
    try {
      const saved = isNew ? await api.post(endpoint, v) : await api.put(`${endpoint}/${id}`, v);
      form.reset({ ...blank, ...saved, seo: { ...SEO, ...(saved.seo || {}) }, ...(isPost ? { publishedAt: (saved.publishedAt || '').slice(0, 10) } : {}) });
      toast('Saved');
      if (isNew) navigate(`${base}/${saved._id}`, { replace: true });
    } catch (e) {
      toast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="adm-body"><div className="skeleton" style={{ height: 300 }} /></div>;

  return (
    <>
      <TopBar title={isNew ? (isPost ? 'New guide' : 'New page') : v.title}>
        <Link to={base} className="abtn abtn-ghost">← Back</Link>
        {!isNew && <a className="abtn" href={publicPath(v.slug)} target="_blank" rel="noopener">View ↗</a>}
        <button className="abtn abtn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </TopBar>
      <div className="adm-body form-layout">
        <div>
          <Tabs value={tab} onChange={setTab} tabs={[['content', 'Content'], ['seo', 'SEO']]} />
          {tab === 'content' ? (
            <div className="acard acard-pad fstack">
              <Input label="Title" {...form.bind('title')} />
              {isPost && <Textarea label="Excerpt" rows={2} hint="Shown on cards and used as the default meta description" {...form.bind('excerpt')} />}
              <Markdown label="Body" rows={22} value={v.content} onChange={(x) => form.set('content', x)} />
            </div>
          ) : (
            <div className="acard acard-pad">
              <SeoFields form={form} path={publicPath(v.slug || 'page')} fallbackTitle={v.title} fallbackDescription={isPost ? v.excerpt : ''} />
            </div>
          )}
        </div>
        <div className="form-side">
          <div className="acard acard-pad fstack" style={{ gap: 14 }}>
            <Toggle label="Published" checked={v.published} onChange={(x) => form.set('published', x)} />
            {!isPost && <Toggle label="Link in footer" checked={v.showInFooter} onChange={(x) => form.set('showInFooter', x)} />}
            <Input label="URL slug" {...form.bind('slug')} hint={publicPath(v.slug || 'auto-from-title')} />
            {isPost && (
              <>
                <Input label="Publish date" type="date" {...form.bind('publishedAt')} />
                <Input label="Author" {...form.bind('author')} />
                <ImageField label="Cover image" value={v.coverImage} onChange={(x) => form.set('coverImage', x)} />
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function PostEdit() {
  return <ContentEdit kind="post" />;
}
