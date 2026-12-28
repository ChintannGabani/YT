// Builds the page into dist/. The Node server shows it. "npm run dev" starts this page on port 4401 with live reload, and the server on port 4400 for the data.
import react from '@vitejs/plugin-react';
import { defineConfig, type ProxyOptions } from 'vite';

const at = `127.0.0.1:${process.env.SUTRADHAR_PORT ?? 4400}`, toServer: ProxyOptions = { target: `http://${at}`, configure: p => { p.on('proxyReq', r => { r.removeHeader('origin'); r.setHeader('host', at); }); } };
export default defineConfig({
  root: 'client', plugins: [react()], build: { outDir: '../dist', emptyOutDir: true, assetsInlineLimit: 0, target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { host: '127.0.0.1', port: 4401, proxy: { '/api': toServer, '/media': toServer } },
});
