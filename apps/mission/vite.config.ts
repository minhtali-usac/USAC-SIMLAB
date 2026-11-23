import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const sharedPortalPublic = path.resolve(import.meta.dirname, '../portal/public');

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

/**
 * Dev-only middleware that serves shared textures, images and logo from `apps/portal/public`
 * without duplicating binary assets into `apps/mission/public`.
 * In the assembled production site, `/mission/` sits inside `apps/portal/dist/` so relative
 * `../tex/*`, `../img/*` and `../usac-logo.png` URLs resolve directly to the shared files.
 */
function serveSharedPortalAssets(): Plugin {
  return {
    name: 'usac-shared-portal-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url ?? '').split('?')[0];
        if (!cleanUrl.startsWith('/tex/') && !cleanUrl.startsWith('/img/') && cleanUrl !== '/usac-logo.png') {
          return next();
        }
        const candidate = path.resolve(sharedPortalPublic, cleanUrl.replace(/^\/+/, ''));
        if (!candidate.startsWith(sharedPortalPublic) || !fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
          return next();
        }
        const ext = path.extname(candidate).toLowerCase();
        res.setHeader('Content-Type', MIME[ext] ?? 'application/octet-stream');
        fs.createReadStream(candidate).pipe(res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), serveSharedPortalAssets()],
  // relative base so the static build works cleanly at /mission/ or any subpath
  base: './',
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          katex: ['katex'],
        },
      },
    },
  },
});
