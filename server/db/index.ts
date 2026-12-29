import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import type { NeonDatabase } from 'drizzle-orm/neon-serverless';
import fs from 'node:fs';
import path from 'node:path';
import * as schema from './schema';

export type VolungoDb = NeonDatabase<typeof schema>;

let cachedDb: VolungoDb | null = null;
let cachedPglite: { exec: (sql: string) => Promise<unknown>; close?: () => Promise<void> } | null = null;
let initPromise: Promise<VolungoDb> | null = null;

export function readMigrationFiles(): Array<{ name: string; sql: string }> {
  const dir = path.resolve(process.cwd(), 'drizzle');
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  return files.map((name) => ({
    name,
    sql: fs.readFileSync(path.join(dir, name), 'utf-8'),
  }));
}

export async function getDb(): Promise<VolungoDb> {
  if (cachedDb) return cachedDb;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const databaseUrl = process.env.DATABASE_URL?.trim();
    const forcePglite = process.env.USE_PGLITE === 'true' || process.env.NODE_ENV === 'test';

    if (databaseUrl && !forcePglite) {
      neonConfig.fetchConnectionCache = true;
      const pool = new Pool({ connectionString: databaseUrl });
      cachedDb = drizzleNeon(pool, { schema });
      return cachedDb;
    }

    if (process.env.NODE_ENV === 'production' && !forcePglite) {
      throw new Error(
        'DATABASE_URL не настроена. Укажите строку подключения Neon PostgreSQL в переменных окружения.',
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
