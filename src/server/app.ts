import express, { type NextFunction, type Request, type Response } from 'express';
import { authRouter } from './routes/auth.ts';
import { publicRouter } from './routes/public.ts';
import { farmerRouter } from './routes/farmer.ts';
import { providerRouter } from './routes/provider.ts';
import { adminRouter } from './routes/admin.ts';
import { getDbConnectionMeta, isServerlessRuntime } from '../db/index.ts';

export function createApiApp(getMigrationState?: () => { migrated: boolean; skipped?: boolean }) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));
  app.use(express.urlencoded({ extended: true, limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    const meta = getDbConnectionMeta();
    const migrationState = getMigrationState?.() ?? { migrated: false };
    res.json({
      status: 'ok',
      service: 'dhartimitr',
      runtime: isServerlessRuntime() ? 'netlify-functions' : 'node',
      db: {
        mode: meta.mode,
        hostConfigured: meta.hostConfigured,
        port: meta.port,
        sslEnabled: meta.sslEnabled,
        migratedOnStart: migrationState.migrated,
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

  // Safe JSON error handler so API failures never crash the server or leak stack traces
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled API error:', err);
    if (res.headersSent) return;
    const status =
      err && typeof err === 'object' && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    const message =
      status < 500 && err instanceof Error
        ? err.message
        : 'A temporary server error occurred. Please try again.';
    res.status(status).json({ error: message });
  });

  return app;
}
