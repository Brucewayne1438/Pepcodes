import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { api } from '../../lib/api.js';
import { fmtDate, APPLIES } from '../../lib/util.js';
import { TopBar, Thumb, useToast } from '../ui.jsx';
import CouponForm from '../CouponForm.jsx';

const label = (c) =>
  c.discountType === 'percent' ? `${c.discountValue}%` : c.discountType === 'amount' ? `$${c.discountValue}` : c.discountText;

export default function Coupons() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [brand, setBrand] = useState('');
  const [selected, setSelected] = useState([]);
  const [editing, setEditing] = useState(params.get('new') ? {} : null);
  const { data, reload } = useFetch(`/api/admin/coupons?q=${encodeURIComponent(q)}&brand=${brand}`, [q, brand]);
  const { data: brands } = useFetch('/api/admin/brands');
  const toast = useToast();

  useEffect(() => { if (params.get('new')) setParams({}, { replace: true }); }, []); // eslint-disable-line

  const rows = data || [];
  const allOn = rows.length > 0 && selected.length === rows.length;

  const remove = async (c) => {
    if (!confirm(`Delete coupon "${c.title}"?`)) return;
    await api.del(`/api/admin/coupons/${c._id}`);
    toast('Coupon deleted');
    reload();
  };

  const toggleActive = async (c) => {
    await api.put(`/api/admin/coupons/${c._id}`, { active: !c.active });
    reload();
  };

  const verify = async () => {
    await api.post('/api/admin/coupons/verify', { ids: selected });
    toast(`${selected.length} marked verified today`);
    setSelected([]);
    reload();
  };

  return (
    <>
      <TopBar title="Coupons">
        {selected.length > 0 && <button className="abtn" onClick={verify}>Mark {selected.length} verified today</button>}
        <button className="abtn abtn-primary" onClick={() => setEditing({})}>New coupon</button>
      </TopBar>
      <div className="adm-body">
        <div className="atable-tools">
          <input className="input search" placeholder="Search title or code" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="select" style={{ width: 220 }} value={brand} onChange={(e) => setBrand(e.target.value)}>
            <option value="">All brands</option>
            {(brands || []).map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </select>
          <span className="muted-sm">{rows.length} coupons</span>
        </div>
        <div className="acard atable-wrap">
          <table className="atable">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input type="checkbox" checked={allOn} onChange={() => setSelected(allOn ? [] : rows.map((r) => r._id))} aria-label="Select all" />
                </th>
                <th>Coupon</th>
                <th>Code</th>
                <th>Discount</th>
                <th>Verified</th>
                <th>Expires</th>
                <th>Copies</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
                return (
                  <tr key={c._id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.includes(c._id)}
                        onChange={() => setSelected((s) => (s.includes(c._id) ? s.filter((x) => x !== c._id) : [...s, c._id]))}
                        aria-label="Select"
                      />
                    </td>
                    <td>
                      <div className="name">
                        <Thumb src={c.brand?.logo} name={c.brand?.name} size={28} />
                        <div>
                          <div>{c.title} {c.isPrimary && <span className="pill pill-gold">Headline</span>}</div>
                          <div className="sub">
                            {c.brand ? <Link to={`/admin/brands/${c.brand._id}`}>{c.brand.name}</Link> : 'No brand'} · {APPLIES[c.appliesTo]}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="mono-sm">{c.code || <span className="muted-sm">—</span>}</td>
                    <td className="num">{label(c)}</td>
                    <td className="muted-sm">{fmtDate(c.verifiedAt, { month: 'short', day: 'numeric' })}</td>
                    <td className="muted-sm" style={expired ? { color: 'var(--red)' } : undefined}>{c.expiresAt ? fmtDate(c.expiresAt) : '—'}</td>
                    <td className="num">{c.uses}</td>
                    <td>
                      <button className={`pill ${c.active && !expired ? 'pill-on' : 'pill-off'}`} style={{ border: 0 }} onClick={() => toggleActive(c)}>
                        <span className="dot" />{expired ? 'Expired' : c.active ? 'Active' : 'Off'}
                      </button>
                    </td>
                    <td className="actions">
                      <button className="abtn abtn-sm" onClick={() => setEditing(c)}>Edit</button>
                      <button className="abtn abtn-sm abtn-ghost abtn-danger" onClick={() => remove(c)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data && !rows.length && <div className="list-empty">No coupons found.</div>}
        </div>
      </div>
      {editing && (
        <CouponForm coupon={editing._id ? editing : null} brands={brands || []} onClose={() => setEditing(null)} onSaved={reload} />
      )}
    </>
  );
}
