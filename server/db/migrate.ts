import 'dotenv/config';
import path from 'node:path';
import { Pool } from '@neondatabase/serverless';
import { readMigrationFiles } from './index';

async function runMigrations() {
  const url = (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '').trim();
  const migrations = readMigrationFiles();

  if (!url) {
    console.log(
      '[db:migrate] DATABASE_URL не задана — выполняю проверку миграций во встроенной PostgreSQL (PGlite)...',
    );
    const { PGlite } = await import('@electric-sql/pglite');
    const client = new PGlite(path.resolve(process.cwd(), '.local-pgdata'));
    for (const mig of migrations) {
      await client.exec(mig.sql.replace(/CREATE EXTENSION IF NOT EXISTS "pgcrypto";/gi, ''));
      console.log(`[db:migrate] Применена миграция: ${mig.name}`);
    }
    await client.close();
    return;
  }

  console.log('[db:migrate] Подключение к Neon PostgreSQL...');
  const pool = new Pool({ connectionString: url });
  try {
    for (const mig of migrations) {
      await pool.query(mig.sql);
      console.log(`[db:migrate] Применена миграция: ${mig.name}`);
    }
  } finally {
    await pool.end();
  }
}

runMigrations().catch((err) => {
  console.error('[db:migrate] Ошибка при выполнении миграции:', err instanceof Error ? err.message : err);
  process.exit(1);
});
