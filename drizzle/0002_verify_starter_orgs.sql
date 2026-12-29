-- Update starter organizations to verified status and clean slugs (remove -demo suffix)
UPDATE "organizations"
SET
  "slug" = regexp_replace("slug", '-demo$', ''),
  "website" = regexp_replace(COALESCE("website", ''), '-demo$', ''),
  "verification_status" = 'verified',
  "verified_at" = COALESCE("verified_at", now()),
  "updated_at" = now()
WHERE "is_demo" = true;
