-- 0005: Purge all seeded demo/test listings, organizations, users, hours, and reviews for clean production launch

DELETE FROM "reviews" WHERE "is_demo" = true;
DELETE FROM "volunteer_hours" WHERE "is_demo" = true;
DELETE FROM "applications" WHERE "is_demo" = true;
DELETE FROM "events" WHERE "is_demo" = true;

DELETE FROM "organizations"
WHERE "is_demo" = true
   OR "slug" IN (
     'zelenyi-bishkek',
     'zelenyi-bishkek-demo',
     'zhyluu-zhurok',
     'zhyluu-zhurok-demo',
     'bilim-ordo',
     'bilim-ordo-demo',
     'dos-lapki',
     'dos-lapki-demo',
     'ala-too-start',
     'ala-too-start-demo',
     'muras-culture',
     'muras-culture-demo'
   );

DELETE FROM "users"
WHERE "is_demo" = true
   OR "email" LIKE '%.demo@volungo.kg'
   OR "email" = 'admin@volungo.kg';

INSERT INTO "system_settings" ("key", "value", "description")
VALUES (
  'migration_0005_purge_demo_data',
  '{"applied": true, "mode": "production_clean"}'::jsonb,
  'Маркер очистки демонстрационных записей для боевого запуска VolnaGO'
)
ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value", "updated_at" = NOW();
