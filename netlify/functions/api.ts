import serverless from 'serverless-http';
import { createApiApp } from '../../src/server/app.ts';

const apiApp = createApiApp(() => ({ migrated: false, skipped: true }));

const serverlessHandler = serverless(apiApp, {
  // Normalize Netlify redirect paths so Express always sees /api/...
  request(req: { url?: string; path?: string }) {
    if (req.url && req.url.startsWith('/.netlify/functions/api')) {
      const stripped = req.url.slice('/.netlify/functions/api'.length);
      req.url = stripped.startsWith('/api')
        ? stripped
        : `/api${stripped.startsWith('/') ? '' : '/'}${stripped}`;
    }
  },
});

export const handler = async (event: unknown, context: unknown) => {
  // Reuse warm PostgreSQL pool across invocations instead of hanging on open sockets
  if (context && typeof context === 'object') {
    (context as { callbackWaitsForEmptyEventLoop?: boolean }).callbackWaitsForEmptyEventLoop = false;
  }
  return serverlessHandler(event as never, context as never);
};
