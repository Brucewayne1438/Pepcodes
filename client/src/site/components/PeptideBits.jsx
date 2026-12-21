import { Link } from 'react-router-dom';
import { Ico } from './Icons.jsx';

export const peptidePath = (slug) => `/peptides/${slug}`;

const money = (n) => `$${Number(n).toFixed(2)}`;
export { money };

function hash(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

// Soft pastel tiles, like product photography backdrops
const TINTS = [
  ['#fde7ec', '#f4b6c4'], // rose
  ['#f6f1dc', '#e2d39a'], // cream
  ['#e2f4ea', '#a9dcbf'], // mint
  ['#e6ecfb', '#b4c3ef'], // periwinkle
  ['#efe7fb', '#cdb8f1'], // lavender
  ['#fbeee0', '#efc79d'], // peach
  ['#e0f3f4', '#a2d6da'], // aqua
];

/** A drawn vial on a tinted tile, used when no product image is uploaded. */
export function VialArt({ peptide, size = 64 }) {
  if (peptide?.image) {
    return (
      <span className="vial-tile" style={{ '--s': `${size}px` }}>
        <img src={peptide.image} alt="" loading="lazy" />
      </span>
    );
  }
  const [bg, accent] = TINTS[hash(peptide?.name) % TINTS.length];
  const label = (peptide?.name || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 8).toUpperCase();
  const fit = label.length > 5 ? { textLength: 17, lengthAdjust: 'spacingAndGlyphs' } : {};
  return (
    <span className="vial-tile" style={{ '--s': `${size}px`, background: `linear-gradient(160deg, ${bg}, #fff 120%)` }} aria-hidden="true">
      <svg viewBox="0 0 64 64" width="100%" height="100%">
        <ellipse cx="32" cy="57" rx="13" ry="2.4" fill="rgba(0,0,0,.08)" />
        <rect x="23.5" y="9" width="17" height="7" rx="1.6" fill={accent} />
        <rect x="23.5" y="13.5" width="17" height="2.5" fill="rgba(0,0,0,.08)" />
        <rect x="25.5" y="16" width="13" height="3.5" fill="#d9dde5" />
        <path d="M21.5 22a3 3 0 0 1 3-3h15a3 3 0 0 1 3 3v31a3.5 3.5 0 0 1-3.5 3.5h-14A3.5 3.5 0 0 1 21.5 53z" fill="#fff" stroke="rgba(0,0,0,.07)" />
        <rect x="21.5" y="29" width="21" height="16" fill="#fff" />
        <rect x="21.5" y="29" width="21" height="2.2" fill={accent} />
        <text x="32" y="38.6" textAnchor="middle" fontSize="4.6" fontWeight="800" fill="#2a2a30" fontFamily="Inter, system-ui, sans-serif" {...fit}>{label}</text>
        <rect x="26" y="41" width="12" height="1.2" rx=".6" fill="#c9ccd4" />
        <path d="M25 22.5v28" stroke="rgba(255,255,255,.9)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

const TAG_TONES = ['green', 'amber', 'violet', 'blue', 'pink', 'teal'];
export const tagTone = (t) => TAG_TONES[hash(t.toLowerCase()) % TAG_TONES.length];

export function BenefitTags({ tags = [], max = 3 }) {
  const shown = tags.slice(0, max);
  const rest = tags.length - shown.length;
  return (
    <div className="btags">
      {shown.map((t) => <span key={t} className={`btag btag-${tagTone(t)}`}>{t}</span>)}
      {rest > 0 && <span className="btag btag-more" title={tags.slice(max).join(', ')}>+{rest}</span>}
    </div>
  );
}

const INTAKE_ICON = { injection: 'syringe', oral: 'pill', nasal: 'nose', topical: 'drop', sublingual: 'pill' };
const FORM_ICON = { vial: 'vial', spray: 'spray', capsule: 'pill', tablet: 'pill', cream: 'drop', powder: 'vial' };

export function IntakeChips({ intake = [], forms = [] }) {
  if (!intake.length && !forms.length) return <span className="vl-none">Not listed</span>;
  return (
    <div className="ichips">
      {intake.map((x) => <span key={`i-${x}`} className="ichip"><Ico name={INTAKE_ICON[x.toLowerCase()] || 'drop'} size={13} />{x}</span>)}
      {forms.map((x) => <span key={`f-${x}`} className="ichip ichip-form"><Ico name={FORM_ICON[x.toLowerCase()] || 'vial'} size={13} />{x}</span>)}
    </div>
  );
}

export function SizePills({ sizes = [], max = 4 }) {
  if (!sizes.length) return <span className="vl-none">—</span>;
  const shown = sizes.slice(0, max);
  const rest = sizes.length - shown.length;
  return (
    <div className="spills">
      {shown.map((s) => <span key={s} className="spill">{s}</span>)}
      {rest > 0 && <span className="spill-more">+{rest}</span>}
    </div>
  );
}

export function VendorStack({ vendors = [], max = 4 }) {
  if (!vendors.length) return <span className="vl-none">No vendors yet</span>;
  return (
    <div className="vstack">
      <div className="vstack-logos">
        {vendors.slice(0, max).map((v) => (
          <span key={v._id} className="vstack-logo" title={v.name}>
            {v.logo ? <img src={v.logo} alt={v.name} loading="lazy" /> : <b>{v.name.slice(0, 1)}</b>}
          </span>
        ))}
      </div>
      <span className="vstack-n"><b className="num">{vendors.length}</b> {vendors.length === 1 ? 'vendor' : 'vendors'}</span>
    </div>
  );
}

export function PriceCell({ p }) {
  if (p.fromPrice == null) return <span className="vl-none">No prices yet</span>;
  return (
    <div className="pcell">
      <span className="pcell-from"><small>from</small> <b className="num">{money(p.fromPrice)}</b></span>
      {p.bestPerMg != null && <span className="pcell-mg num">{money(p.bestPerMg)}/mg best</span>}
    </div>
  );
}

export function CoaBadge({ n }) {
  if (!n) return null;
  return <span className="coa-badge"><Ico name="flask" size={12} />{n} COAs</span>;
}

export function PeptideViewLink({ slug, className = 'btn btn-primary pv-btn' }) {
  return (
    <Link to={peptidePath(slug)} className={className}>
      View <Ico name="arrowRight" size={14} />
    </Link>
  );
}
