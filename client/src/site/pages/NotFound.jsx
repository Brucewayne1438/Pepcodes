import { Link } from 'react-router-dom';
import { Seo } from '../components/Bits.jsx';
import { useSsr } from '../../lib/ssr.js';

export default function NotFound() {
  // Tell the server to answer with HTTP 404, so Google drops dead URLs
  const ssr = useSsr();
  if (ssr && 'status' in ssr) ssr.status = 404;
  return (
    <div className="wrap empty-state">
      <Seo title="Page not found" noindex />
      <div className="eyebrow">404</div>
      <h1 className="display h-lg" style={{ marginTop: 14 }}>This page has <em>expired</em>.</h1>
      <p>Like a good coupon, it was here once. Try the full list instead.</p>
      <Link to="/peptide-coupons" className="btn btn-primary">See all codes</Link>
    </div>
  );
}
