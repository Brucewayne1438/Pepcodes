import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { api } from '../../lib/api.js';
import { brandPath, fmtDate } from '../../lib/util.js';
import { TopBar, Thumb, useToast } from '../ui.jsx';

export default function Brands() {
  const [q, setQ] = useState('');
  const { data, reload } = useFetch(`/api/admin/brands?q=${encodeURIComponent(q)}`, [q]);
  const toast = useToast();

  const toggle = async (b, key) => {
    await api.put(`/api/admin/brands/${b._id}`, { [key]: !b[key] });
    toast('Updated');
    reload();
  };

  const remove = async (b) => {
    if (!confirm(`Delete ${b.name} and all of its coupons? This cannot be undone.`)) return;
    await api.del(`/api/admin/brands/${b._id}`);
    toast('Brand deleted');
    reload();
  };

  return (
    <>
      <TopBar title="Brands">
        <Link to="/admin/brands/new" className="abtn abtn-primary">New brand</Link>
      </TopBar>
      <div className="adm-body">
        <div className="atable-tools">
          <input className="input search" placeholder="Search brands" value={q} onChange={(e) => setQ(e.target.value)} />
          <span className="muted-sm">{data?.length ?? 0} brands</span>
        </div>
        <div className="acard atable-wrap">
          <table className="atable">
            <thead>
              <tr>
                <th>Brand</th>
                <th>Status</th>
                <th>Featured</th>
                <th>Clicks</th>
                <th>Updated</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {(data || []).map((b) => (
                <tr key={b._id}>
                  <td>
                    <div className="name">
                      <Thumb src={b.logo} name={b.name} />
                      <div>
                        <Link to={`/admin/brands/${b._id}`}>{b.name}</Link>
                        <div className="sub">{brandPath(b.slug)}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <button className={`pill ${b.active ? 'pill-on' : 'pill-off'}`} style={{ border: 0 }} onClick={() => toggle(b, 'active')}>
                      <span className="dot" />{b.active ? 'Live' : 'Hidden'}
                    </button>
                  </td>
                  <td>
                    <button className={`pill ${b.featured ? 'pill-gold' : ''}`} style={{ border: 0 }} onClick={() => toggle(b, 'featured')}>
                      {b.featured ? '★ Featured' : '☆'}
                    </button>
                  </td>
                  <td className="num">{b.clicks}</td>
                  <td className="muted-sm">{fmtDate(b.updatedAt)}</td>
                  <td className="actions">
                    <a className="abtn abtn-sm abtn-ghost" href={brandPath(b.slug)} target="_blank" rel="noopener">View</a>
                    <Link className="abtn abtn-sm" to={`/admin/brands/${b._id}`}>Edit</Link>
                    <button className="abtn abtn-sm abtn-ghost abtn-danger" onClick={() => remove(b)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && !data.length && <div className="list-empty">No brands yet. <Link to="/admin/brands/new">Add your first brand →</Link></div>}
        </div>
      </div>
    </>
  );
}
