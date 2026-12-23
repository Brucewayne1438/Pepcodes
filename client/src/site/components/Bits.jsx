import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { siteOrigin, pageUrl, trimDescription } from '../../lib/ssr.js';
import { useSite } from '../SiteLayout.jsx';
import { fmtDay, initials, copyText, fmtDate, md, goPath } from '../../lib/util.js';
import { api } from '../../lib/api.js';
import { Check, External } from './Icons.jsx';

export function BrandLogo({ brand, size = 44, eager = false }) {
  // Remember which logo URL failed, so a broken image falls back to initials
  const [failed, setFailed] = useState('');
  if (brand?.logo && failed !== brand.logo) {
    return (
      <span className="logo" style={{ '--s': `${size}px` }}>
        <img src={brand.logo} alt={`${brand.name} logo`} width={size} height={size} loading={eager ? 'eager' : 'lazy'} fetchpriority={eager ? 'high' : undefined} decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(brand.logo)} />
      </span>
    );
  }
  return (
    <span className="logo logo-mono" style={{ '--s': `${size}px` }} aria-hidden="true">
      {initials(brand?.name)}
    </span>
  );
}

/** Dashed "ticket" showing the code with a copy button. */
export function CodeTicket({ coupon, large = false }) {
  const { toast } = useSite();
  const [copied, setCopied] = useState(false);
  if (!coupon?.code) return <span className="no-code">No code needed</span>;

  const copy = async () => {
    await copyText(coupon.code);
    setCopied(true);
    toast(`Copied ${coupon.code}`);
    api.post(`/api/coupons/${coupon._id}/use`).catch(() => {});
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <span className={`code ${large ? 'code-lg' : ''} ${copied ? 'copied' : ''}`}>
      <span className="code-value">{coupon.code}</span>
      <button type="button" onClick={copy} aria-label={`Copy code ${coupon.code}`}>
        {copied ? 'Copied' : 'Copy'}
      </button>
    </span>
  );
}

export function VisitLink({ slug, couponId, children = 'Visit website', className = 'btn btn-ghost btn-sm' }) {
  return (
    <a className={className} href={goPath(slug, couponId)} target="_blank" rel="nofollow sponsored noopener">
      {children} <External />
    </a>
  );
}

export function Verified({ date }) {
  if (!date) return null;
  return (
    <span className="badge badge-verified">
      <Check size={11} /> Verified {fmtDay(date)}
    </span>
  );
}

export function Crumbs({ items }) {
  const base = siteOrigin();
  const list = [{ label: 'Home', to: '/' }, ...items];
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: list.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      ...(c.to ? { item: pageUrl(c.to) } : {}),
    })),
  };
  return (
    <>
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(ld)}</script>
      </Helmet>
      <nav className="crumbs" aria-label="Breadcrumb">
        {list.map((c, i) => (
          <span key={i} style={{ display: 'contents' }}>
            {i > 0 && <span aria-hidden="true">/</span>}
            {c.to && i < list.length - 1 ? <Link to={c.to}>{c.label}</Link> : <span>{c.label}</span>}
          </span>
        ))}
      </nav>
    </>
  );
}

export function Faq({ items, withSchema = true }) {
  if (!items?.length) return null;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
  return (
    <div className="faq">
      {withSchema && (
        <Helmet>
          <script type="application/ld+json">{JSON.stringify(ld)}</script>
        </Helmet>
      )}
      {items.map((f, i) => (
        <details key={i}>
          <summary>{f.q}</summary>
          <div className="answer prose" dangerouslySetInnerHTML={md(f.a)} />
        </details>
      ))}
    </div>
  );
}

/** Per-page <head>. Titles support {month} {year} tokens. */
export function Seo({ title, description, image, noindex, canonical, type = 'website', descMax = 158, children }) {
  const { settings } = useSite();
  const { pathname } = useLocation();
  const origin = siteOrigin();
  const url = canonical || pageUrl(pathname);
  // Every page gets a share image: the page's own, else the site default (Admin → SEO), else /og-image.png
  const img = image || settings?.seo?.ogImage || '/og-image.png';
  const abs = img && img.startsWith('/') ? origin + img : img;
  const desc = description ? trimDescription(description, descMax) : '';
  return (
    // defer={false}: update the title/canonical immediately on navigation (no wait for a repaint)
    <Helmet defer={false}>
      {title && <title>{title}</title>}
      {desc && <meta name="description" content={desc} />}
      <link rel="canonical" href={url} />
      <meta property="og:site_name" content={settings?.general?.siteName || 'Peptide Codes'} />
      <meta property="og:locale" content="en_US" />
      {title && <meta property="og:title" content={title} />}
      {desc && <meta property="og:description" content={desc} />}
      <meta property="og:url" content={url} />
      <meta property="og:type" content={type} />
      {abs && <meta property="og:image" content={abs} />}
      {abs && <meta property="og:image:alt" content={title || 'Peptide Codes'} />}
      <meta name="twitter:card" content="summary_large_image" />
      {title && <meta name="twitter:title" content={title} />}
      {desc && <meta name="twitter:description" content={desc} />}
      {abs && <meta name="twitter:image" content={abs} />}
      {noindex && <meta name="robots" content="noindex,follow" />}
      {children}
    </Helmet>
  );
}

export function Loading({ rows = 3 }) {
  return (
    <div className="wrap" style={{ padding: '64px 24px' }}>
      <div className="skeleton" style={{ height: 40, width: '40%', marginBottom: 20 }} />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 90, marginBottom: 12 }} />
      ))}
    </div>
  );
}
