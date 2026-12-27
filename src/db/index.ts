import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export function resolveDbConfig() {
  const usingSupabaseVars = Boolean(
    (process.env['SUPABASE_DB_HOST'] || '').trim() &&
      (process.env['SUPABASE_DB_USER'] || '').trim() &&
      process.env['SUPABASE_DB_PASSWORD'],
  );

  // Optional DATABASE_URL fallback (e.g. single Supabase connection string on Netlify)
  let parsedDbUrl: URL | null = null;
  if (!usingSupabaseVars && !(process.env['SQL_HOST'] || '').trim()) {
    const rawUrl = (process.env['DATABASE_URL'] || '').trim();
    if (rawUrl) {
      try {
        parsedDbUrl = new URL(rawUrl);
      } catch {
        parsedDbUrl = null;
      }
    }
  }

  const host = (
    usingSupabaseVars
      ? process.env['SUPABASE_DB_HOST']
      : (process.env['SQL_HOST'] || parsedDbUrl?.hostname || '')
  )!.trim();
  const database = (
    usingSupabaseVars
      ? process.env['SUPABASE_DB_NAME'] || 'postgres'
      : process.env['SQL_DB_NAME'] ||
        (parsedDbUrl?.pathname ? decodeURIComponent(parsedDbUrl.pathname.replace(/^\//, '')) : '')
  ).trim();
  const user = (
    usingSupabaseVars
      ? process.env['SUPABASE_DB_USER']
      : process.env['SQL_USER'] || (parsedDbUrl?.username ? decodeURIComponent(parsedDbUrl.username) : '')
  )!.trim();
  const password = usingSupabaseVars
    ? process.env['SUPABASE_DB_PASSWORD'] || ''
    : process.env['SQL_PASSWORD'] ||
      (parsedDbUrl?.password ? decodeURIComponent(parsedDbUrl.password) : '');

  const rawPort = usingSupabaseVars
    ? process.env['SUPABASE_DB_PORT'] || process.env['SQL_PORT'] || '5432'
    : process.env['SQL_PORT'] || parsedDbUrl?.port || '5432';
  const parsedPort = Number(rawPort);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 5432;

  const isUnixSocket = host.startsWith('/');
  const sslSetting = usingSupabaseVars
    ? process.env['SUPABASE_DB_SSL'] || process.env['SQL_SSL']
    : process.env['SQL_SSL'];
  const sslEnabled =
    sslSetting === 'false' ? false : sslSetting === 'true' || !isUnixSocket;
  const isSupabase = usingSupabaseVars || host.toLowerCase().includes('supabase');

  return {
    host,
    database,
    user,
    password,
    port,
    isUnixSocket,
    sslEnabled,
    isSupabase,
    usingSupabaseVars,
    mode: isSupabase ? 'supabase' : isUnixSocket ? 'cloudsql-socket' : 'tcp-postgres',
  };
}

export function getDbConnectionMeta() {
  const cfg = resolveDbConfig();
  return {
    hostConfigured: Boolean(cfg.host),
    isUnixSocket: cfg.isUnixSocket,
    isSupabase: cfg.isSupabase,
    port: cfg.port,
    sslEnabled: cfg.sslEnabled,
    mode: cfg.mode,
  };
}

export const createPool = () => {
  if (!global._postgresPool) {
    const cfg = resolveDbConfig();

    global._postgresPool = new Pool({
      host: cfg.host,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      ...(cfg.isUnixSocket ? {} : { port: cfg.port }),
      ssl: cfg.sslEnabled
        ? { rejectUnauthorized: process.env['SQL_SSL_REJECT_UNAUTHORIZED'] === 'true' }
        : false,
      max: process.env['NETLIFY'] ? 3 : 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
