import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { api, auth } from '../lib/api.js';
import { ToastProvider } from './ui.jsx';
import { Mark } from '../site/components/Icons.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Brands from './pages/Brands.jsx';
import BrandEdit from './pages/BrandEdit.jsx';
import Coupons from './pages/Coupons.jsx';
import { PeptideList, PeptideEdit } from './pages/PeptidesAdmin.jsx';
import Posts from './pages/Posts.jsx';
import PostEdit from './pages/PostEdit.jsx';
import Pages from './pages/Pages.jsx';
import PageEdit from './pages/PageEdit.jsx';
import Messages from './pages/Messages.jsx';
import SettingsPage from './pages/Settings.jsx';
import Account from './pages/Account.jsx';
import '../styles/site.css';
import '../styles/admin.css';

const I = {
  home: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2.5 7 8 2.5 13.5 7v6.5h-4v-4h-3v4h-4z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>,
  brand: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2.5" y="2.5" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.3" /><path d="M5.5 6h5M5.5 9h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  tag: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2.5 2.5h5l6 6-5 5-6-6z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /><circle cx="5.5" cy="5.5" r="1" fill="currentColor" /></svg>,
  doc: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 1.5h5.5L12.5 4.5v10h-8.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /><path d="M6 8h4.5M6 10.5h4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  page: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="3" y="1.5" width="10" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M5.5 5h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  cog: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.3" /><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  vial: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5.8 1.8h4.4M6.5 1.8v2h3v-2M5.5 3.8h5v9.2a1.2 1.2 0 0 1-1.2 1.2H6.7A1.2 1.2 0 0 1 5.5 13z M5.5 8h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  mail: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3" width="13" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="m2 4 6 5 6-5" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>,
  seo: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.3" /><path d="m10.5 10.5 3.5 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
};

function Guard({ children }) {
  const [state, setState] = useState(auth.get() ? 'checking' : 'out');
  const [admin, setAdmin] = useState(null);
  useEffect(() => {
    if (!auth.get()) return;
    api.get('/api/admin/auth/me').then((a) => { setAdmin(a); setState('in'); }).catch(() => setState('out'));
  }, []);
  if (state === 'checking') return <div className="boot" />;
  if (state === 'out') return <Navigate to="/admin/login" replace />;
  return children(admin);
}

function Shell({ admin, children }) {
  const navigate = useNavigate();
  const logout = () => { auth.clear(); navigate('/admin/login'); };
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link to="/admin" className="wordmark"><Mark className="wordmark-mark" />Admin</Link>
        <nav className="adm-nav">
          <NavLink end to="/admin">{I.home}Overview</NavLink>
          <div className="adm-nav-label">Catalog</div>
          <NavLink to="/admin/brands">{I.brand}Brands</NavLink>
          <NavLink to="/admin/coupons">{I.tag}Coupons</NavLink>
          <NavLink to="/admin/peptides">{I.vial}Peptides</NavLink>
          <div className="adm-nav-label">Content</div>
          <NavLink to="/admin/guides">{I.doc}Guides</NavLink>
          <NavLink to="/admin/pages">{I.page}Pages</NavLink>
          <NavLink to="/admin/messages">{I.mail}Messages</NavLink>
          <NavLink to="/admin/settings/home">{I.home}Homepage</NavLink>
          <div className="adm-nav-label">Site</div>
          <NavLink to="/admin/settings/seo">{I.seo}SEO</NavLink>
          <NavLink to="/admin/settings/general">{I.cog}Settings</NavLink>
        </nav>
        <div className="adm-side-foot">
          <a href="/" target="_blank" rel="noopener">View site ↗</a>
          <NavLink to="/admin/account">{admin?.email}</NavLink>
          <button onClick={logout}>Sign out</button>
        </div>
      </aside>
      <div className="adm-main">{children}</div>
    </div>
  );
}

export default function AdminApp() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <ToastProvider>
      <Helmet>
        <title>Admin</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route
          path="*"
          element={
            <Guard>
              {(admin) => (
                <Shell admin={admin}>
                  <Routes>
                    <Route index element={<Dashboard />} />
                    <Route path="brands" element={<Brands />} />
                    <Route path="brands/:id" element={<BrandEdit />} />
                    <Route path="coupons" element={<Coupons />} />
                    <Route path="peptides" element={<PeptideList />} />
                    <Route path="peptides/:id" element={<PeptideEdit />} />
                    <Route path="guides" element={<Posts />} />
                    <Route path="guides/:id" element={<PostEdit />} />
                    <Route path="pages" element={<Pages />} />
                    <Route path="pages/:id" element={<PageEdit />} />
        <Route path="messages" element={<Messages />} />
                    <Route path="settings/:tab" element={<SettingsPage />} />
                    <Route path="settings" element={<Navigate to="general" replace />} />
                    <Route path="account" element={<Account />} />
                    <Route path="*" element={<Navigate to="/admin" replace />} />
                  </Routes>
                </Shell>
              )}
            </Guard>
          }
        />
      </Routes>
    </ToastProvider>
  );
}
