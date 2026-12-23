import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { Crumbs, Seo, Loading } from '../components/Bits.jsx';
import { Ico, SearchIcon } from '../components/Icons.jsx';
import { ChipSelect } from '../components/CouponTable.jsx';
import {
  VialArt, BenefitTags, IntakeChips, SizePills, VendorStack, PriceCell, CoaBadge, PeptideViewLink, peptidePath, tagTone,
} from '../components/PeptideBits.jsx';

const SORTS = {
  featured: { label: 'Featured', fn: (a, b) => (b.featured - a.featured) || (a.sortOrder - b.sortOrder) || (b.vendorCount - a.vendorCount) || a.name.localeCompare(b.name) },
  vendors: { label: 'Most vendors', fn: (a, b) => b.vendorCount - a.vendorCount },
  price: { label: 'Lowest price', fn: (a, b) => (a.fromPrice ?? 1e9) - (b.fromPrice ?? 1e9) },
  permg: { label: 'Best price per mg', fn: (a, b) => (a.bestPerMg ?? 1e9) - (b.bestPerMg ?? 1e9) },
  coas: { label: 'Most COAs', fn: (a, b) => b.coaCount - a.coaCount },
  az: { label: 'A–Z', fn: (a, b) => a.name.localeCompare(b.name) },
};

const DEFAULTS = { q: '', benefit: 'any', intake: 'any', form: 'any', sort: 'featured' };
const uniq = (list) => [...new Set(list)].sort((a, b) => a.localeCompare(b));

export default function Peptides() {
  const { data, loading } = useFetch('/api/peptides');
  const [params] = useSearchParams();
  // Links from the home page can pre-set the sort (?sort=permg) or a goal (?benefit=Weight%20Loss)
  const [f, setF] = useState(() => ({ ...DEFAULTS, sort: SORTS[params.get('sort')] ? params.get('sort') : DEFAULTS.sort, benefit: params.get('benefit') || DEFAULTS.benefit }));
  useEffect(() => {
    const benefit = params.get('benefit');
    if (benefit) setF((s) => ({ ...s, benefit }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
  const [view, setView] = useState('list');
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const all = data?.peptides || [];

  const options = useMemo(() => {
    const count = new Map();
    for (const p of all) for (const b of p.benefits) count.set(b, (count.get(b) || 0) + 1);
    return {
      benefits: uniq([...count.keys()]),
      keyBenefits: [...count.entries()].sort((a, b) => b[1] - a[1]).map(([b]) => b).slice(0, 14),
      intake: uniq(all.flatMap((p) => p.intake)),
      forms: uniq(all.flatMap((p) => p.forms)),
    };
  }, [all]);

  const rows = useMemo(() => {
    const term = f.q.trim().toLowerCase();
    return all
      .filter((p) => !term || [p.name, p.aka, p.tagline, ...p.benefits].join(' ').toLowerCase().includes(term))
      .filter((p) => f.benefit === 'any' || p.benefits.includes(f.benefit))
      .filter((p) => f.intake === 'any' || p.intake.includes(f.intake))
      .filter((p) => f.form === 'any' || p.forms.includes(f.form))
      .sort(SORTS[f.sort].fn);
  }, [all, f]);

  if (loading || !data) return <Loading />;
  const dirty = JSON.stringify(f) !== JSON.stringify(DEFAULTS);
  const anyOpt = (label) => [{ value: 'any', label }];

  return (
    <>
      <Seo
        title="All Peptides: Prices, Sizes & Vendor Codes"
        description="Compare research peptides across vendors: sizes, prices, price per mg, and the best working discount code for each."
      />
      <div className="wrap">
        <Crumbs items={[{ label: 'All peptides' }]} />
        <header style={{ padding: '28px 0 32px' }}>
          <div className="eyebrow">Peptide catalog</div>
          <h1 className="display h-xl" style={{ margin: '14px 0 16px' }}>All Peptides</h1>
          <p className="lede">
            Browse research peptides and related compounds listed by the vendors we track. See available sizes, which vendors stock each
            one, prices with our codes applied, price per mg, and COA counts in one place.
          </p>
        </header>

        <div className="vlist-wrap">
          <div className="fpanel">
            <div className="fbar fbar-pep">
              <label className="fsearch">
                <SearchIcon size={17} />
                <input type="search" enterKeyHint="search" value={f.q} onChange={(e) => set('q')(e.target.value)} placeholder="Search peptides or research areas…" aria-label="Search peptides" />
              </label>
              <ChipSelect icon="star" label="Benefit" value={f.benefit} onChange={set('benefit')} options={[...anyOpt('All'), ...options.benefits.map((b) => ({ value: b, label: b }))]} />
              <ChipSelect icon="syringe" label="Intake" value={f.intake} onChange={set('intake')} options={[...anyOpt('All'), ...options.intake.map((b) => ({ value: b, label: b }))]} />
              <ChipSelect icon="vial" label="Form" value={f.form} onChange={set('form')} options={[...anyOpt('All'), ...options.forms.map((b) => ({ value: b, label: b }))]} />
              <ChipSelect icon="sort" label="Sort" value={f.sort} onChange={set('sort')} options={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))} />
              <div className="fview" role="group" aria-label="Layout">
                <button type="button" className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')} aria-label="List view"><Ico name="list" size={17} /></button>
                <button type="button" className={view === 'grid' ? 'on' : ''} aria-pressed={view === 'grid'} onClick={() => setView('grid')} aria-label="Grid view"><Ico name="grid" size={17} /></button>
              </div>
            </div>
            {options.keyBenefits.length > 0 && (
              <div className="kbenefits">
                <span className="kbenefits-label"><Ico name="star" size={13} /> Key benefits</span>
                <div className="kbenefits-row">
                  {options.keyBenefits.map((b) => (
                    <button
                      type="button"
                      key={b}
                      className={`btag btag-btn btag-${tagTone(b)} ${f.benefit === b ? 'on' : ''}`}
                      aria-pressed={f.benefit === b}
                      onClick={() => set('benefit')(f.benefit === b ? 'any' : b)}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                {dirty && <button type="button" className="freset" onClick={() => setF(DEFAULTS)}>Clear all</button>}
              </div>
            )}
          </div>

          {view === 'list' ? (
            <div className="ptable" role="table" aria-label="Peptides">
              <div className="pt-head" role="row">
                <span role="columnheader"><Ico name="flask" size={14} /> Peptide &amp; key benefits</span>
                <span role="columnheader">Vendors</span>
                <span role="columnheader">Variants</span>
                <span role="columnheader">Intake &amp; form</span>
                <span role="columnheader">Price</span>
                <span role="columnheader"><span className="sr-only">Open</span></span>
              </div>
              {rows.map((p) => (
                <div className="pt-row" role="row" key={p._id}>
                  <div className="pt-main" role="cell">
                    <Link to={peptidePath(p.slug)} className="pt-art" tabIndex={-1} aria-hidden="true"><VialArt peptide={p} size={72} /></Link>
                    <div className="pt-info">
                      <div className="pt-title">
                        <Link to={peptidePath(p.slug)} className="pt-name">{p.name}</Link>
                        <CoaBadge n={p.coaCount} />
                      </div>
                      <BenefitTags tags={p.benefits} />
                    </div>
                  </div>
                  <div className="pt-vendors" role="cell"><VendorStack vendors={p.vendors} /></div>
                  <div className="pt-sizes" role="cell"><SizePills sizes={p.sizes} /></div>
                  <div className="pt-intake" role="cell"><IntakeChips intake={p.intake} forms={p.forms} /></div>
                  <div className="pt-price" role="cell"><PriceCell p={p} /></div>
                  <div className="pt-go" role="cell"><PeptideViewLink slug={p.slug} /></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="vgrid">
              {rows.map((p) => (
                <article className="vcard pcard" key={p._id}>
                  <div className="pcard-head">
                    <VialArt peptide={p} size={64} />
                    <div className="pt-info">
                      <Link to={peptidePath(p.slug)} className="pt-name">{p.name}</Link>
                      <CoaBadge n={p.coaCount} />
                    </div>
                  </div>
                  <BenefitTags tags={p.benefits} max={4} />
                  <SizePills sizes={p.sizes} max={5} />
                  <div className="pcard-foot">
                    <PriceCell p={p} />
                    <VendorStack vendors={p.vendors} max={3} />
                  </div>
                  <PeptideViewLink slug={p.slug} className="btn btn-primary pv-btn pv-block" />
                </article>
              ))}
            </div>
          )}

          {!rows.length && (
            <div className="table-empty">
              {all.length ? 'No peptides match those filters.' : 'No peptides have been added yet.'}{' '}
              {dirty && <button type="button" className="btn-link" onClick={() => setF(DEFAULTS)}>Clear filters</button>}
            </div>
          )}
          <p className="small muted" style={{ marginTop: 12 }}>
            Showing {rows.length} of {all.length} peptides. Prices include each vendor’s percentage code where one exists. For research use only.
          </p>
        </div>
      </div>
      <div style={{ height: 96 }} />
    </>
  );
}
