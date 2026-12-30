-- Add volunteer_invitations table for organizations inviting volunteers to events
CREATE TABLE IF NOT EXISTS "volunteer_invitations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "organizations"("id") ON DELETE CASCADE,
  "event_id" uuid NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
  "volunteer_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "invited_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "message" text DEFAULT '' NOT NULL,
  "status" varchar(24) DEFAULT 'pending' NOT NULL,
  "responded_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "chk_invitations_status" CHECK ("status" IN ('pending', 'accepted', 'declined', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS "idx_invitations_org" ON "volunteer_invitations" ("organization_id", "created_at");
CREATE INDEX IF NOT EXISTS "idx_invitations_volunteer" ON "volunteer_invitations" ("volunteer_user_id", "status");
CREATE INDEX IF NOT EXISTS "idx_invitations_event_volunteer" ON "volunteer_invitations" ("event_id", "volunteer_user_id");
