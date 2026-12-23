import { marked } from 'marked';
import DOMPurify from 'dompurify';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function fillTokens(str, ctx = {}) {
  // The site shows no dates: {month} and {year} resolve to nothing, and leftover separators are tidied
  const base = { month: '', year: '', ...ctx };
  return String(str || '')
    .replace(/\{(\w+)\}/g, (m, k) => (base[k] != null ? String(base[k]) : m))
    .replace(/\(\s*\)/g, '')
    .replace(/\s+[–—-]\s*(?=$|[|:])/g, '')
    .replace(/\s+([,):|])/g, (m, c) => (c === '|' ? ' |' : c))
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// DOMPurify needs a browser DOM. During server rendering, strip the dangerous parts instead
// (all markdown here is written by admins; the browser re-sanitizes with DOMPurify).
function clean(html) {
  if (typeof DOMPurify.sanitize === 'function' && DOMPurify.isSupported !== false) return DOMPurify.sanitize(html);
  return html
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|iframe|object|embed)\b[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["']?)\s*javascript:[^"'\s>]*\2/gi, '$1="#"');
}

export function md(src) {
  return { __html: clean(marked.parse(String(src || ''), { breaks: false })) };
}

/** Inline markdown only — lets admins write *italic* accents in headings. */
export function mdInline(src) {
  return { __html: clean(marked.parseInline(String(src || ''))) };
}

// Month and day only (no year). Used for coupon expiry dates; the site shows no update dates.
/** "Dec 23, 2026" — fixed time zone so the server-rendered and browser text match */
export const fmtDay = (d) => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' }) : '');

export function fmtDate(d, opts = { month: 'short', day: 'numeric' }) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', opts);
}

export function daysAgo(d) {
  if (!d) return null;
  return Math.floor((Date.now() - new Date(d).getTime()) / 864e5);
}

export function freshness(d) {
  const n = daysAgo(d);
  if (n === null) return '';
  if (n <= 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n < 30) return `${n} days ago`;
  return fmtDate(d);
}

/** Coupon page — targets "brand coupon / discount code / promo code" searches */
export const brandPath = (slug) => `/coupons/${slug}-discount-code`;
/** Vendor review & prices page — targets "brand review / legit / prices / COA" searches */
export const vendorPath = (slug) => `/vendors/${slug}`;
// Static (GitHub Pages) build: redirect pages live at /go/<slug>/ (trailing slash keeps the query on static hosts)
export const IS_STATIC = import.meta.env.VITE_STATIC === '1';
export const goPath = (slug, couponId) => `/go/${slug}${IS_STATIC ? '/' : ''}${couponId ? `?c=${couponId}` : ''}`;
export const goListingPath = (slug, listingId) => `/go/${slug}${IS_STATIC ? '/' : ''}?l=${listingId}`;

/** Opens the visitor's email app with a ready-to-send message (static site: forms have no server). */
export function openEmailDraft(to, subject, body) {
  if (typeof window === 'undefined' || !to) return false;
  window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return true;
}

export const APPLIES = {
  sitewide: 'Sitewide',
  eligible: 'Eligible products',
  'first-order': 'First order',
  other: 'Special offer',
};

export function initials(name = '') {
  return name.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w[0] || '')).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
