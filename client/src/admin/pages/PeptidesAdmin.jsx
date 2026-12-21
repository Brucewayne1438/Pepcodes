import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { api } from '../../lib/api.js';
import { fmtDate } from '../../lib/util.js';
import {
  TopBar, useForm, useToast, Tabs, Input, Markdown, ImageField, Toggle, StringList, FaqList, SeoFields, Field,
} from '../ui.jsx';
import { VialArt } from '../../site/components/PeptideBits.jsx';

const path = (slug) => `/peptides/${slug}`;

/* ---------------- List ---------------- */

export function PeptideList() {
  const [q, setQ] = useState('');
  const { data, reload } = useFetch(`/api/admin/peptides?q=${encodeURIComponent(q)}`, [q]);
  const toast = useToast();

  const toggle = async (p, key) => {
    await api.put(`/api/admin/peptides/${p._id}`, { [key]: !p[key] });
    toast('Updated');
    reload();
  };
  const remove = async (p) => {
    if (!confirm(`Delete ${p.name} and its price listings? This cannot be undone.`)) return;
    await api.del(`/api/admin/peptides/${p._id}`);
    toast('Peptide deleted');
    reload();
  };

  return (
    <>
      <TopBar title="Peptides">
        <Link to="/admin/peptides/new" className="abtn abtn-primary">New peptide</Link>
      </TopBar>
      <div className="adm-body">
        <div className="atable-tools">
          <input className="input search" placeholder="Search peptides" value={q} onChange={(e) => setQ(e.target.value)} />
          <span className="muted-sm">{data?.length ?? 0} peptides</span>
        </div>
        <div className="acard atable-wrap">
          <table className="atable">
            <thead>
              <tr><th>Peptide</th><th>Status</th><th>Featured</th><th>Listings</th><th>Updated</th><th /></tr>
            </thead>
            <tbody>
              {(data || []).map((p) => (
                <tr key={p._id}>
                  <td>
                    <div className="name">
                      <VialArt peptide={p} size={36} />
                      <div>
                        <Link to={`/admin/peptides/${p._id}`}>{p.name}</Link>
                        <div className="sub">{path(p.slug)}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <button className={`pill ${p.active ? 'pill-on' : 'pill-off'}`} style={{ border: 0 }} onClick={() => toggle(p, 'active')}>
                      <span className="dot" />{p.active ? 'Live' : 'Hidden'}
                    </button>
                  </td>
                  <td>
                    <button className={`pill ${p.featured ? 'pill-gold' : ''}`} style={{ border: 0 }} onClick={() => toggle(p, 'featured')}>
                      {p.featured ? '★ Featured' : '☆'}
                    </button>
                  </td>
                  <td className="num">{p.listings?.length || 0}</td>
                  <td className="muted-sm">{fmtDate(p.updatedAt)}</td>
                  <td className="actions">
                    <a className="abtn abtn-sm abtn-ghost" href={path(p.slug)} target="_blank" rel="noopener">View</a>
                    <Link className="abtn abtn-sm" to={`/admin/peptides/${p._id}`}>Edit</Link>
                    <button className="abtn abtn-sm abtn-ghost abtn-danger" onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && !data.length && <div className="list-empty">No peptides yet. <Link to="/admin/peptides/new">Add your first peptide →</Link></div>}
        </div>
      </div>
    </>
  );
}

/* ---------------- Editor ---------------- */

const SEO = { title: '', description: '', keywords: '', ogImage: '', canonical: '', noindex: false };
const BLANK = {
  name: '', slug: '', aka: '', image: '', tagline: '', about: '', benefits: [], intake: [], forms: [], coaCount: 0,
  listings: [], faqs: [], featured: false, sortOrder: 0, active: true, seo: SEO,
};
const INTAKES = ['Injection', 'Oral', 'Nasal', 'Topical', 'Sublingual'];
const FORMS = ['Vial', 'Capsule', 'Tablet', 'Spray', 'Cream', 'Powder'];

function CheckGroup({ label, options, value = [], onChange }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  return (
    <Field label={label}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => (
          <button
            type="button"
            key={o}
            className={`abtn abtn-sm ${value.includes(o) ? 'abtn-primary' : ''}`}
            onClick={() => toggle(o)}
            aria-pressed={value.includes(o)}
          >
            {o}
          </button>
        ))}
      </div>
    </Field>
  );
}

const mgFrom = (size) => {
  // "10mg" -> 10, "5mg x 10" -> 50, "2 x 5mg" -> 10
  const s = String(size || '').toLowerCase();
  const mg = s.match(/(\d+(?:\.\d+)?)\s*mg/);
  if (!mg) return 0;
  const mult = s.match(/(?:x\s*(\d+))|(?:(\d+)\s*x)/);
  return Number(mg[1]) * (mult ? Number(mult[1] || mult[2]) : 1);
};

function ListingsEditor({ value = [], onChange, brands }) {
  const update = (i, patch) => onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const add = () => onChange([...value, { brand: brands[0]?._id || '', size: '', mg: 0, price: 0, url: '', inStock: true }]);
  const remove = (i) => onChange(value.filter((_, j) => j !== i));

  return (
    <div className="fstack">
      <p className="hint" style={{ margin: 0 }}>
        One row per vendor and size. Enter the normal price; the site applies each vendor’s percentage code automatically and works out price per mg.
        Leave “Product link” empty to use the vendor’s affiliate link.
      </p>
      {value.map((l, i) => (
        <div key={l._id || i} className="listing-card">
          <div className="frow" style={{ '--c': 4 }}>
            <Field label="Vendor">
              <select className="select" value={l.brand?._id || l.brand || ''} onChange={(e) => update(i, { brand: e.target.value })}>
                {brands.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
              </select>
            </Field>
            <Input
              label="Size"
              value={l.size}
              placeholder="10mg"
              onChange={(e) => {
                const size = e.target.value;
                const auto = mgFrom(size);
                update(i, { size, ...(auto && (!l.mg || l.mg === mgFrom(l.size)) ? { mg: auto } : {}) });
              }}
            />
            <Input label="Total mg" type="number" min="0" step="0.1" value={l.mg} onChange={(e) => update(i, { mg: Number(e.target.value) })} />
            <Input label="Price ($)" type="number" min="0" step="0.01" value={l.price} onChange={(e) => update(i, { price: Number(e.target.value) })} />
          </div>
          <div className="listing-foot">
            <div style={{ flex: 1, minWidth: 0 }}>
              <Input label="Product link" value={l.url} placeholder="https://vendor.com/product (optional)" onChange={(e) => update(i, { url: e.target.value })} />
            </div>
            <Toggle label="In stock" checked={l.inStock !== false} onChange={(x) => update(i, { inStock: x })} />
            <button type="button" className="abtn abtn-sm abtn-ghost abtn-danger" onClick={() => remove(i)}>Remove</button>
          </div>
        </div>
      ))}
      <div>
        <button type="button" className="abtn" onClick={add} disabled={!brands.length}>+ Add listing</button>
        {!brands.length && <span className="hint" style={{ marginLeft: 10 }}>Add a vendor first.</span>}
      </div>
    </div>
  );
}

export function PeptideEdit() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const toast = useToast();
  const form = useForm(BLANK);
  const [tab, setTab] = useState('basics');
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const { data: brandList } = useFetch('/api/admin/brands');
  const brands = useMemo(() => (brandList || []).map((b) => ({ _id: b._id, name: b.name })), [brandList]);
  const v = form.values;

  useEffect(() => {
    if (isNew) return;
    api.get(`/api/admin/peptides/${id}`).then((p) => {
      form.reset({ ...BLANK, ...p, seo: { ...SEO, ...(p.seo || {}) } });
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async () => {
    if (!v.name.trim()) return toast('Peptide name is required', 'err');
    setBusy(true);
    try {
      const body = { ...v, listings: v.listings.map((l) => ({ ...l, brand: l.brand?._id || l.brand })) };
      const saved = isNew ? await api.post('/api/admin/peptides', body) : await api.put(`/api/admin/peptides/${id}`, body);
      form.reset({ ...BLANK, ...saved, seo: { ...SEO, ...(saved.seo || {}) } });
      toast('Saved');
      if (isNew) navigate(`/admin/peptides/${saved._id}`, { replace: true });
    } catch (e) {
      toast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="adm-body"><div className="skeleton" style={{ height: 300 }} /></div>;

  return (
    <>
      <TopBar title={isNew ? 'New peptide' : v.name || 'Peptide'}>
        <Link to="/admin/peptides" className="abtn abtn-ghost">← All peptides</Link>
        {!isNew && <a className="abtn" href={path(v.slug)} target="_blank" rel="noopener">View page ↗</a>}
        <button className="abtn abtn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : form.dirty || isNew ? 'Save changes' : 'Saved'}</button>
      </TopBar>

      <div className="adm-body form-layout">
        <div>
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[['basics', 'Basics'], ['listings', `Prices (${v.listings.length})`], ['content', 'Page content'], ['faq', 'FAQ'], ['seo', 'SEO']]}
          />

          {tab === 'basics' && (
            <div className="acard acard-pad fstack">
              <div className="frow">
                <Input label="Name" {...form.bind('name')} placeholder="BPC-157" />
                <Input label="URL slug" {...form.bind('slug')} hint={`Page: ${path(v.slug || 'auto-from-name')}`} placeholder="auto from name" />
              </div>
              <Input label="Also known as" {...form.bind('aka')} placeholder="Body Protection Compound-157" hint="Shown under the title and matched by search" />
              <Input label="One-line summary" {...form.bind('tagline')} placeholder="A 15-amino-acid peptide studied for tissue repair." />
              <StringList
                label="Key benefits / research areas"
                hint="Short tags, e.g. “Healing & Recovery”. The most common tags become the quick filters on the catalog."
                value={v.benefits}
                onChange={(x) => form.set('benefits', x)}
                addLabel="Add tag"
                placeholder="Healing & Recovery"
              />
              <CheckGroup label="Intake" options={INTAKES} value={v.intake} onChange={(x) => form.set('intake', x)} />
              <CheckGroup label="Form" options={FORMS} value={v.forms} onChange={(x) => form.set('forms', x)} />
              <div className="frow">
                <Input label="COAs listed" type="number" min="0" {...form.bind('coaCount')} />
                <Input label="Sort order" type="number" {...form.bind('sortOrder')} hint="Lower shows first under “Featured”" />
              </div>
            </div>
          )}

          {tab === 'listings' && (
            <div className="acard acard-pad">
              <ListingsEditor value={v.listings} onChange={(x) => form.set('listings', x)} brands={brands} />
            </div>
          )}

          {tab === 'content' && (
            <div className="acard acard-pad fstack">
              <Markdown label={`About ${v.name || 'this peptide'}`} rows={14} value={v.about} onChange={(x) => form.set('about', x)} />
            </div>
          )}

          {tab === 'faq' && (
            <div className="acard acard-pad">
              <FaqList label="Questions on this peptide’s page" hint="Also output as FAQPage structured data for Google." value={v.faqs} onChange={(x) => form.set('faqs', x)} />
            </div>
          )}

          {tab === 'seo' && (
            <div className="acard acard-pad">
              <SeoFields
                form={form}
                path={path(v.slug || 'peptide')}
                fallbackTitle={`${v.name || 'Peptide'} Price Comparison & Discount Codes`}
                fallbackDescription={v.tagline}
              />
            </div>
          )}
        </div>

        <div className="form-side">
          <div className="acard acard-pad fstack" style={{ gap: 14 }}>
            <Toggle label="Live on site" checked={v.active} onChange={(x) => form.set('active', x)} />
            <Toggle label="Featured" checked={v.featured} onChange={(x) => form.set('featured', x)} />
          </div>
          <div className="acard acard-pad fstack">
            <ImageField label="Product image" hint="Optional. Without one, a tinted vial drawing is shown." value={v.image} onChange={(x) => form.set('image', x)} />
            <div style={{ display: 'flex', justifyContent: 'center' }}><VialArt peptide={v} size={120} /></div>
          </div>
        </div>
      </div>
    </>
  );
}
