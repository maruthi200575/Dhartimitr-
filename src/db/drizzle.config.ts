import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const usingSupabaseVars = Boolean(
  (process.env['SUPABASE_DB_HOST'] || '').trim() &&
    (process.env['SUPABASE_DB_USER'] || '').trim() &&
    process.env['SUPABASE_DB_PASSWORD'],
);

const sqlHost = (
  usingSupabaseVars ? process.env['SUPABASE_DB_HOST'] : process.env['SQL_HOST'] || ''
)!.trim();
const sqlDbName = (
  usingSupabaseVars
    ? process.env['SUPABASE_DB_NAME'] || 'postgres'
    : process.env['SQL_DB_NAME'] || ''
).trim();
const user = (
  usingSupabaseVars
    ? process.env['SUPABASE_DB_USER']
    : process.env['SQL_USER'] || process.env['SQL_ADMIN_USER'] || ''
)!.trim();
const password = usingSupabaseVars
  ? process.env['SUPABASE_DB_PASSWORD'] || ''
  : process.env['SQL_PASSWORD'] || process.env['SQL_ADMIN_PASSWORD'] || '';

const parsedPort = Number(
  usingSupabaseVars
    ? process.env['SUPABASE_DB_PORT'] || process.env['SQL_PORT'] || 5432
    : process.env['SQL_PORT'] || 5432,
);
const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 5432;
const isUnixSocket = sqlHost.startsWith('/');
const sslSetting = usingSupabaseVars
  ? process.env['SUPABASE_DB_SSL'] || process.env['SQL_SSL']
  : process.env['SQL_SSL'];
const sslEnabled =
  sslSetting === 'false' ? false : sslSetting === 'true' || !isUnixSocket;

if (!sqlHost) throw new Error('SUPABASE_DB_HOST or SQL_HOST must be set.');
if (!sqlDbName) throw new Error('SUPABASE_DB_NAME or SQL_DB_NAME must be set.');
if (!user) throw new Error('SUPABASE_DB_USER or SQL_USER must be set.');
if (!password) throw new Error('SUPABASE_DB_PASSWORD or SQL_PASSWORD must be set.');

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: {
    host: sqlHost,
    ...(isUnixSocket ? {} : { port }),
    user,
    password,
    database: sqlDbName,
    ssl: sslEnabled
      ? { rejectUnauthorized: process.env['SQL_SSL_REJECT_UNAUTHORIZED'] === 'true' }
      : false,
  },
  verbose: true,
});
