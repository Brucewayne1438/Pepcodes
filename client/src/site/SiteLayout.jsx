import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { Outlet, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useFetch } from '../lib/useFetch.js';
import { fillTokens, brandPath } from '../lib/util.js';
import { BrandLogo } from './components/Bits.jsx';
import { Mark, SearchIcon, HomeIcon, TagIcon, StoreIcon, Ico } from './components/Icons.jsx';

const VialIcon = () => <Ico name="vial" size={20} />;
import '../styles/site.css';

const SiteCtx = createContext({ settings: null, toast: () => {} });
export const useSite = () => useContext(SiteCtx);

export default function SiteLayout() {
  const { data: settings } = useFetch('/api/settings');
  const { data: popular } = useFetch('/api/brands');
  const [toastMsg, setToastMsg] = useState('');
  const timer = useRef();
  const { pathname, hash } = useLocation();

  const toast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(''), 2200);
  }, []);

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  const g = settings?.general || {};

  return (
    <SiteCtx.Provider value={{ settings, toast }}>
      <Helmet>
        {g.favicon && <link rel="icon" href={g.favicon} />}
        {settings?.seo?.twitterHandle && <meta name="twitter:site" content={settings.seo.twitterHandle} />}
      </Helmet>
      {g.announcement && <div className="announce">{fillTokens(g.announcement)}</div>}
      <Header settings={settings} />
      <main>
        <Outlet />
      </main>
      <Footer settings={settings} brands={popular?.brands || []} />
      <Dock />
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </SiteCtx.Provider>
  );
}

export function Wordmark({ settings }) {
  const g = settings?.general || {};
  return (
    <Link to="/" className="wordmark" aria-label={g.siteName || 'Home'}>
      {g.logo ? <img src={g.logo} alt={g.siteName} /> : <><Mark className="wordmark-mark" />{g.siteName || 'Peptide Codes'}</>}
    </Link>
  );
}

function Header({ settings }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const links = settings?.general?.navLinks?.length
    ? settings.general.navLinks
    : [{ label: 'All coupons', href: '/peptide-coupons' }];

  useEffect(() => setOpen(false), [pathname]);

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="site-header">
      <div className="wrap header-pill">
        <Wordmark settings={settings} />
        <button className="menu-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Close' : 'Menu'}
        </button>
        <nav className={`nav ${open ? 'open' : ''}`} aria-label="Main">
          {links.map((l) =>
            l.href.startsWith('http') ? (
              <a key={l.href} href={l.href} target="_blank" rel="noopener">{l.label}</a>
            ) : l.href.includes('#') ? (
              <Link key={l.href} to={l.href}>{l.label}</Link>
            ) : (
              <NavLink key={l.href} to={l.href}>{l.label}</NavLink>
            )
          )}
        </nav>
        <form className="header-search" onSubmit={submit} role="search">
          <SearchIcon />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search vendors" aria-label="Search vendors" />
        </form>
      </div>
    </header>
  );
}

// Floating glass dock, phone-sized screens only
function Dock() {
  const items = [
    { to: '/', label: 'Home', Icon: HomeIcon, end: true },
    { to: '/peptides', label: 'Peptides', Icon: VialIcon },
    { to: '/peptide-coupons', label: 'Coupons', Icon: TagIcon },
    { to: '/vendors', label: 'Vendors', Icon: StoreIcon },
  ];
  return (
    <div className="dock" role="navigation" aria-label="Quick">
      <div className="dock-bar">
        {items.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="dock-item">
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
      <Link to="/search" className="dock-search" aria-label="Search">
        <SearchIcon size={20} />
      </Link>
    </div>
  );
}

function Footer({ settings, brands }) {
  const f = settings?.footer || {};
  // Each vendor's best code: biggest saving first, then the most trending
  const top = brands
    .filter((b) => b.bestCode || b.primary)
    .map((b) => ({ ...b, show: b.bestCode || b.primary }))
    .sort((a, b) => (b.show.rank ?? b.bestRank ?? 0) - (a.show.rank ?? a.bestRank ?? 0) || (b.trendScore || 0) - (a.trendScore || 0))
    .slice(0, 8);
  const { data: posts } = useFetch('/api/posts');

  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <Wordmark settings={settings} />
            <p>{f.about || settings?.general?.tagline}</p>
          </div>
          <div className="footer-col">
            <h4>Popular codes</h4>
            <ul className="fcodes">
              {top.map((b) => {
                const pct = /\d/.test(b.show.label || '');
                return (
                  <li key={b._id}>
                    <Link to={brandPath(b.slug)} className="fcode">
                      <BrandLogo brand={b} size={28} />
                      <span className="fcode-name">{b.name}</span>
                      {pct
                        ? <span className="fcode-val num">{b.show.label}<small> off</small></span>
                        : <span className="fcode-chip" title="Promo code">{b.show.code || b.show.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="fcodes-note"><Link to="/peptide-coupons">All coupons →</Link></p>
          </div>
          <div className="footer-col">
            <h4>Guides</h4>
            <ul>
              {(posts || []).slice(0, 4).map((p) => (
                <li key={p._id}><Link to={`/guides/${p.slug}`}>{p.title}</Link></li>
              ))}
              <li><Link to="/guides">All guides →</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Site</h4>
            <ul>
              <li><Link to="/peptides">All peptides</Link></li>
              <li><Link to="/peptide-coupons">All coupons</Link></li>
              <li><Link to="/vendors">Vendors A–Z</Link></li>
              <li><Link to="/list-your-store">List your store</Link></li>
              {(settings?.footerPages || []).map((p) => (
                <li key={p._id}><Link to={`/${p.slug}`}>{p.title}</Link></li>
              ))}
              {(f.social || []).map((s) => (
                <li key={s.href}><a href={s.href} target="_blank" rel="noopener">{s.label}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="footer-legal">
          <p>{f.disclosure}</p>
          <p style={{ whiteSpace: 'nowrap' }}>{fillTokens(f.copyright)}</p>
        </div>
      </div>
    </footer>
  );
}
