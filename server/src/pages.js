import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sitePaths } from './seo.js';

/*
 * Static page files: every public page is written to its own HTML file, at its own address.
 *
 *   /                                    → client/dist-pages/index.html
 *   /vendors                             → client/dist-pages/vendors/index.html
 *   /vendors/hlx-labs                    → client/dist-pages/vendors/hlx-labs/index.html
 *   /coupons/hlx-labs-discount-code      → client/dist-pages/coupons/hlx-labs-discount-code/index.html
 *   /peptides/bpc-157                    → client/dist-pages/peptides/bpc-157/index.html
 *   /about                               → client/dist-pages/about/index.html
 *   (unknown address)                    → client/dist-pages/404.html
 *
 * Each file is a complete page: its own <title>, description, canonical link, content and links.
 * The server sends these files directly; they are rebuilt automatically after every admin edit.
 * The folder (plus client/dist/assets) can also be uploaded to any static host.
 */

export const PAGES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist-pages');

/** File that holds the page for a URL path, or null if the path is not a plain page address. */
export function fileForPath(urlPath) {
  if (!/^\/[a-z0-9\-/]*$/i.test(urlPath) || urlPath.includes('..')) return null;
  const clean = urlPath.replace(/\/+$/, '');
  return path.join(PAGES_DIR, clean, 'index.html');
}

/**
 * Writes every page. `htmlFor(url)` must return { status, html } for one address.
 * Writes into a temporary folder first, then swaps it in, so visitors never see a half-written site
 * and pages that no longer exist (deleted vendors, guides…) disappear.
 */
export async function generatePages(htmlFor, { log = console.log } = {}) {
  const started = Date.now();
  const tmp = `${PAGES_DIR}.tmp`;
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });

  const paths = [...new Set(await sitePaths({ includeNoindex: true }))];
  let written = 0;
  const failed = [];
  for (const p of paths) {
    try {
      const { status, html } = await htmlFor(p);
      if (status !== 200) { failed.push(`${p} (${status})`); continue; }
      const file = path.join(tmp, p.replace(/\/+$/, ''), 'index.html');
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, html);
      written++;
    } catch (e) {
      failed.push(`${p} (${e.message})`);
    }
  }
  try {
    const nf = await htmlFor('/__page-not-found__');
    fs.writeFileSync(path.join(tmp, '404.html'), nf.html);
  } catch { /* the server renders 404s itself if this is missing */ }

  // Swap the new folder in
  const old = `${PAGES_DIR}.old`;
  const rm = (d) => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  try {
    rm(old);
    if (fs.existsSync(PAGES_DIR)) fs.renameSync(PAGES_DIR, old);
    fs.renameSync(tmp, PAGES_DIR);
    rm(old);
  } catch {
    // Synced folders (OneDrive, Dropbox) can briefly lock folders against renaming: copy instead
    if (!fs.existsSync(PAGES_DIR) && fs.existsSync(old)) { try { fs.renameSync(old, PAGES_DIR); } catch { /* copied over below */ } }
    rm(PAGES_DIR);
    fs.cpSync(tmp, PAGES_DIR, { recursive: true });
    rm(tmp);
    rm(old);
  }

  log(`[pages] wrote ${written} HTML files to client/dist-pages in ${Date.now() - started} ms${failed.length ? `; skipped: ${failed.join(', ')}` : ''}`);
  return { written, failed, paths };
}

/** Rebuilds the page files shortly after content changes (several quick edits = one rebuild). */
export function makeScheduler(run, delayMs = 2500) {
  let timer = null;
  let running = false;
  let again = false;
  const fire = async () => {
    timer = null;
    if (running) { again = true; return; }
    running = true;
    try { await run(); } catch (e) { console.error('[pages] rebuild failed:', e.message); }
    running = false;
    if (again) { again = false; schedule(); }
  };
  const schedule = () => { clearTimeout(timer); timer = setTimeout(fire, delayMs); };
  return schedule;
}
