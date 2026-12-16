import fs from 'node:fs';
import path from 'node:path';

const shared = path.resolve(import.meta.dirname, '../apps/portal/public');
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

/**
 * Vite plugin for the labs, dev server only: serves /tex, /img and the logo from apps/portal/public.
 * On the assembled site a lab sits in a sub-folder of the portal, so `../tex/…` resolves without it.
 */
export function sharedPortalAssets() {
  return {
    name: 'usac-shared-portal-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/tex/') && !url.startsWith('/img/') && url !== '/usac-logo.png') return next();
        const file = path.resolve(shared, `.${url}`);
        if (!file.startsWith(shared + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
        res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream');
        fs.createReadStream(file).pipe(res);
      });
    },
  };
}
