import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { fillTokens } from '../../lib/util.js';
import {
  TopBar, useForm, useToast, Tabs, Input, Textarea, Markdown, ImageField, StringList,
  FaqList, StepList, LinkList, SerpPreview, Field,
} from '../ui.jsx';

const TABS = [
  ['general', 'General'],
  ['home', 'Homepage'],
  ['coupons', 'Coupons page'],
  ['brand', 'Brand page defaults'],
  ['footer', 'Footer'],
  ['seo', 'SEO'],
];

const TOKENS = <>Tokens: <code>{'{month}'}</code> <code>{'{year}'}</code> <code>{'{count}'}</code>. Wrap words in *asterisks* for the italic accent.</>;

export default function SettingsPage() {
  const { tab = 'general' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const form = useForm(null);
  const [busy, setBusy] = useState(false);
  const v = form.values;

  useEffect(() => { api.get('/api/admin/settings').then((s) => form.reset(s)); }, []); // eslint-disable-line

  const save = async () => {
    setBusy(true);
    try {
      const saved = await api.put('/api/admin/settings', v);
      form.reset(saved);
      toast('Settings saved');
    } catch (e) {
      toast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  if (!v) return <div className="adm-body"><div className="skeleton" style={{ height: 300 }} /></div>;

  const title = TABS.find(([k]) => k === tab)?.[1] || 'Settings';
  const sv = (p) => ({ value: p.split('.').reduce((o, k) => o?.[k], v), onChange: (x) => form.set(p, x) });

  return (
    <>
      <TopBar title={title}>
        <button className="abtn abtn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : form.dirty ? 'Save changes' : 'Saved'}</button>
      </TopBar>
      <div className="adm-body" style={{ maxWidth: 900 }}>
        <Tabs tabs={TABS} value={tab} onChange={(k) => navigate(`/admin/settings/${k}`)} />

        {tab === 'general' && (
          <div className="acard acard-pad fstack">
            <div className="frow">
              <Input label="Site name" {...form.bind('general.siteName')} />
              <Input label="Contact email" type="email" {...form.bind('general.contactEmail')} />
              <Input label="Browser extension link" placeholder="https://chromewebstore.google.com/detail/…" hint="Shows the 'Add to Chrome' banner on the home page. Leave empty to hide it." {...form.bind('general.extensionUrl')} />
            </div>
            <Input label="Tagline" {...form.bind('general.tagline')} />
            <div className="frow">
              <ImageField label="Logo" hint="Optional. Replaces the text wordmark." {...sv('general.logo')} />
              <ImageField label="Favicon" {...sv('general.favicon')} />
            </div>
            <Input label="Announcement bar" hint="Thin banner above the header. Leave empty to hide." {...form.bind('general.announcement')} />
            <LinkList label="Header navigation" {...sv('general.navLinks')} />
          </div>
        )}

        {tab === 'home' && (
          <div className="fstack">
            <div className="acard acard-pad fstack">
              <h3 className="field-label" style={{ margin: 0 }}>Hero</h3>
              <Input label="Eyebrow" {...form.bind('home.eyebrow')} hint={TOKENS} />
              <Input label="Headline" {...form.bind('home.heroTitle')} />
              <Textarea label="Intro" rows={3} {...form.bind('home.heroSubtitle')} />
            </div>
            <div className="acard acard-pad fstack">
              <h3 className="field-label" style={{ margin: 0 }}>Deals & table</h3>
              <div className="frow">
                <Input label="Top deals heading" {...form.bind('home.topDealsTitle')} />
                <Input label="Table heading" {...form.bind('home.tableTitle')} />
              </div>
              <Input label="Top deals subheading" {...form.bind('home.topDealsSubtitle')} />
              <p className="muted-sm" style={{ margin: 0 }}>Brands marked “Featured” appear in the top deals grid. The highest discount is shown as the hero card.</p>
            </div>
            <div className="acard acard-pad fstack">
              <h3 className="field-label" style={{ margin: 0 }}>Explainer</h3>
              <Input label="Heading" {...form.bind('home.explainerTitle')} />
              <Markdown label="Text" {...sv('home.explainer')} />
            </div>
            <div className="acard acard-pad fstack">
              <Input label="“How to use” heading" {...form.bind('home.howToTitle')} />
              <StepList {...sv('home.howToSteps')} />
            </div>
            <div className="acard acard-pad fstack">
              <Input label="“How we list codes” heading" {...form.bind('home.methodTitle')} />
              <StepList {...sv('home.methodSteps')} />
            </div>
            <div className="acard acard-pad fstack">
              <Input label="Checklist heading" {...form.bind('home.checklistTitle')} />
              <StepList {...sv('home.checklist')} />
            </div>
            <div className="acard acard-pad fstack">
              <Input label="FAQ heading" {...form.bind('home.faqTitle')} />
              <FaqList {...sv('home.faqs')} />
            </div>
          </div>
        )}

        {tab === 'coupons' && (
          <div className="acard acard-pad fstack">
            <Input label="Page heading" hint={TOKENS} {...form.bind('couponsPage.title')} />
            <Textarea label="Intro" rows={2} {...form.bind('couponsPage.intro')} />
            <Markdown label="Content below the table" rows={14} {...sv('couponsPage.body')} />
            <FaqList label="FAQ" {...sv('couponsPage.faqs')} />
          </div>
        )}

        {tab === 'brand' && (
          <div className="acard acard-pad fstack">
            <p className="muted-sm" style={{ margin: 0 }}>Used on every brand page that doesn’t set its own.</p>
            <StringList label="How to use steps" addLabel="Add step" {...sv('brandDefaults.howToUse')} />
            <StringList label="Before you order" addLabel="Add check" {...sv('brandDefaults.beforeYouOrder')} />
          </div>
        )}

        {tab === 'footer' && (
          <div className="acard acard-pad fstack">
            <Textarea label="About blurb" rows={2} {...form.bind('footer.about')} />
            <Textarea label="Affiliate disclosure" rows={3} {...form.bind('footer.disclosure')} />
            <Input label="Copyright line" hint="Supports {year}" {...form.bind('footer.copyright')} />
            <LinkList label="Social links" {...sv('footer.social')} />
            <p className="muted-sm" style={{ margin: 0 }}>Footer page links come from Pages with “Link in footer” switched on.</p>
          </div>
        )}

        {tab === 'seo' && <SeoTab form={form} v={v} sv={sv} />}
      </div>
    </>
  );
}

function SeoTab({ form, v, sv }) {
  const pair = (label, tKey, dKey, path, ctx) => (
    <div className="acard acard-pad fstack">
      <h3 className="field-label" style={{ margin: 0 }}>{label}</h3>
      <SerpPreview title={fillTokens(v.seo[tKey], ctx)} description={fillTokens(v.seo[dKey], ctx)} path={path} />
      <Input label="Title" {...form.bind(`seo.${tKey}`)} />
      <Textarea label="Description" rows={2} {...form.bind(`seo.${dKey}`)} />
    </div>
  );
  return (
    <div className="fstack">
      <div className="acard acard-pad fstack">
        <h3 className="field-label" style={{ margin: 0 }}>Brand page template</h3>
        <p className="muted-sm" style={{ margin: 0 }}>
          Applied to every brand that doesn’t set its own SEO title. Tokens: <code>{'{brand}'}</code> <code>{'{discount}'}</code> <code>{'{month}'}</code> <code>{'{year}'}</code> <code>{'{count}'}</code>
        </p>
        <SerpPreview
          title={fillTokens(v.seo.brandTitleTemplate, { brand: 'Northwind Peptides', discount: '30%' })}
          description={fillTokens(v.seo.brandDescriptionTemplate, { brand: 'Northwind Peptides', discount: '30%' })}
          path="/northwind-peptides-discount-code"
        />
        <Input label="Title template" {...form.bind('seo.brandTitleTemplate')} />
        <Textarea label="Description template" rows={2} {...form.bind('seo.brandDescriptionTemplate')} />
      </div>
      {pair('Homepage', 'homeTitle', 'homeDescription', '/', { count: 10 })}
      {pair('All coupons page', 'couponsTitle', 'couponsDescription', '/peptide-coupons', { count: 10 })}
      {pair('Vendors page', 'brandsTitle', 'brandsDescription', '/vendors')}
      {pair('Guides page', 'guidesTitle', 'guidesDescription', '/guides')}
      <div className="acard acard-pad fstack">
        <h3 className="field-label" style={{ margin: 0 }}>Global</h3>
        <div className="frow">
          <Input label="Title suffix" hint="Added to guide and page titles, e.g. “| Peptide Codes”" {...form.bind('seo.titleSuffix')} />
          <Input label="X / Twitter handle" {...form.bind('seo.twitterHandle')} placeholder="@yoursite" />
        </div>
        <ImageField label="Default social share image" hint="1200 × 630" {...sv('seo.ogImage')} />
        <div className="frow">
          <Input label="Google Search Console verification" hint="Just the content value" {...form.bind('seo.googleVerification')} />
          <Input label="Bing verification" {...form.bind('seo.bingVerification')} />
        </div>
        <Input label="Google Analytics 4 ID" {...form.bind('seo.gaId')} placeholder="G-XXXXXXX" />
        <Textarea label="Extra robots.txt rules" code rows={3} {...form.bind('seo.robotsExtra')} />
        <Textarea label="Custom <head> code" hint="Added to every page in production (analytics, pixels). Only paste code you trust." code rows={4} {...form.bind('seo.headScripts')} />
        <Field label="Generated files">
          <div className="muted-sm"><a href="/sitemap.xml" target="_blank" rel="noopener">/sitemap.xml ↗</a> · <a href="/robots.txt" target="_blank" rel="noopener">/robots.txt ↗</a> — updated automatically.</div>
        </Field>
      </div>
    </div>
  );
}
