import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { authRouter } from './src/server/routes/auth.ts';
import { publicRouter } from './src/server/routes/public.ts';
import { farmerRouter } from './src/server/routes/farmer.ts';
import { providerRouter } from './src/server/routes/provider.ts';
import { adminRouter } from './src/server/routes/admin.ts';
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
  const app = express();
  app.use(express.json({ limit: '8mb' }));
  app.use(express.urlencoded({ extended: true, limit: '8mb' }));

  let lastMigrationState: { migrated: boolean; skipped?: boolean } = { migrated: false };

  app.get('/api/health', (_req, res) => {
    const meta = getDbConnectionMeta();
    res.json({
      status: 'ok',
      service: 'dartimitr',
      db: {
        mode: meta.mode,
        port: meta.port,
        sslEnabled: meta.sslEnabled,
        migratedOnStart: lastMigrationState.migrated,
      },
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/farmer', farmerRouter);
  app.use('/api/provider', providerRouter);
  app.use('/api/admin', adminRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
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
