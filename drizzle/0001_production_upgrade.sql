-- VolunGo Production Upgrade Migration (Additive, non-destructive)
-- Preserves all existing data while adding Wave 1 & Wave 2 production columns and tables.

-- 1. Organizations: social links & contact privacy policy
ALTER TABLE "organizations"
  ADD COLUMN IF NOT EXISTS "social_links" jsonb DEFAULT '{}'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS "contacts_privacy" varchar(32) DEFAULT 'accepted_only' NOT NULL;

DO $$ BEGIN
  ALTER TABLE "organizations"
    ADD CONSTRAINT "chk_organizations_contacts_privacy"
    CHECK ("contacts_privacy" IN ('authenticated', 'accepted_only', 'hidden'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Events: meeting point, coordinates, what_to_bring, dedicated coordinator fields, archived status
ALTER TABLE "events"
  ADD COLUMN IF NOT EXISTS "meeting_point" varchar(255) DEFAULT '' NOT NULL,
  ADD COLUMN IF NOT EXISTS "meeting_lat" numeric(9, 6),
  ADD COLUMN IF NOT EXISTS "meeting_lng" numeric(9, 6),
  ADD COLUMN IF NOT EXISTS "what_to_bring" text DEFAULT '' NOT NULL,
  ADD COLUMN IF NOT EXISTS "coordinator_name" varchar(120),
  ADD COLUMN IF NOT EXISTS "coordinator_phone" varchar(40),
  ADD COLUMN IF NOT EXISTS "coordinator_email" varchar(255),
  ADD COLUMN IF NOT EXISTS "coordinator_telegram" varchar(120);

ALTER TABLE "events" DROP CONSTRAINT IF EXISTS "chk_events_status";
ALTER TABLE "events"
  ADD CONSTRAINT "chk_events_status"
  CHECK ("status" IN ('draft', 'published', 'cancelled', 'completed', 'archived', 'moderated_hidden'));

-- 3. Applications: withdrawn/waitlisted statuses, optional contact phone, explicit attendance status, checklist
ALTER TABLE "applications"
  ADD COLUMN IF NOT EXISTS "contact_phone" varchar(40),
  ADD COLUMN IF NOT EXISTS "attendance_status" varchar(32) DEFAULT 'unmarked' NOT NULL,
  ADD COLUMN IF NOT EXISTS "attendance_marked_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS "attendance_marked_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "checklist_state" jsonb DEFAULT '{}'::jsonb NOT NULL;

ALTER TABLE "applications" DROP CONSTRAINT IF EXISTS "chk_applications_status";
ALTER TABLE "applications"
  ADD CONSTRAINT "chk_applications_status"
  CHECK ("status" IN ('pending', 'accepted', 'rejected', 'cancelled', 'withdrawn', 'completed', 'waitlisted'));

DO $$ BEGIN
  ALTER TABLE "applications"
    ADD CONSTRAINT "chk_applications_attendance_status"
    CHECK ("attendance_status" IN ('unmarked', 'present', 'absent'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Backfill attendance_status from existing attendance_confirmed flag safely
UPDATE "applications"
SET "attendance_status" = 'present',
    "attendance_marked_at" = COALESCE("attendance_marked_at", "attendance_confirmed_at")
WHERE "attendance_confirmed" = true AND "attendance_status" = 'unmarked';

-- 4. Waitlist entries table (ordered queue per event, duplicate-safe)
CREATE TABLE IF NOT EXISTS "waitlist_entries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" uuid NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
  "volunteer_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "position" integer NOT NULL,
  "status" varchar(32) DEFAULT 'waiting' NOT NULL,
  "message" text DEFAULT '' NOT NULL,
  "contact_phone" varchar(40),
  "invited_at" timestamp with time zone,
  "expires_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "chk_waitlist_status" CHECK ("status" IN ('waiting', 'invited', 'accepted', 'declined', 'cancelled')),
  CONSTRAINT "chk_waitlist_position" CHECK ("position" > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_waitlist_event_volunteer" ON "waitlist_entries" ("event_id", "volunteer_user_id");
CREATE INDEX IF NOT EXISTS "idx_waitlist_event_status_pos" ON "waitlist_entries" ("event_id", "status", "position");

-- 5. Application status & attendance change history
CREATE TABLE IF NOT EXISTS "application_status_history" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "application_id" uuid NOT NULL REFERENCES "applications"("id") ON DELETE CASCADE,
  "changed_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "field_changed" varchar(32) DEFAULT 'status' NOT NULL,
  "from_value" varchar(64),
  "to_value" varchar(64) NOT NULL,
  "note" text DEFAULT '' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_app_history_app_id" ON "application_status_history" ("application_id", "created_at");

-- 6. Volunteer hours: unpredictable public certificate code, issuance timestamp, participation date
ALTER TABLE "volunteer_hours"
  ADD COLUMN IF NOT EXISTS "certificate_code" varchar(40),
  ADD COLUMN IF NOT EXISTS "issued_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "participated_at" timestamp with time zone;

CREATE UNIQUE INDEX IF NOT EXISTS "uq_volunteer_hours_certificate_code"
  ON "volunteer_hours" ("certificate_code")
  WHERE "certificate_code" IS NOT NULL;

-- 7. Volunteer hours audit history
CREATE TABLE IF NOT EXISTS "volunteer_hours_history" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "volunteer_hours_id" uuid NOT NULL REFERENCES "volunteer_hours"("id") ON DELETE CASCADE,
  "changed_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "from_status" varchar(32),
  "to_status" varchar(32) NOT NULL,
  "hours_before" numeric(5, 2),
  "hours_after" numeric(5, 2) NOT NULL,
  "note" text DEFAULT '' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hours_history_id" ON "volunteer_hours_history" ("volunteer_hours_id", "created_at");
