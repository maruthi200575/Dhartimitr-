import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createPool, db, getDbConnectionMeta } from './index.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_FOLDER = path.resolve(__dirname, '../../drizzle');

export interface MigrationResult {
  mode: string;
  port: number;
  sslEnabled: boolean;
  migrated: boolean;
  skipped?: boolean;
  error?: string;
}

export async function runSchemaMigrations(options?: { onlyTcp?: boolean }): Promise<MigrationResult> {
  const meta = getDbConnectionMeta();

  if (options?.onlyTcp && meta.isUnixSocket) {
    return {
      mode: meta.mode,
      port: meta.port,
      sslEnabled: meta.sslEnabled,
      migrated: false,
      skipped: true,
    };
  }

  try {
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    console.log(
      `Schema migrations verified (mode=${meta.mode}, port=${meta.port}, ssl=${meta.sslEnabled}).`,
    );
    return {
      mode: meta.mode,
      port: meta.port,
      sslEnabled: meta.sslEnabled,
      migrated: true,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(
      `Schema migration warning (mode=${meta.mode}, port=${meta.port}, ssl=${meta.sslEnabled}):`,
      message,
    );
    return {
      mode: meta.mode,
      port: meta.port,
      sslEnabled: meta.sslEnabled,
      migrated: false,
      error: message,
    };
  }
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runSchemaMigrations({ onlyTcp: false })
    .then(async (result) => {
      await createPool().end();
      if (!result.migrated && !result.skipped) {
        process.exit(1);
      }
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Migration failed:', err instanceof Error ? err.message : String(err));
      await createPool().end().catch(() => {});
      process.exit(1);
    });
}
