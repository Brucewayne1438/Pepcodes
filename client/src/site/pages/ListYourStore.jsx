import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { IS_STATIC, openEmailDraft } from '../../lib/util.js';
import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../SiteLayout.jsx';
import { Crumbs, Faq, Seo } from '../components/Bits.jsx';

const PAYMENTS = ['Visa', 'Mastercard', 'American Express', 'Discover', 'Apple Pay', 'Google Pay', 'PayPal', 'Venmo', 'Zelle', 'Cash App', 'Bank transfer', 'Crypto'];
const BLANK_CODE = { code: '', discount: '', terms: '', expires: '' };
const BLANK = {
  request: 'new', storeName: '', storeUrl: '', name: '', email: '', role: '',
  codes: [{ ...BLANK_CODE }],
  shipsFrom: '', shipsTo: '', deliveryTime: '', freeShipping: '',
  payments: [], otherPayments: '',
  coaUrl: '', testingLabs: '', productCount: '',
  shippingUrl: '', affiliateUrl: '', changes: '', website2: '',
};

const FAQS = [
  { q: 'Does it cost anything to be listed?', a: 'No. Listing a peptide store on Peptide Codes is free, and a listing never depends on an affiliate agreement or payment.' },
  { q: 'How long does a review take?', a: 'We usually review new listing requests and updates within 3–5 business days. We check every detail against your own website before it goes live.' },
  { q: 'What do you need to list my store?', a: 'Your store name and website, at least one working discount code or deal, where you ship from and to, delivery times, accepted payment methods, and a link to your COA or lab-testing page.' },
  { q: 'Can I pay for a higher ranking?', a: 'No. Rankings and the trending order come from public signals such as recent review activity and how visitors use the site. Payment or commission never changes a ranking, a COA count or what we write about a vendor.' },
  { q: 'Can I give you an exclusive discount code?', a: 'Yes. Exclusive codes are welcome and are shown as your main code. We test every code at checkout before publishing it.' },
  { q: 'How do I update my existing listing?', a: 'Choose "Update my listing" at the top of the form and send only what has changed — a new code, a shipping change, new payment methods or an updated COA page. We update your vendor page and coupon page once we have checked it.' },
];

export default function ListYourStore() {
  const { settings } = useSite();
  const { data } = useFetch('/api/brands');
  const listed = (data?.brands || []).map((b) => b.name);
  const rawEmail = settings?.general?.contactEmail || '';
  const email = /@(example\.(com|org|net)|test\.)/i.test(rawEmail) ? '' : rawEmail;

  const [f, setF] = useState(BLANK);
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const [sentType, setSentType] = useState('new');
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  const setCode = (i, k) => (e) => setF((o) => ({ ...o, codes: o.codes.map((c, j) => (j === i ? { ...c, [k]: e.target.value } : c)) }));
  const togglePay = (p) => setF((o) => ({ ...o, payments: o.payments.includes(p) ? o.payments.filter((x) => x !== p) : [...o.payments, p] }));
  const isUpdate = f.request === 'update';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isUpdate && !f.codes.some((c) => c.code || c.discount)) return setError('Please add at least one discount code or deal.');
    if (isUpdate && !f.changes.trim() && !f.codes.some((c) => c.code)) return setError('Tell us what has changed.');
    // Static site (GitHub Pages): no server, so prepare an email with every answer instead
    if (IS_STATIC) {
      const codes = f.codes.filter((c) => c.code || c.discount).map((c) => `- ${c.code || '(no code)'}: ${c.discount}${c.terms ? ` (${c.terms})` : ''}${c.expires ? `, ends ${c.expires}` : ''}`).join('\n');
      const lines = [
        `Request: ${isUpdate ? 'Update my listing' : 'New listing'}`,
        `Store: ${f.storeName} (${f.storeUrl})`,
        `Contact: ${f.name} <${f.email}>${f.role ? `, ${f.role}` : ''}`,
        codes && `Codes:\n${codes}`,
        (f.shipsFrom || f.shipsTo || f.deliveryTime || f.freeShipping) && `Shipping: from ${f.shipsFrom || '-'} to ${f.shipsTo || '-'}, ${f.deliveryTime || '-'}${f.freeShipping ? `, free shipping ${f.freeShipping}` : ''}`,
        (f.payments.length || f.otherPayments) && `Payments: ${[...f.payments, f.otherPayments].filter(Boolean).join(', ')}`,
        (f.coaUrl || f.testingLabs || f.productCount) && `Lab testing: ${f.coaUrl || '-'} · labs: ${f.testingLabs || '-'} · products: ${f.productCount || '-'}`,
        f.shippingUrl && `Shipping/refund policy: ${f.shippingUrl}`,
        f.affiliateUrl && `Affiliate program: ${f.affiliateUrl}`,
        f.changes && `\n${isUpdate ? 'What changed' : 'Notes'}:\n${f.changes}`,
      ].filter(Boolean);
      if (openEmailDraft(email, `[Peptide Codes] ${isUpdate ? 'Listing update' : 'New listing'}: ${f.storeName}`, lines.join('\n'))) { setSentType('mailed'); setState('sent'); return; }
      return setError('Email is not available right now. Please try again later.');
    }
    setState('sending');
    try {
      await api.post('/api/vendor-listing', f);
      setSentType(f.request);
      setState('sent');
      setF({ ...BLANK, request: f.request });
      if (typeof window !== 'undefined') document.getElementById('listing-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      setState('idle');
      setError(err.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <>
      <Seo
        title={`List Your Peptide Store – Vendor Listing & Updates${settings?.seo?.titleSuffix ? ` ${settings.seo.titleSuffix}` : ''}`}
        description="Get your peptide store listed on Peptide Codes for free, or update your vendor listing: discount codes, shipping, payment methods, COAs and product count."
      />
      <div className="wrap" style={{ paddingBottom: 96 }}>
        <Crumbs items={[{ label: 'List your store' }]} />

        <header className="lys-hero">
          <div>
            <span className="lys-kicker">For peptide vendors</span>
            <h1 className="display h-xl">List your store, <em>free.</em></h1>
            <p className="lede">Put your peptide store in front of buyers who are comparing vendors and ready to order. Send us your discount code, shipping, payment and lab-testing details — or update a listing you already have.</p>
            <div className="lys-cta">
              <a href="#listing-form" className="btn btn-primary" onClick={() => setF((o) => ({ ...o, request: 'new' }))}>Get listed</a>
              <a href="#listing-form" className="btn btn-ghost" onClick={() => setF((o) => ({ ...o, request: 'update' }))}>Update my listing</a>
            </div>
          </div>
          <div className="lys-panel" aria-hidden="true">
            <div className="lys-panel-row"><span>Your vendor page</span><b>/vendors/your-store</b></div>
            <div className="lys-panel-row"><span>Your coupon page</span><b>/coupons/your-store-discount-code</b></div>
            <div className="lys-panel-row"><span>Your prices in</span><b>Peptide price comparison</b></div>
            <div className="lys-panel-row"><span>Your code in</span><b>Best codes &amp; footer</b></div>
            <div className="lys-panel-row"><span>Cost</span><b className="lys-free">Free</b></div>
          </div>
        </header>

        <section className="lys-section">
          <h2 className="display h-md">What a listing includes</h2>
          <div className="lys-grid">
            {[
              ['Vendor review page', 'A dedicated "Review & Prices" page with your overview, pros and cons, full price list, shipping, payment methods and FAQs.'],
              ['Coupon page', 'A "Discount Code" page with your main code, every extra deal, terms and step-by-step instructions for checkout.'],
              ['Price comparison', 'Your products appear in our peptide catalog with price per mg, next to other vendors selling the same peptide.'],
              ['Vendor rankings', 'A row in the vendor list showing your COAs, product count, shipping, payment methods and best code.'],
            ].map(([t, d], i) => (
              <div className="lys-card" key={t}>
                <span className="lys-num">{i + 1}</span>
                <b>{t}</b>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lys-section lys-two">
          <div>
            <h2 className="display h-md">How it works</h2>
            <ol className="lys-steps">
              <li><b>Send your details</b> using the form below.</li>
              <li><b>We check everything</b> against your website and test your code at checkout.</li>
              <li><b>Your pages go live</b> — vendor page, coupon page and prices — usually within 3–5 business days.</li>
              <li><b>Keep it current.</b> Send updates any time with "Update my listing".</li>
            </ol>
          </div>
          <div>
            <h2 className="display h-md">What we look for</h2>
            <ul className="lys-checks">
              <li>A working discount code or deal we can verify</li>
              <li>Published COAs or lab-testing results</li>
              <li>Clear shipping, refund and payment policies</li>
              <li>Accurate product names, sizes and prices</li>
              <li>Products sold for research use, in line with applicable law</li>
            </ul>
            <p className="small muted">Listing is at our discretion. We may decline or remove listings that don't meet these standards. See our <Link to="/disclaimer">Disclaimer</Link>.</p>
          </div>
        </section>

        <section className="lys-form-card" id="listing-form" aria-labelledby="lys-form-title">
          <h2 id="lys-form-title" className="display h-md">{isUpdate ? 'Update your listing' : 'Request a listing'}</h2>
          <p className="muted">Fields marked * are required. {email && <>Prefer email? Write to <a href={`mailto:${email}`}>{email}</a>.</>}</p>

          {state === 'sent' ? (
            <div className="contact-sent" role="status">
              <span className="contact-ico" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg></span>
              <div>
                {sentType === 'mailed' ? (
                  <>
                    <b>Your email app should now be open with all your details filled in.</b>
                    <p>Just press <strong>Send</strong> there. If nothing opened, email us at <a href={`mailto:${email}`}>{email}</a>.</p>
                  </>
                ) : (
                  <>
                    <b>Thanks — we've received your {sentType === 'update' ? 'update' : 'listing request'}.</b>
                    <p>We'll check the details against your website and reply to the email you gave us, usually within 3–5 business days.</p>
                  </>
                )}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setState('idle')}>Send another</button>
              </div>
            </div>
          ) : (
            <form className="contact-form" onSubmit={submit}>
              <div className="lys-switch" role="radiogroup" aria-label="Request type">
                {[['new', 'New listing', 'My store isn’t listed yet'], ['update', 'Update my listing', 'Change codes or details']].map(([v, t, d]) => (
                  <label key={v} className={`lys-opt ${f.request === v ? 'on' : ''}`}>
                    <input type="radio" name="request" value={v} checked={f.request === v} onChange={set('request')} />
                    <b>{t}</b><small>{d}</small>
                  </label>
                ))}
              </div>

              <fieldset className="lys-fs">
                <legend>Store</legend>
                <div className="cf-row">
                  <label className="cf-field"><span>Store name *</span>
                    <input required maxLength={120} value={f.storeName} onChange={set('storeName')} placeholder="e.g. Acme Peptides" list={isUpdate ? 'lys-listed' : undefined} />
                    {isUpdate && <datalist id="lys-listed">{listed.map((n) => <option key={n} value={n} />)}</datalist>}
                  </label>
                  <label className="cf-field"><span>Store website *</span>
                    <input required maxLength={300} inputMode="url" value={f.storeUrl} onChange={set('storeUrl')} placeholder="acmepeptides.com" />
                  </label>
                </div>
                <div className="cf-row cf-row-3">
                  <label className="cf-field"><span>Your name *</span>
                    <input required maxLength={120} autoComplete="name" value={f.name} onChange={set('name')} />
                  </label>
                  <label className="cf-field"><span>Email *</span>
                    <input required type="email" maxLength={200} autoComplete="email" value={f.email} onChange={set('email')} placeholder="you@yourstore.com" />
                  </label>
                  <label className="cf-field"><span>Your role <em>(optional)</em></span>
                    <input maxLength={80} value={f.role} onChange={set('role')} placeholder="Owner, marketing…" />
                  </label>
                </div>
              </fieldset>

              <fieldset className="lys-fs">
                <legend>Discount codes {isUpdate ? <em>(new or changed only)</em> : '*'}</legend>
                {f.codes.map((c, i) => (
                  <div className="lys-code" key={i}>
                    <label className="cf-field"><span>Code</span><input maxLength={40} value={c.code} onChange={setCode(i, 'code')} placeholder="SAVE15" className="mono" /></label>
                    <label className="cf-field"><span>Discount</span><input maxLength={60} value={c.discount} onChange={setCode(i, 'discount')} placeholder="15% off sitewide" /></label>
                    <label className="cf-field"><span>Terms <em>(optional)</em></span><input maxLength={200} value={c.terms} onChange={setCode(i, 'terms')} placeholder="First order, min $100…" /></label>
                    <label className="cf-field"><span>Ends <em>(optional)</em></span><input maxLength={40} value={c.expires} onChange={setCode(i, 'expires')} placeholder="No end date" /></label>
                    {f.codes.length > 1 && <button type="button" className="lys-x" aria-label="Remove this code" onClick={() => setF((o) => ({ ...o, codes: o.codes.filter((_, j) => j !== i) }))}>×</button>}
                  </div>
                ))}
                {f.codes.length < 5 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setF((o) => ({ ...o, codes: [...o.codes, { ...BLANK_CODE }] }))}>+ Add another code or deal</button>}
              </fieldset>

              <fieldset className="lys-fs">
                <legend>Shipping</legend>
                <div className="cf-row">
                  <label className="cf-field"><span>Ships from</span><input maxLength={120} value={f.shipsFrom} onChange={set('shipsFrom')} placeholder="e.g. Florida, United States" /></label>
                  <label className="cf-field"><span>Ships to</span><input maxLength={200} value={f.shipsTo} onChange={set('shipsTo')} placeholder="e.g. United States, Canada" /></label>
                </div>
                <div className="cf-row">
                  <label className="cf-field"><span>Delivery time</span><input maxLength={80} value={f.deliveryTime} onChange={set('deliveryTime')} placeholder="e.g. 2–5 business days" /></label>
                  <label className="cf-field"><span>Free shipping</span><input maxLength={120} value={f.freeShipping} onChange={set('freeShipping')} placeholder="e.g. On US orders over $150" /></label>
                </div>
              </fieldset>

              <fieldset className="lys-fs">
                <legend>Payment methods</legend>
                <div className="lys-pays">
                  {PAYMENTS.map((p) => (
                    <label key={p} className={`lys-pay ${f.payments.includes(p) ? 'on' : ''}`}>
                      <input type="checkbox" checked={f.payments.includes(p)} onChange={() => togglePay(p)} />{p}
                    </label>
                  ))}
                </div>
                <label className="cf-field"><span>Other methods <em>(optional)</em></span><input maxLength={120} value={f.otherPayments} onChange={set('otherPayments')} placeholder="e.g. Shop Pay, Klarna" /></label>
              </fieldset>

              <fieldset className="lys-fs">
                <legend>Lab testing &amp; catalog</legend>
                <div className="cf-row">
                  <label className="cf-field"><span>COA / lab results page</span><input maxLength={300} inputMode="url" value={f.coaUrl} onChange={set('coaUrl')} placeholder="yourstore.com/coa" /></label>
                  <label className="cf-field"><span>Testing labs</span><input maxLength={200} value={f.testingLabs} onChange={set('testingLabs')} placeholder="e.g. Janoshik, Freedom Diagnostics" /></label>
                </div>
                <div className="cf-row">
                  <label className="cf-field"><span>Number of products</span><input type="number" min="0" max="100000" inputMode="numeric" value={f.productCount} onChange={set('productCount')} placeholder="e.g. 60" /></label>
                  <label className="cf-field"><span>Shipping &amp; refund policy page</span><input maxLength={300} inputMode="url" value={f.shippingUrl} onChange={set('shippingUrl')} placeholder="yourstore.com/shipping" /></label>
                </div>
                <label className="cf-field"><span>Affiliate program link <em>(optional)</em></span><input maxLength={300} inputMode="url" value={f.affiliateUrl} onChange={set('affiliateUrl')} placeholder="If you run one — not required to be listed" /></label>
              </fieldset>

              <label className="cf-field">
                <span>{isUpdate ? 'What has changed? *' : 'Anything else we should know?'}</span>
                <textarea rows={5} maxLength={3000} value={f.changes} onChange={set('changes')} required={isUpdate}
                  placeholder={isUpdate ? 'e.g. New code SAVE20 replaces SAVE15; we now accept Zelle; delivery is now 1–3 days.' : 'Tell us about your store, testing and anything that sets you apart.'} />
                <small className="cf-count">{f.changes.length}/3000</small>
              </label>

              <label className="cf-hp" aria-hidden="true">Website <input tabIndex={-1} autoComplete="off" value={f.website2} onChange={set('website2')} /></label>
              {error && <p className="cf-error" role="alert">{error}</p>}
              <div className="cf-foot">
                <button className="btn btn-primary" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : isUpdate ? 'Send update' : 'Submit listing request'}</button>
                <small className="muted">By submitting, you confirm the details are accurate. <Link to="/privacy">Privacy Policy</Link></small>
              </div>
            </form>
          )}
        </section>

        <section className="lys-section">
          <h2 className="display h-md">Vendor listing FAQ</h2>
          <Faq items={FAQS} />
        </section>
      </div>
    </>
  );
}
