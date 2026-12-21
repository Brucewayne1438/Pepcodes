import { useState } from 'react';
import { useFetch } from '../../lib/useFetch.js';
import { api } from '../../lib/api.js';
import { fmtDate } from '../../lib/util.js';
import { TopBar, useToast } from '../ui.jsx';

/** Messages sent through the public Contact page. */
export default function Messages() {
  const [filter, setFilter] = useState('all');
  const { data, reload } = useFetch('/api/admin/messages');
  const [open, setOpen] = useState(null);
  const toast = useToast();

  const list = (data || []).filter((m) => filter === 'all' || (filter === 'unread' ? !m.read : m.topic === filter));
  const unread = (data || []).filter((m) => !m.read).length;
  const topics = [...new Set((data || []).map((m) => m.topic))];

  const toggle = async (m) => {
    const next = open === m._id ? null : m._id;
    setOpen(next);
    if (next && !m.read) { await api.put(`/api/admin/messages/${m._id}`, { read: true }); reload(); }
  };
  const markUnread = async (m) => { await api.put(`/api/admin/messages/${m._id}`, { read: false }); setOpen(null); reload(); };
  const remove = async (m) => {
    if (!confirm(`Delete the message from ${m.name}? This cannot be undone.`)) return;
    await api.del(`/api/admin/messages/${m._id}`);
    toast('Deleted');
    reload();
  };

  return (
    <>
      <TopBar title={`Messages${unread ? ` (${unread} new)` : ''}`}>
        <select className="ainput" style={{ width: 'auto' }} value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter messages">
          <option value="all">All messages</option>
          <option value="unread">Unread</option>
          {topics.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </TopBar>
      <div className="adm-body">
        <div className="acard atable-wrap">
          <table className="atable">
            <thead>
              <tr><th>From</th><th>Topic</th><th>Received</th><th /></tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <FragmentRow key={m._id} m={m} open={open === m._id} onToggle={() => toggle(m)} onUnread={() => markUnread(m)} onDelete={() => remove(m)} />
              ))}
            </tbody>
          </table>
          {data && !list.length && <div className="list-empty">No messages yet. Anything sent from the Contact page appears here.</div>}
        </div>
      </div>
    </>
  );
}

function FragmentRow({ m, open, onToggle, onUnread, onDelete }) {
  const reply = `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic}`)}`;
  return (
    <>
      <tr style={{ cursor: 'pointer', fontWeight: m.read ? 400 : 650 }} onClick={onToggle}>
        <td>
          <div className="name">
            <div>
              {!m.read && <span className="dot" style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 9, background: 'var(--forest)', marginRight: 7 }} />}
              {m.name}
              <div className="sub">{m.email}</div>
            </div>
          </div>
        </td>
        <td>{m.topic}{m.vendor && <div className="sub">{m.vendor}</div>}</td>
        <td className="muted-sm">{fmtDate(m.createdAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</td>
        <td className="actions" onClick={(e) => e.stopPropagation()}>
          <a className="abtn abtn-sm" href={reply}>Reply</a>
          <button className="abtn abtn-sm abtn-ghost abtn-danger" onClick={onDelete}>Delete</button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={4} style={{ background: 'var(--paper)' }}>
            {m.details ? <VendorDetails d={m.details} /> : <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, maxWidth: '75ch' }}>{m.message}</div>}
            <div className="sub" style={{ marginTop: 10 }}>
              {m.pageUrl && <>Sent from {m.pageUrl} · </>}
              <button className="abtn abtn-sm abtn-ghost" onClick={onUnread}>Mark unread</button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/** Structured answers from the public "List your store" form. */
function VendorDetails({ d }) {
  const link = (u) => (u ? <a href={u} target="_blank" rel="noopener noreferrer">{u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a> : null);
  const rows = [
    ['Request', d.request === 'update' ? 'Update to existing listing' : 'New listing'],
    ['Store', <>{d.storeName} · {link(d.storeUrl)}</>],
    ['Contact role', d.role],
    ['Ships from', d.shipsFrom], ['Ships to', d.shipsTo], ['Delivery time', d.deliveryTime], ['Free shipping', d.freeShipping],
    ['Payment methods', [...(d.payments || []), d.otherPayments].filter(Boolean).join(', ')],
    ['COA page', link(d.coaUrl)], ['Testing labs', d.testingLabs], ['Products', d.productCount],
    ['Shipping policy', link(d.shippingUrl)], ['Affiliate program', link(d.affiliateUrl)],
  ].filter(([, v]) => v !== '' && v != null && v !== false);
  return (
    <div style={{ display: 'grid', gap: 14, maxWidth: 820 }}>
      <table className="atable" style={{ background: 'transparent' }}>
        <tbody>
          {rows.map(([k, v]) => <tr key={k}><td className="muted-sm" style={{ width: 170 }}>{k}</td><td>{v}</td></tr>)}
        </tbody>
      </table>
      {d.codes?.length > 0 && (
        <div>
          <b>Codes</b>
          <table className="atable" style={{ marginTop: 6 }}>
            <thead><tr><th>Code</th><th>Discount</th><th>Terms</th><th>Ends</th></tr></thead>
            <tbody>{d.codes.map((c, i) => <tr key={i}><td><code>{c.code || '—'}</code></td><td>{c.discount}</td><td>{c.terms}</td><td>{c.expires}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      {d.changes && <div><b>{d.request === 'update' ? 'What changed' : 'Notes'}</b><div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, marginTop: 4 }}>{d.changes}</div></div>}
      <div className="sub">To publish: edit the vendor in Admin → Brands (or add a new brand) and its codes in Admin → Coupons, after checking each detail on the vendor's site.</div>
    </div>
  );
}