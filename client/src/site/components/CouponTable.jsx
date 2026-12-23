import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo, VisitLink } from './Bits.jsx';
import { useSite } from '../SiteLayout.jsx';
import { fmtDay, brandPath, vendorPath, copyText } from '../../lib/util.js';
import { api } from '../../lib/api.js';
import { Ico, Flag, SearchIcon, Check } from './Icons.jsx';
import { isPriorityVendor } from '../priority.js';

/* ---------- helpers ---------- */

const GRADE_ORDER = { S: 6, A: 5, B: 4, C: 3, D: 2, E: 1 };
const WORLD = /^(worldwide|anywhere|international|global)$/i;

const shipsToCountry = (b, c) => (b.shipsTo || []).some((x) => x.toLowerCase() === c.toLowerCase() || WORLD.test(x));

// Best-effort "how many days" from free text like "1–2 days", "Dispatched in 24–48 hours", "Same-day dispatch".
function maxDays(text = '') {
  if (!text) return null;
  if (/same[- ]day/i.test(text)) return 1;
  const nums = (text.match(/\d+(\.\d+)?/g) || []).map(Number);
  if (!nums.length) return null;
  const n = Math.max(...nums);
  if (/hour|hr/i.test(text)) return Math.ceil(n / 24);
  if (/week/i.test(text)) return n * 7;
  return /day/i.test(text) ? n : null;
}

const percentOf = (b) => (b.primary?.discountType === 'percent' ? b.primary.discountValue : 0);

const SORTS = {
  trending: {
    label: 'Trending',
    // BRUCE / WELCOME code vendors first (see ../priority.js), then by popularity inside each group
    fn: (a, b) =>
      Number(isPriorityVendor(b)) - Number(isPriorityVendor(a)) ||
      (b.trendScore || 0) - (a.trendScore || 0) || (b.clicks || 0) - (a.clicks || 0) || SORTS.top.fn(a, b),
  },
  top: {
    label: 'Top ranked',
    fn: (a, b) =>
      (GRADE_ORDER[b.grade] || 0) - (GRADE_ORDER[a.grade] || 0) ||
      (b.score || 0) - (a.score || 0) ||
      b.bestRank - a.bestRank ||
      (b.featured - a.featured) ||
      (a.sortOrder || 0) - (b.sortOrder || 0),
  },
  discount: { label: 'Highest discount', fn: (a, b) => b.bestRank - a.bestRank },
  coas: { label: 'Most COAs', fn: (a, b) => (b.coaCount || 0) - (a.coaCount || 0) },
  fastest: { label: 'Fastest delivery', fn: (a, b) => (maxDays(a.deliveryTime) ?? 99) - (maxDays(b.deliveryTime) ?? 99) },
  recent: { label: 'Recently verified', fn: (a, b) => new Date(b.verifiedAt || 0) - new Date(a.verifiedAt || 0) },
  az: { label: 'Vendor A–Z', fn: (a, b) => a.name.localeCompare(b.name) },
};

/* ---------- small pieces ---------- */

const PAY = [
  [/visa/i, 'Visa', 'pay-visa', 'VISA'],
  [/master/i, 'Mastercard', 'pay-mc', null],
  [/amex|american express/i, 'American Express', 'pay-amex', 'AMEX'],
  [/discover/i, 'Discover', 'pay-disc', 'DISC'],
  [/apple/i, 'Apple Pay', 'pay-apple', 'Pay'],
  [/google|g ?pay/i, 'Google Pay', 'pay-gpay', 'G Pay'],
  [/paypal/i, 'PayPal', 'pay-paypal', 'PayPal'],
  [/crypto|bitcoin|btc|usdt|eth/i, 'Crypto', 'pay-crypto', '₿'],
  [/zelle/i, 'Zelle', 'pay-zelle', 'Zelle'],
  [/venmo/i, 'Venmo', 'pay-venmo', 'venmo'],
  [/cash ?app/i, 'Cash App', 'pay-cashapp', '$'],
  [/bank|ach|wire/i, 'Bank transfer', 'pay-bank', 'BANK'],
  [/credit|debit|card/i, 'Credit / debit card', 'pay-card', 'CARD'],
  [/affirm/i, 'Affirm (pay over time)', 'pay-affirm', 'affirm'],
];

function PayBadge({ method }) {
  const hit = PAY.find(([re]) => re.test(method));
  if (!hit) return <span className="pay pay-other" title={method}>{method.slice(0, 5)}</span>;
  const [, name, cls, text] = hit;
  return (
    <span className={`pay ${cls}`} title={name} aria-label={name}>
      {cls === 'pay-mc' ? <><i /><i /></> : cls === 'pay-apple' ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
          <svg width="9" height="10" viewBox="0 0 14 17" fill="currentColor" aria-hidden="true"><path d="M11.6 9c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.1.8-.7 0-1.7-.8-2.7-.7C3.2 4.2 2 5 1.3 6.2c-1.5 2.6-.4 6.4 1 8.5.7 1 1.5 2.2 2.6 2.1 1-.1 1.4-.7 2.7-.7s1.6.7 2.7.7c1.1 0 1.8-1 2.5-2 .8-1.2 1.1-2.3 1.1-2.4 0 0-2.3-.9-2.3-3.4zM9.6 2.8c.6-.7 1-1.7.9-2.8-.9 0-1.9.6-2.6 1.3-.6.6-1.1 1.7-.9 2.7 1 .1 2-.5 2.6-1.2z" /></svg>
          Pay
        </span>
      ) : text}
    </span>
  );
}

export function PayIcons({ methods = [], max = 6 }) {
  if (!methods.length) return <span className="vl-none">Not listed</span>;
  const shown = methods.slice(0, max);
  const rest = methods.length - shown.length;
  return (
    <div className="pays">
      {shown.map((m) => <PayBadge key={m} method={m} />)}
      {rest > 0 && <span className="pay pay-more" title={methods.slice(max).join(', ')}>+{rest}</span>}
    </div>
  );
}

const RANK_HELP = 'Score out of 10: lab reports (COAs) up to 3, shipping speed up to 2.5, payment options up to 1.5, code discount up to 2, verified active code 1. Tier S = 8.0+, A = 6.5+, B = below 6.5.';
/** Compact "A · 7.4/10" tier chip for the vendor table */
export function TierBadge({ grade, score }) {
  return (
    <span className={`tier tier-${grade.toLowerCase()}`} title={RANK_HELP}>
      <b>{grade}</b>{score > 0 && <span className="num">{` · ${score.toFixed(1)}/10`}</span>}
    </span>
  );
}

export function GradeBadge({ grade, score }) {
  if (!grade) return <span className="vl-none">Not graded</span>;
  return (
    <span className="grade-wrap">
      <span className={`grade grade-${grade.toLowerCase()}`}>{grade}</span>
      {score > 0 && <span className="grade-score num"><b>{score.toFixed(1)}</b>/10</span>}
    </span>
  );
}

function RankBadge({ n }) {
  return <span className={`rank ${n <= 3 ? `rank-${n}` : ''}`}>{n}</span>;
}

function CouponBox({ brand }) {
  const { toast } = useSite();
  const c = brand.primary;
  const [copied, setCopied] = useState(false);
  if (!c) return <span className="vl-none">No active code</span>;
  const head = `${c.label}${c.discountType === 'text' ? '' : ' off'}`;

  if (!c.code) {
    return (
      <VisitLink slug={brand.slug} couponId={c._id} className="cbox cbox-deal">
        <span className="cbox-top">{head} · No code</span>
        <span className="cbox-code cbox-code-deal">Get deal</span>
      </VisitLink>
    );
  }

  const copy = async () => {
    await copyText(c.code);
    setCopied(true);
    toast(`Copied ${c.code}`);
    api.post(`/api/coupons/${c._id}/use`).catch(() => {});
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button type="button" className={`cbox ${copied ? 'is-copied' : ''}`} onClick={copy} aria-label={`Copy code ${c.code}, ${head}`}>
      <span className="cbox-top">{copied ? 'Copied!' : head}</span>
      <span className="cbox-code">
        <span className="cbox-value">{c.code}</span>
        <Ico name="copy" size={15} />
      </span>
    </button>
  );
}

function shipSummary(b) {
  const list = b.shipsTo || [];
  if (!list.length) return b.shipsFrom ? `From ${b.shipsFrom}` : '';
  if (list.some((x) => WORLD.test(x))) return 'Worldwide';
  return list.join(', ');
}

/* ---------- dropdown "chip" (native select underneath for accessibility & mobile pickers) ---------- */

export function ChipSelect({ icon, label, value, onChange, options }) {
  const current = options.find((o) => String(o.value) === String(value)) || options[0];
  const active = String(value) !== String(options[0].value);
  return (
    <label className={`fchip fchip-select ${active ? 'on' : ''}`}>
      <Ico name={icon} />
      <span className="fchip-k">{label}:</span>
      <span className="fchip-v">{current.label}</span>
      <Ico name="chevron" size={14} />
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function ChipToggle({ icon, label, on, onClick }) {
  return (
    <button type="button" className={`fchip ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>
      <Ico name={icon} />
      <span>{label}</span>
    </button>
  );
}

/* ---------- main ---------- */

const DEFAULTS = { ship: 'any', q: '', sort: 'trending', pay: 'any', delivery: 'any', discount: 'any' };

/** linkTo: 'coupon' (coupon pages, default) or 'vendor' (vendor review pages, used on /vendors) */
export default function CouponTable({ brands, linkTo = 'coupon' }) {
  const pagePath = linkTo === 'vendor' ? vendorPath : brandPath;
  const pageLabel = linkTo === 'vendor' ? 'Profile' : 'Coupons';
  const [f, setF] = useState(DEFAULTS);
  const [view, setView] = useState('list');
  // Phones have no list/grid switch: always use the (card-style) list there
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 720px)');
    const apply = () => { if (mq.matches) setView('list'); };
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, []);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));

  const listed = useMemo(() => brands.filter((b) => b.primary), [brands]);

  // Ships-to chips: every destination gets its own chip (most vendors first); phones use one picker
  const { topCountries, otherCountries } = useMemo(() => {
    const counts = new Map();
    for (const b of listed) for (const c of b.shipsTo || []) if (!WORLD.test(c)) counts.set(c, (counts.get(c) || 0) + 1);
    const all = [...counts.keys()].map((c) => ({ c, n: listed.filter((b) => shipsToCountry(b, c)).length })).sort((a, b) => b.n - a.n);
    return { topCountries: all, otherCountries: [] };
  }, [listed]);

  const payOptions = useMemo(() => {
    const names = new Set();
    for (const b of listed) for (const m of b.paymentMethods || []) names.add((PAY.find(([re]) => re.test(m)) || [null, m])[1]);
    return [...names].sort();
  }, [listed]);

  // The input updates instantly; the list re-filters a beat later (React defers it while you type)
  const q = useDeferredValue(f.q);
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return listed
      .filter((b) => f.ship === 'any' || shipsToCountry(b, f.ship))
      .filter((b) => !term || b.name.toLowerCase().includes(term) || (b.primary.code || '').toLowerCase().includes(term))
      .filter((b) => f.pay === 'any' || (b.paymentMethods || []).some((m) => {
        const hit = PAY.find(([re]) => re.test(m));
        return (hit ? hit[1] : m) === f.pay;
      }))
      .filter((b) => f.delivery === 'any' || ((d) => d != null && d <= Number(f.delivery))(maxDays(b.deliveryTime)))
      .filter((b) => f.discount === 'any' || percentOf(b) >= Number(f.discount))
      .sort(SORTS[f.sort].fn);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listed, q, f.ship, f.sort, f.pay, f.delivery, f.discount]);

  const dirty = JSON.stringify(f) !== JSON.stringify(DEFAULTS);

  return (
    <div className="vlist-wrap">
      {/* ---- Filter panel ---- */}
      <div className="fpanel">
        <div className="fship" role="group" aria-label="Ships to">
          <span className="fship-label"><span className="fship-ico"><Ico name="truck" size={18} /></span>Ships to</span>
          <div className="fship-chips">
            <button type="button" className={`schip ${f.ship === 'any' ? 'on' : ''}`} onClick={() => set('ship')('any')}>
              <Ico name="globe" /> Anywhere <span className="n">{`(${listed.length})`}</span>
            </button>
            {topCountries.map(({ c, n }) => (
              <button type="button" key={c} className={`schip ${f.ship === c ? 'on' : ''}`} onClick={() => set('ship')(c)}>
                <Flag country={c} /> {c} <span className="n">{`(${n})`}</span>
              </button>
            ))}
            {otherCountries.length > 0 && (
              <ChipSelect
                icon="globe"
                label="Other countries"
                value={otherCountries.some((o) => o.c === f.ship) ? f.ship : 'any'}
                onChange={set('ship')}
                options={[{ value: 'any', label: 'Any' }, ...otherCountries.map(({ c, n }) => ({ value: c, label: `${c} (${n})` }))]}
              />
            )}
          </div>
          {/* Phones: one full-width picker with every country (native list, nothing hidden off-screen) */}
          <div className="fship-mobile">
            <ChipSelect
              icon="globe"
              label="Ships to"
              value={f.ship}
              onChange={set('ship')}
              options={[{ value: 'any', label: `Anywhere (${listed.length})` }, ...[...topCountries, ...otherCountries].map(({ c, n }) => ({ value: c, label: `${c} (${n})` }))]}
            />
          </div>
        </div>

        <div className="fbar">
          <label className="fsearch">
            <SearchIcon size={17} />
            <input type="search" enterKeyHint="search" value={f.q} onChange={(e) => set('q')(e.target.value)} placeholder="Search vendor or code…" aria-label="Search vendor or code" />
          </label>
          <ChipSelect icon="sort" label="Sort" value={f.sort} onChange={set('sort')} options={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))} />
          <div className="fview" role="group" aria-label="Layout">
            <button type="button" className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')} aria-label="List view"><Ico name="list" size={17} /></button>
            <button type="button" className={view === 'grid' ? 'on' : ''} aria-pressed={view === 'grid'} onClick={() => setView('grid')} aria-label="Grid view"><Ico name="grid" size={17} /></button>
          </div>
        </div>

        <div className="fchips">
          <ChipSelect icon="wallet" label="Payment" value={f.pay} onChange={set('pay')} options={[{ value: 'any', label: 'Any' }, ...payOptions.map((p) => ({ value: p, label: p }))]} />
          <ChipSelect icon="truck" label="Delivery" value={f.delivery} onChange={set('delivery')} options={[{ value: 'any', label: 'Any' }, { value: '2', label: 'Within 2 days' }, { value: '3', label: 'Within 3 days' }, { value: '5', label: 'Within 5 days' }]} />
          <ChipSelect icon="percent" label="Discount" value={f.discount} onChange={set('discount')} options={[{ value: 'any', label: 'Any' }, ...[10, 15, 20, 25, 30].map((v) => ({ value: String(v), label: `${v}%+` }))]} />
          {dirty && <button type="button" className="freset" onClick={() => setF(DEFAULTS)}>Clear all</button>}
        </div>
      </div>

      {/* ---- Results ---- */}
      {view === 'list' ? (
        <div className="vlist" role="table" aria-label="Vendors and coupon codes">
          <div className="vl-head" role="row">
            <span role="columnheader" className="vl-c-rank"><span className="sr-only">Rank</span></span>
            <span role="columnheader">Vendor</span>
            <span role="columnheader" title="Total lab reports (COAs) the vendor publishes on its COA page, across all batches including older lots">Lab reports* &amp; products</span>
            <span role="columnheader">Shipping</span>
            <span role="columnheader" className="vl-c-pay">Payment</span>
            <span role="columnheader">Coupon</span>
            <span role="columnheader"><span className="sr-only">Links</span></span>
          </div>
          {rows.map((b, i) => (
            <div className={`vl-row ${i < 3 ? `vl-top vl-top-${i + 1}` : ''}`} role="row" key={b._id}>
              <span className="vl-c-rank" role="cell"><RankBadge n={i + 1} /></span>
              <div className="vl-vendor" role="cell">
                <BrandLogo brand={b} size={52} />
                <div className="vl-name-wrap">
                  <Link to={pagePath(b.slug)} className="vl-name">{b.name}</Link>
                  <span className="vl-meta">{b.grade && <TierBadge grade={b.grade} score={b.score} />}{b.country && <span className="vl-country"><Flag country={b.country} size={16} /> {b.country}</span>}</span>
                </div>
              </div>
              <div className="vl-coas" role="cell">
                <span className="vl-m">COAs &amp; products</span>
                <span title="Total lab reports (COAs) the vendor publishes on its COA page, across all batches including older lots"><Ico name="flask" /> <b className="num">{b.coaCount || '—'}</b> COAs</span>
                <span><Ico name="box" /> <b className="num">{b.productCount || '—'}</b> products</span>
              </div>
              <div className="vl-ship" role="cell">
                <span className="vl-m">Shipping</span>
                <span className="vl-ship-time" title={b.deliveryTime}><Ico name="truck" /> <span>{b.deliveryTime || 'Not listed'}</span></span>
                {shipSummary(b) && <span className="vl-ship-to"><Ico name="globe" size={14} /> <span>{shipSummary(b)}</span></span>}
                {/* Small laptops/tablets (901–1180px) have no payment column: show the icons here */}
                <span className="vl-ship-pay"><PayIcons methods={b.paymentMethods} max={5} /></span>
              </div>
              <div className="vl-c-pay" role="cell"><span className="vl-m">Payment</span><PayIcons methods={b.paymentMethods} /></div>
              <div className="vl-coupon" role="cell"><CouponBox brand={b} />{b.primary?.verifiedAt && <span className="vl-verified"><Check size={11} /> Verified {fmtDay(b.primary.verifiedAt)}</span>}</div>
              <div className="vl-actions" role="cell">
                <Link to={pagePath(b.slug)} className="btn btn-ghost vl-profile">{pageLabel} <Ico name="arrowRight" size={14} /></Link>
                <VisitLink slug={b.slug} couponId={b.primary._id} className="btn btn-primary vl-visit">Visit</VisitLink>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="vgrid">
          {rows.map((b, i) => (
            <article className={`vcard ${i < 3 ? `vl-top vl-top-${i + 1}` : ''}`} key={b._id}>
              <div className="vcard-head">
                <RankBadge n={i + 1} />
                <BrandLogo brand={b} size={48} />
                <div className="vl-name-wrap">
                  <Link to={pagePath(b.slug)} className="vl-name">{b.name}</Link>
                  <span className="vl-meta">{b.grade && <TierBadge grade={b.grade} score={b.score} />}{b.country && <span className="vl-country"><Flag country={b.country} size={16} /> {b.country}</span>}</span>
                </div>
              </div>
              <div className="vcard-facts">
                <div><span className="vl-m">COAs</span><b className="num">{b.coaCount || '—'}</b></div>
                <div><span className="vl-m">Delivery</span><span>{b.deliveryTime || 'Not listed'}</span></div>
                <div><span className="vl-m">Payment</span><PayIcons methods={b.paymentMethods} max={3} /></div>
              </div>
              <CouponBox brand={b} />
              {b.primary?.verifiedAt && <span className="vl-verified"><Check size={11} /> Verified {fmtDay(b.primary.verifiedAt)}</span>}
              <div className="vl-actions">
                <Link to={pagePath(b.slug)} className="btn btn-ghost vl-profile">{pageLabel} <Ico name="arrowRight" size={14} /></Link>
                <VisitLink slug={b.slug} couponId={b.primary._id} className="btn btn-primary vl-visit">Visit</VisitLink>
              </div>
            </article>
          ))}
        </div>
      )}

      {!rows.length && (
        <div className="table-empty">
          No vendors match those filters. {dirty && <button type="button" className="btn-link" onClick={() => setF(DEFAULTS)}>Clear filters</button>}
        </div>
      )}
      <p className="small muted" style={{ marginTop: 12 }}>
        Showing {rows.length} of {listed.length} vendors. <span className="coa-note"><b>How scores work:</b> each vendor is scored out of 10 for lab reports (up to 3), shipping speed (up to 2.5), payment options (up to 1.5), code discount (up to 2) and a verified active code (1). Tier S is 8.0+, A is 6.5+, B is below. Vendors using our partner codes are listed first, so order and score can differ.</span> <span className="coa-note">* COA counts are the total lab reports each vendor publishes, across all batches (older lots included), so they are higher than the number of products tested.</span>
      </p>
    </div>
  );
}
