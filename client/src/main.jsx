import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.jsx';
import { DataCtx } from './lib/ssr.js';
import './styles/base.css';

// Data the server used to render this page (production). Used for the first render only.
const seed = { data: window.__DATA__ || {} };

function Root() {
  // After the first render, pages fetch fresh data as you navigate.
  useEffect(() => { seed.data = {}; }, []);
  return (
    <DataCtx.Provider value={seed}>
      <HelmetProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </HelmetProvider>
    </DataCtx.Provider>
  );
}

const root = document.getElementById('root');
const app = (
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);

// Server-rendered page: attach to the existing HTML. Otherwise (dev, admin): render from scratch.
if (root.hasChildNodes()) ReactDOM.hydrateRoot(root, app);
else ReactDOM.createRoot(root).render(app);
