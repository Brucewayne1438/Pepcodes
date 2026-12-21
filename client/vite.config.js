import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const api = 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  // Server-render bundle: include libraries that only ship CommonJS, so Node can import the bundle
  ssr: { noExternal: ['react-helmet-async', 'marked', 'dompurify'] },
  build: {
    target: ['es2019', 'safari13', 'chrome80', 'firefox78', 'edge88'], // older iPhones & Android WebViews
    cssTarget: ['safari13', 'chrome80'],
    rollupOptions: {
      output: {
        // Libraries change rarely: keep them in their own long-cached file, separate from page code
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run)[\\/]/.test(id)) return 'react';
          if (/[\\/](marked|dompurify)[\\/]/.test(id)) return 'content';
          return 'vendor';
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': api,
      '/go': api,
      '/uploads': api,
      '/sitemap.xml': api,
      '/robots.txt': api,
    },
  },
});
