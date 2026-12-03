/**
 * Consistent Database Backup Utility for SukshmaVedh.
 *
 * - For SQLite (default runtime): performs a transactionally consistent online snapshot
 *   using `VACUUM INTO` (safe while WAL mode is active) and prunes old snapshots beyond
 *   BACKUP_RETENTION_COUNT (default: 14).
 * - For PostgreSQL: prints/runs the standard `pg_dump --format=custom` workflow using
 *   DATABASE_URL without exposing credentials in logs.
 *
 * Usage:
 *   npm run db:backup
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';

export function runSqliteBackup(options?: {
  sourceDbPath?: string;
  backupDir?: string;
  retentionCount?: number;
}): { backupFile: string; sizeBytes: number; prunedCount: number } {
  const sourcePath = path.resolve(
    options?.sourceDbPath ??
      process.env.DATABASE_PATH ??
      path.join(process.cwd(), 'data', 'hvisa_insight.db')
  );
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`SQLite database file not found at ${sourcePath}`);
  }

  const backupDir = path.resolve(
    options?.backupDir ?? process.env.BACKUP_DIR ?? path.join(path.dirname(sourcePath), 'backups')
  );
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(backupDir, `sukshmavedh-backup-${stamp}.db`);
  const escapedTarget = backupFile.replace(/'/g, "''");

  const db = new DatabaseSync(sourcePath, { readOnly: true });
  try {
    db.exec('PRAGMA busy_timeout = 5000;');
    db.exec(`VACUUM INTO '${escapedTarget}';`);
  } finally {
    db.close();
  }

  const stat = fs.statSync(backupFile);

  // Prune backups older than retention limit
  const retention = Math.max(1, options?.retentionCount ?? Number(process.env.BACKUP_RETENTION_COUNT ?? 14));
  const allBackups = fs
    .readdirSync(backupDir)
    .filter((f) => f.startsWith('sukshmavedh-backup-') && f.endsWith('.db'))
    .sort()
    .reverse();

  let prunedCount = 0;
  for (const oldFile of allBackups.slice(retention)) {
    fs.unlinkSync(path.join(backupDir, oldFile));
    prunedCount += 1;
  }

  return { backupFile, sizeBytes: stat.size, prunedCount };
}

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  if (process.env.DATABASE_URL && process.env.BACKUP_MODE === 'postgres') {
    console.log(
      'PostgreSQL backup recommended command:\n  pg_dump "$DATABASE_URL" --format=custom --no-owner --file="sukshmavedh-$(date -u +%Y%m%dT%H%M%SZ).dump"'
    );
    process.exit(0);
  }

  try {
    const res = runSqliteBackup();
    console.log(
      `SQLite snapshot created: ${res.backupFile} (${res.sizeBytes} bytes, pruned ${res.prunedCount} old backup(s)).`
    );
  } catch (err) {
    console.error('Database backup failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
