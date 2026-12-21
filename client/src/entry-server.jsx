import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.jsx';
import { DataCtx } from './lib/ssr.js';

/** Renders one URL to HTML. `ctx` = { data, pending, status } (see lib/ssr.js). */
export function render(url, ctx) {
  const helmetContext = {};
  const html = renderToString(
    <DataCtx.Provider value={ctx}>
      <HelmetProvider context={helmetContext}>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </HelmetProvider>
    </DataCtx.Provider>
  );
  const h = helmetContext.helmet;
  const head = h ? [h.title, h.meta, h.link, h.script].map((x) => x.toString()).join('\n    ') : '';
  return { html, head };
}
