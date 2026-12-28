import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function stripEnvValue(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function isServerlessRuntime(): boolean {
  return Boolean(process.env['NETLIFY'] || process.env['AWS_LAMBDA_FUNCTION_NAME']);
}

export function resolveDbConfig() {
  const supabaseHost = stripEnvValue(process.env['SUPABASE_DB_HOST']).replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const supabaseUser = stripEnvValue(process.env['SUPABASE_DB_USER']);
  const supabasePassword = stripEnvValue(process.env['SUPABASE_DB_PASSWORD']);

  const usingSupabaseVars = Boolean(supabaseHost && supabaseUser && supabasePassword);

  const sqlHost = stripEnvValue(process.env['SQL_HOST']);

  // Optional DATABASE_URL fallback (e.g. single Supabase connection string on Netlify)
  let parsedDbUrl: URL | null = null;
  if (!usingSupabaseVars && !sqlHost) {
    const rawUrl = stripEnvValue(process.env['DATABASE_URL']);
    if (rawUrl) {
      try {
        parsedDbUrl = new URL(rawUrl);
      } catch {
        parsedDbUrl = null;
      }
    }
  }

  const host = usingSupabaseVars
    ? supabaseHost
    : sqlHost || parsedDbUrl?.hostname || '';
  const database = usingSupabaseVars
    ? stripEnvValue(process.env['SUPABASE_DB_NAME']) || 'postgres'
    : stripEnvValue(process.env['SQL_DB_NAME']) ||
      (parsedDbUrl?.pathname ? decodeURIComponent(parsedDbUrl.pathname.replace(/^\//, '')) : '');
  const user = usingSupabaseVars
    ? supabaseUser
    : stripEnvValue(process.env['SQL_USER']) ||
      (parsedDbUrl?.username ? decodeURIComponent(parsedDbUrl.username) : '');
  const password = usingSupabaseVars
    ? supabasePassword
    : stripEnvValue(process.env['SQL_PASSWORD']) ||
      (parsedDbUrl?.password ? decodeURIComponent(parsedDbUrl.password) : '');

  const rawPort = usingSupabaseVars
    ? stripEnvValue(process.env['SUPABASE_DB_PORT']) || stripEnvValue(process.env['SQL_PORT']) || '5432'
    : stripEnvValue(process.env['SQL_PORT']) || parsedDbUrl?.port || '5432';
  const parsedPort = Number(rawPort);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 5432;

  const isUnixSocket = host.startsWith('/');
  const sslSetting = usingSupabaseVars
    ? stripEnvValue(process.env['SUPABASE_DB_SSL']) || stripEnvValue(process.env['SQL_SSL'])
    : stripEnvValue(process.env['SQL_SSL']);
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

/**
 * Maps database connection / schema errors into safe, actionable user-facing messages
 * without exposing passwords, hosts, SQL statements, or stack traces.
 */
export function describeDatabaseError(error: unknown): { status: number; message: string } | null {
  const cfg = resolveDbConfig();
  if (!cfg.host || !cfg.user || !cfg.password) {
    return {
      status: 503,
      message:
        'Database is not configured on this deployment yet. Add SUPABASE_DB_HOST, SUPABASE_DB_USER, and SUPABASE_DB_PASSWORD (or DATABASE_URL) in Netlify → Site configuration → Environment variables, then redeploy.',
    };
  }

  const errObj = error && typeof error === 'object' ? (error as { code?: unknown; cause?: { code?: unknown }; message?: unknown }) : null;
  const code = String(errObj?.code || errObj?.cause?.code || '');
  const msg = String(errObj?.message || '');

  if (
    code === 'ECONNREFUSED' ||
    code === 'ETIMEDOUT' ||
    code === 'ENETUNREACH' ||
    code === 'EHOSTUNREACH' ||
    code === 'ENOTFOUND' ||
    code === 'EAI_AGAIN' ||
    code === 'ENETDOWN' ||
    code === '57P03' ||
    /timeout exceeded when trying to connect|Connection terminated unexpectedly/i.test(msg)
  ) {
    return {
      status: 503,
      message:
        'Cannot reach the database from this server. If using Supabase on Netlify, use the IPv4 Pooler host (pooler.supabase.com) instead of the direct db.* host, and verify your Netlify environment variables.',
    };
  }

  if (code === '28P01' || code === '28000' || /password authentication failed/i.test(msg)) {
    return {
      status: 503,
      message:
        'Database login failed. Please double-check your database username and password in Netlify environment variables and redeploy.',
    };
  }

  if (code === '42P01' || /relation ".*" does not exist/i.test(msg)) {
    return {
      status: 503,
      message:
        'Database tables are missing on this database. Please confirm Netlify points to the same Supabase database used by your app.',
    };
  }

  if (
    code === 'SELF_SIGNED_CERT_IN_CHAIN' ||
    code === 'ERR_TLS_CERT_ALTNAME_INVALID' ||
    /no pg_hba\.conf entry|SSL/i.test(msg)
  ) {
    return {
      status: 503,
      message:
        'Database SSL connection failed. Please verify SSL settings and connection pooler host in your Netlify environment variables.',
    };
  }

  return null;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const cfg = resolveDbConfig();
    const serverless = isServerlessRuntime();

    global._postgresPool = new Pool({
      host: cfg.host || undefined,
      user: cfg.user || undefined,
      password: cfg.password || undefined,
      database: cfg.database || undefined,
      ...(cfg.isUnixSocket ? {} : { port: cfg.port }),
      ssl: cfg.sslEnabled
        ? { rejectUnauthorized: process.env['SQL_SSL_REJECT_UNAUTHORIZED'] === 'true' }
        : false,
      max: serverless ? 3 : 10,
      idleTimeoutMillis: serverless ? 10000 : 30000,
      // Keep below Netlify's 10s default function timeout so clients get clean JSON instead of a 502 crash
      connectionTimeoutMillis: serverless ? 7000 : 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
