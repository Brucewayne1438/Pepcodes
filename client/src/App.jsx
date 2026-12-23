import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import VendorPage from './site/pages/VendorPage.jsx';
import SiteLayout from './site/SiteLayout.jsx';
import Home from './site/pages/Home.jsx';
import AllCoupons from './site/pages/AllCoupons.jsx';
import Vendors from './site/pages/Vendors.jsx';
import Peptides from './site/pages/Peptides.jsx';
import PeptidePage from './site/pages/PeptidePage.jsx';
import Guides from './site/pages/Guides.jsx';
import Guide from './site/pages/Guide.jsx';
import BrandPage from './site/pages/BrandPage.jsx';
import StaticPage from './site/pages/StaticPage.jsx';
import Search from './site/pages/Search.jsx';
import ListYourStore from './site/pages/ListYourStore.jsx';
import NotFound from './site/pages/NotFound.jsx';

// Static build (GitHub Pages) has no server, so the admin runs only on the owner's computer
const AdminApp = import.meta.env.VITE_STATIC === '1'
  ? () => (
      <main style={{ maxWidth: 560, margin: '96px auto', padding: '0 24px', fontFamily: 'system-ui, sans-serif', lineHeight: 1.6 }}>
        <h1 style={{ fontSize: 28 }}>Admin isn't available here</h1>
        <p>This version of the site is published as static pages. The admin dashboard runs on the owner's computer; changes made there are published to this site.</p>
        <p><a href="/">← Back to the site</a></p>
      </main>
    )
  : lazy(() => import('./admin/AdminApp.jsx'));

const SUFFIX = '-discount-code';

function SlugRoute() {
  const { slug } = useParams();
  // Old address (/brand-discount-code) — the server 301s it; in the client just move along
  if (slug.endsWith(SUFFIX)) return <Navigate to={`/coupons/${slug}`} replace />;
  return <StaticPage slug={slug} />;
}

function CouponRoute() {
  const { slug } = useParams();
  if (!slug.endsWith(SUFFIX)) return <NotFound />;
  const s = slug.slice(0, -SUFFIX.length);
  return <BrandPage key={s} slug={s} />;
}

function VendorRoute() {
  const { slug } = useParams();
  return <VendorPage key={slug} slug={slug} />;
}

function PeptideRoute() {
  const { slug } = useParams();
  return <PeptidePage key={slug} slug={slug} />;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<div className="boot" />}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="peptide-coupons" element={<AllCoupons />} />
        <Route path="vendors" element={<Vendors />} />
        <Route path="vendors/:slug" element={<VendorRoute />} />
        <Route path="coupons" element={<Navigate to="/peptide-coupons" replace />} />
        <Route path="coupons/:slug" element={<CouponRoute />} />
        <Route path="peptides" element={<Peptides />} />
        <Route path="peptides/:slug" element={<PeptideRoute />} />
        <Route path="guides" element={<Guides />} />
        <Route path="guides/:slug" element={<Guide />} />
        <Route path="search" element={<Search />} />
        <Route path="list-your-store" element={<ListYourStore />} />
        {/* Best codes page was removed: old links go to the full coupon list */}
        <Route path="best-coupon-codes" element={<Navigate to="/peptide-coupons" replace />} />
        <Route path="best-codes" element={<Navigate to="/peptide-coupons" replace />} />
        <Route path="vendor-listing" element={<Navigate to="/list-your-store" replace />} />
        <Route path=":slug" element={<SlugRoute />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
