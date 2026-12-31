-- Clean up junk test organizations and finish VolunGo -> VolnaGO text rebrand in DB
DELETE FROM "users"
WHERE "id" IN (
  SELECT "owner_user_id" FROM "organizations" WHERE "name" ILIKE '%Отмыв денег%'
) AND "role" = 'organization' AND "is_demo" = false;

DELETE FROM "organizations" WHERE "name" ILIKE '%Отмыв денег%';

UPDATE "notifications"
SET
  "title" = replace("title", 'VolunGo', 'VolnaGO'),
  "body" = replace("body", 'VolunGo', 'VolnaGO')
WHERE "title" LIKE '%VolunGo%' OR "body" LIKE '%VolunGo%';

UPDATE "events"
SET
  "contact_info" = replace("contact_info", 'VolunGo', 'VolnaGO'),
  "description" = replace("description", 'VolunGo', 'VolnaGO')
WHERE "contact_info" LIKE '%VolunGo%' OR "description" LIKE '%VolunGo%';

UPDATE "organizations"
SET
  "description" = replace("description", 'VolunGo', 'VolnaGO'),
  "website" = replace(COALESCE("website", ''), 'https://volungo.kg', 'https://volnago.kg')
WHERE "description" LIKE '%VolunGo%' OR "website" LIKE '%volungo.kg%';

UPDATE "system_settings"
SET "description" = replace("description", 'VolunGo', 'VolnaGO')
WHERE "description" LIKE '%VolunGo%';

INSERT INTO "system_settings" ("key", "value", "description")
VALUES ('migration_0004_volnago', '{"applied": true}'::jsonb, 'Ребрендинг VolnaGO и очистка тестовых записей')
ON CONFLICT ("key") DO NOTHING;
