import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import type { NeonDatabase } from 'drizzle-orm/neon-serverless';
import ws from 'ws';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as schema from './schema';

export type VolungoDb = NeonDatabase<typeof schema>;

let cachedDb: VolungoDb | null = null;
let cachedPglite: { exec: (sql: string) => Promise<unknown>; close?: () => Promise<void> } | null = null;
let initPromise: Promise<VolungoDb> | null = null;

function resolveMigrationsDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'drizzle'),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../drizzle'),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../drizzle'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  throw new Error('Каталог SQL-миграций drizzle/ не найден');
}

export function readMigrationFiles(): Array<{ name: string; sql: string }> {
  const dir = resolveMigrationsDir();
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  return files.map((name) => ({
    name,
    sql: fs.readFileSync(path.join(dir, name), 'utf-8'),
  }));
}

export function resolveNeonConnectionString(): string {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL ||
    ''
  ).trim();
}

export async function getDb(): Promise<VolungoDb> {
  if (cachedDb) return cachedDb;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const databaseUrl = resolveNeonConnectionString();
    const forcePglite = process.env.USE_PGLITE === 'true' || process.env.NODE_ENV === 'test';

    if (databaseUrl && !forcePglite) {
      // Configure WebSocket constructor for Node.js serverless environments (Vercel Functions)
      neonConfig.webSocketConstructor = ws;
      neonConfig.fetchConnectionCache = true;
      const pool = new Pool({ connectionString: databaseUrl });
      const db = drizzleNeon(pool, { schema });

      // On a brand-new or unmigrated Neon database, auto-apply idempotent SQL migrations and starter seed once
      const check = await pool.query<{
        events_tbl: string | null;
        inv_tbl: string | null;
        settings_tbl: string | null;
      }>(
        `SELECT to_regclass('public.events') AS events_tbl, to_regclass('public.volunteer_invitations') AS inv_tbl, to_regclass('public.system_settings') AS settings_tbl`,
      );
      let needsMigration = !check.rows[0]?.events_tbl || !check.rows[0]?.inv_tbl;
      if (!needsMigration && check.rows[0]?.settings_tbl) {
        const m04 = await pool.query<{ key: string }>(
          `SELECT "key" FROM "system_settings" WHERE "key" = 'migration_0004_volnago' LIMIT 1`,
        );
        if (m04.rows.length === 0) needsMigration = true;
      }
      if (needsMigration) {
        console.log('[VolnaGO DB] Применяю недостающие SQL-миграции Neon...');
        for (const mig of readMigrationFiles()) {
          await pool.query(mig.sql);
        }
        if (!check.rows[0]?.events_tbl && process.env.DISABLE_AUTO_SEED !== 'true') {
          const { seedDatabase } = await import('./seed-runner');
          await seedDatabase(db);
        }
      }

      cachedDb = db;
      return cachedDb;
    }

    if (process.env.NODE_ENV === 'production' && !forcePglite) {
      throw new Error(
        'DATABASE_URL не настроена. Укажите строку подключения Neon PostgreSQL в переменных окружения Vercel.',
      );
    }

    // Local development / test embedded real PostgreSQL via PGlite
    const { PGlite } = await import('@electric-sql/pglite');
    const { drizzle: drizzlePglite } = await import('drizzle-orm/pglite');

    const dataDir =
      process.env.NODE_ENV === 'test'
        ? undefined
        : path.resolve(process.cwd(), '.local-pgdata');

    const client = new PGlite(dataDir);
    cachedPglite = client;

    // Apply all SQL migrations idempotently in sorted order
    for (const mig of readMigrationFiles()) {
      const safeSql = mig.sql.replace(/CREATE EXTENSION IF NOT EXISTS "pgcrypto";/gi, '');
      await client.exec(safeSql);
    }

    const db = drizzlePglite(client, { schema }) as unknown as VolungoDb;
    cachedDb = db;

    // Auto-seed / backfill in local dev so new rich fields & photos are synced cleanly
    if (process.env.NODE_ENV !== 'test' && process.env.DISABLE_AUTO_SEED !== 'true') {
      const { seedDatabase } = await import('./seed-runner');
      await seedDatabase(db);
    }

    return db;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

export async function resetTestDb(): Promise<void> {
  if (cachedPglite?.close) {
    await cachedPglite.close();
  }
  cachedDb = null;
  cachedPglite = null;
  initPromise = null;
}

export { schema };
