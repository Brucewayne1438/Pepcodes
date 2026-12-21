import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { brandPath, vendorPath, fmtDate } from '../../lib/util.js';
import {
  TopBar, useForm, useToast, Tabs, Input, Markdown, ImageField, Toggle,
  StringList, FaqList, SeoFields, Field,
} from '../ui.jsx';
import CouponForm from '../CouponForm.jsx';

const BLANK = {
  name: '', slug: '', logo: '', website: '', affiliateUrl: '', tagline: '', about: '', offerNote: '',
  location: '', country: 'United States', shipsFrom: '', shipsTo: [], productCount: 0, grade: '', score: 0, trendScore: 0, trendNote: '',
  deliveryTime: '', coaCount: 0, testingLab: '', paymentMethods: [],
  links: { coa: '', shipping: '', returns: '' }, rating: 0, reviewCount: 0,
  howToUse: [], beforeYouOrder: [], faqs: [], featured: false, sortOrder: 0, active: true,
  seo: { title: '', description: '', keywords: '', ogImage: '', canonical: '', noindex: false },
  review: '', pros: [], cons: [], reviewFaqs: [],
  reviewSeo: { title: '', description: '', keywords: '', ogImage: '', canonical: '', noindex: false },
};

export default function BrandEdit() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const toast = useToast();
  const form = useForm(BLANK);
  const [tab, setTab] = useState('basics');
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [coupons, setCoupons] = useState([]);
  const [editing, setEditing] = useState(null);
  const [settings, setSettings] = useState(null);
  const v = form.values;

  const loadCoupons = () => !isNew && api.get(`/api/admin/coupons?brand=${id}`).then(setCoupons);

  useEffect(() => {
    api.get('/api/admin/settings').then(setSettings);
    if (isNew) return;
    api.get(`/api/admin/brands/${id}`).then((b) => {
      form.reset({ ...BLANK, ...b, links: { ...BLANK.links, ...(b.links || {}) }, seo: { ...BLANK.seo, ...(b.seo || {}) }, reviewSeo: { ...BLANK.reviewSeo, ...(b.reviewSeo || {}) } });
      setLoading(false);
    });
    loadCoupons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async () => {
    if (!v.name.trim()) return toast('Brand name is required', 'err');
    setBusy(true);
    try {
      const saved = isNew ? await api.post('/api/admin/brands', v) : await api.put(`/api/admin/brands/${id}`, v);
      form.reset({ ...BLANK, ...saved });
      toast(isNew ? 'Brand created — now add its coupons' : 'Saved');
      if (isNew) navigate(`/admin/brands/${saved._id}`, { replace: true });
    } catch (e) {
      toast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  const removeCoupon = async (c) => {
    if (!confirm(`Delete coupon "${c.title}"?`)) return;
    await api.del(`/api/admin/coupons/${c._id}`);
    toast('Coupon deleted');
    loadCoupons();
  };

  const verifyAll = async () => {
    await api.post('/api/admin/coupons/verify', { ids: coupons.map((c) => c._id) });
    toast('All coupons marked verified today');
    loadCoupons();
  };

  if (loading) return <div className="adm-body"><div className="skeleton" style={{ height: 300 }} /></div>;

  const best = coupons.filter((c) => c.active && c.discountType === 'percent').sort((a, b) => b.discountValue - a.discountValue)[0];

  return (
    <>
      <TopBar title={isNew ? 'New brand' : v.name || 'Brand'}>
        <Link to="/admin/brands" className="abtn abtn-ghost">← All brands</Link>
        {!isNew && <a className="abtn" href={vendorPath(v.slug)} target="_blank" rel="noopener">Vendor page ↗</a>}
        {!isNew && <a className="abtn" href={brandPath(v.slug)} target="_blank" rel="noopener">Coupon page ↗</a>}
        <button className="abtn abtn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : form.dirty || isNew ? 'Save changes' : 'Saved'}</button>
      </TopBar>

      <div className="adm-body form-layout">
        <div>
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[['basics', 'Basics'], ['content', 'Page content'], ['facts', 'Facts & links'], ['faq', 'Coupon FAQ'], ['seo', 'Coupon SEO'], ['review', 'Vendor page'], ['reviewSeo', 'Vendor SEO']]}
          />

          {tab === 'basics' && (
            <div className="acard acard-pad fstack">
              <div className="frow">
                <Input label="Brand name" {...form.bind('name')} placeholder="Northwind Peptides" />
                <Input label="URL slug" {...form.bind('slug')} hint={`Pages: ${vendorPath(v.slug || 'auto-from-name')} and ${brandPath(v.slug || 'auto-from-name')}`} placeholder="auto from name" />
              </div>
              <Input label="Tagline" {...form.bind('tagline')} placeholder="Small-batch research peptides" />
              <ImageField label="Logo" hint="Square, transparent PNG/SVG works best" value={v.logo} onChange={(x) => form.set('logo', x)} />
              <div className="frow">
                <Input label="Website" {...form.bind('website')} placeholder="https://vendor.com" />
                <Input label="Affiliate / tracking link" {...form.bind('affiliateUrl')} hint="Used by every Visit / Get deal button" placeholder="https://vendor.com/?ref=you" />
              </div>
              <div className="frow" style={{ '--c': 3 }}>
                <Input label="Rating (0–5)" type="number" step="0.1" min="0" max="5" {...form.bind('rating')} />
                <Input label="Review count" type="number" min="0" {...form.bind('reviewCount')} />
                <Input label="Sort order" type="number" {...form.bind('sortOrder')} hint="Lower shows first" />
              </div>
              <div className="frow">
                <Input label="Trending score" type="number" min="0" {...form.bind('trendScore')} hint="Higher shows first in the Trending order (the default). E.g. Trustpilot reviews in the last 12 months." />
                <Input label="Trending source (private note)" {...form.bind('trendNote')} placeholder="Trustpilot: 809 reviews / 12 mo, checked Dec 15" />
              </div>
            </div>
          )}

          {tab === 'content' && (
            <div className="acard acard-pad fstack">
              <Markdown label="About the brand" value={v.about} onChange={(x) => form.set('about', x)} />
              <Markdown label="“The offer” note" hint="Shown under the offer details. Falls back to the headline coupon’s description." rows={4} value={v.offerNote} onChange={(x) => form.set('offerNote', x)} />
              <StringList
                label="How to use steps"
                hint={`Leave empty to use the site default (${settings?.brandDefaults?.howToUse?.length || 0} steps, editable in Settings).`}
                value={v.howToUse}
                onChange={(x) => form.set('howToUse', x)}
                addLabel="Add step"
              />
              <StringList
                label="Before you order"
                hint="Leave empty to use the site default."
                value={v.beforeYouOrder}
                onChange={(x) => form.set('beforeYouOrder', x)}
                addLabel="Add check"
              />
            </div>
          )}

          {tab === 'facts' && (
            <div className="acard acard-pad fstack">
              <div className="frow" style={{ '--c': 3 }}>
                <Input label="Based in" {...form.bind('location')} placeholder="Austin, Texas" />
                <Input label="Country" {...form.bind('country')} placeholder="United States" hint="Shows a flag in the vendor list" />
                <Input label="Ships from" {...form.bind('shipsFrom')} placeholder="United States" />
              </div>
              <StringList
                label="Ships to"
                hint="One country per line. Powers the “Ships to” filter. Use “Worldwide” if they ship everywhere."
                value={v.shipsTo}
                onChange={(x) => form.set('shipsTo', x)}
                addLabel="Add country"
                placeholder="United States"
              />
              <div className="frow" style={{ '--c': 3 }}>
                <Input label="Typical delivery" {...form.bind('deliveryTime')} placeholder="1–2 days" hint="Start with the number of days, e.g. “2–5 days”" />
                <Input label="COAs listed" type="number" min="0" {...form.bind('coaCount')} />
                <Input label="Products listed" type="number" min="0" {...form.bind('productCount')} />
              </div>
              <div className="frow" style={{ '--c': 3 }}>
                <Field label="Grade" hint="Your own rating tier. Empty = Not graded">
                  <select className="select" value={v.grade || ''} onChange={(e) => form.set('grade', e.target.value)}>
                    <option value="">Not graded</option>
                    {['S', 'A', 'B', 'C', 'D', 'E'].map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </Field>
                <Input label="Score (0–10)" type="number" step="0.1" min="0" max="10" {...form.bind('score')} />
                <Input label="Testing lab" {...form.bind('testingLab')} />
              </div>
              <StringList
                label="Payment methods"
                hint="Visa, Mastercard, American Express, Discover, Apple Pay, Google Pay, PayPal, Crypto, Zelle, Bank transfer show as icons"
                value={v.paymentMethods}
                onChange={(x) => form.set('paymentMethods', x)}
                addLabel="Add method"
                placeholder="Visa"
              />
              <div className="frow" style={{ '--c': 3 }}>
                <Input label="COA page URL" {...form.bind('links.coa')} />
                <Input label="Shipping policy URL" {...form.bind('links.shipping')} />
                <Input label="Returns policy URL" {...form.bind('links.returns')} />
              </div>
            </div>
          )}

          {tab === 'faq' && (
            <div className="acard acard-pad">
              <FaqList label="Questions on this brand’s page" hint="Also output as FAQPage structured data for Google." value={v.faqs} onChange={(x) => form.set('faqs', x)} />
            </div>
          )}

          {tab === 'review' && (
            <div className="acard acard-pad fstack">
              <p className="small muted" style={{ margin: 0 }}>
                Content for the vendor review &amp; prices page ({vendorPath(v.slug || 'brand')}). This page targets “{v.name || 'brand'} review”, “is {v.name || 'brand'} legit”, “{v.name || 'brand'} prices” searches. The price list comes from Peptides automatically.
              </p>
              <Markdown label="Review" hint="Your write-up of this vendor. Leave empty to reuse “About the brand”." value={v.review} onChange={(x) => form.set('review', x)} />
              <div className="frow">
                <StringList label="What we like (pros)" value={v.pros} onChange={(x) => form.set('pros', x)} addLabel="Add pro" />
                <StringList label="Watch out for (cons)" value={v.cons} onChange={(x) => form.set('cons', x)} addLabel="Add con" />
              </div>
              <FaqList label="Vendor page FAQ" hint="Shown first; shipping, payment, price and coupon questions are added automatically from the vendor’s facts." value={v.reviewFaqs} onChange={(x) => form.set('reviewFaqs', x)} />
            </div>
          )}

          {tab === 'reviewSeo' && (
            <div className="acard acard-pad">
              <SeoFields
                form={form}
                prefix="reviewSeo"
                path={vendorPath(v.slug || 'brand')}
                fallbackTitle="{brand} Review & Prices ({month} {year})"
                fallbackDescription="{brand} review: products, prices, price per mg, COAs, shipping and payment options."
                ctx={{ brand: v.name, discount: best ? `${best.discountValue}%` : 'Deal' }}
              />
            </div>
          )}
          {tab === 'seo' && (
            <div className="acard acard-pad">
              <SeoFields
                form={form}
                path={brandPath(v.slug || 'brand')}
                fallbackTitle={settings?.seo?.brandTitleTemplate}
                fallbackDescription={settings?.seo?.brandDescriptionTemplate}
                ctx={{ brand: v.name, discount: best ? `${best.discountValue}%` : 'Deal' }}
              />
            </div>
          )}
        </div>

        <div className="form-side">
          <div className="acard acard-pad fstack" style={{ gap: 14 }}>
            <Toggle label="Live on site" checked={v.active} onChange={(x) => form.set('active', x)} />
            <Toggle label="Featured on homepage" checked={v.featured} onChange={(x) => form.set('featured', x)} />
          </div>

          <div className="acard">
            <div className="acard-head">
              <div><h2>Coupons</h2><p>{coupons.length} total</p></div>
              {!isNew && <button className="abtn abtn-sm abtn-primary" onClick={() => setEditing({})}>+ Add</button>}
            </div>
            {isNew ? (
              <div className="list-empty">Save the brand first, then add coupons.</div>
            ) : (
              <div className="list-rows">
                {coupons.map((c) => (
                  <div key={c._id} style={{ alignItems: 'start', padding: '12px 16px' }}>
                    <div className="grow" style={{ whiteSpace: 'normal' }}>
                      <div style={{ fontWeight: 500 }}>
                        {c.isPrimary && <span className="pill pill-gold" style={{ marginRight: 6 }}>Headline</span>}
                        {c.title}
                      </div>
                      <div className="muted-sm">
                        <span className="mono-sm">{c.code || 'No code'}</span> · verified {fmtDate(c.verifiedAt, { month: 'short', day: 'numeric' })}
                        {!c.active && <> · <span style={{ color: 'var(--red)' }}>inactive</span></>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 2 }}>
                      <button className="abtn abtn-sm abtn-ghost" onClick={() => setEditing(c)}>Edit</button>
                      <button className="abtn abtn-sm abtn-ghost abtn-danger" onClick={() => removeCoupon(c)}>×</button>
                    </div>
                  </div>
                ))}
                {!coupons.length && <div className="list-empty">No coupons yet.</div>}
              </div>
            )}
            {coupons.length > 0 && (
              <div style={{ padding: 12, borderTop: '1px solid var(--line)' }}>
                <button className="abtn abtn-sm" style={{ width: '100%', justifyContent: 'center' }} onClick={verifyAll}>Mark all verified today</button>
              </div>
            )}
          </div>

          {!isNew && (
            <Field label="Stats">
              <div className="muted-sm">{v.clicks || 0} outbound clicks · created {fmtDate(v.createdAt)}</div>
            </Field>
          )}
        </div>
      </div>

      {editing && (
        <CouponForm coupon={editing._id ? editing : null} fixedBrand={id} brands={[]} onClose={() => setEditing(null)} onSaved={loadCoupons} />
      )}
    </>
  );
}
