/**
 * PostgreSQL Connection Pool & Versioned Migration Runner for SukshmaVedh.
 *
 * Usage:
 *   DATABASE_URL=postgres://user:pass@host:5432/sukshmavedh npm run db:migrate:pg
 *
 * Applies SQL files in src/db/postgres/migrations/ in lexical order, tracking
 * applied versions and SHA-256 checksums inside `schema_migrations`.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'src/db/postgres/migrations');

export interface PgPoolConfig {
  connectionString: string;
  ssl: boolean | { rejectUnauthorized: boolean };
  max: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
}

export function buildPgPoolConfig(env: NodeJS.ProcessEnv = process.env): PgPoolConfig {
  const connectionString = String(env.DATABASE_URL ?? '').trim();
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL environment variable is required for PostgreSQL migrations. Never hardcode credentials.'
    );
  }
  const sslMode = String(env.PGSSLMODE ?? (env.NODE_ENV === 'production' ? 'require' : 'disable'))
    .trim()
    .toLowerCase();

  return {
    connectionString,
    ssl:
      sslMode === 'disable' || sslMode === 'false'
        ? false
        : { rejectUnauthorized: sslMode === 'verify-full' || sslMode === 'verify-ca' },
    max: Math.max(2, Number(env.PG_POOL_MAX ?? 10)),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  };
}

export async function runPostgresMigrations(): Promise<{
  applied: string[];
  skipped: string[];
}> {
  const config = buildPgPoolConfig();
  // Lazy dynamic import so local SQLite-only installs still work cleanly
  const pgModule = await import('pg');
  const Pool = pgModule.Pool ?? pgModule.default?.Pool;
  if (!Pool) {
    throw new Error('PostgreSQL driver "pg" is not installed. Run `npm install` first.');
  }

  const pool = new Pool(config);
  const applied: string[] = [];
  const skipped: string[] = [];

  try {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version TEXT PRIMARY KEY,
          checksum TEXT NOT NULL,
          applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      const existingRes = await client.query<{ version: string; checksum: string }>(
        'SELECT version, checksum FROM schema_migrations'
      );
      const appliedMap = new Map(existingRes.rows.map((r) => [r.version, r.checksum]));

      if (!fs.existsSync(MIGRATIONS_DIR)) {
        throw new Error(`Migrations directory not found: ${MIGRATIONS_DIR}`);
      }

      const files = fs
        .readdirSync(MIGRATIONS_DIR)
        .filter((f) => f.endsWith('.sql'))
        .sort();

      for (const file of files) {
        const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
        const checksum = crypto.createHash('sha256').update(sql).digest('hex');

        const existingChecksum = appliedMap.get(file);
        if (existingChecksum) {
          if (existingChecksum !== checksum) {
            throw new Error(
              `Migration checksum mismatch for ${file}: file was altered after being applied.`
            );
          }
          skipped.push(file);
          continue;
        }

        await client.query(sql);
        await client.query(
          `INSERT INTO schema_migrations (version, checksum) VALUES ($1, $2)
           ON CONFLICT (version) DO NOTHING`,
          [file, checksum]
        );
        applied.push(file);
      }
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }

  return { applied, skipped };
}

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  runPostgresMigrations()
    .then(({ applied, skipped }) => {
      console.log(
        `PostgreSQL migrations complete: ${applied.length} applied (${applied.join(', ') || 'none'}), ${skipped.length} already up-to-date.`
      );
    })
    .catch((err) => {
      console.error('PostgreSQL migration failed:', err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
