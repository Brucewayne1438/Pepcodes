import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { api } from '../lib/api.js';
import { md, fillTokens } from '../lib/util.js';

export function TopBar({ title, children }) {
  return (
    <div className="adm-top">
      <h1>{title}</h1>
      <div className="adm-top-actions">{children}</div>
    </div>
  );
}

/* ---------- Toast ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [t, setT] = useState(null);
  const timer = useRef();
  const show = useCallback((msg, kind = 'ok') => {
    setT({ msg, kind });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setT(null), 2600);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {t && <div className={`adm-toast ${t.kind === 'err' ? 'err' : ''}`} role="status">{t.msg}</div>}
    </ToastCtx.Provider>
  );
}

/* ---------- Nested form state ---------- */
export function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}

export function setPath(obj, path, value) {
  const keys = path.split('.');
  const clone = Array.isArray(obj) ? [...obj] : { ...obj };
  let cur = clone;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    cur[k] = Array.isArray(cur[k]) ? [...cur[k]] : { ...(cur[k] || {}) };
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
  return clone;
}

export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const set = useCallback((path, v) => {
    setValues((prev) => setPath(prev, path, v));
    setDirty(true);
  }, []);
  const bind = (path) => ({
    value: getPath(values, path) ?? '',
    onChange: (e) => set(path, e.target.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value),
  });
  const reset = (v) => { setValues(v); setDirty(false); };
  return { values, set, bind, reset, dirty, setDirty };
}

/* ---------- Primitives ---------- */
export function Field({ label, hint, children, counter }) {
  return (
    <div className="field">
      {(label || counter) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          {label && <label className="field-label">{label}</label>}
          {counter}
        </div>
      )}
      {children}
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function Input({ label, hint, mono, ...p }) {
  return (
    <Field label={label} hint={hint}>
      <input className={`input ${mono ? 'input-mono' : ''}`} {...p} />
    </Field>
  );
}

export function Textarea({ label, hint, rows = 4, code, ...p }) {
  return (
    <Field label={label} hint={hint}>
      <textarea className={`textarea ${code ? 'code' : ''}`} rows={rows} {...p} />
    </Field>
  );
}

export function Select({ label, hint, options, ...p }) {
  return (
    <Field label={label} hint={hint}>
      <select className="select" {...p}>
        {options.map((o) => (
          <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
        ))}
      </select>
    </Field>
  );
}

export function Toggle({ label, checked, onChange }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" />
      {label}
    </label>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs-a" role="tablist">
      {tabs.map(([k, label]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Markdown({ label, hint, value, onChange, rows = 8 }) {
  const [preview, setPreview] = useState(false);
  return (
    <Field
      label={label}
      hint={hint || 'Markdown: **bold**, *italic*, ## Heading, - list, [link](https://…)'}
      counter={
        <div className="md-tabs">
          <button type="button" className={!preview ? 'on' : ''} onClick={() => setPreview(false)}>Write</button>
          <button type="button" className={preview ? 'on' : ''} onClick={() => setPreview(true)}>Preview</button>
        </div>
      }
    >
      {preview ? (
        <div className="md-preview prose" dangerouslySetInnerHTML={md(value)} />
      ) : (
        <textarea className="textarea" rows={rows} value={value || ''} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

export function ImageField({ label, hint, value, onChange }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const inputRef = useRef();
  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const { url } = await api.upload(file);
      onChange(url);
      toast('Image uploaded');
    } catch (e) {
      toast(e.message, 'err');
    } finally {
      setBusy(false);
      inputRef.current.value = '';
    }
  };
  return (
    <Field label={label} hint={hint}>
      <div className="image-field">
        <div className="image-preview" style={value ? { backgroundImage: `url("${value}")` } : undefined} />
        <input className="input" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="https://… or upload" />
        <button type="button" className="abtn" onClick={() => inputRef.current.click()} disabled={busy}>
          {busy ? 'Uploading…' : 'Upload'}
        </button>
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files[0])} />
      </div>
    </Field>
  );
}

const Up = () => <svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 9.5v-7M2.5 6 6 2.5 9.5 6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Down = () => <svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 2.5v7M2.5 6 6 9.5 9.5 6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const X = () => <svg width="12" height="12" viewBox="0 0 12 12"><path d="m3 3 6 6M9 3 3 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>;

function move(arr, i, d) {
  const next = [...arr];
  const j = i + d;
  if (j < 0 || j >= next.length) return next;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function ItemTools({ list, i, onChange }) {
  return (
    <div className="repeater-tools">
      <button type="button" className="icon-btn" disabled={i === 0} onClick={() => onChange(move(list, i, -1))} aria-label="Move up"><Up /></button>
      <button type="button" className="icon-btn" disabled={i === list.length - 1} onClick={() => onChange(move(list, i, 1))} aria-label="Move down"><Down /></button>
      <button type="button" className="icon-btn" onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label="Remove"><X /></button>
    </div>
  );
}

/** A list of plain strings. */
export function StringList({ label, hint, value = [], onChange, placeholder, addLabel = 'Add item' }) {
  return (
    <Field label={label} hint={hint}>
      <div className="repeater">
        {value.map((v, i) => (
          <div className="repeater-row" key={i}>
            <input className="input" value={v} placeholder={placeholder} onChange={(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))} />
            <ItemTools list={value} i={i} onChange={onChange} />
          </div>
        ))}
        <div><button type="button" className="abtn abtn-sm" onClick={() => onChange([...value, ''])}>+ {addLabel}</button></div>
      </div>
    </Field>
  );
}

/** A list of objects with the given fields: [{key,label,type:'text'|'textarea'}] */
export function ObjectList({ label, hint, value = [], onChange, fields, addLabel = 'Add item', blank }) {
  const update = (i, k, v) => onChange(value.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <Field label={label} hint={hint}>
      <div className="repeater">
        {value.map((item, i) => (
          <div className="repeater-item" key={i}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="muted-sm">#{i + 1}</span>
              <ItemTools list={value} i={i} onChange={onChange} />
            </div>
            {fields.map((f) =>
              f.type === 'textarea' ? (
                <textarea key={f.key} className="textarea" rows={f.rows || 3} placeholder={f.label} value={item[f.key] || ''} onChange={(e) => update(i, f.key, e.target.value)} />
              ) : (
                <input key={f.key} className="input" placeholder={f.label} value={item[f.key] || ''} onChange={(e) => update(i, f.key, e.target.value)} />
              )
            )}
          </div>
        ))}
        <div>
          <button type="button" className="abtn abtn-sm" onClick={() => onChange([...value, blank || Object.fromEntries(fields.map((f) => [f.key, '']))])}>
            + {addLabel}
          </button>
        </div>
      </div>
    </Field>
  );
}

export const FaqList = (p) => (
  <ObjectList {...p} addLabel="Add question" fields={[{ key: 'q', label: 'Question' }, { key: 'a', label: 'Answer (markdown allowed)', type: 'textarea' }]} />
);

export const StepList = (p) => (
  <ObjectList {...p} addLabel="Add step" fields={[{ key: 'title', label: 'Title' }, { key: 'body', label: 'Text', type: 'textarea', rows: 2 }]} />
);

export const LinkList = (p) => (
  <ObjectList {...p} addLabel="Add link" fields={[{ key: 'label', label: 'Label' }, { key: 'href', label: 'URL or /path' }]} />
);

/* ---------- SEO editor with Google preview ---------- */
function Counter({ n, max }) {
  return <span className={`counter ${n > max ? 'warn' : ''}`}>{n} / {max}</span>;
}

export function SerpPreview({ title, description, path }) {
  const host = typeof window !== 'undefined' ? window.location.host : 'example.com';
  return (
    <div className="serp" aria-label="Search result preview">
      <div className="serp-url">{host} <span>› {path.replace(/^\//, '').replace(/\//g, ' › ') || ''}</span></div>
      <div className="serp-title">{title || 'Page title'}</div>
      <div className="serp-desc">{description || 'Add a meta description to control the snippet search engines show.'}</div>
    </div>
  );
}

export function SeoFields({ form, prefix = 'seo', path, fallbackTitle, fallbackDescription, ctx }) {
  const t = getPath(form.values, `${prefix}.title`) || '';
  const d = getPath(form.values, `${prefix}.description`) || '';
  const shownTitle = fillTokens(t || fallbackTitle || '', ctx);
  const shownDesc = fillTokens(d || fallbackDescription || '', ctx);
  return (
    <div className="fstack">
      <SerpPreview title={shownTitle} description={shownDesc} path={path} />
      <Field
        label="SEO title"
        hint={<>Leave empty to use the default. Tokens: <code>{'{month}'}</code> <code>{'{year}'}</code> <code>{'{brand}'}</code> <code>{'{discount}'}</code></>}
        counter={<Counter n={shownTitle.length} max={60} />}
      >
        <input className="input" {...form.bind(`${prefix}.title`)} placeholder={fallbackTitle} />
      </Field>
      <Field label="Meta description" counter={<Counter n={shownDesc.length} max={160} />}>
        <textarea className="textarea" rows={3} {...form.bind(`${prefix}.description`)} placeholder={fallbackDescription} />
      </Field>
      <div className="frow">
        <Input label="Keywords" hint="Comma separated (optional)" {...form.bind(`${prefix}.keywords`)} />
        <Input label="Canonical URL" hint="Only if this page duplicates another" {...form.bind(`${prefix}.canonical`)} />
      </div>
      <ImageField label="Social share image" hint="1200 × 630 recommended" value={getPath(form.values, `${prefix}.ogImage`)} onChange={(v) => form.set(`${prefix}.ogImage`, v)} />
      <Toggle label="Hide from search engines (noindex)" checked={getPath(form.values, `${prefix}.noindex`)} onChange={(v) => form.set(`${prefix}.noindex`, v)} />
    </div>
  );
}

export function Modal({ title, onClose, children, footer }) {
  return (
    <div className="adm-modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="adm-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="adm-modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <div className="adm-modal-body">{children}</div>
        {footer && <div className="adm-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Thumb({ src, name, size = 32 }) {
  const ini = (name || '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return src ? (
    <span className="logo" style={{ '--s': `${size}px` }}><img src={src} alt="" /></span>
  ) : (
    <span className="logo logo-mono" style={{ '--s': `${size}px` }}>{ini}</span>
  );
}
