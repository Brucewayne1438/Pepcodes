import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { IS_STATIC, openEmailDraft } from '../../lib/util.js';
import { useSite } from '../SiteLayout.jsx';

const TOPICS = [
  ['General question', 'Ask about the site, a vendor or a peptide listing'],
  ['Code not working', 'Tell us which code failed and what checkout said'],
  ['Vendor update / listing', 'Vendors: new codes, shipping, payment or product changes'],
  ['Price or data correction', 'A price, COA count or detail on our pages is out of date'],
  ['Partnership', 'Affiliate programs and partnerships'],
  ['Privacy request', 'Ask what we hold about you, or ask us to delete it'],
  ['Other', 'Anything else'],
];
const BLANK = { name: '', email: '', topic: 'General question', vendor: '', message: '', website: '' };

/** Contact page form. Messages are saved on the server and read in Admin → Messages. */
export default function ContactForm() {
  const { settings } = useSite();
  // Shown only once a real address is set in Admin → Settings (placeholder addresses are hidden)
  const raw = settings?.general?.contactEmail || '';
  const email = /@(example\.(com|org|net)|test\.)/i.test(raw) ? '' : raw;
  const [f, setF] = useState(BLANK);
  const [state, setState] = useState('idle'); // idle | sending | sent
  const [error, setError] = useState('');
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  const needsVendor = ['Code not working', 'Vendor update / listing', 'Price or data correction'].includes(f.topic);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (f.message.trim().length < 10) return setError('Please add a little more detail to your message.');
    // Static site (GitHub Pages): no server to save messages, so prepare an email instead
    if (IS_STATIC) {
      const body = `Name: ${f.name}\nEmail: ${f.email}\nTopic: ${f.topic}${f.vendor ? `\nVendor: ${f.vendor}` : ''}\n\n${f.message}`;
      if (openEmailDraft(email, `[Peptide Codes] ${f.topic}${f.vendor ? ` – ${f.vendor}` : ''}`, body)) { setState('mailed'); return; }
      return setError('Email is not available right now. Please try again later.');
    }
    setState('sending');
    try {
      await api.post('/api/contact', { ...f, pageUrl: typeof window !== 'undefined' ? window.location.pathname : '' });
      setState('sent');
      setF(BLANK);
    } catch (err) {
      setState('idle');
      setError(err.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <section className="contact-wrap" id="contact-form" aria-labelledby="contact-form-title">
      <div className="contact-cards">
        {[
          ['tag', 'Broken code?', 'Tell us the vendor, the code and what checkout said. We re-test and update or remove it.'],
          ['store', 'Are you a vendor?', <>Get listed free or update your details on our <Link to="/list-your-store">vendor listing page</Link>.</>],
          ['shield', 'Privacy', <>Ask what we hold about you or ask us to delete it. See our <Link to="/privacy">Privacy Policy</Link>.</>],
        ].map(([icon, title, text]) => (
          <div className="contact-card" key={title}>
            <span className="contact-ico" aria-hidden="true">{ICONS[icon]}</span>
            <div><b>{title}</b><p>{text}</p></div>
          </div>
        ))}
      </div>

      <div className="contact-form-card">
        <h2 id="contact-form-title" className="display h-md">Send us a message</h2>
        <p className="muted">We read every message and usually reply within 2 business days.{email && <> You can also email <a href={`mailto:${email}`}>{email}</a>.</>}</p>

        {state === 'mailed' ? (
          <div className="contact-sent" role="status">
            <span className="contact-ico" aria-hidden="true">{ICONS.check}</span>
            <div>
              <b>Your email app should now be open with your message ready.</b>
              <p>Just press <strong>Send</strong> there. If nothing opened, email us at <a href={`mailto:${email}`}>{email}</a>.</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setState('idle')}>Back to the form</button>
            </div>
          </div>
        ) : state === 'sent' ? (
          <div className="contact-sent" role="status">
            <span className="contact-ico" aria-hidden="true">{ICONS.check}</span>
            <div>
              <b>Thanks, your message is on its way.</b>
              <p>We'll reply to the email address you gave us.</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setState('idle')}>Send another message</button>
            </div>
          </div>
        ) : (
          <form className="contact-form" onSubmit={submit} noValidate={false}>
            <div className="cf-row">
              <label className="cf-field">
                <span>Your name</span>
                <input required maxLength={120} autoComplete="name" value={f.name} onChange={set('name')} placeholder="Jane Smith" />
              </label>
              <label className="cf-field">
                <span>Email address</span>
                <input required type="email" maxLength={200} autoComplete="email" inputMode="email" value={f.email} onChange={set('email')} placeholder="you@example.com" />
              </label>
            </div>
            <div className="cf-row">
              <label className="cf-field">
                <span>What is it about?</span>
                <select value={f.topic} onChange={set('topic')}>
                  {TOPICS.map(([t]) => <option key={t} value={t}>{t}</option>)}
                </select>
                <small>{TOPICS.find(([t]) => t === f.topic)?.[1]}</small>
              </label>
              <label className="cf-field">
                <span>Vendor {needsVendor ? '' : <em>(optional)</em>}</span>
                <input maxLength={120} value={f.vendor} onChange={set('vendor')} placeholder="e.g. HLX Labs" required={needsVendor} />
              </label>
            </div>
            <label className="cf-field">
              <span>Message</span>
              <textarea required minLength={10} maxLength={5000} rows={6} value={f.message} onChange={set('message')}
                placeholder={f.topic === 'Code not working' ? 'Which code, what you ordered, and the exact message checkout showed.' : 'How can we help?'} />
              <small className="cf-count">{f.message.length}/5000</small>
            </label>
            {/* Spam trap: hidden from people, filled in by bots */}
            <label className="cf-hp" aria-hidden="true">Website <input tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} /></label>
            {error && <p className="cf-error" role="alert">{error}</p>}
            <div className="cf-foot">
              <button className="btn btn-primary" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</button>
              <small className="muted">We only use your details to reply. <Link to="/privacy">Privacy Policy</Link></small>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

const svg = (d) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const ICONS = {
  tag: svg(<><path d="M3 3h8l10 10-8 8L3 11z" /><circle cx="7.5" cy="7.5" r="1.4" /></>),
  store: svg(<><path d="M4 9h16l-1.5-5h-13zM5 9v11h14V9" /><path d="M10 20v-6h4v6" /></>),
  shield: svg(<><path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z" /><path d="m9 12 2 2 4-4" /></>),
  check: svg(<path d="m5 12 5 5 9-10" />),
};
