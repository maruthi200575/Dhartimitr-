import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createApiApp } from './src/server/app.ts';
import { getDbConnectionMeta } from './src/db/index.ts';
import { runSchemaMigrations } from './src/db/migrate.ts';
import { seedCoreCropsAndDiseases } from './src/db/seedCrops.ts';
import { seedOfficialSchemes } from './src/db/seedSchemes.ts';
import { seedCategoriesAndDemoServices } from './src/db/seedServices.ts';
import { isLiveFeedConfigured, syncLiveMarketPrices } from './src/server/agmarknet.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  let lastMigrationState: { migrated: boolean; skipped?: boolean } = { migrated: false };
  const app = createApiApp(() => lastMigrationState);

  if (!isProduction) {
    // HMR WebSocket is disabled in the preview proxy; serve a WebSocket-free
    // /@vite/client implementing style injection and no-op hot-context APIs.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const hashIdx = url.indexOf('#');
  const hash = hashIdx >= 0 ? url.slice(hashIdx) : '';
  const queryIdx = url.indexOf('?');
  const search = queryIdx >= 0 ? url.slice(queryIdx, hashIdx >= 0 ? hashIdx : undefined) : '';
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + hash;
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          } else if (filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  lastMigrationState = await runSchemaMigrations({ onlyTcp: true });
  await seedCoreCropsAndDiseases({ onlyTcp: true });
  await seedOfficialSchemes({ onlyTcp: true });
  await seedCategoriesAndDemoServices({ onlyTcp: true });

  app.listen(PORT, '0.0.0.0', () => {
    const meta = getDbConnectionMeta();
    console.log(
      `DartiMitr server running on http://0.0.0.0:${PORT} (db=${meta.mode}, port=${meta.port}, ssl=${meta.sslEnabled})`,
    );
    if (isLiveFeedConfigured()) {
      void syncLiveMarketPrices({ force: true }).catch(() => {});
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start DartiMitr server:', err);
  process.exit(1);
});
