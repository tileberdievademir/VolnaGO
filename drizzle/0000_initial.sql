-- VolunGo Initial PostgreSQL Migration (Neon PostgreSQL / Drizzle ORM)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" varchar(255) NOT NULL UNIQUE,
  "password_hash" text,
  "auth_provider_id" varchar(255),
  "role" varchar(32) DEFAULT 'volunteer' NOT NULL,
  "is_blocked" boolean DEFAULT false NOT NULL,
  "blocked_reason" text,
  "is_demo" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "chk_users_role" CHECK ("role" IN ('volunteer', 'organization', 'admin'))
);
CREATE INDEX IF NOT EXISTS "idx_users_role" ON "users" ("role");

CREATE TABLE IF NOT EXISTS "sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token_hash" varchar(128) NOT NULL UNIQUE,
  "expires_at" timestamp with time zone NOT NULL,
  "user_agent" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_sessions_user_id" ON "sessions" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_sessions_expires_at" ON "sessions" ("expires_at");

CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token_hash" varchar(128) NOT NULL UNIQUE,
  "expires_at" timestamp with time zone NOT NULL,
  "used_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_password_reset_user" ON "password_reset_tokens" ("user_id");

CREATE TABLE IF NOT EXISTS "volunteer_profiles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "display_name" varchar(120) NOT NULL,
  "city" varchar(100) DEFAULT 'Бишкек' NOT NULL,
  "bio" text DEFAULT '' NOT NULL,
  "interests" text[] DEFAULT '{}'::text[] NOT NULL,
  "skills" text[] DEFAULT '{}'::text[] NOT NULL,
  "volunteer_directions" text[] DEFAULT '{}'::text[] NOT NULL,
  "avatar_url" text,
  "is_public" boolean DEFAULT true NOT NULL,
  "show_in_rating" boolean DEFAULT true NOT NULL,
  "is_minor" boolean DEFAULT false NOT NULL,
  "parental_consent_confirmed" boolean DEFAULT false NOT NULL,
  "guardian_contact_note" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_volunteer_profiles_city" ON "volunteer_profiles" ("city");
CREATE INDEX IF NOT EXISTS "idx_volunteer_profiles_rating" ON "volunteer_profiles" ("show_in_rating", "is_public");

CREATE TABLE IF NOT EXISTS "organizations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "owner_user_id" uuid NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "name" varchar(180) NOT NULL,
  "slug" varchar(200) NOT NULL UNIQUE,
  "description" text DEFAULT '' NOT NULL,
  "mission" text DEFAULT '' NOT NULL,
  "focus_areas" text[] DEFAULT '{}'::text[] NOT NULL,
  "organization_type" varchar(80) DEFAULT 'НКО' NOT NULL,
  "logo_url" text,
  "city" varchar(100) DEFAULT 'Бишкек' NOT NULL,
  "address" varchar(255),
  "website" varchar(255),
  "contact_email" varchar(255),
  "contact_phone" varchar(60),
  "verification_status" varchar(32) DEFAULT 'pending' NOT NULL,
  "verification_note" text,
  "verified_at" timestamp with time zone,
  "verified_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "is_demo" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "chk_organizations_verification" CHECK ("verification_status" IN ('pending', 'verified', 'rejected'))
);
CREATE INDEX IF NOT EXISTS "idx_organizations_city" ON "organizations" ("city");
CREATE INDEX IF NOT EXISTS "idx_organizations_verification" ON "organizations" ("verification_status");

CREATE TABLE IF NOT EXISTS "categories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" varchar(64) NOT NULL UNIQUE,
  "name" varchar(120) NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "icon" varchar(64) DEFAULT 'sparkles' NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_categories_active_order" ON "categories" ("is_active", "sort_order");

CREATE TABLE IF NOT EXISTS "events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "organizations"("id") ON DELETE CASCADE,
  "title" varchar(200) NOT NULL,
  "slug" varchar(220) NOT NULL UNIQUE,
  "description" text NOT NULL,
  "category" varchar(64) NOT NULL,
  "format" varchar(32) DEFAULT 'offline' NOT NULL,
  "city" varchar(100) DEFAULT 'Бишкек' NOT NULL,
  "location" varchar(255) NOT NULL,
  "start_at" timestamp with time zone NOT NULL,
  "end_at" timestamp with time zone NOT NULL,
  "duration_hours" numeric(5, 2) NOT NULL,
  "capacity" integer NOT NULL,
  "requirements" text DEFAULT '' NOT NULL,
  "min_age" integer DEFAULT 14 NOT NULL,
  "requires_parental_consent" boolean DEFAULT false NOT NULL,
  "contact_info" varchar(255),
  "image_url" text NOT NULL,
  "status" varchar(32) DEFAULT 'published' NOT NULL,
  "is_demo" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "chk_events_format" CHECK ("format" IN ('offline', 'online', 'hybrid')),
  CONSTRAINT "chk_events_status" CHECK ("status" IN ('draft', 'published', 'cancelled', 'completed', 'moderated_hidden')),
  CONSTRAINT "chk_events_capacity" CHECK ("capacity" > 0),
  CONSTRAINT "chk_events_duration" CHECK ("duration_hours" > 0),
  CONSTRAINT "chk_events_dates" CHECK ("end_at" > "start_at")
);
CREATE INDEX IF NOT EXISTS "idx_events_org" ON "events" ("organization_id");
CREATE INDEX IF NOT EXISTS "idx_events_category" ON "events" ("category");
CREATE INDEX IF NOT EXISTS "idx_events_city" ON "events" ("city");
CREATE INDEX IF NOT EXISTS "idx_events_status_start" ON "events" ("status", "start_at");

CREATE TABLE IF NOT EXISTS "applications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" uuid NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
  "volunteer_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "status" varchar(32) DEFAULT 'pending' NOT NULL,
  "message" text DEFAULT '' NOT NULL,
  "parental_consent_accepted" boolean DEFAULT false NOT NULL,
  "attendance_confirmed" boolean DEFAULT false NOT NULL,
  "attendance_confirmed_at" timestamp with time zone,
  "reviewed_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "reviewed_at" timestamp with time zone,
  "is_demo" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "chk_applications_status" CHECK ("status" IN ('pending', 'accepted', 'rejected', 'cancelled', 'completed'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_applications_event_volunteer" ON "applications" ("event_id", "volunteer_user_id");
CREATE INDEX IF NOT EXISTS "idx_applications_volunteer" ON "applications" ("volunteer_user_id");
CREATE INDEX IF NOT EXISTS "idx_applications_event_status" ON "applications" ("event_id", "status");

CREATE TABLE IF NOT EXISTS "volunteer_hours" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "volunteer_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "event_id" uuid NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
  "application_id" uuid UNIQUE REFERENCES "applications"("id") ON DELETE SET NULL,
  "organization_id" uuid NOT NULL REFERENCES "organizations"("id") ON DELETE CASCADE,
  "hours" numeric(5, 2) NOT NULL,
  "status" varchar(32) DEFAULT 'pending' NOT NULL,
  "note" text DEFAULT '' NOT NULL,
  "confirmed_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "confirmed_at" timestamp with time zone,
  "is_demo" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "chk_volunteer_hours_status" CHECK ("status" IN ('pending', 'confirmed', 'rejected')),
  CONSTRAINT "chk_volunteer_hours_value" CHECK ("hours" > 0 AND "hours" <= 24)
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_volunteer_hours_user_event" ON "volunteer_hours" ("volunteer_user_id", "event_id");
CREATE INDEX IF NOT EXISTS "idx_volunteer_hours_user_status" ON "volunteer_hours" ("volunteer_user_id", "status");
CREATE INDEX IF NOT EXISTS "idx_volunteer_hours_org" ON "volunteer_hours" ("organization_id");

CREATE TABLE IF NOT EXISTS "reviews" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "author_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "organization_id" uuid NOT NULL REFERENCES "organizations"("id") ON DELETE CASCADE,
  "event_id" uuid NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
  "rating" integer NOT NULL,
  "comment" text NOT NULL,
  "moderation_status" varchar(32) DEFAULT 'approved' NOT NULL,
  "is_demo" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "chk_reviews_rating" CHECK ("rating" >= 1 AND "rating" <= 5),
  CONSTRAINT "chk_reviews_moderation" CHECK ("moderation_status" IN ('pending', 'approved', 'hidden'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_reviews_author_event" ON "reviews" ("author_user_id", "event_id");
CREATE INDEX IF NOT EXISTS "idx_reviews_org_status" ON "reviews" ("organization_id", "moderation_status");

CREATE TABLE IF NOT EXISTS "reports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "reporter_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "target_type" varchar(32) NOT NULL,
  "target_id" uuid NOT NULL,
  "reason" varchar(120) NOT NULL,
  "details" text DEFAULT '' NOT NULL,
  "status" varchar(32) DEFAULT 'open' NOT NULL,
  "resolution_note" text,
  "resolved_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "resolved_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "chk_reports_target_type" CHECK ("target_type" IN ('event', 'organization', 'user', 'review')),
  CONSTRAINT "chk_reports_status" CHECK ("status" IN ('open', 'in_review', 'resolved', 'dismissed'))
);
CREATE INDEX IF NOT EXISTS "idx_reports_status" ON "reports" ("status");

CREATE TABLE IF NOT EXISTS "notifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "type" varchar(64) NOT NULL,
  "title" varchar(200) NOT NULL,
  "body" text NOT NULL,
  "link" varchar(255),
  "is_read" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_notifications_user_read" ON "notifications" ("user_id", "is_read", "created_at");

CREATE TABLE IF NOT EXISTS "admin_audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "admin_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "action" varchar(100) NOT NULL,
  "entity_type" varchar(64) NOT NULL,
  "entity_id" varchar(100),
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_audit_created" ON "admin_audit_logs" ("created_at");

CREATE TABLE IF NOT EXISTS "system_settings" (
  "key" varchar(100) PRIMARY KEY NOT NULL,
  "value" jsonb NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "updated_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
