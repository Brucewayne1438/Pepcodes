import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { fmtDate } from '../../lib/util.js';
import { Thumb, TopBar } from '../ui.jsx';

export default function Dashboard() {
  const { data: s } = useFetch('/api/admin/stats');

  return (
    <>
      <TopBar title="Overview">
        <Link to="/admin/brands/new" className="abtn">New brand</Link>
        <Link to="/admin/coupons?new=1" className="abtn abtn-primary">New coupon</Link>
      </TopBar>
      <div className="adm-body">
        {!s ? (
          <div className="skeleton" style={{ height: 120 }} />
        ) : (
          <>
            <div className="kpis">
              <Kpi v={s.brands} k="Brands" to="/admin/brands" />
              <Kpi v={s.activeCoupons} k="Active coupons" to="/admin/coupons" />
              <Kpi v={s.clicks.toLocaleString()} k="Outbound clicks" />
              <Kpi v={s.copies.toLocaleString()} k="Codes copied" />
              <Kpi v={s.posts} k="Guides" to="/admin/guides" />
              <Kpi v={s.pages} k="Pages" to="/admin/pages" />
            </div>

            <div className="grid-2">
              <div className="acard">
                <div className="acard-head"><div><h2>Needs re-checking</h2><p>Active codes not verified in 30+ days</p></div></div>
                <div className="list-rows">
                  {s.staleCoupons.map((c) => (
                    <div key={c._id}>
                      <span className="grow"><b>{c.brand?.name}</b> · <span className="mono-sm">{c.code || c.title}</span></span>
                      <span className="muted-sm">{fmtDate(c.verifiedAt)}</span>
                    </div>
                  ))}
                  {!s.staleCoupons.length && <div className="list-empty">Everything is fresh.</div>}
                </div>
              </div>

              <div className="acard">
                <div className="acard-head"><div><h2>Expiring soon</h2><p>Within the next 14 days</p></div></div>
                <div className="list-rows">
                  {s.expiringSoon.map((c) => (
                    <div key={c._id}>
                      <span className="grow"><b>{c.brand?.name}</b> · <span className="mono-sm">{c.code || c.title}</span></span>
                      <span className="pill pill-gold">{fmtDate(c.expiresAt, { month: 'short', day: 'numeric' })}</span>
                    </div>
                  ))}
                  {!s.expiringSoon.length && <div className="list-empty">Nothing expiring.</div>}
                </div>
              </div>

              <div className="acard">
                <div className="acard-head"><div><h2>Top brands by clicks</h2><p>Visits sent through /go links</p></div></div>
                <div className="list-rows">
                  {s.topBrands.map((b) => (
                    <div key={b._id}>
                      <Thumb src={b.logo} name={b.name} size={28} />
                      <Link className="grow" to={`/admin/brands/${b._id}`}>{b.name}</Link>
                      <span className="num">{b.clicks}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="acard">
                <div className="acard-head"><div><h2>Most copied codes</h2><p>Copy-button presses</p></div></div>
                <div className="list-rows">
                  {s.topCoupons.map((c) => (
                    <div key={c._id}>
                      <span className="grow"><b>{c.brand?.name}</b> · <span className="mono-sm">{c.code || c.title}</span></span>
                      <span className="num">{c.uses}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function Kpi({ v, k, to }) {
  const body = (<><div className="v num">{v}</div><div className="k">{k}</div></>);
  return to ? <Link to={to} className="kpi">{body}</Link> : <div className="kpi">{body}</div>;
}
