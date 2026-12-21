import { useEffect, useState, useCallback, useRef } from 'react';
import { api } from './api.js';
import { useSsr } from './ssr.js';

function seededState(entry) {
  if (!entry) return { data: null, error: null, loading: true };
  if (entry.error) return { data: null, error: entry.error, loading: false };
  return { data: entry.data, error: null, loading: false };
}

export function useFetch(url, deps = []) {
  const ssr = useSsr();
  const seed = url ? ssr?.data?.[url] : undefined;
  const [state, setState] = useState(() => seededState(seed));

  // Server pass: remember which data this page needs
  if (url && !seed && ssr?.pending) ssr.pending.add(url);

  // Data that came with the page HTML doesn't need fetching again
  const skipFirst = useRef(!!seed);

  const load = useCallback(() => {
    if (!url) return;
    if (skipFirst.current) {
      skipFirst.current = false;
      return;
    }
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    api.get(url)
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps]);

  useEffect(() => load(), [load]);

  return { ...state, reload: () => { skipFirst.current = false; return load(); }, setData: (data) => setState((s) => ({ ...s, data })) };
}
