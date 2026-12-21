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
