const TOKEN_KEY = 'pc_admin_token';

export const auth = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request(method, url, body, { isForm } = {}) {
  const headers = {};
  const token = auth.get();
  if (token && url.startsWith('/api/admin')) headers.Authorization = `Bearer ${token}`;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    if (res.status === 401 && url.startsWith('/api/admin') && !url.includes('/auth/login')) {
      auth.clear();
      if (!location.pathname.startsWith('/admin/login')) location.assign('/admin/login');
    }
    throw err;
  }
  return data;
}

/* ---------- Static build (GitHub Pages): no server, data comes from exported JSON files ---------- */
const IS_STATIC = import.meta.env.VITE_STATIC === '1';

/** "/api/brands/hlx-labs" → "/api/brands/hlx-labs.json" (written by the static export) */
export const staticJsonPath = (u) => `${u.split('?')[0].replace(/\/$/, '')}.json`;

let searchIndex = null;
async function staticSearch(u) {
  const q = (new URLSearchParams(u.split('?')[1] || '').get('q') || '').trim().toLowerCase().slice(0, 80);
  if (!q) return { brands: [], posts: [], peptides: [] };
  searchIndex ||= await fetch('/api/search-index.json').then((r) => r.json());
  // Fields may be text or lists (e.g. a peptide's "aka" is text): check every value either way
  const has = (s) => [].concat(s ?? []).some((v) => String(v).toLowerCase().includes(q));
  return {
    brands: searchIndex.brands.filter((b) => has(b.name) || has(b.tagline) || has(b.codes)),
    posts: searchIndex.posts.filter((p) => has(p.title) || has(p.excerpt)).slice(0, 5),
    peptides: searchIndex.peptides.filter((p) => has(p.name) || has(p.aka) || has(p.benefits)).slice(0, 8),
  };
}

async function staticGet(u) {
  if (u.startsWith('/api/search')) return staticSearch(u);
  const res = await fetch(staticJsonPath(u));
  if (!res.ok) { const err = new Error(res.status === 404 ? 'Not found' : `Request failed (${res.status})`); err.status = res.status; throw err; }
  return res.json();
}

async function staticPost(u) {
  // Copy-code counter: nothing to record without a server
  if (/^\/api\/coupons\/[^/]+\/use$/.test(u)) return { ok: true };
  // Forms use the email fallback (see ContactForm / ListYourStore)
  const err = new Error('This form sends by email on this version of the site.');
  err.status = 503;
  err.staticSite = true;
  throw err;
}

export const api = {
  get: (u) => (IS_STATIC && u.startsWith('/api/') && !u.startsWith('/api/admin') ? staticGet(u) : request('GET', u)),
  post: (u, b) => (IS_STATIC && u.startsWith('/api/') && !u.startsWith('/api/admin') ? staticPost(u, b) : request('POST', u, b)),
  put: (u, b) => request('PUT', u, b),
  del: (u) => request('DELETE', u),
  upload: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('POST', '/api/admin/upload', fd, { isForm: true });
  },
};
