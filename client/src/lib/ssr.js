import { createContext, useContext } from 'react';

/**
 * Server-side rendering support.
 * On the server: { data, pending:Set, status } — components register the API URLs they need in `pending`,
 * the server fetches them and renders again with `data` filled in, so the HTML sent to Google is complete.
 * In the browser: { data } seeded from window.__DATA__ for the first render only (so hydration matches).
 */
export const DataCtx = createContext(null);
export const useSsr = () => useContext(DataCtx);

/** The site's own origin, e.g. https://example.com, in the browser and during server rendering. */
export function siteOrigin() {
  if (typeof window !== 'undefined') return window.location.origin;
  return globalThis.__SSR_ORIGIN__ || '';
}

/**
 * Full public URL for a page path. On the static (GitHub Pages) build every page lives at "/path/",
 * so canonical links, og:url and breadcrumbs use the trailing slash (no redirect for Google to follow).
 */
export function pageUrl(path = '/') {
  const p = path.split('?')[0] || '/';
  const isStatic = import.meta.env?.VITE_STATIC === '1';
  const withSlash = isStatic && p !== '/' && !p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p) ? `${p}/` : p;
  return siteOrigin() + withSlash;
}

/** Meta descriptions: Google shows about 155–160 characters; longer ones are cut at a word boundary. */
export function trimDescription(text = '', max = 158) {
  const t = String(text).replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:–—-]+$/, '')}…`;
}
