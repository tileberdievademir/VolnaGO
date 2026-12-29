import 'dotenv/config';
import { getDb } from './index';
import { seedDatabase } from './seed-runner';

async function main() {
  const db = await getDb();
  const report = await seedDatabase(db);
  console.log('[db:seed] Завершено успешно:', JSON.stringify(report, null, 2));
  process.exit(0);
}

main().catch((err) => {
  console.error('[db:seed] Ошибка:', err instanceof Error ? err.message : err);
  process.exit(1);
});
