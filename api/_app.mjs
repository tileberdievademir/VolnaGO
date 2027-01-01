var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  adminAuditLogs: () => adminAuditLogs,
  applicationStatusHistory: () => applicationStatusHistory,
  applications: () => applications,
  categories: () => categories,
  events: () => events,
  notifications: () => notifications,
  organizations: () => organizations,
  passwordResetTokens: () => passwordResetTokens,
  reports: () => reports,
  reviews: () => reviews,
  sessions: () => sessions,
  systemSettings: () => systemSettings,
  users: () => users,
  volunteerHours: () => volunteerHours,
  volunteerHoursHistory: () => volunteerHoursHistory,
  volunteerInvitations: () => volunteerInvitations,
  volunteerProfiles: () => volunteerProfiles,
  waitlistEntries: () => waitlistEntries
});
import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  numeric,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  check
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
var users, sessions, passwordResetTokens, volunteerProfiles, organizations, categories, events, applications, waitlistEntries, applicationStatusHistory, volunteerHours, volunteerHoursHistory, reviews, reports, notifications, adminAuditLogs, systemSettings, volunteerInvitations;
var init_schema = __esm({
  "server/db/schema.ts"() {
    "use strict";
    users = pgTable(
      "users",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        email: varchar("email", { length: 255 }).notNull().unique(),
        passwordHash: text("password_hash"),
        authProviderId: varchar("auth_provider_id", { length: 255 }),
        role: varchar("role", { length: 32 }).notNull().default("volunteer"),
        isBlocked: boolean("is_blocked").notNull().default(false),
        blockedReason: text("blocked_reason"),
        isDemo: boolean("is_demo").notNull().default(false),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        index("idx_users_role").on(table.role),
        check("chk_users_role", sql`${table.role} IN ('volunteer', 'organization', 'admin')`)
      ]
    );
    sessions = pgTable(
      "sessions",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        tokenHash: varchar("token_hash", { length: 128 }).notNull().unique(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        userAgent: text("user_agent"),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        index("idx_sessions_user_id").on(table.userId),
        index("idx_sessions_expires_at").on(table.expiresAt)
      ]
    );
    passwordResetTokens = pgTable(
      "password_reset_tokens",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        tokenHash: varchar("token_hash", { length: 128 }).notNull().unique(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        usedAt: timestamp("used_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [index("idx_password_reset_user").on(table.userId)]
    );
    volunteerProfiles = pgTable(
      "volunteer_profiles",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
        displayName: varchar("display_name", { length: 120 }).notNull(),
        city: varchar("city", { length: 100 }).notNull().default("\u0411\u0438\u0448\u043A\u0435\u043A"),
        bio: text("bio").notNull().default(""),
        interests: text("interests").array().notNull().default(sql`'{}'::text[]`),
        skills: text("skills").array().notNull().default(sql`'{}'::text[]`),
        volunteerDirections: text("volunteer_directions").array().notNull().default(sql`'{}'::text[]`),
        avatarUrl: text("avatar_url"),
        isPublic: boolean("is_public").notNull().default(true),
        showInRating: boolean("show_in_rating").notNull().default(true),
        isMinor: boolean("is_minor").notNull().default(false),
        parentalConsentConfirmed: boolean("parental_consent_confirmed").notNull().default(false),
        guardianContactNote: text("guardian_contact_note"),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        index("idx_volunteer_profiles_city").on(table.city),
        index("idx_volunteer_profiles_rating").on(table.showInRating, table.isPublic)
      ]
    );
    organizations = pgTable(
      "organizations",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        ownerUserId: uuid("owner_user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
        name: varchar("name", { length: 180 }).notNull(),
        slug: varchar("slug", { length: 200 }).notNull().unique(),
        description: text("description").notNull().default(""),
        mission: text("mission").notNull().default(""),
        focusAreas: text("focus_areas").array().notNull().default(sql`'{}'::text[]`),
        organizationType: varchar("organization_type", { length: 80 }).notNull().default("\u041D\u041A\u041E"),
        logoUrl: text("logo_url"),
        city: varchar("city", { length: 100 }).notNull().default("\u0411\u0438\u0448\u043A\u0435\u043A"),
        address: varchar("address", { length: 255 }),
        website: varchar("website", { length: 255 }),
        socialLinks: jsonb("social_links").notNull().default(sql`'{}'::jsonb`),
        contactsPrivacy: varchar("contacts_privacy", { length: 32 }).notNull().default("accepted_only"),
        contactEmail: varchar("contact_email", { length: 255 }),
        contactPhone: varchar("contact_phone", { length: 60 }),
        verificationStatus: varchar("verification_status", { length: 32 }).notNull().default("pending"),
        verificationNote: text("verification_note"),
        verifiedAt: timestamp("verified_at", { withTimezone: true }),
        verifiedBy: uuid("verified_by").references(() => users.id, { onDelete: "set null" }),
        isDemo: boolean("is_demo").notNull().default(false),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        index("idx_organizations_city").on(table.city),
        index("idx_organizations_verification").on(table.verificationStatus),
        check(
          "chk_organizations_verification",
          sql`${table.verificationStatus} IN ('pending', 'verified', 'rejected')`
        ),
        check(
          "chk_organizations_contacts_privacy",
          sql`${table.contactsPrivacy} IN ('authenticated', 'accepted_only', 'hidden')`
        )
      ]
    );
    categories = pgTable(
      "categories",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        slug: varchar("slug", { length: 64 }).notNull().unique(),
        name: varchar("name", { length: 120 }).notNull(),
        description: text("description").notNull().default(""),
        icon: varchar("icon", { length: 64 }).notNull().default("sparkles"),
        sortOrder: integer("sort_order").notNull().default(0),
        isActive: boolean("is_active").notNull().default(true),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [index("idx_categories_active_order").on(table.isActive, table.sortOrder)]
    );
    events = pgTable(
      "events",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
        title: varchar("title", { length: 200 }).notNull(),
        slug: varchar("slug", { length: 220 }).notNull().unique(),
        description: text("description").notNull(),
        category: varchar("category", { length: 64 }).notNull(),
        format: varchar("format", { length: 32 }).notNull().default("offline"),
        city: varchar("city", { length: 100 }).notNull().default("\u0411\u0438\u0448\u043A\u0435\u043A"),
        location: varchar("location", { length: 255 }).notNull(),
        meetingPoint: varchar("meeting_point", { length: 255 }).notNull().default(""),
        meetingLat: numeric("meeting_lat", { precision: 9, scale: 6 }),
        meetingLng: numeric("meeting_lng", { precision: 9, scale: 6 }),
        startAt: timestamp("start_at", { withTimezone: true }).notNull(),
        endAt: timestamp("end_at", { withTimezone: true }).notNull(),
        durationHours: numeric("duration_hours", { precision: 5, scale: 2 }).notNull(),
        capacity: integer("capacity").notNull(),
        requirements: text("requirements").notNull().default(""),
        whatToBring: text("what_to_bring").notNull().default(""),
        minAge: integer("min_age").notNull().default(14),
        requiresParentalConsent: boolean("requires_parental_consent").notNull().default(false),
        coordinatorName: varchar("coordinator_name", { length: 120 }),
        coordinatorPhone: varchar("coordinator_phone", { length: 40 }),
        coordinatorEmail: varchar("coordinator_email", { length: 255 }),
        coordinatorTelegram: varchar("coordinator_telegram", { length: 120 }),
        contactInfo: varchar("contact_info", { length: 255 }),
        imageUrl: text("image_url").notNull(),
        status: varchar("status", { length: 32 }).notNull().default("published"),
        isDemo: boolean("is_demo").notNull().default(false),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        index("idx_events_org").on(table.organizationId),
        index("idx_events_category").on(table.category),
        index("idx_events_city").on(table.city),
        index("idx_events_status_start").on(table.status, table.startAt),
        check("chk_events_format", sql`${table.format} IN ('offline', 'online', 'hybrid')`),
        check(
          "chk_events_status",
          sql`${table.status} IN ('draft', 'published', 'cancelled', 'completed', 'archived', 'moderated_hidden')`
        ),
        check("chk_events_capacity", sql`${table.capacity} > 0`),
        check("chk_events_duration", sql`${table.durationHours} > 0`),
        check("chk_events_dates", sql`${table.endAt} > ${table.startAt}`)
      ]
    );
    applications = pgTable(
      "applications",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
        volunteerUserId: uuid("volunteer_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        status: varchar("status", { length: 32 }).notNull().default("pending"),
        message: text("message").notNull().default(""),
        contactPhone: varchar("contact_phone", { length: 40 }),
        parentalConsentAccepted: boolean("parental_consent_accepted").notNull().default(false),
        attendanceConfirmed: boolean("attendance_confirmed").notNull().default(false),
        attendanceStatus: varchar("attendance_status", { length: 32 }).notNull().default("unmarked"),
        attendanceConfirmedAt: timestamp("attendance_confirmed_at", { withTimezone: true }),
        attendanceMarkedBy: uuid("attendance_marked_by").references(() => users.id, {
          onDelete: "set null"
        }),
        attendanceMarkedAt: timestamp("attendance_marked_at", { withTimezone: true }),
        checklistState: jsonb("checklist_state").notNull().default(sql`'{}'::jsonb`),
        reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
        reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
        isDemo: boolean("is_demo").notNull().default(false),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        uniqueIndex("uq_applications_event_volunteer").on(table.eventId, table.volunteerUserId),
        index("idx_applications_volunteer").on(table.volunteerUserId),
        index("idx_applications_event_status").on(table.eventId, table.status),
        check(
          "chk_applications_status",
          sql`${table.status} IN ('pending', 'accepted', 'rejected', 'cancelled', 'withdrawn', 'completed', 'waitlisted')`
        ),
        check(
          "chk_applications_attendance_status",
          sql`${table.attendanceStatus} IN ('unmarked', 'present', 'absent')`
        )
      ]
    );
    waitlistEntries = pgTable(
      "waitlist_entries",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
        volunteerUserId: uuid("volunteer_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        position: integer("position").notNull(),
        status: varchar("status", { length: 32 }).notNull().default("waiting"),
        message: text("message").notNull().default(""),
        contactPhone: varchar("contact_phone", { length: 40 }),
        invitedAt: timestamp("invited_at", { withTimezone: true }),
        expiresAt: timestamp("expires_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        uniqueIndex("uq_waitlist_event_volunteer").on(table.eventId, table.volunteerUserId),
        index("idx_waitlist_event_status_pos").on(table.eventId, table.status, table.position),
        check(
          "chk_waitlist_status",
          sql`${table.status} IN ('waiting', 'invited', 'accepted', 'declined', 'cancelled')`
        ),
        check("chk_waitlist_position", sql`${table.position} > 0`)
      ]
    );
    applicationStatusHistory = pgTable(
      "application_status_history",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        applicationId: uuid("application_id").notNull().references(() => applications.id, { onDelete: "cascade" }),
        changedBy: uuid("changed_by").references(() => users.id, { onDelete: "set null" }),
        fieldChanged: varchar("field_changed", { length: 32 }).notNull().default("status"),
        fromValue: varchar("from_value", { length: 64 }),
        toValue: varchar("to_value", { length: 64 }).notNull(),
        note: text("note").notNull().default(""),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [index("idx_app_history_app_id").on(table.applicationId, table.createdAt)]
    );
    volunteerHours = pgTable(
      "volunteer_hours",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        volunteerUserId: uuid("volunteer_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
        applicationId: uuid("application_id").unique().references(() => applications.id, { onDelete: "set null" }),
        organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
        hours: numeric("hours", { precision: 5, scale: 2 }).notNull(),
        status: varchar("status", { length: 32 }).notNull().default("pending"),
        note: text("note").notNull().default(""),
        certificateCode: varchar("certificate_code", { length: 40 }).unique(),
        issuedAt: timestamp("issued_at", { withTimezone: true }),
        participatedAt: timestamp("participated_at", { withTimezone: true }),
        confirmedBy: uuid("confirmed_by").references(() => users.id, { onDelete: "set null" }),
        confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
        isDemo: boolean("is_demo").notNull().default(false),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        uniqueIndex("uq_volunteer_hours_user_event").on(table.volunteerUserId, table.eventId),
        index("idx_volunteer_hours_user_status").on(table.volunteerUserId, table.status),
        index("idx_volunteer_hours_org").on(table.organizationId),
        check("chk_volunteer_hours_status", sql`${table.status} IN ('pending', 'confirmed', 'rejected')`),
        check("chk_volunteer_hours_value", sql`${table.hours} > 0 AND ${table.hours} <= 24`)
      ]
    );
    volunteerHoursHistory = pgTable(
      "volunteer_hours_history",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        volunteerHoursId: uuid("volunteer_hours_id").notNull().references(() => volunteerHours.id, { onDelete: "cascade" }),
        changedBy: uuid("changed_by").references(() => users.id, { onDelete: "set null" }),
        fromStatus: varchar("from_status", { length: 32 }),
        toStatus: varchar("to_status", { length: 32 }).notNull(),
        hoursBefore: numeric("hours_before", { precision: 5, scale: 2 }),
        hoursAfter: numeric("hours_after", { precision: 5, scale: 2 }).notNull(),
        note: text("note").notNull().default(""),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [index("idx_hours_history_id").on(table.volunteerHoursId, table.createdAt)]
    );
    reviews = pgTable(
      "reviews",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        authorUserId: uuid("author_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
        eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
        rating: integer("rating").notNull(),
        comment: text("comment").notNull(),
        moderationStatus: varchar("moderation_status", { length: 32 }).notNull().default("approved"),
        isDemo: boolean("is_demo").notNull().default(false),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        uniqueIndex("uq_reviews_author_event").on(table.authorUserId, table.eventId),
        index("idx_reviews_org_status").on(table.organizationId, table.moderationStatus),
        check("chk_reviews_rating", sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
        check(
          "chk_reviews_moderation",
          sql`${table.moderationStatus} IN ('pending', 'approved', 'hidden')`
        )
      ]
    );
    reports = pgTable(
      "reports",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        reporterUserId: uuid("reporter_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        targetType: varchar("target_type", { length: 32 }).notNull(),
        targetId: uuid("target_id").notNull(),
        reason: varchar("reason", { length: 120 }).notNull(),
        details: text("details").notNull().default(""),
        status: varchar("status", { length: 32 }).notNull().default("open"),
        resolutionNote: text("resolution_note"),
        resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
        resolvedAt: timestamp("resolved_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        index("idx_reports_status").on(table.status),
        check(
          "chk_reports_target_type",
          sql`${table.targetType} IN ('event', 'organization', 'user', 'review')`
        ),
        check(
          "chk_reports_status",
          sql`${table.status} IN ('open', 'in_review', 'resolved', 'dismissed')`
        )
      ]
    );
    notifications = pgTable(
      "notifications",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        type: varchar("type", { length: 64 }).notNull(),
        title: varchar("title", { length: 200 }).notNull(),
        body: text("body").notNull(),
        link: varchar("link", { length: 255 }),
        isRead: boolean("is_read").notNull().default(false),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [index("idx_notifications_user_read").on(table.userId, table.isRead, table.createdAt)]
    );
    adminAuditLogs = pgTable(
      "admin_audit_logs",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        adminUserId: uuid("admin_user_id").references(() => users.id, { onDelete: "set null" }),
        action: varchar("action", { length: 100 }).notNull(),
        entityType: varchar("entity_type", { length: 64 }).notNull(),
        entityId: varchar("entity_id", { length: 100 }),
        metadata: jsonb("metadata").notNull().default(sql`'{}'::jsonb`),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [index("idx_audit_created").on(table.createdAt)]
    );
    systemSettings = pgTable("system_settings", {
      key: varchar("key", { length: 100 }).primaryKey(),
      value: jsonb("value").notNull(),
      description: text("description").notNull().default(""),
      updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
      updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
    });
    volunteerInvitations = pgTable(
      "volunteer_invitations",
      {
        id: uuid("id").defaultRandom().primaryKey(),
        organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
        eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
        volunteerUserId: uuid("volunteer_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
        invitedByUserId: uuid("invited_by_user_id").references(() => users.id, {
          onDelete: "set null"
        }),
        message: text("message").notNull().default(""),
        status: varchar("status", { length: 24 }).notNull().default("pending"),
        respondedAt: timestamp("responded_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
      },
      (table) => [
        index("idx_invitations_org").on(table.organizationId, table.createdAt),
        index("idx_invitations_volunteer").on(table.volunteerUserId, table.status),
        index("idx_invitations_event_volunteer").on(table.eventId, table.volunteerUserId),
        check(
          "chk_invitations_status",
          sql`${table.status} IN ('pending', 'accepted', 'declined', 'cancelled')`
        )
      ]
    );
  }
});

// shared/constants.ts
function getCategoryPhoto(slug) {
  const valid = DEFAULT_CATEGORIES.some((c) => c.slug === slug) ? slug : "other";
  return `/images/events/${valid}.jpg`;
}
var VERIFICATION_STATUSES, CONTACTS_PRIVACY_MODES, EVENT_FORMATS, EVENT_STATUSES, REVIEW_MODERATION_STATUSES, REPORT_STATUSES, REPORT_TARGET_TYPES, DEFAULT_CATEGORIES, APPLICATION_STATUS_LABELS, ATTENDANCE_STATUS_LABELS;
var init_constants = __esm({
  "shared/constants.ts"() {
    "use strict";
    VERIFICATION_STATUSES = ["pending", "verified", "rejected"];
    CONTACTS_PRIVACY_MODES = ["authenticated", "accepted_only", "hidden"];
    EVENT_FORMATS = ["offline", "online", "hybrid"];
    EVENT_STATUSES = [
      "draft",
      "published",
      "cancelled",
      "completed",
      "archived",
      "moderated_hidden"
    ];
    REVIEW_MODERATION_STATUSES = ["pending", "approved", "hidden"];
    REPORT_STATUSES = ["open", "in_review", "resolved", "dismissed"];
    REPORT_TARGET_TYPES = ["event", "organization", "user", "review"];
    DEFAULT_CATEGORIES = [
      { slug: "ecology", name: "\u042D\u043A\u043E\u043B\u043E\u0433\u0438\u044F", description: "\u041E\u0437\u0435\u043B\u0435\u043D\u0435\u043D\u0438\u0435, \u0441\u0443\u0431\u0431\u043E\u0442\u043D\u0438\u043A\u0438, \u043F\u0435\u0440\u0435\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u0438 \u0437\u0430\u0449\u0438\u0442\u0430 \u043F\u0440\u0438\u0440\u043E\u0434\u044B", icon: "leaf" },
      { slug: "children", name: "\u041F\u043E\u043C\u043E\u0449\u044C \u0434\u0435\u0442\u044F\u043C", description: "\u041D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u043E, \u0442\u0432\u043E\u0440\u0447\u0435\u0441\u043A\u0438\u0435 \u043C\u0430\u0441\u0442\u0435\u0440-\u043A\u043B\u0430\u0441\u0441\u044B \u0438 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430 \u0434\u0435\u0442\u0435\u0439", icon: "baby" },
      { slug: "elderly", name: "\u041F\u043E\u043C\u043E\u0449\u044C \u043F\u043E\u0436\u0438\u043B\u044B\u043C \u043B\u044E\u0434\u044F\u043C", description: "\u0417\u0430\u0431\u043E\u0442\u0430, \u0430\u0434\u0440\u0435\u0441\u043D\u0430\u044F \u043F\u043E\u043C\u043E\u0449\u044C \u0438 \u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0441 \u043F\u043E\u0436\u0438\u043B\u044B\u043C\u0438", icon: "heart-handshake" },
      { slug: "charity", name: "\u0411\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C", description: "\u0421\u0431\u043E\u0440\u044B \u0432\u0435\u0449\u0435\u0439, \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432\u044B\u0435 \u043D\u0430\u0431\u043E\u0440\u044B \u0438 \u0433\u0443\u043C\u0430\u043D\u0438\u0442\u0430\u0440\u043D\u044B\u0435 \u0430\u043A\u0446\u0438\u0438", icon: "gift" },
      { slug: "education", name: "\u041E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u043D\u0438\u0435", description: "\u0411\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B\u0435 \u0443\u0440\u043E\u043A\u0438, \u0446\u0438\u0444\u0440\u043E\u0432\u0430\u044F \u0433\u0440\u0430\u043C\u043E\u0442\u043D\u043E\u0441\u0442\u044C \u0438 \u044F\u0437\u044B\u043A\u043E\u0432\u044B\u0435 \u043A\u043B\u0443\u0431\u044B", icon: "book-open" },
      { slug: "animals", name: "\u0416\u0438\u0432\u043E\u0442\u043D\u044B\u0435", description: "\u041F\u043E\u043C\u043E\u0449\u044C \u043F\u0440\u0438\u044E\u0442\u0430\u043C, \u0432\u044B\u0433\u0443\u043B \u0438 \u0443\u0445\u043E\u0434 \u0437\u0430 \u0431\u0435\u0437\u0434\u043E\u043C\u043D\u044B\u043C\u0438 \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u043C\u0438", icon: "paw-print" },
      { slug: "medicine", name: "\u041C\u0435\u0434\u0438\u0446\u0438\u043D\u0430", description: "\u0414\u043E\u043D\u043E\u0440\u0441\u0442\u0432\u043E, \u043F\u0440\u043E\u0444\u0438\u043B\u0430\u043A\u0442\u0438\u043A\u0430 \u0438 \u0441\u043E\u043F\u0440\u043E\u0432\u043E\u0436\u0434\u0435\u043D\u0438\u0435 \u043C\u0435\u0434\u0438\u0446\u0438\u043D\u0441\u043A\u0438\u0445 \u0430\u043A\u0446\u0438\u0439", icon: "stethoscope" },
      { slug: "social", name: "\u0421\u043E\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0435 \u043F\u0440\u043E\u0435\u043A\u0442\u044B", description: "\u0418\u043D\u043A\u043B\u044E\u0437\u0438\u044F, \u0433\u043E\u0440\u043E\u0434\u0441\u043A\u0438\u0435 \u0438\u043D\u0438\u0446\u0438\u0430\u0442\u0438\u0432\u044B \u0438 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430 \u0443\u044F\u0437\u0432\u0438\u043C\u044B\u0445 \u0433\u0440\u0443\u043F\u043F", icon: "users" },
      { slug: "culture", name: "\u041A\u0443\u043B\u044C\u0442\u0443\u0440\u0430", description: "\u0424\u0435\u0441\u0442\u0438\u0432\u0430\u043B\u0438, \u043C\u0443\u0437\u0435\u0438, \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0438 \u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043D\u0430\u0441\u043B\u0435\u0434\u0438\u044F", icon: "palette" },
      { slug: "sport", name: "\u0421\u043F\u043E\u0440\u0442", description: "\u0411\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u0437\u0430\u0431\u0435\u0433\u0438, \u0442\u0443\u0440\u043D\u0438\u0440\u044B \u0438 \u0437\u0434\u043E\u0440\u043E\u0432\u044B\u0439 \u043E\u0431\u0440\u0430\u0437 \u0436\u0438\u0437\u043D\u0438", icon: "trophy" },
      { slug: "other", name: "\u0414\u0440\u0443\u0433\u043E\u0435", description: "\u041F\u0440\u043E\u0447\u0438\u0435 \u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u043E \u043F\u043E\u043B\u0435\u0437\u043D\u044B\u0435 \u0438\u043D\u0438\u0446\u0438\u0430\u0442\u0438\u0432\u044B \u0438 \u0430\u043A\u0446\u0438\u0438", icon: "sparkles" }
    ];
    APPLICATION_STATUS_LABELS = {
      pending: "\u041D\u0430 \u0440\u0430\u0441\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u0438\u0438",
      accepted: "\u041E\u0434\u043E\u0431\u0440\u0435\u043D\u0430",
      rejected: "\u041E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0430",
      cancelled: "\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u0430",
      withdrawn: "\u041E\u0442\u043E\u0437\u0432\u0430\u043D\u0430",
      completed: "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430",
      waitlisted: "\u0412 \u043B\u0438\u0441\u0442\u0435 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F"
    };
    ATTENDANCE_STATUS_LABELS = {
      unmarked: "\u041D\u0435 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043E",
      present: "\u041F\u0440\u0438\u0448\u0451\u043B",
      absent: "\u041D\u0435 \u043F\u0440\u0438\u0448\u0451\u043B"
    };
  }
});

// server/auth/crypto.ts
import crypto from "node:crypto";
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}
function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("hex");
}
function hashToken(token) {
  const secret = process.env.AUTH_SECRET || "volungo-dev-local-secret-change-in-production";
  return crypto.createHmac("sha256", secret).update(token).digest("hex");
}
var SCRYPT_KEYLEN;
var init_crypto = __esm({
  "server/auth/crypto.ts"() {
    "use strict";
    SCRYPT_KEYLEN = 64;
  }
});

// server/db/seed-runner.ts
var seed_runner_exports = {};
__export(seed_runner_exports, {
  ensureBaseData: () => ensureBaseData,
  generateCertificateCode: () => generateCertificateCode,
  seedDatabase: () => seedDatabase
});
import crypto2 from "node:crypto";
import { eq, isNull, or } from "drizzle-orm";
function addDays(base, days, hour, minute = 0) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}
function generateCertificateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto2.randomBytes(12);
  let raw = "";
  for (let i = 0; i < 12; i++) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  return `VG-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}
async function ensureBaseData(db) {
  let categoriesInserted = 0;
  for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
    const cat = DEFAULT_CATEGORIES[i];
    const existing = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, cat.slug)).limit(1);
    if (existing.length === 0) {
      await db.insert(categories).values({
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        sortOrder: i + 1,
        isActive: true
      });
      categoriesInserted++;
    }
  }
  const defaultSettings = [
    {
      key: "platform_region",
      value: {
        defaultCity: "\u0411\u0438\u0448\u043A\u0435\u043A",
        country: "\u041A\u044B\u0440\u0433\u044B\u0437\u0441\u0442\u0430\u043D",
        timezone: "Asia/Bishkek",
        supportedLanguages: ["ru", "ky", "en"]
      },
      description: "\u0420\u0435\u0433\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u044B VolnaGO"
    },
    {
      key: "minor_safety_policy",
      value: { minVolunteerAge: 14, requireParentalConsentUnder: 18, hideMinorContacts: true },
      description: "\u041F\u0440\u0430\u0432\u0438\u043B\u0430 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u0438 \u0434\u043B\u044F \u043D\u0435\u0441\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E\u043B\u0435\u0442\u043D\u0438\u0445 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432"
    }
  ];
  for (const s of defaultSettings) {
    await db.insert(systemSettings).values(s).onConflictDoNothing({ target: systemSettings.key });
  }
  return { categoriesInserted };
}
async function seedDatabase(db) {
  const report = {
    categoriesInserted: 0,
    usersInserted: 0,
    organizationsInserted: 0,
    eventsInserted: 0,
    applicationsInserted: 0,
    hoursInserted: 0,
    updatedMetadata: 0,
    skipped: 0
  };
  const base = await ensureBaseData(db);
  report.categoriesInserted = base.categoriesInserted;
  report.skipped += DEFAULT_CATEGORIES.length - base.categoriesInserted;
  const ensureUser = async (email, password, role, isDemo = true) => {
    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (found.length > 0) {
      report.skipped++;
      return found[0].id;
    }
    const [created] = await db.insert(users).values({
      email,
      passwordHash: hashPassword(password),
      role,
      isDemo
    }).returning({ id: users.id });
    report.usersInserted++;
    return created.id;
  };
  const adminId = await ensureUser("admin@volungo.kg", "AdminVolunGo2026!", "admin", true);
  const demoVolunteers = [
    {
      email: "aigerim.demo@volungo.kg",
      name: "\u0410\u0439\u0433\u0435\u0440\u0438\u043C \u0421\u0430\u0434\u044B\u043A\u043E\u0432\u0430",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      bio: "\u0421\u0442\u0443\u0434\u0435\u043D\u0442\u043A\u0430 \u0444\u0430\u043A\u0443\u043B\u044C\u0442\u0435\u0442\u0430 \u044D\u043A\u043E\u043B\u043E\u0433\u0438\u0438, \u043F\u043E\u043C\u043E\u0433\u0430\u044E \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u043E\u0432\u044B\u0432\u0430\u0442\u044C \u0433\u043E\u0440\u043E\u0434\u0441\u043A\u0438\u0435 \u0441\u0443\u0431\u0431\u043E\u0442\u043D\u0438\u043A\u0438 \u0438 \u043F\u043E\u0441\u0430\u0434\u043A\u0438 \u0434\u0435\u0440\u0435\u0432\u044C\u0435\u0432 \u0432 \u0411\u0438\u0448\u043A\u0435\u043A\u0435.",
      interests: ["\u042D\u043A\u043E\u043B\u043E\u0433\u0438\u044F", "\u041E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u043D\u0438\u0435", "\u041A\u0443\u043B\u044C\u0442\u0443\u0440\u0430"],
      skills: ["\u041A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0446\u0438\u044F \u0433\u0440\u0443\u043F\u043F", "\u0424\u043E\u0442\u043E\u0441\u044A\u0451\u043C\u043A\u0430", "\u041A\u044B\u0440\u0433\u044B\u0437\u0441\u043A\u0438\u0439 \u0438 \u0440\u0443\u0441\u0441\u043A\u0438\u0439 \u044F\u0437\u044B\u043A\u0438"],
      directions: ["ecology", "education"]
    },
    {
      email: "timur.demo@volungo.kg",
      name: "\u0422\u0438\u043C\u0443\u0440 \u0410\u0441\u0430\u043D\u043E\u0432",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      bio: "\u041F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u0438\u0441\u0442 \u0438 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u0432\u044B\u0445\u043E\u0434\u043D\u043E\u0433\u043E \u0434\u043D\u044F. \u041F\u0440\u043E\u0432\u043E\u0436\u0443 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B\u0435 \u0437\u0430\u043D\u044F\u0442\u0438\u044F \u043F\u043E \u0446\u0438\u0444\u0440\u043E\u0432\u043E\u0439 \u0433\u0440\u0430\u043C\u043E\u0442\u043D\u043E\u0441\u0442\u0438 \u0434\u043B\u044F \u0448\u043A\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432 \u0438 \u043F\u043E\u0436\u0438\u043B\u044B\u0445.",
      interests: ["\u041E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u043D\u0438\u0435", "\u041F\u043E\u043C\u043E\u0449\u044C \u043F\u043E\u0436\u0438\u043B\u044B\u043C \u043B\u044E\u0434\u044F\u043C", "\u0421\u043F\u043E\u0440\u0442"],
      skills: ["\u041A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u043D\u0430\u044F \u0433\u0440\u0430\u043C\u043E\u0442\u043D\u043E\u0441\u0442\u044C", "\u041D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u043E", "\u041B\u043E\u0433\u0438\u0441\u0442\u0438\u043A\u0430"],
      directions: ["education", "elderly", "sport"]
    },
    {
      email: "bermet.demo@volungo.kg",
      name: "\u0411\u0435\u0440\u043C\u0435\u0442 \u0422\u043E\u043A\u0442\u043E\u0433\u0443\u043B\u043E\u0432\u0430",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      bio: "\u041F\u043E\u043C\u043E\u0433\u0430\u044E \u043F\u0440\u0438\u044E\u0442\u0430\u043C \u0434\u043B\u044F \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u0445 \u0438 \u0443\u0447\u0430\u0441\u0442\u0432\u0443\u044E \u0432 \u0431\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0445 \u0430\u043A\u0446\u0438\u044F\u0445.",
      interests: ["\u0416\u0438\u0432\u043E\u0442\u043D\u044B\u0435", "\u0411\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C", "\u041F\u043E\u043C\u043E\u0449\u044C \u0434\u0435\u0442\u044F\u043C"],
      skills: ["\u0423\u0445\u043E\u0434 \u0437\u0430 \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u043C\u0438", "SMM \u0438 \u0442\u0435\u043A\u0441\u0442\u044B", "\u041F\u0435\u0440\u0432\u0430\u044F \u043F\u043E\u043C\u043E\u0449\u044C"],
      directions: ["animals", "charity", "children"]
    },
    {
      email: "daniyar.demo@volungo.kg",
      name: "\u0414\u0430\u043D\u0438\u044F\u0440 \u0411\u0435\u043A\u0442\u0443\u0440\u043E\u0432",
      city: "\u041E\u0448",
      bio: "\u041A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u043E\u0440 \u043C\u043E\u043B\u043E\u0434\u0451\u0436\u043D\u044B\u0445 \u0438\u043D\u0438\u0446\u0438\u0430\u0442\u0438\u0432 \u0438 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0445 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u043A\u0438\u0445 \u0441\u0442\u0430\u0440\u0442\u043E\u0432.",
      interests: ["\u0421\u043F\u043E\u0440\u0442", "\u0421\u043E\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0435 \u043F\u0440\u043E\u0435\u043A\u0442\u044B", "\u042D\u043A\u043E\u043B\u043E\u0433\u0438\u044F"],
      skills: ["\u0421\u0443\u0434\u0435\u0439\u0441\u0442\u0432\u043E", "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0439", "\u041A\u043E\u043C\u043C\u0443\u043D\u0438\u043A\u0430\u0446\u0438\u044F"],
      directions: ["sport", "social", "ecology"]
    },
    {
      email: "madina.demo@volungo.kg",
      name: "\u041C\u0430\u0434\u0438\u043D\u0430 \u0416\u0443\u043C\u0430\u0431\u0430\u0435\u0432\u0430",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      bio: "\u0411\u0443\u0434\u0443\u0449\u0438\u0439 \u0432\u0440\u0430\u0447, \u0443\u0447\u0430\u0441\u0442\u0432\u0443\u044E \u0432 \u043F\u0440\u043E\u0444\u0438\u043B\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u0430\u043A\u0446\u0438\u044F\u0445 \u0438 \u043F\u043E\u043C\u043E\u0449\u0438 \u0434\u0435\u0442\u0441\u043A\u0438\u043C \u0446\u0435\u043D\u0442\u0440\u0430\u043C.",
      interests: ["\u041C\u0435\u0434\u0438\u0446\u0438\u043D\u0430", "\u041F\u043E\u043C\u043E\u0449\u044C \u0434\u0435\u0442\u044F\u043C", "\u0411\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C"],
      skills: ["\u041F\u0435\u0440\u0432\u0430\u044F \u043C\u0435\u0434\u0438\u0446\u0438\u043D\u0441\u043A\u0430\u044F \u043F\u043E\u043C\u043E\u0449\u044C", "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u0438"],
      directions: ["medicine", "children"]
    }
  ];
  const volunteerIds = [];
  for (const v of demoVolunteers) {
    const uid = await ensureUser(v.email, "VolunteerDemo2026!", "volunteer", true);
    volunteerIds.push(uid);
    const existingProfile = await db.select().from(volunteerProfiles).where(eq(volunteerProfiles.userId, uid)).limit(1);
    if (existingProfile.length === 0) {
      await db.insert(volunteerProfiles).values({
        userId: uid,
        displayName: v.name,
        city: v.city,
        bio: v.bio,
        interests: v.interests,
        skills: v.skills,
        volunteerDirections: v.directions,
        isPublic: true,
        showInRating: true,
        isMinor: false
      });
    }
  }
  const demoOrgsData = [
    {
      email: "ecobishkek.demo@volungo.kg",
      phone: "+996555210101",
      name: "\u0418\u043D\u0438\u0446\u0438\u0430\u0442\u0438\u0432\u0430 \xAB\u0417\u0435\u043B\u0451\u043D\u044B\u0439 \u0411\u0438\u0448\u043A\u0435\u043A\xBB",
      slug: "zelenyi-bishkek",
      legacySlug: "zelenyi-bishkek-demo",
      organizationType: "\u041E\u0431\u0449\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F \u0438\u043D\u0438\u0446\u0438\u0430\u0442\u0438\u0432\u0430",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      address: "\u0443\u043B. \u041A\u0438\u0435\u0432\u0441\u043A\u0430\u044F, 114",
      website: "https://volnago.kg/organizations/zelenyi-bishkek",
      socialLinks: { telegram: "https://t.me/zelenyi_bishkek", instagram: "https://instagram.com/zelenyi.bishkek" },
      description: "\u0413\u043E\u0440\u043E\u0434\u0441\u043A\u043E\u0435 \u044D\u043A\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E, \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u044F\u044E\u0449\u0435\u0435 \u0436\u0438\u0442\u0435\u043B\u0435\u0439 \u0411\u0438\u0448\u043A\u0435\u043A\u0430 \u0434\u043B\u044F \u043E\u0437\u0435\u043B\u0435\u043D\u0435\u043D\u0438\u044F \u043F\u0430\u0440\u043A\u043E\u0432, \u0440\u0430\u0437\u0434\u0435\u043B\u044C\u043D\u043E\u0433\u043E \u0441\u0431\u043E\u0440\u0430 \u043E\u0442\u0445\u043E\u0434\u043E\u0432 \u0438 \u043E\u0447\u0438\u0441\u0442\u043A\u0438 \u0431\u0435\u0440\u0435\u0433\u043E\u0432 \u0440\u0435\u043A \u0410\u043B\u0430-\u0410\u0440\u0447\u0430 \u0438 \u0410\u043B\u0430\u043C\u0435\u0434\u0438\u043D.",
      mission: "\u0421\u0434\u0435\u043B\u0430\u0442\u044C \u0411\u0438\u0448\u043A\u0435\u043A \u0447\u0438\u0441\u0442\u044B\u043C, \u0437\u0435\u043B\u0451\u043D\u044B\u043C \u0438 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u044B\u043C \u0433\u043E\u0440\u043E\u0434\u043E\u043C \u0441\u0438\u043B\u0430\u043C\u0438 \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u0433\u043E\u0440\u043E\u0436\u0430\u043D.",
      focusAreas: ["ecology", "education"],
      logoUrl: "/images/orgs/eco-bishkek.svg"
    },
    {
      email: "dobrye-ruki.demo@volungo.kg",
      phone: "+996700320202",
      name: "\u0424\u043E\u043D\u0434 \xAB\u0416\u044B\u043B\u0443\u0443 \u0416\u04AF\u0440\u04E9\u043A\xBB",
      slug: "zhyluu-zhurok",
      legacySlug: "zhyluu-zhurok-demo",
      organizationType: "\u0411\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0444\u043E\u043D\u0434",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      address: "\u043F\u0440. \u0427\u0443\u0439, 207",
      website: "https://volnago.kg/organizations/zhyluu-zhurok",
      socialLinks: { telegram: "https://t.me/zhyluu_zhurok", instagram: "https://instagram.com/zhyluu.zhurok" },
      description: "\u041F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430 \u043E\u0434\u0438\u043D\u043E\u043A\u0438\u0445 \u043F\u043E\u0436\u0438\u043B\u044B\u0445 \u043B\u044E\u0434\u0435\u0439, \u043C\u043D\u043E\u0433\u043E\u0434\u0435\u0442\u043D\u044B\u0445 \u0441\u0435\u043C\u0435\u0439 \u0438 \u0434\u0435\u0442\u0441\u043A\u0438\u0445 \u0441\u043E\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0445 \u0446\u0435\u043D\u0442\u0440\u043E\u0432 \u0432 \u0411\u0438\u0448\u043A\u0435\u043A\u0435 \u0438 \u0427\u0443\u0439\u0441\u043A\u043E\u0439 \u043E\u0431\u043B\u0430\u0441\u0442\u0438.",
      mission: "\u041E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u0443\u044E \u0438 \u0431\u0435\u0440\u0435\u0436\u043D\u0443\u044E \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0443 \u0442\u0435\u043C, \u043A\u0442\u043E \u043E\u0441\u043E\u0431\u0435\u043D\u043D\u043E \u043D\u0443\u0436\u0434\u0430\u0435\u0442\u0441\u044F \u0432 \u0437\u0430\u0431\u043E\u0442\u0435 \u0438 \u0432\u043D\u0438\u043C\u0430\u043D\u0438\u0438.",
      focusAreas: ["elderly", "charity", "children"],
      logoUrl: "/images/orgs/zhyluu-zhurok.svg"
    },
    {
      email: "bilim-hub.demo@volungo.kg",
      phone: "+996772430303",
      name: "\u041E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0446\u0435\u043D\u0442\u0440 \xAB\u0411\u0438\u043B\u0438\u043C \u041E\u0440\u0434\u043E\xBB",
      slug: "bilim-ordo",
      legacySlug: "bilim-ordo-demo",
      organizationType: "\u041E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0435 \u0443\u0447\u0440\u0435\u0436\u0434\u0435\u043D\u0438\u0435",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      address: "\u0443\u043B. \u0422\u044B\u043D\u044B\u0441\u0442\u0430\u043D\u043E\u0432\u0430, 193",
      website: "https://volnago.kg/organizations/bilim-ordo",
      socialLinks: { telegram: "https://t.me/bilim_ordo_kg" },
      description: "\u041E\u0442\u043A\u0440\u044B\u0442\u0430\u044F \u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u043D\u0430\u044F \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0430, \u0433\u0434\u0435 \u0441\u0442\u0443\u0434\u0435\u043D\u0442\u044B \u0438 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u044B \u043F\u0440\u043E\u0432\u043E\u0434\u044F\u0442 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B\u0435 \u0437\u0430\u043D\u044F\u0442\u0438\u044F \u043F\u043E \u043C\u0430\u0442\u0435\u043C\u0430\u0442\u0438\u043A\u0435, \u044F\u0437\u044B\u043A\u0430\u043C, \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044E \u0438 \u043F\u0440\u043E\u0444\u043E\u0440\u0438\u0435\u043D\u0442\u0430\u0446\u0438\u0438 \u0434\u043B\u044F \u043F\u043E\u0434\u0440\u043E\u0441\u0442\u043A\u043E\u0432.",
      mission: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0440\u0430\u0432\u043D\u044B\u0439 \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u0441\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u043C \u0437\u043D\u0430\u043D\u0438\u044F\u043C \u0438 \u043D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u0443 \u0434\u043B\u044F \u043C\u043E\u043B\u043E\u0434\u0451\u0436\u0438 \u041A\u044B\u0440\u0433\u044B\u0437\u0441\u0442\u0430\u043D\u0430.",
      focusAreas: ["education", "children", "social"],
      logoUrl: "/images/orgs/bilim-ordo.svg"
    },
    {
      email: "lapki-kg.demo@volungo.kg",
      phone: "+996550540404",
      name: "\u041F\u0440\u0438\u044E\u0442 \xAB\u0414\u043E\u0441 \u041B\u0430\u043F\u043A\u0438\xBB",
      slug: "dos-lapki",
      legacySlug: "dos-lapki-demo",
      organizationType: "\u041D\u041A\u041E",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      address: "\u0441. \u041D\u043E\u0432\u043E\u043F\u043E\u043A\u0440\u043E\u0432\u043A\u0430, \u0443\u043B. \u041B\u0435\u043D\u0438\u043D\u0430, 42",
      website: "https://volnago.kg/organizations/dos-lapki",
      socialLinks: { instagram: "https://instagram.com/dos.lapki.kg" },
      description: "\u0426\u0435\u043D\u0442\u0440 \u043F\u043E\u043C\u043E\u0449\u0438 \u0431\u0435\u0437\u0434\u043E\u043C\u043D\u044B\u043C \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u043C: \u0443\u0445\u043E\u0434, \u0441\u043E\u0446\u0438\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F, \u043F\u043E\u0438\u0441\u043A \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0445 \u0445\u043E\u0437\u044F\u0435\u0432 \u0438 \u043F\u0440\u043E\u0441\u0432\u0435\u0442\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u043E \u0433\u0443\u043C\u0430\u043D\u043D\u043E\u043C \u043E\u0442\u043D\u043E\u0448\u0435\u043D\u0438\u0438 \u043A \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u043C.",
      mission: "\u0414\u0430\u0442\u044C \u043A\u0430\u0436\u0434\u043E\u043C\u0443 \u0436\u0438\u0432\u043E\u0442\u043D\u043E\u043C\u0443 \u0448\u0430\u043D\u0441 \u043D\u0430 \u0437\u0430\u0431\u043E\u0442\u043B\u0438\u0432\u044B\u0439 \u0434\u043E\u043C \u0438 \u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043A\u0443\u043B\u044C\u0442\u0443\u0440\u0443 \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0433\u043E \u043E\u0442\u043D\u043E\u0448\u0435\u043D\u0438\u044F.",
      focusAreas: ["animals", "social"],
      logoUrl: "/images/orgs/dos-lapki.svg"
    },
    {
      email: "ala-too-run.demo@volungo.kg",
      phone: "+996705650505",
      name: "\u0421\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E \xAB\u0410\u043B\u0430-\u0422\u043E\u043E \u0421\u0442\u0430\u0440\u0442\xBB",
      slug: "ala-too-start",
      legacySlug: "ala-too-start-demo",
      organizationType: "\u041E\u0431\u0449\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u0430\u044F \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      address: "\u0443\u043B. \u0410\u0445\u0443\u043D\u0431\u0430\u0435\u0432\u0430, 97",
      website: "https://volnago.kg/organizations/ala-too-start",
      socialLinks: { telegram: "https://t.me/alatoo_start", instagram: "https://instagram.com/alatoo.start" },
      description: "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0431\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0445 \u0437\u0430\u0431\u0435\u0433\u043E\u0432, \u0438\u043D\u043A\u043B\u044E\u0437\u0438\u0432\u043D\u044B\u0445 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0445 \u0444\u0435\u0441\u0442\u0438\u0432\u0430\u043B\u0435\u0439 \u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u0445 \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043E\u043A \u0432 \u043F\u0430\u0440\u043A\u0430\u0445 \u0411\u0438\u0448\u043A\u0435\u043A\u0430 \u0438 \u041E\u0448\u0430.",
      mission: "\u041E\u0431\u044A\u0435\u0434\u0438\u043D\u044F\u0442\u044C \u043B\u044E\u0434\u0435\u0439 \u0432\u043E\u043A\u0440\u0443\u0433 \u0437\u0434\u043E\u0440\u043E\u0432\u043E\u0433\u043E \u043E\u0431\u0440\u0430\u0437\u0430 \u0436\u0438\u0437\u043D\u0438 \u0438 \u0431\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0445 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0445 \u0438\u043D\u0438\u0446\u0438\u0430\u0442\u0438\u0432.",
      focusAreas: ["sport", "medicine", "culture"],
      logoUrl: "/images/orgs/ala-too-start.svg"
    },
    {
      email: "muras-culture.demo@volungo.kg",
      phone: "+996551760606",
      name: "\u041A\u0443\u043B\u044C\u0442\u0443\u0440\u043D\u0430\u044F \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430 \xAB\u041C\u0443\u0440\u0430\u0441\xBB",
      slug: "muras-culture",
      legacySlug: "muras-culture-demo",
      organizationType: "\u041D\u041A\u041E",
      city: "\u041A\u0430\u0440\u0430\u043A\u043E\u043B",
      address: "\u0443\u043B. \u0422\u043E\u043A\u0442\u043E\u0433\u0443\u043B\u0430, 250",
      website: "https://volnago.kg/organizations/muras-culture",
      socialLinks: { instagram: "https://instagram.com/muras.karakol" },
      description: "\u041F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430 \u0440\u0435\u0433\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0445 \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A, \u043A\u0443\u043B\u044C\u0442\u0443\u0440\u043D\u044B\u0445 \u0444\u0435\u0441\u0442\u0438\u0432\u0430\u043B\u0435\u0439, \u0432\u044B\u0441\u0442\u0430\u0432\u043E\u043A \u043C\u043E\u043B\u043E\u0434\u044B\u0445 \u0445\u0443\u0434\u043E\u0436\u043D\u0438\u043A\u043E\u0432 \u0438 \u043F\u0440\u043E\u0435\u043A\u0442\u043E\u0432 \u043F\u043E \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044E \u0438\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u043E\u0433\u043E \u043D\u0430\u0441\u043B\u0435\u0434\u0438\u044F.",
      mission: "\u0420\u0430\u0437\u0432\u0438\u0432\u0430\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0443\u044E \u043A\u0443\u043B\u044C\u0442\u0443\u0440\u043D\u0443\u044E \u0441\u0440\u0435\u0434\u0443 \u0432 \u0433\u043E\u0440\u043E\u0434\u0430\u0445 \u0438 \u0440\u0435\u0433\u0438\u043E\u043D\u0430\u0445 \u041A\u044B\u0440\u0433\u044B\u0437\u0441\u0442\u0430\u043D\u0430.",
      focusAreas: ["culture", "education", "other"],
      logoUrl: "/images/orgs/muras-culture.svg"
    }
  ];
  const orgMap = /* @__PURE__ */ new Map();
  for (const o of demoOrgsData) {
    const ownerId = await ensureUser(o.email, "OrgDemo2026!", "organization", true);
    const existingOrg = await db.select().from(organizations).where(
      or(
        eq(organizations.slug, o.slug),
        eq(organizations.slug, o.legacySlug),
        eq(organizations.ownerUserId, ownerId)
      )
    ).limit(1);
    if (existingOrg.length > 0) {
      orgMap.set(o.slug, existingOrg[0].id);
      orgMap.set(o.legacySlug, existingOrg[0].id);
      if (!existingOrg[0].contactPhone || existingOrg[0].slug !== o.slug || existingOrg[0].verificationStatus !== "verified") {
        await db.update(organizations).set({
          slug: o.slug,
          website: o.website,
          contactPhone: o.phone,
          socialLinks: o.socialLinks,
          verificationStatus: "verified",
          verifiedAt: existingOrg[0].verifiedAt ?? /* @__PURE__ */ new Date(),
          verifiedBy: existingOrg[0].verifiedBy ?? adminId,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq(organizations.id, existingOrg[0].id));
        report.updatedMetadata++;
      } else {
        report.skipped++;
      }
    } else {
      const [createdOrg] = await db.insert(organizations).values({
        ownerUserId: ownerId,
        name: o.name,
        slug: o.slug,
        organizationType: o.organizationType,
        city: o.city,
        address: o.address,
        website: o.website,
        socialLinks: o.socialLinks,
        contactsPrivacy: "authenticated",
        contactEmail: o.email,
        contactPhone: o.phone,
        description: o.description,
        mission: o.mission,
        focusAreas: o.focusAreas,
        logoUrl: o.logoUrl,
        verificationStatus: "verified",
        verifiedAt: /* @__PURE__ */ new Date(),
        verifiedBy: adminId,
        isDemo: true
      }).returning({ id: organizations.id });
      orgMap.set(o.slug, createdOrg.id);
      orgMap.set(o.legacySlug, createdOrg.id);
      report.organizationsInserted++;
    }
  }
  const now = /* @__PURE__ */ new Date();
  const demoEvents = [
    {
      orgSlug: "zelenyi-bishkek-demo",
      slug: "posadka-derevev-botanicheskii-sad",
      title: "\u041F\u043E\u0441\u0430\u0434\u043A\u0430 \u0441\u0430\u0436\u0435\u043D\u0446\u0435\u0432 \u0432 \u0411\u043E\u0442\u0430\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u043C \u0441\u0430\u0434\u0443",
      category: "ecology",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0411\u043E\u0442\u0430\u043D\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0441\u0430\u0434 \u0438\u043C. \u042D. \u0413\u0430\u0440\u0435\u0435\u0432\u0430, \u0443\u043B. \u0410\u0445\u0443\u043D\u0431\u0430\u0435\u0432\u0430, 1\u0410",
      meetingPoint: "\u0423 \u0446\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0445 \u0432\u043E\u0440\u043E\u0442 \u0441\u043E \u0441\u0442\u043E\u0440\u043E\u043D\u044B \u0443\u043B. \u0410\u0445\u0443\u043D\u0431\u0430\u0435\u0432\u0430",
      meetingLat: "42.846800",
      meetingLng: "74.614300",
      startAt: addDays(now, 4, 9, 30),
      endAt: addDays(now, 4, 13, 30),
      durationHours: "4.00",
      capacity: 40,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: "\u0423\u0434\u043E\u0431\u043D\u0430\u044F \u0437\u0430\u043A\u0440\u044B\u0442\u0430\u044F \u043E\u0431\u0443\u0432\u044C \u0438 \u0433\u043E\u0442\u043E\u0432\u043D\u043E\u0441\u0442\u044C \u043A \u0440\u0430\u0431\u043E\u0442\u0435 \u043D\u0430 \u0441\u0432\u0435\u0436\u0435\u043C \u0432\u043E\u0437\u0434\u0443\u0445\u0435. \u041F\u0435\u0440\u0447\u0430\u0442\u043A\u0438 \u0438 \u0438\u043D\u0432\u0435\u043D\u0442\u0430\u0440\u044C \u0432\u044B\u0434\u0430\u0451\u043C \u043D\u0430 \u043C\u0435\u0441\u0442\u0435.",
      whatToBring: "\u041C\u043D\u043E\u0433\u043E\u0440\u0430\u0437\u043E\u0432\u0430\u044F \u0431\u0443\u0442\u044B\u043B\u043A\u0430 \u0434\u043B\u044F \u0432\u043E\u0434\u044B, \u0433\u043E\u043B\u043E\u0432\u043D\u043E\u0439 \u0443\u0431\u043E\u0440, \u0441\u043E\u043B\u043D\u0446\u0435\u0437\u0430\u0449\u0438\u0442\u043D\u044B\u0439 \u043A\u0440\u0435\u043C, \u0441\u043C\u0435\u043D\u043D\u0430\u044F \u0444\u0443\u0442\u0431\u043E\u043B\u043A\u0430.",
      coordinatorName: "\u0410\u0439\u0431\u0435\u043A \u0422\u043E\u043A\u0442\u043E\u0441\u0443\u043D\u043E\u0432",
      coordinatorPhone: "+996555210110",
      coordinatorEmail: "aibek.eco@volungo.kg",
      coordinatorTelegram: "@aibek_ecobishkek",
      contactInfo: "\u0421\u0431\u043E\u0440 \u0443 \u0433\u043B\u0430\u0432\u043D\u043E\u0433\u043E \u0432\u0445\u043E\u0434\u0430 \u0441 09:15, \u043E\u0440\u0438\u0435\u043D\u0442\u0438\u0440 \u2014 \u0431\u0430\u043D\u043D\u0435\u0440 VolnaGO",
      imageUrl: "/images/events/ecology.jpg",
      status: "published",
      description: "\u041F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u044F\u0439\u0442\u0435\u0441\u044C \u043A \u043F\u043E\u0441\u0430\u0434\u043A\u0435 150 \u0441\u0430\u0436\u0435\u043D\u0446\u0435\u0432 \u043A\u043B\u0451\u043D\u0430, \u0434\u0443\u0431\u0430 \u0438 \u044F\u0441\u0435\u043D\u044F. \u0414\u0435\u043D\u0434\u0440\u043E\u043B\u043E\u0433\u0438 \u0441\u0430\u0434\u0430 \u043F\u0440\u043E\u0432\u0435\u0434\u0443\u0442 \u043A\u0440\u0430\u0442\u043A\u0438\u0439 \u0438\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u0430\u0436 \u043F\u043E \u043F\u0440\u0430\u0432\u0438\u043B\u044C\u043D\u043E\u0439 \u043F\u043E\u0441\u0430\u0434\u043A\u0435 \u0438 \u0443\u0445\u043E\u0434\u0443, \u0430 \u043F\u043E\u0441\u043B\u0435 \u0440\u0430\u0431\u043E\u0442\u044B \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0436\u0434\u0451\u0442 \u0433\u043E\u0440\u044F\u0447\u0438\u0439 \u0447\u0430\u0439 \u0438 \u0437\u043D\u0430\u043A\u043E\u043C\u0441\u0442\u0432\u043E \u0441 \u043A\u043E\u043C\u0430\u043D\u0434\u043E\u0439."
    },
    {
      orgSlug: "zelenyi-bishkek-demo",
      slug: "subbotnik-reka-ala-archa",
      title: "\u042D\u043A\u043E-\u0430\u043A\u0446\u0438\u044F \u043F\u043E \u043E\u0447\u0438\u0441\u0442\u043A\u0435 \u0431\u0435\u0440\u0435\u0433\u0430 \u0440\u0435\u043A\u0438 \u0410\u043B\u0430-\u0410\u0440\u0447\u0430",
      category: "ecology",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u041D\u0430\u0431\u0435\u0440\u0435\u0436\u043D\u0430\u044F \u0440\u0435\u043A\u0438 \u0410\u043B\u0430-\u0410\u0440\u0447\u0430, \u0440\u0430\u0439\u043E\u043D \u042E\u0436\u043D\u043E\u0439 \u043C\u0430\u0433\u0438\u0441\u0442\u0440\u0430\u043B\u0438",
      meetingPoint: "\u0412\u043E\u0437\u043B\u0435 \u043F\u0435\u0448\u0435\u0445\u043E\u0434\u043D\u043E\u0433\u043E \u043C\u043E\u0441\u0442\u0430 \u043D\u0430 \u043F\u0435\u0440\u0435\u0441\u0435\u0447\u0435\u043D\u0438\u0438 \u0441 \u042E\u0436\u043D\u043E\u0439 \u043C\u0430\u0433\u0438\u0441\u0442\u0440\u0430\u043B\u044C\u044E",
      meetingLat: "42.828900",
      meetingLng: "74.597600",
      startAt: addDays(now, 9, 10, 0),
      endAt: addDays(now, 9, 13, 0),
      durationHours: "3.00",
      capacity: 35,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: "\u041F\u043B\u043E\u0442\u043D\u0430\u044F \u043E\u0434\u0435\u0436\u0434\u0430 \u043F\u043E \u043F\u043E\u0433\u043E\u0434\u0435, \u0441\u043E\u0431\u043B\u044E\u0434\u0435\u043D\u0438\u0435 \u0442\u0435\u0445\u043D\u0438\u043A\u0438 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u0438 \u0443 \u0431\u0435\u0440\u0435\u0433\u043E\u0432\u043E\u0439 \u043B\u0438\u043D\u0438\u0438.",
      whatToBring: "\u041F\u0438\u0442\u044C\u0435\u0432\u0430\u044F \u0432\u043E\u0434\u0430, \u0443\u0434\u043E\u0431\u043D\u044B\u0435 \u043A\u0440\u043E\u0441\u0441\u043E\u0432\u043A\u0438, \u043B\u0451\u0433\u043A\u0438\u0439 \u043F\u0435\u0440\u0435\u043A\u0443\u0441.",
      coordinatorName: "\u041D\u0443\u0440\u0437\u0430\u0442 \u041A\u0430\u043B\u044B\u043A\u043E\u0432\u0430",
      coordinatorPhone: "+996555210112",
      coordinatorEmail: "nurzat.eco@volungo.kg",
      coordinatorTelegram: "@nurzat_eco",
      contactInfo: "\u0418\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u0430\u0436 \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F \u0440\u043E\u0432\u043D\u043E \u0432 10:00 \u0443 \u043C\u043E\u0441\u0442\u0430",
      imageUrl: "/images/events/ecology-river.jpg",
      status: "published",
      description: "\u0421\u043E\u0431\u0438\u0440\u0430\u0435\u043C \u043F\u043B\u0430\u0441\u0442\u0438\u043A, \u0441\u0442\u0435\u043A\u043B\u043E \u0438 \u0431\u044B\u0442\u043E\u0432\u043E\u0439 \u043C\u0443\u0441\u043E\u0440 \u0432\u0434\u043E\u043B\u044C \u0431\u0435\u0440\u0435\u0433\u043E\u0432\u043E\u0439 \u043B\u0438\u043D\u0438\u0438 \u0441 \u043F\u043E\u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0439 \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u043E\u0439 \u0438 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u043E\u0439 \u0432\u0442\u043E\u0440\u0441\u044B\u0440\u044C\u044F \u043D\u0430 \u043F\u0435\u0440\u0435\u0440\u0430\u0431\u043E\u0442\u043A\u0443."
    },
    {
      orgSlug: "zhyluu-zhurok-demo",
      slug: "tvorcheskii-den-v-detskom-centre",
      title: "\u0422\u0432\u043E\u0440\u0447\u0435\u0441\u043A\u0430\u044F \u043C\u0430\u0441\u0442\u0435\u0440\u0441\u043A\u0430\u044F \u0434\u043B\u044F \u0434\u0435\u0442\u0435\u0439 \u0438\u0437 \u0441\u043E\u0446\u0438\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u0446\u0435\u043D\u0442\u0440\u0430",
      category: "children",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0426\u0435\u043D\u0442\u0440 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0438 \u0441\u0435\u043C\u044C\u0438, \u043C\u043A\u0440. \u0414\u0436\u0430\u043B, \u0443\u043B. \u0422\u044B\u043D\u0430\u043B\u0438\u0435\u0432\u0430, 18",
      meetingPoint: "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0432\u0445\u043E\u0434 \u0446\u0435\u043D\u0442\u0440\u0430, \u0445\u043E\u043B\u043B \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u044D\u0442\u0430\u0436\u0430",
      meetingLat: "42.842100",
      meetingLng: "74.562400",
      startAt: addDays(now, 6, 14, 0),
      endAt: addDays(now, 6, 17, 0),
      durationHours: "3.00",
      capacity: 15,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: "\u0414\u043E\u0431\u0440\u043E\u0436\u0435\u043B\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C, \u0433\u043E\u0442\u043E\u0432\u043D\u043E\u0441\u0442\u044C \u0440\u0430\u0431\u043E\u0442\u0430\u0442\u044C \u0432 \u043C\u0430\u043B\u044B\u0445 \u0433\u0440\u0443\u043F\u043F\u0430\u0445. \u0412\u0441\u0435 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043B\u0435\u043D\u044B.",
      whatToBring: "\u0421\u043C\u0435\u043D\u043D\u0430\u044F \u043E\u0431\u0443\u0432\u044C (\u0438\u043B\u0438 \u0431\u0430\u0445\u0438\u043B\u044B \u0432\u044B\u0434\u0430\u0434\u0443\u0442 \u043D\u0430 \u0432\u0445\u043E\u0434\u0435), \u0445\u043E\u0440\u043E\u0448\u0435\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u0438\u0435.",
      coordinatorName: "\u0413\u0443\u043B\u044C\u043D\u0430\u0440\u0430 \u0418\u0441\u043C\u0430\u0438\u043B\u043E\u0432\u0430",
      coordinatorPhone: "+996700320210",
      coordinatorEmail: "gulnara@volungo.kg",
      coordinatorTelegram: "@gulnara_zhurok",
      contactInfo: "\u0412\u0445\u043E\u0434 \u0441\u043E \u0434\u0432\u043E\u0440\u0430 \u0446\u0435\u043D\u0442\u0440\u0430, \u043F\u043E\u043F\u0440\u043E\u0441\u0438\u0442\u044C \u043F\u043E\u0437\u0432\u0430\u0442\u044C \u043A\u0443\u0440\u0430\u0442\u043E\u0440\u0430 \u0413\u0443\u043B\u044C\u043D\u0430\u0440\u0443",
      imageUrl: "/images/events/children.jpg",
      status: "published",
      description: "\u041F\u0440\u043E\u0432\u0435\u0434\u0451\u043C \u0441\u0443\u0431\u0431\u043E\u0442\u043D\u0438\u0439 \u0442\u0432\u043E\u0440\u0447\u0435\u0441\u043A\u0438\u0439 \u0434\u0435\u043D\u044C: \u0440\u0438\u0441\u043E\u0432\u0430\u043D\u0438\u0435, \u043D\u0430\u0441\u0442\u043E\u043B\u044C\u043D\u044B\u0435 \u0438\u0433\u0440\u044B \u0438 \u0441\u043E\u0437\u0434\u0430\u043D\u0438\u0435 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u043A \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u0434\u0435\u0442\u044C\u043C\u0438 \u043E\u0442 6 \u0434\u043E 12 \u043B\u0435\u0442."
    },
    {
      orgSlug: "zhyluu-zhurok-demo",
      slug: "adresnaya-pomosh-pozhilym-bishkek",
      title: "\u0410\u0434\u0440\u0435\u0441\u043D\u0430\u044F \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0430 \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432\u044B\u0445 \u043D\u0430\u0431\u043E\u0440\u043E\u0432 \u043F\u043E\u0436\u0438\u043B\u044B\u043C \u0436\u0438\u0442\u0435\u043B\u044F\u043C",
      category: "elderly",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u041E\u0444\u0438\u0441 \u0444\u043E\u043D\u0434\u0430 \xAB\u0416\u044B\u043B\u0443\u0443 \u0416\u04AF\u0440\u04E9\u043A\xBB, \u043F\u0440. \u0427\u0443\u0439, 207",
      meetingPoint: "\u0421\u043A\u043B\u0430\u0434 \u0432\u044B\u0434\u0430\u0447\u0438 \u043D\u0430\u0431\u043E\u0440\u043E\u0432, \u0432\u0445\u043E\u0434 \u0441\u043E \u0441\u0442\u043E\u0440\u043E\u043D\u044B \u0443\u043B. \u0422\u0443\u0440\u0443\u0441\u0431\u0435\u043A\u043E\u0432\u0430",
      meetingLat: "42.875900",
      meetingLng: "74.588200",
      startAt: addDays(now, 5, 10, 0),
      endAt: addDays(now, 5, 14, 0),
      durationHours: "4.00",
      capacity: 20,
      minAge: 18,
      requiresParentalConsent: false,
      requirements: "\u041E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0441\u0442\u044C \u0438 \u043F\u0443\u043D\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C. \u041F\u0440\u0438\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044E\u0442\u0441\u044F \u0430\u0432\u0442\u043E\u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u044B \u0438 \u043F\u0435\u0448\u0438\u0435 \u043F\u0430\u0440\u044B.",
      whatToBring: "\u0417\u0430\u0440\u044F\u0436\u0435\u043D\u043D\u044B\u0439 \u0442\u0435\u043B\u0435\u0444\u043E\u043D \u0434\u043B\u044F \u043D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u0438, \u0443\u0434\u043E\u0431\u043D\u0430\u044F \u043E\u0431\u0443\u0432\u044C.",
      coordinatorName: "\u042D\u0440\u043A\u0438\u043D \u0411\u0430\u043A\u0438\u0440\u043E\u0432",
      coordinatorPhone: "+996700320215",
      coordinatorEmail: "erkin@volungo.kg",
      coordinatorTelegram: "@erkin_delivery",
      contactInfo: "\u0412\u044B\u0434\u0430\u0447\u0430 \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u043D\u044B\u0445 \u043B\u0438\u0441\u0442\u043E\u0432 \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F \u0432 09:45",
      imageUrl: "/images/events/elderly.jpg",
      status: "published",
      description: "\u041F\u043E\u043C\u043E\u0433\u0438\u0442\u0435 \u0440\u0430\u0441\u0444\u0430\u0441\u043E\u0432\u0430\u0442\u044C \u0438 \u0434\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C 40 \u0435\u0436\u0435\u043C\u0435\u0441\u044F\u0447\u043D\u044B\u0445 \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432\u044B\u0445 \u043D\u0430\u0431\u043E\u0440\u043E\u0432 \u043E\u0434\u0438\u043D\u043E\u043A\u0438\u043C \u043F\u0435\u043D\u0441\u0438\u043E\u043D\u0435\u0440\u0430\u043C \u0432 \u0421\u0432\u0435\u0440\u0434\u043B\u043E\u0432\u0441\u043A\u043E\u043C \u0438 \u041F\u0435\u0440\u0432\u043E\u043C\u0430\u0439\u0441\u043A\u043E\u043C \u0440\u0430\u0439\u043E\u043D\u0430\u0445."
    },
    {
      orgSlug: "zhyluu-zhurok-demo",
      slug: "sbor-i-sortirovka-teplyh-veshei",
      title: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u0442\u0451\u043F\u043B\u043E\u0439 \u043E\u0434\u0435\u0436\u0434\u044B \u0438 \u0448\u043A\u043E\u043B\u044C\u043D\u044B\u0445 \u043D\u0430\u0431\u043E\u0440\u043E\u0432",
      category: "charity",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u041F\u0443\u043D\u043A\u0442 \u043F\u0440\u0438\u0451\u043C\u0430, \u0443\u043B. \u0418\u0431\u0440\u0430\u0438\u043C\u043E\u0432\u0430, 103",
      meetingPoint: "\u0412\u0445\u043E\u0434 \u21162 \u0441\u043E \u0441\u0442\u043E\u0440\u043E\u043D\u044B \u043F\u0430\u0440\u043A\u043E\u0432\u043A\u0438",
      meetingLat: "42.874200",
      meetingLng: "74.616400",
      startAt: addDays(now, 8, 11, 0),
      endAt: addDays(now, 8, 15, 0),
      durationHours: "4.00",
      capacity: 25,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: "\u0412\u043D\u0438\u043C\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u043F\u0440\u0438 \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0435 \u0432\u0435\u0449\u0435\u0439 \u043F\u043E \u0440\u0430\u0437\u043C\u0435\u0440\u0430\u043C \u0438 \u0441\u0435\u0437\u043E\u043D\u0430\u043C.",
      whatToBring: "\u0423\u0434\u043E\u0431\u043D\u0430\u044F \u043F\u043E\u0432\u0441\u0435\u0434\u043D\u0435\u0432\u043D\u0430\u044F \u043E\u0434\u0435\u0436\u0434\u0430, \u0431\u0443\u0442\u044B\u043B\u043A\u0430 \u0432\u043E\u0434\u044B.",
      coordinatorName: "\u0410\u043B\u0438\u043D\u0430 \u041C\u0430\u043C\u044B\u0442\u043E\u0432\u0430",
      coordinatorPhone: "+996700320220",
      coordinatorEmail: "alina@volungo.kg",
      coordinatorTelegram: "@alina_charity",
      contactInfo: "\u041F\u043E\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \u043D\u0430 1 \u044D\u0442\u0430\u0436\u0435, \u0432\u044B\u0432\u0435\u0441\u043A\u0430 \xAB\u041F\u0443\u043D\u043A\u0442 \u043F\u043E\u043C\u043E\u0449\u0438\xBB",
      imageUrl: "/images/events/charity.jpg",
      status: "published",
      description: "\u0420\u0430\u0437\u0431\u0438\u0440\u0430\u0435\u043C \u043F\u043E\u0441\u0442\u0443\u043F\u0438\u0432\u0448\u0443\u044E \u043E\u0434\u0435\u0436\u0434\u0443 \u043F\u043E \u0440\u0430\u0437\u043C\u0435\u0440\u0430\u043C \u0438 \u0441\u0435\u0437\u043E\u043D\u0430\u043C, \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u043C \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0432\u0435\u0449\u0435\u0439 \u0438 \u0444\u043E\u0440\u043C\u0438\u0440\u0443\u0435\u043C \u0430\u0434\u0440\u0435\u0441\u043D\u044B\u0435 \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u044B \u0434\u043B\u044F \u0441\u0435\u043C\u0435\u0439 \u0432 \u0440\u0435\u0433\u0438\u043E\u043D\u0430\u0445."
    },
    {
      orgSlug: "bilim-ordo-demo",
      slug: "cifrovaya-gramotnost-dlya-pozhilyh",
      title: "\u0417\u0430\u043D\u044F\u0442\u0438\u0435 \u043F\u043E \u0446\u0438\u0444\u0440\u043E\u0432\u043E\u0439 \u0433\u0440\u0430\u043C\u043E\u0442\u043D\u043E\u0441\u0442\u0438 \u0434\u043B\u044F \u0441\u0442\u0430\u0440\u0448\u0435\u0433\u043E \u043F\u043E\u043A\u043E\u043B\u0435\u043D\u0438\u044F",
      category: "elderly",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0426\u0435\u043D\u0442\u0440 \xAB\u0411\u0438\u043B\u0438\u043C \u041E\u0440\u0434\u043E\xBB, \u0443\u043B. \u0422\u044B\u043D\u044B\u0441\u0442\u0430\u043D\u043E\u0432\u0430, 193",
      meetingPoint: "\u0420\u0435\u0441\u0435\u043F\u0448\u043D \u0446\u0435\u043D\u0442\u0440\u0430, \u0430\u0443\u0434\u0438\u0442\u043E\u0440\u0438\u044F \u21162 (2-\u0439 \u044D\u0442\u0430\u0436)",
      meetingLat: "42.873300",
      meetingLng: "74.607500",
      startAt: addDays(now, 7, 15, 0),
      endAt: addDays(now, 7, 17, 30),
      durationHours: "2.50",
      capacity: 12,
      minAge: 15,
      requiresParentalConsent: true,
      requirements: "\u0423\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u0435 \u0432\u043B\u0430\u0434\u0435\u043D\u0438\u0435 \u0441\u043C\u0430\u0440\u0442\u0444\u043E\u043D\u043E\u043C, \u0442\u0435\u0440\u043F\u0435\u043B\u0438\u0432\u043E\u0441\u0442\u044C \u0438 \u0443\u043C\u0435\u043D\u0438\u0435 \u043F\u043E\u043D\u044F\u0442\u043D\u043E \u043E\u0431\u044A\u044F\u0441\u043D\u044F\u0442\u044C.",
      whatToBring: "\u041B\u0438\u0447\u043D\u044B\u0439 \u0441\u043C\u0430\u0440\u0442\u0444\u043E\u043D \u0438\u043B\u0438 \u043F\u043B\u0430\u043D\u0448\u0435\u0442 \u0434\u043B\u044F \u0434\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0438\u0438 \u043F\u0440\u0438\u043C\u0435\u0440\u043E\u0432, \u0431\u043B\u043E\u043A\u043D\u043E\u0442.",
      coordinatorName: "\u0421\u0430\u043B\u0442\u0430\u043D\u0430\u0442 \u041E\u043C\u0443\u0440\u043E\u0432\u0430",
      coordinatorPhone: "+996772430310",
      coordinatorEmail: "saltanat@volungo.kg",
      coordinatorTelegram: "@saltanat_bilim",
      contactInfo: "\u041A\u043E\u0440\u043E\u0442\u043A\u0438\u0439 \u0438\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u0430\u0436 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432 \u0437\u0430 15 \u043C\u0438\u043D\u0443\u0442 \u0434\u043E \u043D\u0430\u0447\u0430\u043B\u0430 \u0432 \u0430\u0443\u0434\u0438\u0442\u043E\u0440\u0438\u0438 \u21162",
      imageUrl: "/images/events/elderly-digital.jpg",
      status: "published",
      description: "\u041F\u043E\u043C\u043E\u0433\u0430\u0435\u043C \u043F\u043E\u0436\u0438\u043B\u044B\u043C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C \u043E\u0441\u0432\u043E\u0438\u0442\u044C \u043C\u0435\u0441\u0441\u0435\u043D\u0434\u0436\u0435\u0440\u044B, \u0437\u0430\u043F\u0438\u0441\u044C \u043A \u0432\u0440\u0430\u0447\u0443 \u043E\u043D\u043B\u0430\u0439\u043D, \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443 \u043A\u043E\u043C\u043C\u0443\u043D\u0430\u043B\u044C\u043D\u044B\u0445 \u0441\u0447\u0435\u0442\u043E\u0432 \u0438 \u0431\u0430\u0437\u043E\u0432\u0443\u044E \u0437\u0430\u0449\u0438\u0442\u0443 \u043E\u0442 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u043D\u044B\u0445 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u043A\u043E\u0432."
    },
    {
      orgSlug: "bilim-ordo-demo",
      slug: "besplatnyi-razgovornyi-klub-angliiskogo",
      title: "\u0420\u0430\u0437\u0433\u043E\u0432\u043E\u0440\u043D\u044B\u0439 \u043A\u043B\u0443\u0431 \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u043E\u0433\u043E \u044F\u0437\u044B\u043A\u0430 \u0434\u043B\u044F \u0448\u043A\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432",
      category: "education",
      format: "hybrid",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0443\u043B. \u0422\u044B\u043D\u044B\u0441\u0442\u0430\u043D\u043E\u0432\u0430, 193 \u0438 \u043E\u043D\u043B\u0430\u0439\u043D-\u043A\u043E\u043C\u043D\u0430\u0442\u0430",
      meetingPoint: "\u0410\u0443\u0434\u0438\u0442\u043E\u0440\u0438\u044F \u21164 \u0438\u043B\u0438 \u0441\u0441\u044B\u043B\u043A\u0430 \u0432 Zoom (\u0434\u043B\u044F \u043E\u043D\u043B\u0430\u0439\u043D-\u043D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u043A\u043E\u0432)",
      meetingLat: "42.873300",
      meetingLng: "74.607500",
      startAt: addDays(now, 10, 16, 0),
      endAt: addDays(now, 10, 18, 0),
      durationHours: "2.00",
      capacity: 10,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: "\u0423\u0440\u043E\u0432\u0435\u043D\u044C \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u043E\u0433\u043E \u043E\u0442 B1/B2, \u0436\u0435\u043B\u0430\u043D\u0438\u0435 \u043F\u043E\u043C\u043E\u0433\u0430\u0442\u044C \u043F\u043E\u0434\u0440\u043E\u0441\u0442\u043A\u0430\u043C \u043F\u0440\u0435\u043E\u0434\u043E\u043B\u0435\u0442\u044C \u044F\u0437\u044B\u043A\u043E\u0432\u043E\u0439 \u0431\u0430\u0440\u044C\u0435\u0440.",
      whatToBring: "\u0411\u043B\u043E\u043A\u043D\u043E\u0442 \u0438 \u0440\u0443\u0447\u043A\u0430; \u0434\u043B\u044F \u043E\u043D\u043B\u0430\u0439\u043D-\u0444\u043E\u0440\u043C\u0430\u0442\u0430 \u2014 \u0433\u0430\u0440\u043D\u0438\u0442\u0443\u0440\u0430 \u0438 \u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u044B\u0439 \u0438\u043D\u0442\u0435\u0440\u043D\u0435\u0442.",
      coordinatorName: "\u0414\u0430\u0441\u0442\u0430\u043D \u041A\u044B\u0434\u044B\u0440\u043E\u0432",
      coordinatorPhone: "+996772430315",
      coordinatorEmail: "dastan@volungo.kg",
      coordinatorTelegram: "@dastan_english",
      contactInfo: "\u0421\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u043E\u043D\u043B\u0430\u0439\u043D-\u043A\u043E\u043C\u043D\u0430\u0442\u0443 \u0438 \u0442\u0435\u043C\u044B \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u044F \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u044E\u0442\u0441\u044F \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u043D\u044B\u043C \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0430\u043C",
      imageUrl: "/images/events/education-english.jpg",
      status: "published",
      description: "\u0418\u0449\u0435\u043C \u043C\u043E\u0434\u0435\u0440\u0430\u0442\u043E\u0440\u043E\u0432 \u043C\u0438\u043D\u0438-\u0433\u0440\u0443\u043F\u043F \u0434\u043B\u044F \u043F\u0440\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u0440\u0430\u0437\u0433\u043E\u0432\u043E\u0440\u043D\u043E\u0439 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u0441\u043E \u0441\u0442\u0430\u0440\u0448\u0435\u043A\u043B\u0430\u0441\u0441\u043D\u0438\u043A\u0430\u043C\u0438 \u0438\u0437 \u0433\u043E\u0441\u0443\u0434\u0430\u0440\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0445 \u0448\u043A\u043E\u043B \u0411\u0438\u0448\u043A\u0435\u043A\u0430."
    },
    {
      orgSlug: "bilim-ordo-demo",
      slug: "onlain-nastavnichestvo-po-matematike",
      title: "\u041E\u043D\u043B\u0430\u0439\u043D-\u043D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043F\u043E \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0435 \u043A \u041E\u0420\u0422",
      category: "education",
      format: "online",
      city: "\u041E\u043D\u043B\u0430\u0439\u043D",
      location: "\u041E\u043D\u043B\u0430\u0439\u043D-\u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430 \xAB\u0411\u0438\u043B\u0438\u043C \u041E\u0440\u0434\u043E\xBB",
      meetingPoint: "\u041E\u043D\u043B\u0430\u0439\u043D-\u043A\u043E\u043C\u043D\u0430\u0442\u0430 (\u0441\u0441\u044B\u043B\u043A\u0430 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0438\u044F \u0437\u0430\u044F\u0432\u043A\u0438)",
      meetingLat: null,
      meetingLng: null,
      startAt: addDays(now, 12, 18, 0),
      endAt: addDays(now, 12, 20, 0),
      durationHours: "2.00",
      capacity: 18,
      minAge: 17,
      requiresParentalConsent: true,
      requirements: "\u0425\u043E\u0440\u043E\u0448\u0435\u0435 \u0437\u043D\u0430\u043D\u0438\u0435 \u0448\u043A\u043E\u043B\u044C\u043D\u043E\u0439 \u043C\u0430\u0442\u0435\u043C\u0430\u0442\u0438\u043A\u0438 \u0438\u043B\u0438 \u043B\u043E\u0433\u0438\u043A\u0438, \u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u044B\u0439 \u0438\u043D\u0442\u0435\u0440\u043D\u0435\u0442 \u0438 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D.",
      whatToBring: "\u041D\u043E\u0443\u0442\u0431\u0443\u043A/\u041F\u041A \u0441 \u043C\u0438\u043A\u0440\u043E\u0444\u043E\u043D\u043E\u043C, \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u0430 \u0442\u0438\u043F\u043E\u0432\u044B\u0445 \u0437\u0430\u0434\u0430\u0447 \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F.",
      coordinatorName: "\u0421\u0430\u043B\u0442\u0430\u043D\u0430\u0442 \u041E\u043C\u0443\u0440\u043E\u0432\u0430",
      coordinatorPhone: "+996772430310",
      coordinatorEmail: "saltanat@volungo.kg",
      coordinatorTelegram: "@saltanat_bilim",
      contactInfo: "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0432 \u0443\u0447\u0435\u0431\u043D\u0443\u044E \u043A\u043E\u043C\u043D\u0430\u0442\u0443 \u0438 \u043C\u0435\u0442\u043E\u0434\u0438\u0447\u043A\u0430 \u043F\u0440\u0438\u0445\u043E\u0434\u044F\u0442 \u043F\u043E\u0441\u043B\u0435 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0438\u044F \u0437\u0430\u044F\u0432\u043A\u0438",
      imageUrl: "/images/events/education-online.jpg",
      status: "published",
      description: "\u041F\u043E\u043C\u043E\u0433\u0430\u0435\u043C \u0432\u044B\u043F\u0443\u0441\u043A\u043D\u0438\u043A\u0430\u043C \u0438\u0437 \u043E\u0442\u0434\u0430\u043B\u0451\u043D\u043D\u044B\u0445 \u0440\u0430\u0439\u043E\u043D\u043E\u0432 \u041A\u044B\u0440\u0433\u044B\u0437\u0441\u0442\u0430\u043D\u0430 \u0440\u0430\u0437\u0431\u0438\u0440\u0430\u0442\u044C \u0442\u0438\u043F\u043E\u0432\u044B\u0435 \u0437\u0430\u0434\u0430\u0447\u0438 \u041E\u0420\u0422 \u0432 \u0434\u0440\u0443\u0436\u0435\u043B\u044E\u0431\u043D\u043E\u043C \u043E\u043D\u043B\u0430\u0439\u043D-\u0444\u043E\u0440\u043C\u0430\u0442\u0435."
    },
    {
      orgSlug: "dos-lapki-demo",
      slug: "vyguly-i-uhod-v-priyute-dos-lapki",
      title: "\u0414\u0435\u043D\u044C \u0437\u0430\u0431\u043E\u0442\u044B \u0438 \u0432\u044B\u0433\u0443\u043B\u0430 \u0441\u043E\u0431\u0430\u043A \u0432 \u043F\u0440\u0438\u044E\u0442\u0435 \xAB\u0414\u043E\u0441 \u041B\u0430\u043F\u043A\u0438\xBB",
      category: "animals",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0441. \u041D\u043E\u0432\u043E\u043F\u043E\u043A\u0440\u043E\u0432\u043A\u0430, \u0443\u043B. \u041B\u0435\u043D\u0438\u043D\u0430, 42",
      meetingPoint: "\u0412\u043E\u0441\u0442\u043E\u0447\u043D\u044B\u0439 \u0432\u0445\u043E\u0434 \u0426\u0423\u041C \xAB\u0410\u0439\u0447\u0443\u0440\u0435\u043A\xBB (\u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u0432 09:30) \u0438\u043B\u0438 \u0441\u0440\u0430\u0437\u0443 \u0443 \u0432\u043E\u0440\u043E\u0442 \u043F\u0440\u0438\u044E\u0442\u0430",
      meetingLat: "42.876400",
      meetingLng: "74.614900",
      startAt: addDays(now, 3, 10, 0),
      endAt: addDays(now, 3, 14, 0),
      durationHours: "4.00",
      capacity: 16,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: "\u041E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0438\u0435 \u0430\u043B\u043B\u0435\u0440\u0433\u0438\u0438 \u043D\u0430 \u0448\u0435\u0440\u0441\u0442\u044C, \u0431\u0435\u0440\u0435\u0436\u043D\u043E\u0435 \u0438 \u0441\u043F\u043E\u043A\u043E\u0439\u043D\u043E\u0435 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u0441 \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u043C\u0438.",
      whatToBring: "\u0420\u0430\u0431\u043E\u0447\u0430\u044F \u043E\u0434\u0435\u0436\u0434\u0430 \u0438 \u0437\u0430\u043A\u0440\u044B\u0442\u0430\u044F \u043E\u0431\u0443\u0432\u044C, \u043A\u043E\u0442\u043E\u0440\u0443\u044E \u043D\u0435 \u0436\u0430\u043B\u043A\u043E \u0438\u0441\u043F\u0430\u0447\u043A\u0430\u0442\u044C, \u0432\u043E\u0434\u0430, \u043F\u0435\u0440\u0447\u0430\u0442\u043A\u0438.",
      coordinatorName: "\u0415\u043B\u0435\u043D\u0430 \u041A\u0438\u043C",
      coordinatorPhone: "+996550540410",
      coordinatorEmail: "elena.lapki@volungo.kg",
      coordinatorTelegram: "@dos_lapki_coord",
      contactInfo: "\u041C\u0438\u043A\u0440\u043E\u0430\u0432\u0442\u043E\u0431\u0443\u0441 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043E\u0442 \u0432\u043E\u0441\u0442\u043E\u0447\u043D\u043E\u0433\u043E \u0432\u0445\u043E\u0434\u0430 \u0426\u0423\u041C\u0430 \u0440\u043E\u0432\u043D\u043E \u0432 09:30",
      imageUrl: "/images/events/animals-dogs.jpg",
      status: "published",
      description: "\u041F\u043E\u0433\u0443\u043B\u044F\u0435\u043C \u0441 \u043F\u043E\u0434\u043E\u043F\u0435\u0447\u043D\u044B\u043C\u0438 \u043F\u0440\u0438\u044E\u0442\u0430, \u043F\u043E\u043C\u043E\u0436\u0435\u043C \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0432\u043E\u043B\u044C\u0435\u0440\u044B, \u0441\u0434\u0435\u043B\u0430\u0435\u043C \u043A\u0430\u0447\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0438 \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u0445 \u0434\u043B\u044F \u043F\u043E\u0438\u0441\u043A\u0430 \u043D\u043E\u0432\u044B\u0445 \u0445\u043E\u0437\u044F\u0435\u0432."
    },
    {
      orgSlug: "dos-lapki-demo",
      slug: "fotoden-dlya-pristroistva-kotikov",
      title: "\u0424\u043E\u0442\u043E\u0434\u0435\u043D\u044C \u0438 \u0432\u044B\u0441\u0442\u0430\u0432\u043A\u0430-\u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u0445",
      category: "animals",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u041F\u0430\u0440\u043A \u0438\u043C. \u0410\u0442\u0430\u0442\u044E\u0440\u043A\u0430, \u0446\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u0430\u044F \u0430\u043B\u043B\u0435\u044F",
      meetingPoint: "\u041F\u0430\u043B\u0430\u0442\u043A\u0430 \xAB\u0414\u043E\u0441 \u041B\u0430\u043F\u043A\u0438\xBB \u0443 \u0433\u043B\u0430\u0432\u043D\u043E\u0433\u043E \u0444\u043E\u043D\u0442\u0430\u043D\u0430",
      meetingLat: "42.838400",
      meetingLng: "74.602200",
      startAt: addDays(now, 14, 11, 0),
      endAt: addDays(now, 14, 16, 0),
      durationHours: "5.00",
      capacity: 14,
      minAge: 15,
      requiresParentalConsent: true,
      requirements: "\u041B\u044E\u0431\u043E\u0432\u044C \u043A \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u043C, \u0430\u043A\u043A\u0443\u0440\u0430\u0442\u043D\u043E\u0441\u0442\u044C, \u043F\u043E\u043C\u043E\u0449\u044C \u043D\u0430 \u0441\u0442\u043E\u0439\u043A\u0435 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u0438 \u0438 \u0441 \u0444\u043E\u0442\u043E\u0437\u043E\u043D\u043E\u0439.",
      whatToBring: "\u0423\u0434\u043E\u0431\u043D\u0430\u044F \u043E\u0431\u0443\u0432\u044C, \u0433\u043E\u043B\u043E\u0432\u043D\u043E\u0439 \u0443\u0431\u043E\u0440, \u0431\u0443\u0442\u044B\u043B\u043A\u0430 \u0432\u043E\u0434\u044B.",
      coordinatorName: "\u0415\u043B\u0435\u043D\u0430 \u041A\u0438\u043C",
      coordinatorPhone: "+996550540410",
      coordinatorEmail: "elena.lapki@volungo.kg",
      coordinatorTelegram: "@dos_lapki_coord",
      contactInfo: "\u0421\u0431\u043E\u0440 \u0432 10:30 \u0434\u043B\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0438 \u0444\u043E\u0442\u043E\u0437\u043E\u043D\u044B \u0438 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u0441\u0442\u043E\u0439\u043A\u0438",
      imageUrl: "/images/events/animals-cats.jpg",
      status: "published",
      description: "\u041E\u0442\u043A\u0440\u044B\u0442\u0430\u044F \u0433\u043E\u0440\u043E\u0434\u0441\u043A\u0430\u044F \u0432\u0441\u0442\u0440\u0435\u0447\u0430, \u0433\u0434\u0435 \u0433\u043E\u0441\u0442\u0438 \u043C\u043E\u0433\u0443\u0442 \u043F\u043E\u0437\u043D\u0430\u043A\u043E\u043C\u0438\u0442\u044C\u0441\u044F \u0441 \u0436\u0438\u0432\u043E\u0442\u043D\u044B\u043C\u0438 \u0438\u0437 \u043F\u0440\u0438\u044E\u0442\u0430 \u0438 \u0443\u0437\u043D\u0430\u0442\u044C, \u043A\u0430\u043A \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u043E \u0432\u0437\u044F\u0442\u044C \u043F\u0438\u0442\u043E\u043C\u0446\u0430 \u0434\u043E\u043C\u043E\u0439."
    },
    {
      orgSlug: "ala-too-start-demo",
      slug: "blagotvoritelnyi-zabeg-bishkek-green-run",
      title: "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u044B \u043D\u0430 \u0431\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0437\u0430\u0431\u0435\u0433 Bishkek Green Run",
      category: "sport",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u041F\u0430\u0440\u043A \u041F\u043E\u0431\u0435\u0434\u044B \u0438\u043C. \u0414. \u0410\u0441\u0430\u043D\u043E\u0432\u0430",
      meetingPoint: "\u0421\u0442\u0430\u0440\u0442\u043E\u0432\u0430\u044F \u0430\u0440\u043A\u0430 \u0443 \u0433\u043B\u0430\u0432\u043D\u043E\u0439 \u0430\u043B\u043B\u0435\u0438 \u043F\u0430\u0440\u043A\u0430",
      meetingLat: "42.826600",
      meetingLng: "74.611900",
      startAt: addDays(now, 11, 7, 30),
      endAt: addDays(now, 11, 12, 30),
      durationHours: "5.00",
      capacity: 60,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: "\u042D\u043D\u0435\u0440\u0433\u0438\u0447\u043D\u043E\u0441\u0442\u044C, \u043F\u0443\u043D\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C, \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0430\u044F \u043E\u0431\u0443\u0432\u044C.",
      whatToBring: "\u0423\u0434\u043E\u0431\u043D\u0430\u044F \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0430\u044F \u043E\u0434\u0435\u0436\u0434\u0430, \u0432\u0435\u0442\u0440\u043E\u0432\u043A\u0430 \u043D\u0430 \u0443\u0442\u0440\u043E, \u0437\u0430\u0440\u044F\u0436\u0435\u043D\u043D\u044B\u0439 \u0442\u0435\u043B\u0435\u0444\u043E\u043D. \u041C\u0430\u043D\u0438\u0448\u043A\u0443 \u0438 \u0437\u0430\u0432\u0442\u0440\u0430\u043A \u0432\u044B\u0434\u0430\u0451\u043C.",
      coordinatorName: "\u0420\u0443\u0441\u043B\u0430\u043D \u0410\u0431\u0434\u0440\u0430\u0445\u043C\u0430\u043D\u043E\u0432",
      coordinatorPhone: "+996705650511",
      coordinatorEmail: "ruslan.run@volungo.kg",
      coordinatorTelegram: "@ruslan_alatoo",
      contactInfo: "\u0428\u0442\u0430\u0431 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432 \u043E\u0442\u043A\u0440\u044B\u0442 \u0441 07:15 \u0443 \u0441\u0442\u0430\u0440\u0442\u043E\u0432\u043E\u0439 \u0430\u0440\u043A\u0438",
      imageUrl: "/images/events/sport.jpg",
      status: "published",
      description: "\u041D\u0443\u0436\u043D\u044B \u043F\u043E\u043C\u043E\u0449\u043D\u0438\u043A\u0438 \u043D\u0430 \u043F\u0443\u043D\u043A\u0442\u0430\u0445 \u0432\u044B\u0434\u0430\u0447\u0438 \u0432\u043E\u0434\u044B, \u043D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u0438 \u043F\u043E \u0442\u0440\u0430\u0441\u0441\u0435, \u043A\u0430\u043C\u0435\u0440\u0435 \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F \u0438 \u0432\u0440\u0443\u0447\u0435\u043D\u0438\u0438 \u043C\u0435\u0434\u0430\u043B\u0435\u0439 \u0444\u0438\u043D\u0438\u0448\u0451\u0440\u0430\u043C."
    },
    {
      orgSlug: "ala-too-start-demo",
      slug: "den-donora-i-profilaktiki-zdorovya",
      title: "\u0421\u043E\u043F\u0440\u043E\u0432\u043E\u0436\u0434\u0435\u043D\u0438\u0435 \u0430\u043A\u0446\u0438\u0438 \xAB\u0414\u0435\u043D\u044C \u0434\u043E\u0431\u0440\u043E\u0432\u043E\u043B\u044C\u043D\u043E\u0433\u043E \u0434\u043E\u043D\u043E\u0440\u0430\xBB",
      category: "medicine",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0420\u0435\u0441\u043F\u0443\u0431\u043B\u0438\u043A\u0430\u043D\u0441\u043A\u0438\u0439 \u0446\u0435\u043D\u0442\u0440 \u043A\u0440\u043E\u0432\u0438, \u043F\u0440. \u0427. \u0410\u0439\u0442\u043C\u0430\u0442\u043E\u0432\u0430, 60",
      meetingPoint: "\u0425\u043E\u043B\u043B 1-\u0433\u043E \u044D\u0442\u0430\u0436\u0430 \u0443 \u0441\u0442\u043E\u0439\u043A\u0438 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u0438",
      meetingLat: "42.843900",
      meetingLng: "74.587700",
      startAt: addDays(now, 13, 8, 30),
      endAt: addDays(now, 13, 13, 30),
      durationHours: "5.00",
      capacity: 18,
      minAge: 18,
      requiresParentalConsent: false,
      requirements: "\u0412\u0435\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u044C, \u0432\u043D\u0438\u043C\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C, \u0433\u043E\u0442\u043E\u0432\u043D\u043E\u0441\u0442\u044C \u043F\u043E\u043C\u043E\u0433\u0430\u0442\u044C \u0441 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u0435\u0439 \u0438 \u0437\u043E\u043D\u043E\u0439 \u043E\u0442\u0434\u044B\u0445\u0430 \u0434\u043E\u043D\u043E\u0440\u043E\u0432.",
      whatToBring: "\u0423\u0434\u043E\u0441\u0442\u043E\u0432\u0435\u0440\u0435\u043D\u0438\u0435 \u043B\u0438\u0447\u043D\u043E\u0441\u0442\u0438, \u0430\u043A\u043A\u0443\u0440\u0430\u0442\u043D\u0430\u044F \u0443\u0434\u043E\u0431\u043D\u0430\u044F \u043E\u0434\u0435\u0436\u0434\u0430, \u0441\u043C\u0435\u043D\u043D\u0430\u044F \u043E\u0431\u0443\u0432\u044C \u0438\u043B\u0438 \u0431\u0430\u0445\u0438\u043B\u044B.",
      coordinatorName: "\u0410\u0439\u043D\u0443\u0440\u0430 \u0421\u0443\u043B\u0442\u0430\u043D\u043E\u0432\u0430",
      coordinatorPhone: "+996705650520",
      coordinatorEmail: "ainura.med@volungo.kg",
      coordinatorTelegram: "@ainura_donor",
      contactInfo: "\u0418\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u0430\u0436 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432 \u0432 \u0445\u043E\u043B\u043B\u0435 \u0446\u0435\u043D\u0442\u0440\u0430 \u0432 08:15",
      imageUrl: "/images/events/medicine.jpg",
      status: "published",
      description: "\u041F\u043E\u043C\u043E\u0433\u0430\u0435\u043C \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u043E\u0432\u0430\u0442\u044C \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u044B\u0439 \u043F\u043E\u0442\u043E\u043A \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0434\u043E\u043D\u043E\u0440\u0441\u043A\u043E\u0439 \u0430\u043A\u0446\u0438\u0438: \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u0435\u043C \u0433\u043E\u0441\u0442\u0435\u0439, \u0432\u044B\u0434\u0430\u0451\u043C \u043F\u0430\u043C\u044F\u0442\u043A\u0438 \u0438 \u0442\u0451\u043F\u043B\u044B\u0439 \u0441\u043B\u0430\u0434\u043A\u0438\u0439 \u0447\u0430\u0439 \u043F\u043E\u0441\u043B\u0435 \u0441\u0434\u0430\u0447\u0438 \u043A\u0440\u043E\u0432\u0438."
    },
    {
      orgSlug: "bilim-ordo-demo",
      slug: "inklyuzivnyi-forum-molodezhi-bishkek",
      title: "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u043A\u0430\u044F \u043A\u043E\u043C\u0430\u043D\u0434\u0430 \u0438\u043D\u043A\u043B\u044E\u0437\u0438\u0432\u043D\u043E\u0433\u043E \u043C\u043E\u043B\u043E\u0434\u0451\u0436\u043D\u043E\u0433\u043E \u0444\u043E\u0440\u0443\u043C\u0430",
      category: "social",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0414\u0432\u043E\u0440\u0435\u0446 \u043C\u043E\u043B\u043E\u0434\u0451\u0436\u0438, \u043F\u0440. \u041C\u0430\u043D\u0430\u0441\u0430, 45",
      meetingPoint: "\u0426\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u0444\u043E\u0439\u0435, \u0441\u0442\u043E\u0439\u043A\u0430 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u0438 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432",
      meetingLat: "42.871200",
      meetingLng: "74.587100",
      startAt: addDays(now, 16, 9, 0),
      endAt: addDays(now, 16, 15, 0),
      durationHours: "6.00",
      capacity: 30,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: "\u0423\u043C\u0435\u043D\u0438\u0435 \u0440\u0430\u0431\u043E\u0442\u0430\u0442\u044C \u0432 \u043A\u043E\u043C\u0430\u043D\u0434\u0435, \u0441\u043E\u0431\u043B\u044E\u0434\u0435\u043D\u0438\u0435 \u044D\u0442\u0438\u043A\u0438 \u0438\u043D\u043A\u043B\u044E\u0437\u0438\u0432\u043D\u043E\u0433\u043E \u043E\u0431\u0449\u0435\u043D\u0438\u044F (\u043F\u0440\u043E\u0432\u043E\u0434\u0438\u043C \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0439 \u0431\u0440\u0438\u0444\u0438\u043D\u0433).",
      whatToBring: "\u0423\u0434\u043E\u0431\u043D\u0430\u044F \u043E\u043F\u0440\u044F\u0442\u043D\u0430\u044F \u043E\u0434\u0435\u0436\u0434\u0430, \u0431\u043B\u043E\u043A\u043D\u043E\u0442, \u0437\u0430\u0440\u044F\u0436\u0435\u043D\u043D\u044B\u0439 \u0442\u0435\u043B\u0435\u0444\u043E\u043D.",
      coordinatorName: "\u0411\u0435\u043A\u0437\u0430\u0442 \u041D\u0443\u0440\u043B\u0430\u043D\u043E\u0432",
      coordinatorPhone: "+996772430322",
      coordinatorEmail: "bekzat@volungo.kg",
      coordinatorTelegram: "@bekzat_forum",
      contactInfo: "\u0411\u0440\u0438\u0444\u0438\u043D\u0433 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432 \u0432 08:30 \u0432 \u0434\u0435\u043D\u044C \u0444\u043E\u0440\u0443\u043C\u0430",
      imageUrl: "/images/events/social.jpg",
      status: "published",
      description: "\u041F\u043E\u043C\u043E\u0433\u0430\u0435\u043C \u0441\u043F\u0438\u043A\u0435\u0440\u0430\u043C \u0438 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C \u0441 \u0440\u0430\u0437\u043D\u044B\u043C \u043E\u043F\u044B\u0442\u043E\u043C \u0438 \u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E\u0441\u0442\u044F\u043C\u0438 \u0437\u0434\u043E\u0440\u043E\u0432\u044C\u044F \u0447\u0443\u0432\u0441\u0442\u0432\u043E\u0432\u0430\u0442\u044C \u0441\u0435\u0431\u044F \u043C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u043E \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u043E \u043D\u0430 \u0432\u0441\u0435\u0445 \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0430\u0445 \u0444\u043E\u0440\u0443\u043C\u0430."
    },
    {
      orgSlug: "muras-culture-demo",
      slug: "festival-knig-i-bibliotek-karakol",
      title: "\u041A\u043D\u0438\u0436\u043D\u044B\u0439 \u0444\u0435\u0441\u0442\u0438\u0432\u0430\u043B\u044C \u0438 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0441\u0435\u043B\u044C\u0441\u043A\u0438\u0445 \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A",
      category: "culture",
      format: "offline",
      city: "\u041A\u0430\u0440\u0430\u043A\u043E\u043B",
      location: "\u0413\u043E\u0440\u043E\u0434\u0441\u043A\u0430\u044F \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0430 \u0438 \u0446\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u0430\u044F \u043F\u043B\u043E\u0449\u0430\u0434\u044C, \u0443\u043B. \u0422\u043E\u043A\u0442\u043E\u0433\u0443\u043B\u0430, 250",
      meetingPoint: "\u0412\u0445\u043E\u0434 \u0432 \u0447\u0438\u0442\u0430\u043B\u044C\u043D\u044B\u0439 \u0437\u0430\u043B \u0433\u043E\u0440\u043E\u0434\u0441\u043A\u043E\u0439 \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0438",
      meetingLat: "42.490700",
      meetingLng: "78.393600",
      startAt: addDays(now, 15, 10, 0),
      endAt: addDays(now, 15, 16, 0),
      durationHours: "6.00",
      capacity: 22,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: "\u0410\u043A\u043A\u0443\u0440\u0430\u0442\u043D\u043E\u0441\u0442\u044C \u043F\u0440\u0438 \u0440\u0430\u0431\u043E\u0442\u0435 \u0441 \u043A\u043D\u0438\u0433\u0430\u043C\u0438, \u0434\u0440\u0443\u0436\u0435\u043B\u044E\u0431\u0438\u0435 \u0432 \u043E\u0431\u0449\u0435\u043D\u0438\u0438 \u0441 \u043F\u043E\u0441\u0435\u0442\u0438\u0442\u0435\u043B\u044F\u043C\u0438.",
      whatToBring: "\u0422\u0451\u043F\u043B\u0430\u044F \u043A\u043E\u0444\u0442\u0430 \u043F\u043E \u043F\u043E\u0433\u043E\u0434\u0435, \u0432\u043E\u0434\u0430, \u043F\u043E \u0436\u0435\u043B\u0430\u043D\u0438\u044E \u2014 1\u20132 \u043A\u043D\u0438\u0433\u0438 \u0434\u043B\u044F \u043A\u043D\u0438\u0433\u043E\u043E\u0431\u043C\u0435\u043D\u0430.",
      coordinatorName: "\u0416\u044B\u043B\u0434\u044B\u0437 \u042D\u0441\u0435\u043D\u043A\u0443\u043B\u043E\u0432\u0430",
      coordinatorPhone: "+996551760610",
      coordinatorEmail: "zhyldyz@volungo.kg",
      coordinatorTelegram: "@muras_karakol",
      contactInfo: "\u041A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u043E\u0440 \u0416\u044B\u043B\u0434\u044B\u0437 \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u0435\u0442 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432 \u0443 \u0432\u0445\u043E\u0434\u0430 \u0432 09:40",
      imageUrl: "/images/events/culture.jpg",
      status: "published",
      description: "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0443\u0435\u043C \u043A\u043D\u0438\u0433\u043E\u043E\u0431\u043C\u0435\u043D, \u043F\u0440\u0438\u0451\u043C \u043A\u043D\u0438\u0433 \u043D\u0430 \u043A\u044B\u0440\u0433\u044B\u0437\u0441\u043A\u043E\u043C \u0438 \u0440\u0443\u0441\u0441\u043A\u043E\u043C \u044F\u0437\u044B\u043A\u0430\u0445 \u0434\u043B\u044F \u0448\u043A\u043E\u043B\u044C\u043D\u044B\u0445 \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A \u0418\u0441\u0441\u044B\u043A-\u041A\u0443\u043B\u044C\u0441\u043A\u043E\u0439 \u043E\u0431\u043B\u0430\u0441\u0442\u0438 \u0438 \u0434\u0435\u0442\u0441\u043A\u0443\u044E \u0437\u043E\u043D\u0443 \u0447\u0442\u0435\u043D\u0438\u044F."
    },
    {
      orgSlug: "muras-culture-demo",
      slug: "cifrovoi-arhiv-staryh-fotografii-kg",
      title: "\u041E\u0446\u0438\u0444\u0440\u043E\u0432\u043A\u0430 \u0438 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u0438\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u0444\u043E\u0442\u043E\u0433\u0440\u0430\u0444\u0438\u0439 \u041A\u044B\u0440\u0433\u044B\u0437\u0441\u0442\u0430\u043D\u0430",
      category: "culture",
      format: "online",
      city: "\u041E\u043D\u043B\u0430\u0439\u043D",
      location: "\u0423\u0434\u0430\u043B\u0451\u043D\u043D\u043E \u0447\u0435\u0440\u0435\u0437 \u043E\u0431\u0449\u0443\u044E \u0431\u0430\u0437\u0443 \u043F\u0440\u043E\u0435\u043A\u0442\u0430 \xAB\u041C\u0443\u0440\u0430\u0441\xBB",
      meetingPoint: "\u041E\u043D\u043B\u0430\u0439\u043D-\u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E (\u0434\u043E\u0441\u0442\u0443\u043F \u0432\u044B\u0441\u044B\u043B\u0430\u0435\u0442\u0441\u044F \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u043D\u044B\u043C \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0430\u043C)",
      meetingLat: null,
      meetingLng: null,
      startAt: addDays(now, 18, 17, 0),
      endAt: addDays(now, 18, 20, 0),
      durationHours: "3.00",
      capacity: 25,
      minAge: 14,
      requiresParentalConsent: false,
      requirements: "\u041D\u043E\u0443\u0442\u0431\u0443\u043A, \u0433\u0440\u0430\u043C\u043E\u0442\u043D\u0430\u044F \u043F\u0438\u0441\u044C\u043C\u0435\u043D\u043D\u0430\u044F \u0440\u0435\u0447\u044C \u0438 \u0432\u043D\u0438\u043C\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u043A \u0434\u0435\u0442\u0430\u043B\u044F\u043C.",
      whatToBring: "\u041A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440 \u0438\u043B\u0438 \u043D\u043E\u0443\u0442\u0431\u0443\u043A \u0441\u043E \u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u044B\u043C \u0438\u043D\u0442\u0435\u0440\u043D\u0435\u0442\u043E\u043C.",
      coordinatorName: "\u0416\u044B\u043B\u0434\u044B\u0437 \u042D\u0441\u0435\u043D\u043A\u0443\u043B\u043E\u0432\u0430",
      coordinatorPhone: "+996551760610",
      coordinatorEmail: "zhyldyz@volungo.kg",
      coordinatorTelegram: "@muras_karakol",
      contactInfo: "\u0418\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0438\u044F \u0438 \u0441\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u0440\u0430\u0431\u043E\u0447\u0438\u0439 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u044E\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0438\u044F \u0437\u0430\u044F\u0432\u043A\u0438",
      imageUrl: "/images/events/culture-archive.jpg",
      status: "published",
      description: "\u041F\u043E\u043C\u043E\u0433\u0430\u0435\u043C \u0441\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0442\u044C \u0442\u0435\u043A\u0441\u0442\u043E\u0432\u044B\u0435 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u044F, \u0434\u0430\u0442\u044B \u0438 \u0433\u0435\u043E\u0433\u0440\u0430\u0444\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u043C\u0435\u0442\u043A\u0438 \u043A \u0430\u0440\u0445\u0438\u0432\u043D\u044B\u043C \u0441\u043D\u0438\u043C\u043A\u0430\u043C \u0433\u043E\u0440\u043E\u0434\u043E\u0432 \u0438 \u043A\u0443\u043B\u044C\u0442\u0443\u0440\u043D\u044B\u0445 \u0441\u043E\u0431\u044B\u0442\u0438\u0439 XX \u0432\u0435\u043A\u0430."
    },
    {
      orgSlug: "ala-too-start-demo",
      slug: "otkrytaya-zaryadka-osh-park",
      title: "\u041F\u043E\u043C\u043E\u0449\u044C \u0432 \u043F\u0440\u043E\u0432\u0435\u0434\u0435\u043D\u0438\u0438 \u0438\u043D\u043A\u043B\u044E\u0437\u0438\u0432\u043D\u043E\u0433\u043E \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u0443\u0442\u0440\u0430 \u0432 \u041E\u0448\u0435",
      category: "sport",
      format: "offline",
      city: "\u041E\u0448",
      location: "\u041F\u0430\u0440\u043A \u0438\u043C. \u0422\u043E\u043A\u0442\u043E\u0433\u0443\u043B\u0430 \u0421\u0430\u0442\u044B\u043B\u0433\u0430\u043D\u043E\u0432\u0430, \u0433. \u041E\u0448",
      meetingPoint: "\u0423 \u0433\u043B\u0430\u0432\u043D\u043E\u0439 \u0441\u0446\u0435\u043D\u044B \u043F\u0430\u0440\u043A\u0430",
      meetingLat: "40.528300",
      meetingLng: "72.798500",
      startAt: addDays(now, 17, 8, 30),
      endAt: addDays(now, 17, 11, 30),
      durationHours: "3.00",
      capacity: 20,
      minAge: 15,
      requiresParentalConsent: true,
      requirements: "\u0421\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0430 \u0438 \u043F\u043E\u0437\u0438\u0442\u0438\u0432\u043D\u044B\u0439 \u043D\u0430\u0441\u0442\u0440\u043E\u0439.",
      whatToBring: "\u0421\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0430\u044F \u043E\u0434\u0435\u0436\u0434\u0430, \u043A\u0435\u043F\u043A\u0430, \u0431\u0443\u0442\u044B\u043B\u043A\u0430 \u0432\u043E\u0434\u044B.",
      coordinatorName: "\u041C\u0430\u043A\u0441\u0430\u0442 \u0416\u043E\u043B\u0434\u043E\u0448\u0435\u0432",
      coordinatorPhone: "+996705650530",
      coordinatorEmail: "maksat.osh@volungo.kg",
      coordinatorTelegram: "@maksat_osh_sport",
      contactInfo: "\u0421\u0431\u043E\u0440 \u0443 \u0433\u043B\u0430\u0432\u043D\u043E\u0439 \u0441\u0446\u0435\u043D\u044B \u043F\u0430\u0440\u043A\u0430 \u0432 08:15",
      imageUrl: "/images/events/sport-morning.jpg",
      status: "published",
      description: "\u041F\u0440\u043E\u0432\u043E\u0434\u0438\u043C \u0441\u0435\u043C\u0435\u0439\u043D\u044B\u0435 \u044D\u0441\u0442\u0430\u0444\u0435\u0442\u044B, \u0440\u0430\u0437\u043C\u0438\u043D\u043A\u0443 \u0438 \u043A\u043E\u043C\u0430\u043D\u0434\u043D\u044B\u0435 \u0438\u0433\u0440\u044B \u0434\u043B\u044F \u0448\u043A\u043E\u043B\u044C\u043D\u0438\u043A\u043E\u0432 \u0438 \u0436\u0438\u0442\u0435\u043B\u0435\u0439 \u041E\u0448\u0430."
    },
    {
      orgSlug: "zhyluu-zhurok-demo",
      slug: "blagotvoritelnaya-yarmarka-remeslennikov",
      title: "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u043E\u043D\u043D\u0430\u044F \u043F\u043E\u043C\u043E\u0449\u044C \u043D\u0430 \u0431\u043B\u0430\u0433\u043E\u0442\u0432\u043E\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0439 \u044F\u0440\u043C\u0430\u0440\u043A\u0435",
      category: "other",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0411\u0443\u043B\u044C\u0432\u0430\u0440 \u042D\u0440\u043A\u0438\u043D\u0434\u0438\u043A, \u0440\u0430\u0439\u043E\u043D \u0414\u0443\u0431\u043E\u0432\u043E\u0433\u043E \u043F\u0430\u0440\u043A\u0430",
      meetingPoint: "\u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u043E\u043D\u043D\u0430\u044F \u0441\u0442\u043E\u0439\u043A\u0430 \u0432 \u0446\u0435\u043D\u0442\u0440\u0435 \u0431\u0443\u043B\u044C\u0432\u0430\u0440\u0430 \u043D\u0430\u043F\u0440\u043E\u0442\u0438\u0432 \u0433\u0430\u043B\u0435\u0440\u0435\u0438",
      meetingLat: "42.877800",
      meetingLng: "74.605600",
      startAt: addDays(now, 20, 10, 0),
      endAt: addDays(now, 20, 15, 0),
      durationHours: "5.00",
      capacity: 24,
      minAge: 15,
      requiresParentalConsent: true,
      requirements: "\u041A\u043E\u043C\u043C\u0443\u043D\u0438\u043A\u0430\u0431\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0438 \u0433\u043E\u0442\u043E\u0432\u043D\u043E\u0441\u0442\u044C \u043F\u043E\u043C\u043E\u0433\u0430\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C \u044F\u0440\u043C\u0430\u0440\u043A\u0438 \u0441 \u0440\u0430\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u043E\u0439 \u0441\u0442\u043E\u043B\u043E\u0432 \u0438 \u043D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u0435\u0439.",
      whatToBring: "\u0423\u0434\u043E\u0431\u043D\u0430\u044F \u043E\u0431\u0443\u0432\u044C, \u0432\u043E\u0434\u0430, \u043F\u0430\u043D\u0430\u043C\u0430 \u0438\u043B\u0438 \u043A\u0435\u043F\u043A\u0430.",
      coordinatorName: "\u0410\u043B\u0438\u043D\u0430 \u041C\u0430\u043C\u044B\u0442\u043E\u0432\u0430",
      coordinatorPhone: "+996700320220",
      coordinatorEmail: "alina@volungo.kg",
      coordinatorTelegram: "@alina_charity",
      contactInfo: "\u0411\u0440\u0438\u0444\u0438\u043D\u0433 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u044F\u0440\u043C\u0430\u0440\u043A\u0438 \u0432 09:30 \u0443 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u0441\u0442\u043E\u0439\u043A\u0438",
      imageUrl: "/images/events/other.jpg",
      status: "published",
      description: "\u0421\u0440\u0435\u0434\u0441\u0442\u0432\u0430 \u043E\u0442 \u044F\u0440\u043C\u0430\u0440\u043A\u0438 \u043D\u0430\u043F\u0440\u0430\u0432\u043B\u044F\u044E\u0442\u0441\u044F \u043D\u0430 \u043F\u043E\u043A\u0443\u043F\u043A\u0443 \u0440\u0430\u0437\u0432\u0438\u0432\u0430\u044E\u0449\u0438\u0445 \u043D\u0430\u0431\u043E\u0440\u043E\u0432 \u0434\u043B\u044F \u0434\u0435\u0442\u0441\u043A\u0438\u0445 \u0440\u0435\u0430\u0431\u0438\u043B\u0438\u0442\u0430\u0446\u0438\u043E\u043D\u043D\u044B\u0445 \u0446\u0435\u043D\u0442\u0440\u043E\u0432."
    },
    // Completed past events
    {
      orgSlug: "zelenyi-bishkek-demo",
      slug: "osennii-eko-marafon-karagachevaya-roshcha",
      title: "\u042D\u043A\u043E-\u043C\u0430\u0440\u0430\u0444\u043E\u043D \u043F\u043E \u0443\u0431\u043E\u0440\u043A\u0435 \u041A\u0430\u0440\u0430\u0433\u0430\u0447\u0451\u0432\u043E\u0439 \u0440\u043E\u0449\u0438",
      category: "ecology",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u041A\u0430\u0440\u0430\u0433\u0430\u0447\u0451\u0432\u0430\u044F \u0440\u043E\u0449\u0430, \u0446\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439 \u0432\u0445\u043E\u0434",
      meetingPoint: "\u0423 \u0433\u043B\u0430\u0432\u043D\u043E\u0433\u043E \u0432\u0445\u043E\u0434\u0430 \u0432 \u043F\u0430\u0440\u043A",
      meetingLat: "42.898100",
      meetingLng: "74.614000",
      startAt: addDays(now, -18, 9, 30),
      endAt: addDays(now, -18, 13, 30),
      durationHours: "4.00",
      capacity: 50,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: "\u0423\u0434\u043E\u0431\u043D\u0430\u044F \u043E\u0431\u0443\u0432\u044C \u0438 \u043E\u0434\u0435\u0436\u0434\u0430 \u043F\u043E \u0441\u0435\u0437\u043E\u043D\u0443.",
      whatToBring: "\u0411\u0443\u0442\u044B\u043B\u043A\u0430 \u0432\u043E\u0434\u044B, \u0440\u0430\u0431\u043E\u0447\u0430\u044F \u043E\u0434\u0435\u0436\u0434\u0430.",
      coordinatorName: "\u0410\u0439\u0431\u0435\u043A \u0422\u043E\u043A\u0442\u043E\u0441\u0443\u043D\u043E\u0432",
      coordinatorPhone: "+996555210110",
      coordinatorEmail: "aibek.eco@volungo.kg",
      coordinatorTelegram: "@aibek_ecobishkek",
      contactInfo: "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E",
      imageUrl: "/images/events/ecology-park.jpg",
      status: "completed",
      description: "\u0421\u043E\u0432\u043C\u0435\u0441\u0442\u043D\u0430\u044F \u0433\u043E\u0440\u043E\u0434\u0441\u043A\u0430\u044F \u0430\u043A\u0446\u0438\u044F \u043F\u043E \u043E\u0447\u0438\u0441\u0442\u043A\u0435 \u043F\u0430\u0440\u043A\u043E\u0432\u043E\u0439 \u0437\u043E\u043D\u044B \u0438 \u0441\u0431\u043E\u0440\u0443 \u0432\u0442\u043E\u0440\u0441\u044B\u0440\u044C\u044F \u0432 \u041A\u0430\u0440\u0430\u0433\u0430\u0447\u0451\u0432\u043E\u0439 \u0440\u043E\u0449\u0435."
    },
    {
      orgSlug: "bilim-ordo-demo",
      slug: "shkola-volontera-bishkek-start",
      title: "\u0412\u0432\u043E\u0434\u043D\u044B\u0439 \u0442\u0440\u0435\u043D\u0438\u043D\u0433 \xAB\u0428\u043A\u043E\u043B\u0430 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0430 \u0411\u0438\u0448\u043A\u0435\u043A\u0430\xBB",
      category: "education",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0443\u043B. \u0422\u044B\u043D\u044B\u0441\u0442\u0430\u043D\u043E\u0432\u0430, 193, \u043A\u043E\u043D\u0444\u0435\u0440\u0435\u043D\u0446-\u0437\u0430\u043B",
      meetingPoint: "\u041A\u043E\u043D\u0444\u0435\u0440\u0435\u043D\u0446-\u0437\u0430\u043B, 1-\u0439 \u044D\u0442\u0430\u0436",
      meetingLat: "42.873300",
      meetingLng: "74.607500",
      startAt: addDays(now, -10, 14, 0),
      endAt: addDays(now, -10, 17, 0),
      durationHours: "3.00",
      capacity: 30,
      minAge: 14,
      requiresParentalConsent: false,
      requirements: "\u0416\u0435\u043B\u0430\u043D\u0438\u0435 \u0440\u0430\u0437\u0432\u0438\u0432\u0430\u0442\u044C\u0441\u044F \u0432 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u0442\u0432\u0435.",
      whatToBring: "\u0411\u043B\u043E\u043A\u043D\u043E\u0442 \u0438 \u0440\u0443\u0447\u043A\u0430.",
      coordinatorName: "\u0421\u0430\u043B\u0442\u0430\u043D\u0430\u0442 \u041E\u043C\u0443\u0440\u043E\u0432\u0430",
      coordinatorPhone: "+996772430310",
      coordinatorEmail: "saltanat@volungo.kg",
      coordinatorTelegram: "@saltanat_bilim",
      contactInfo: "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E",
      imageUrl: "/images/events/education.jpg",
      status: "completed",
      description: "\u041F\u0440\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0442\u0440\u0435\u043D\u0438\u043D\u0433 \u043F\u043E \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u0438 \u043D\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F\u0445, \u043A\u043E\u043C\u0430\u043D\u0434\u043D\u043E\u0439 \u0440\u0430\u0431\u043E\u0442\u0435 \u0438 \u044D\u0444\u0444\u0435\u043A\u0442\u0438\u0432\u043D\u043E\u0439 \u043A\u043E\u043C\u043C\u0443\u043D\u0438\u043A\u0430\u0446\u0438\u0438 \u0441 \u0431\u043B\u0430\u0433\u043E\u043F\u043E\u043B\u0443\u0447\u0430\u0442\u0435\u043B\u044F\u043C\u0438."
    },
    {
      orgSlug: "dos-lapki-demo",
      slug: "zimnee-uteplenie-volerov-priyuta",
      title: "\u0423\u0442\u0435\u043F\u043B\u0435\u043D\u0438\u0435 \u0432\u043E\u043B\u044C\u0435\u0440\u043E\u0432 \u0438 \u0441\u0431\u043E\u0440 \u043A\u043E\u0440\u043C\u0430 \u0434\u043B\u044F \u043F\u0440\u0438\u044E\u0442\u0430",
      category: "animals",
      format: "offline",
      city: "\u0411\u0438\u0448\u043A\u0435\u043A",
      location: "\u0441. \u041D\u043E\u0432\u043E\u043F\u043E\u043A\u0440\u043E\u0432\u043A\u0430, \u0443\u043B. \u041B\u0435\u043D\u0438\u043D\u0430, 42",
      meetingPoint: "\u0412\u043E\u0440\u043E\u0442\u0430 \u043F\u0440\u0438\u044E\u0442\u0430 \xAB\u0414\u043E\u0441 \u041B\u0430\u043F\u043A\u0438\xBB",
      meetingLat: "42.885100",
      meetingLng: "74.712400",
      startAt: addDays(now, -5, 10, 0),
      endAt: addDays(now, -5, 14, 30),
      durationHours: "4.50",
      capacity: 20,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: "\u0422\u0451\u043F\u043B\u0430\u044F \u0440\u0430\u0431\u043E\u0447\u0430\u044F \u043E\u0434\u0435\u0436\u0434\u0430 \u0438 \u043F\u0435\u0440\u0447\u0430\u0442\u043A\u0438.",
      whatToBring: "\u0421\u043C\u0435\u043D\u043D\u044B\u0435 \u043F\u0435\u0440\u0447\u0430\u0442\u043A\u0438, \u0442\u0435\u0440\u043C\u043E\u0441 \u0441 \u0447\u0430\u0435\u043C.",
      coordinatorName: "\u0415\u043B\u0435\u043D\u0430 \u041A\u0438\u043C",
      coordinatorPhone: "+996550540410",
      coordinatorEmail: "elena.lapki@volungo.kg",
      coordinatorTelegram: "@dos_lapki_coord",
      contactInfo: "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E",
      imageUrl: "/images/events/animals.jpg",
      status: "completed",
      description: "\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u043B\u0438 \u0432\u043E\u043B\u044C\u0435\u0440\u044B \u043A \u043F\u0440\u043E\u0445\u043B\u0430\u0434\u043D\u043E\u043C\u0443 \u0441\u0435\u0437\u043E\u043D\u0443, \u0437\u0430\u043C\u0435\u043D\u0438\u043B\u0438 \u043F\u043E\u0434\u0441\u0442\u0438\u043B\u043A\u0438 \u0438 \u0440\u0430\u0437\u0433\u0440\u0443\u0437\u0438\u043B\u0438 \u043F\u0430\u0440\u0442\u0438\u044E \u043A\u043E\u0440\u043C\u0430."
    }
  ];
  const eventMap = /* @__PURE__ */ new Map();
  for (const e of demoEvents) {
    const orgId = orgMap.get(e.orgSlug);
    if (!orgId) continue;
    const existing = await db.select().from(events).where(eq(events.slug, e.slug)).limit(1);
    if (existing.length > 0) {
      eventMap.set(e.slug, {
        id: existing[0].id,
        orgId,
        duration: e.durationHours,
        startAt: existing[0].startAt
      });
      const isGenericCategoryCover = existing[0].imageUrl === `/images/events/${e.category}.jpg`;
      if (existing[0].imageUrl.endsWith(".svg") || existing[0].imageUrl.endsWith(".png") || isGenericCategoryCover && existing[0].imageUrl !== e.imageUrl || !existing[0].meetingPoint) {
        await db.update(events).set({
          imageUrl: e.imageUrl,
          meetingPoint: e.meetingPoint,
          meetingLat: e.meetingLat,
          meetingLng: e.meetingLng,
          whatToBring: e.whatToBring,
          coordinatorName: e.coordinatorName,
          coordinatorPhone: e.coordinatorPhone,
          coordinatorEmail: e.coordinatorEmail,
          coordinatorTelegram: e.coordinatorTelegram
        }).where(eq(events.id, existing[0].id));
        report.updatedMetadata++;
      } else {
        report.skipped++;
      }
    } else {
      const [created] = await db.insert(events).values({
        organizationId: orgId,
        title: e.title,
        slug: e.slug,
        description: e.description,
        category: e.category,
        format: e.format,
        city: e.city,
        location: e.location,
        meetingPoint: e.meetingPoint,
        meetingLat: e.meetingLat,
        meetingLng: e.meetingLng,
        startAt: e.startAt,
        endAt: e.endAt,
        durationHours: e.durationHours,
        capacity: e.capacity,
        requirements: e.requirements,
        whatToBring: e.whatToBring,
        minAge: e.minAge,
        requiresParentalConsent: e.requiresParentalConsent,
        coordinatorName: e.coordinatorName,
        coordinatorPhone: e.coordinatorPhone,
        coordinatorEmail: e.coordinatorEmail,
        coordinatorTelegram: e.coordinatorTelegram,
        contactInfo: e.contactInfo,
        imageUrl: e.imageUrl,
        status: e.status,
        isDemo: true
      }).returning({ id: events.id, startAt: events.startAt });
      eventMap.set(e.slug, { id: created.id, orgId, duration: e.durationHours, startAt: created.startAt });
      report.eventsInserted++;
    }
  }
  const completedPairs = [
    { volunteerIdx: 0, eventSlug: "osennii-eko-marafon-karagachevaya-roshcha", status: "completed", confirmHours: "4.00" },
    { volunteerIdx: 0, eventSlug: "shkola-volontera-bishkek-start", status: "completed", confirmHours: "3.00" },
    { volunteerIdx: 0, eventSlug: "posadka-derevev-botanicheskii-sad", status: "accepted" },
    { volunteerIdx: 1, eventSlug: "osennii-eko-marafon-karagachevaya-roshcha", status: "completed", confirmHours: "4.00" },
    { volunteerIdx: 1, eventSlug: "shkola-volontera-bishkek-start", status: "completed", confirmHours: "3.00" },
    { volunteerIdx: 1, eventSlug: "zimnee-uteplenie-volerov-priyuta", status: "completed", confirmHours: "4.50" },
    { volunteerIdx: 1, eventSlug: "cifrovaya-gramotnost-dlya-pozhilyh", status: "pending" },
    { volunteerIdx: 2, eventSlug: "zimnee-uteplenie-volerov-priyuta", status: "completed", confirmHours: "4.50" },
    { volunteerIdx: 2, eventSlug: "vyguly-i-uhod-v-priyute-dos-lapki", status: "accepted" },
    { volunteerIdx: 3, eventSlug: "shkola-volontera-bishkek-start", status: "completed", confirmHours: "3.00" },
    { volunteerIdx: 4, eventSlug: "osennii-eko-marafon-karagachevaya-roshcha", status: "completed", confirmHours: "4.00" }
  ];
  for (const item of completedPairs) {
    const vId = volunteerIds[item.volunteerIdx];
    const ev = eventMap.get(item.eventSlug);
    if (!vId || !ev) continue;
    const insertedApps = await db.insert(applications).values({
      eventId: ev.id,
      volunteerUserId: vId,
      status: item.status,
      message: "\u0420\u0430\u0434(\u0430) \u043F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u0438\u0442\u044C\u0441\u044F \u043A \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044E \u0438 \u043F\u043E\u043C\u043E\u0447\u044C \u043A\u043E\u043C\u0430\u043D\u0434\u0435!",
      parentalConsentAccepted: true,
      attendanceConfirmed: item.status === "completed",
      attendanceStatus: item.status === "completed" ? "present" : "unmarked",
      attendanceConfirmedAt: item.status === "completed" ? addDays(now, -4, 18, 0) : null,
      attendanceMarkedAt: item.status === "completed" ? addDays(now, -4, 18, 0) : null,
      attendanceMarkedBy: item.status === "completed" ? adminId : null,
      reviewedBy: adminId,
      reviewedAt: addDays(now, -6, 12, 0),
      isDemo: true
    }).onConflictDoNothing().returning({ id: applications.id });
    if (insertedApps.length > 0) {
      report.applicationsInserted++;
      if (item.confirmHours) {
        const confirmedAt = addDays(now, -3, 15, 0);
        const insertedHrs = await db.insert(volunteerHours).values({
          volunteerUserId: vId,
          eventId: ev.id,
          applicationId: insertedApps[0].id,
          organizationId: ev.orgId,
          hours: item.confirmHours,
          status: "confirmed",
          note: "\u0423\u0447\u0430\u0441\u0442\u0438\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440\u043E\u043C",
          certificateCode: generateCertificateCode(),
          issuedAt: confirmedAt,
          participatedAt: ev.startAt,
          confirmedBy: adminId,
          confirmedAt,
          isDemo: true
        }).onConflictDoNothing().returning({ id: volunteerHours.id });
        if (insertedHrs.length > 0) {
          report.hoursInserted++;
        }
      }
    } else {
      report.skipped++;
    }
  }
  const missingCertRows = await db.select({
    id: volunteerHours.id,
    confirmedAt: volunteerHours.confirmedAt,
    eventStartAt: events.startAt
  }).from(volunteerHours).innerJoin(events, eq(volunteerHours.eventId, events.id)).where(isNull(volunteerHours.certificateCode));
  for (const row of missingCertRows) {
    await db.update(volunteerHours).set({
      certificateCode: generateCertificateCode(),
      issuedAt: row.confirmedAt || /* @__PURE__ */ new Date(),
      participatedAt: row.eventStartAt
    }).where(eq(volunteerHours.id, row.id));
    report.updatedMetadata++;
  }
  return report;
}
var init_seed_runner = __esm({
  "server/db/seed-runner.ts"() {
    "use strict";
    init_schema();
    init_constants();
    init_crypto();
  }
});

// server/app.ts
import { URL } from "node:url";

// server/auth/session.ts
import { and, eq as eq2, gt } from "drizzle-orm";

// server/db/index.ts
init_schema();
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import ws from "ws";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
var cachedDb = null;
var cachedPglite = null;
var initPromise = null;
function resolveMigrationsDir() {
  const candidates = [
    path.resolve(process.cwd(), "drizzle"),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../drizzle"),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../drizzle")
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  throw new Error("\u041A\u0430\u0442\u0430\u043B\u043E\u0433 SQL-\u043C\u0438\u0433\u0440\u0430\u0446\u0438\u0439 drizzle/ \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
}
function readMigrationFiles() {
  const dir = resolveMigrationsDir();
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  return files.map((name) => ({
    name,
    sql: fs.readFileSync(path.join(dir, name), "utf-8")
  }));
}
function resolveNeonConnectionString() {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || "").trim();
}
async function getDb() {
  if (cachedDb) return cachedDb;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const databaseUrl = resolveNeonConnectionString();
    const forcePglite = process.env.USE_PGLITE === "true" || process.env.NODE_ENV === "test";
    if (databaseUrl && !forcePglite) {
      neonConfig.webSocketConstructor = ws;
      neonConfig.fetchConnectionCache = true;
      const pool = new Pool({ connectionString: databaseUrl });
      const db2 = drizzleNeon(pool, { schema: schema_exports });
      const check2 = await pool.query(
        `SELECT to_regclass('public.events') AS events_tbl, to_regclass('public.volunteer_invitations') AS inv_tbl, to_regclass('public.system_settings') AS settings_tbl`
      );
      let needsMigration = !check2.rows[0]?.events_tbl || !check2.rows[0]?.inv_tbl;
      if (!needsMigration && check2.rows[0]?.settings_tbl) {
        const m05 = await pool.query(
          `SELECT "key" FROM "system_settings" WHERE "key" = 'migration_0005_purge_demo_data' LIMIT 1`
        );
        if (m05.rows.length === 0) needsMigration = true;
      }
      if (needsMigration) {
        console.log("[VolnaGO DB] \u041F\u0440\u0438\u043C\u0435\u043D\u044F\u044E SQL-\u043C\u0438\u0433\u0440\u0430\u0446\u0438\u0438 Neon \u0438 \u0431\u0430\u0437\u043E\u0432\u044B\u0435 \u0441\u043F\u0440\u0430\u0432\u043E\u0447\u043D\u0438\u043A\u0438...");
        for (const mig of readMigrationFiles()) {
          await pool.query(mig.sql);
        }
        const { ensureBaseData: ensureBaseData3 } = await Promise.resolve().then(() => (init_seed_runner(), seed_runner_exports));
        await ensureBaseData3(db2);
      }
      cachedDb = db2;
      return cachedDb;
    }
    if (process.env.NODE_ENV === "production" && !forcePglite) {
      throw new Error(
        "DATABASE_URL \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u0430. \u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0441\u0442\u0440\u043E\u043A\u0443 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F Neon PostgreSQL \u0432 \u043F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0445 \u043E\u043A\u0440\u0443\u0436\u0435\u043D\u0438\u044F Vercel."
      );
    }
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
    const dataDir = process.env.NODE_ENV === "test" ? void 0 : path.resolve(process.cwd(), ".local-pgdata");
    const client = new PGlite(dataDir);
    cachedPglite = client;
    for (const mig of readMigrationFiles()) {
      const safeSql = mig.sql.replace(/CREATE EXTENSION IF NOT EXISTS "pgcrypto";/gi, "");
      await client.exec(safeSql);
    }
    const db = drizzlePglite(client, { schema: schema_exports });
    cachedDb = db;
    const { ensureBaseData: ensureBaseData2 } = await Promise.resolve().then(() => (init_seed_runner(), seed_runner_exports));
    await ensureBaseData2(db);
    return db;
  })();
  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

// server/auth/session.ts
init_crypto();

// server/utils/http.ts
import { ZodError } from "zod";
var HttpError = class extends Error {
  status;
  code;
  details;
  constructor(status, message, code = "ERROR", details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
};
function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
}
function sendJson(res, status, payload) {
  setSecurityHeaders(res);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}
function parseCookies(req) {
  const header = req.headers.cookie;
  if (!header) return {};
  const result = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}
function appendSetCookie(res, cookieValue) {
  const existing = res.getHeader("Set-Cookie");
  if (!existing) {
    res.setHeader("Set-Cookie", [cookieValue]);
  } else if (Array.isArray(existing)) {
    res.setHeader("Set-Cookie", [...existing, cookieValue]);
  } else {
    res.setHeader("Set-Cookie", [String(existing), cookieValue]);
  }
}
async function readJsonBody(req, maxBytes = 3 * 1024 * 1024) {
  const maybeReq = req;
  if (maybeReq.body !== void 0) {
    if (typeof maybeReq.body === "string") {
      try {
        return JSON.parse(maybeReq.body);
      } catch {
        throw new HttpError(400, "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 JSON", "INVALID_JSON");
      }
    }
    return maybeReq.body;
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new HttpError(413, "\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0440\u0430\u0437\u043C\u0435\u0440 \u0437\u0430\u043F\u0440\u043E\u0441\u0430", "PAYLOAD_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString("utf-8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new HttpError(400, "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 JSON", "INVALID_JSON"));
      }
    });
    req.on("error", () => {
      reject(new HttpError(400, "\u041E\u0448\u0438\u0431\u043A\u0430 \u0447\u0442\u0435\u043D\u0438\u044F \u0442\u0435\u043B\u0430 \u0437\u0430\u043F\u0440\u043E\u0441\u0430", "BODY_READ_ERROR"));
    });
  });
}
function handleRouteError(res, err) {
  if (err instanceof HttpError) {
    sendJson(res, err.status, {
      error: err.message,
      code: err.code,
      ...err.details ? { details: err.details } : {}
    });
    return;
  }
  if (err instanceof ZodError) {
    const issues = err.issues.map((i) => ({
      path: i.path.join("."),
      message: i.message
    }));
    sendJson(res, 400, {
      error: issues[0]?.message || "\u041E\u0448\u0438\u0431\u043A\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u0432\u0432\u0435\u0434\u0451\u043D\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445",
      code: "VALIDATION_ERROR",
      details: issues
    });
    return;
  }
  const pgErr = err;
  const pgCode = pgErr?.code || pgErr?.cause?.code;
  if (pgCode === "23505") {
    sendJson(res, 409, { error: "\u0417\u0430\u043F\u0438\u0441\u044C \u0441 \u0442\u0430\u043A\u0438\u043C\u0438 \u0434\u0430\u043D\u043D\u044B\u043C\u0438 \u0443\u0436\u0435 \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u0435\u0442", code: "CONFLICT" });
    return;
  }
  if (pgCode === "23503") {
    sendJson(res, 400, { error: "\u0421\u0432\u044F\u0437\u0430\u043D\u043D\u0430\u044F \u0437\u0430\u043F\u0438\u0441\u044C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430", code: "FOREIGN_KEY_ERROR" });
    return;
  }
  if (pgCode === "22P02") {
    sendJson(res, 400, { error: "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0438\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440 \u0437\u0430\u043F\u0438\u0441\u0438", code: "INVALID_UUID" });
    return;
  }
  console.error("[VolnaGO API Error]", err instanceof Error ? err.message : "Unknown error");
  sendJson(res, 500, {
    error: "\u041F\u0440\u043E\u0438\u0437\u043E\u0448\u043B\u0430 \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u044F\u044F \u043E\u0448\u0438\u0431\u043A\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043F\u043E\u0437\u0436\u0435.",
    code: "INTERNAL_ERROR"
  });
}

// server/auth/session.ts
var SESSION_COOKIE_NAME = "volungo_session";
var SESSION_TTL_MS = 1e3 * 60 * 60 * 24 * 14;
async function createSession(res, userId, userAgent) {
  const db = await getDb();
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(schema_exports.sessions).values({
    userId,
    tokenHash,
    expiresAt,
    userAgent: userAgent?.slice(0, 250) || null
  });
  const isProd = process.env.NODE_ENV === "production";
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1e3)}`
  ];
  if (isProd) parts.push("Secure");
  appendSetCookie(res, parts.join("; "));
  return rawToken;
}
async function destroySession(req, res) {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (rawToken) {
    const db = await getDb();
    const tokenHash = hashToken(rawToken);
    await db.delete(schema_exports.sessions).where(eq2(schema_exports.sessions.tokenHash, tokenHash));
  }
  const isProd = process.env.NODE_ENV === "production";
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0"
  ];
  if (isProd) parts.push("Secure");
  appendSetCookie(res, parts.join("; "));
}
async function getSessionUser(req) {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;
  const db = await getDb();
  const tokenHash = hashToken(rawToken);
  const now = /* @__PURE__ */ new Date();
  const rows = await db.select({
    sessionId: schema_exports.sessions.id,
    userId: schema_exports.users.id,
    email: schema_exports.users.email,
    role: schema_exports.users.role,
    isBlocked: schema_exports.users.isBlocked,
    isDemo: schema_exports.users.isDemo
  }).from(schema_exports.sessions).innerJoin(schema_exports.users, eq2(schema_exports.sessions.userId, schema_exports.users.id)).where(and(eq2(schema_exports.sessions.tokenHash, tokenHash), gt(schema_exports.sessions.expiresAt, now))).limit(1);
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    sessionId: row.sessionId,
    userId: row.userId,
    email: row.email,
    role: row.role,
    isBlocked: row.isBlocked,
    isDemo: row.isDemo
  };
}
async function requireAuth(req) {
  const user = await getSessionUser(req);
  if (!user) {
    throw new HttpError(401, "\u041D\u0435\u043E\u0431\u0445\u043E\u0434\u0438\u043C\u0430 \u0430\u0432\u0442\u043E\u0440\u0438\u0437\u0430\u0446\u0438\u044F", "UNAUTHORIZED");
  }
  if (user.isBlocked) {
    throw new HttpError(403, "\u0412\u0430\u0448 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C", "ACCOUNT_BLOCKED");
  }
  return user;
}
async function requireRole(req, allowedRoles) {
  const user = await requireAuth(req);
  if (!allowedRoles.includes(user.role)) {
    throw new HttpError(403, "\u041D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u043F\u0440\u0430\u0432 \u0434\u043B\u044F \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F \u044D\u0442\u043E\u0433\u043E \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F", "FORBIDDEN");
  }
  return user;
}

// server/utils/rateLimit.ts
var buckets = /* @__PURE__ */ new Map();
function enforceRateLimit(key, options) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return;
  }
  if (current.count >= options.limit) {
    throw new HttpError(
      429,
      options.message || "\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u043C\u043D\u043E\u0433\u043E \u0437\u0430\u043F\u0440\u043E\u0441\u043E\u0432. \u041F\u043E\u0434\u043E\u0436\u0434\u0438\u0442\u0435 \u043D\u0435\u043C\u043D\u043E\u0433\u043E \u0438 \u043F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0441\u043D\u043E\u0432\u0430.",
      "RATE_LIMITED"
    );
  }
  current.count += 1;
}
function getClientIp(headers, remoteAddress) {
  const forwarded = headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(",")[0].trim();
  }
  return remoteAddress || "unknown";
}

// server/validation/schemas.ts
init_constants();
import { z } from "zod";

// server/utils/phone.ts
function normalizeKyrgyzPhone(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^[+\d\s\-()]+$/.test(trimmed)) {
    return null;
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) {
    return `+996${digits.slice(1)}`;
  }
  if (digits.length === 9 && /^[2-9]/.test(digits)) {
    return `+996${digits}`;
  }
  if (digits.length === 12 && digits.startsWith("996")) {
    return `+${digits}`;
  }
  return null;
}

// server/validation/schemas.ts
function normalizeOptionalUrl(raw) {
  const v = raw.trim();
  if (!v) return "";
  if (v.startsWith("/") || v.startsWith("https://") || v.startsWith("http://")) {
    return v;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(v)) {
    return `https://${v}`;
  }
  return v;
}
function normalizeSocialUrl(raw, platform) {
  const v = raw.trim();
  if (!v) return "";
  if (v.startsWith("https://") || v.startsWith("http://")) return v;
  if (platform === "telegram") {
    if (v.startsWith("@")) return `https://t.me/${v.slice(1)}`;
    if (/^[a-z0-9_]{3,64}$/i.test(v)) return `https://t.me/${v}`;
  }
  if (platform === "instagram") {
    if (v.startsWith("@")) return `https://instagram.com/${v.slice(1)}`;
    if (/^[a-z0-9._]{2,64}$/i.test(v) && !v.includes("/")) return `https://instagram.com/${v}`;
  }
  return normalizeOptionalUrl(v);
}
var safeUrlSchema = z.string().trim().max(500).transform(normalizeOptionalUrl).refine(
  (v) => v === "" || v.startsWith("/") || v.startsWith("https://") || v.startsWith("http://"),
  "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0443\u044E \u0441\u0441\u044B\u043B\u043A\u0443 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, https://volnago.kg)"
);
var safeImageSchema = z.string().trim().max(22e5, "\u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u043E\u0435. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0444\u0430\u0439\u043B \u043C\u0435\u043D\u044C\u0448\u0435\u0433\u043E \u0440\u0430\u0437\u043C\u0435\u0440\u0430.").refine(
  (v) => v === "" || v.startsWith("/") || v.startsWith("https://") || v.startsWith("http://") || /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v),
  "\u041F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u044E\u0442\u0441\u044F \u0441\u0441\u044B\u043B\u043A\u0438 (https://..., /...) \u0438\u043B\u0438 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043D\u043D\u044B\u0435 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F (JPG, PNG, WebP)"
);
var optionalKyrgyzPhoneSchema = z.string().trim().max(40).optional().nullable().transform((val, ctx) => {
  if (val === void 0) return void 0;
  if (val === null || val === "") return null;
  const normalized = normalizeKyrgyzPhone(val);
  if (!normalized) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u043D\u043E\u043C\u0435\u0440 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430 \u041A\u044B\u0440\u0433\u044B\u0437\u0441\u0442\u0430\u043D\u0430 \u0432 \u0444\u043E\u0440\u043C\u0430\u0442\u0435 +996 XXX XXX XXX"
    });
    return z.NEVER;
  }
  return normalized;
});
var socialLinksSchema = z.object({
  telegram: z.string().trim().max(255).optional().default("").transform((v) => normalizeSocialUrl(v, "telegram")),
  instagram: z.string().trim().max(255).optional().default("").transform((v) => normalizeSocialUrl(v, "instagram")),
  facebook: z.string().trim().max(255).optional().default("").transform((v) => normalizeSocialUrl(v, "facebook")),
  website: z.string().trim().max(255).optional().default("").transform((v) => normalizeSocialUrl(v, "website"))
}).strict();
var registerSchema = z.object({
  email: z.string().trim().email("\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0430\u0434\u0440\u0435\u0441 \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u043E\u0439 \u043F\u043E\u0447\u0442\u044B").max(255),
  password: z.string().min(8, "\u041F\u0430\u0440\u043E\u043B\u044C \u0434\u043E\u043B\u0436\u0435\u043D \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u043C\u0438\u043D\u0438\u043C\u0443\u043C 8 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432").max(128, "\u041F\u0430\u0440\u043E\u043B\u044C \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0434\u043B\u0438\u043D\u043D\u044B\u0439"),
  accountType: z.enum(["volunteer", "organization"], {
    errorMap: () => ({ message: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0442\u0438\u043F \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430: \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u0438\u043B\u0438 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F" })
  }),
  displayName: z.string().trim().min(2, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0438\u043C\u044F \u0438\u043B\u0438 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 (\u043C\u0438\u043D\u0438\u043C\u0443\u043C 2 \u0441\u0438\u043C\u0432\u043E\u043B\u0430)").max(120),
  city: z.string().trim().min(2).max(100).default("\u0411\u0438\u0448\u043A\u0435\u043A"),
  organizationType: z.string().trim().max(80).optional(),
  description: z.string().trim().max(3e3).optional(),
  contactPhone: optionalKyrgyzPhoneSchema,
  focusAreas: z.array(z.string().trim().min(1).max(64)).max(12).optional(),
  volunteerDirections: z.array(z.string().trim().min(1).max(64)).max(15).optional(),
  isMinor: z.boolean().optional().default(false),
  parentalConsentConfirmed: z.boolean().optional().default(false)
}).strict();
var loginSchema = z.object({
  email: z.string().trim().email("\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 email"),
  password: z.string().min(1, "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043F\u0430\u0440\u043E\u043B\u044C")
}).strict();
var founderAuthSchema = z.object({
  email: z.string().trim().email("\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 email \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0430").max(255),
  password: z.string().min(8, "\u041F\u0430\u0440\u043E\u043B\u044C \u0434\u043E\u043B\u0436\u0435\u043D \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u043C\u0438\u043D\u0438\u043C\u0443\u043C 8 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432").max(128),
  accessKey: z.string().trim().min(6, "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0441\u0435\u043A\u0440\u0435\u0442\u043D\u044B\u0439 \u043A\u043B\u044E\u0447 \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u044F").max(256)
}).strict();
var forgotPasswordSchema = z.object({
  email: z.string().trim().email("\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 email")
}).strict();
var resetPasswordSchema = z.object({
  token: z.string().trim().min(16, "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0442\u043E\u043A\u0435\u043D \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F"),
  newPassword: z.string().min(8, "\u041D\u043E\u0432\u044B\u0439 \u043F\u0430\u0440\u043E\u043B\u044C \u0434\u043E\u043B\u0436\u0435\u043D \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u043C\u0438\u043D\u0438\u043C\u0443\u043C 8 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432").max(128)
}).strict();
var changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0442\u0435\u043A\u0443\u0449\u0438\u0439 \u043F\u0430\u0440\u043E\u043B\u044C"),
  newPassword: z.string().min(8, "\u041D\u043E\u0432\u044B\u0439 \u043F\u0430\u0440\u043E\u043B\u044C \u0434\u043E\u043B\u0436\u0435\u043D \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u043C\u0438\u043D\u0438\u043C\u0443\u043C 8 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432").max(128)
}).strict();
var updateVolunteerProfileSchema = z.object({
  displayName: z.string().trim().min(2, "\u0418\u043C\u044F \u0434\u043E\u043B\u0436\u043D\u043E \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u043C\u0438\u043D\u0438\u043C\u0443\u043C 2 \u0441\u0438\u043C\u0432\u043E\u043B\u0430").max(120).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  bio: z.string().trim().max(1e3).optional(),
  interests: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  volunteerDirections: z.array(z.string().trim().min(1).max(64)).max(15).optional(),
  avatarUrl: safeImageSchema.nullable().optional(),
  isPublic: z.boolean().optional(),
  showInRating: z.boolean().optional(),
  isMinor: z.boolean().optional(),
  parentalConsentConfirmed: z.boolean().optional(),
  guardianContactNote: z.string().trim().max(300).nullable().optional()
}).strict();
var updateOrganizationSchema = z.object({
  name: z.string().trim().min(2, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438").max(180).optional(),
  description: z.string().trim().max(3e3).optional(),
  mission: z.string().trim().max(1e3).optional(),
  focusAreas: z.array(z.string().trim().min(1).max(64)).max(12).optional(),
  organizationType: z.string().trim().min(2).max(80).optional(),
  logoUrl: safeImageSchema.nullable().optional(),
  city: z.string().trim().min(2).max(100).optional(),
  address: z.string().trim().max(255).nullable().optional(),
  website: safeUrlSchema.nullable().optional(),
  socialLinks: socialLinksSchema.optional(),
  contactsPrivacy: z.enum(CONTACTS_PRIVACY_MODES).optional(),
  contactEmail: z.string().trim().max(255).email("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043D\u044B\u0439 email").or(z.literal("")).nullable().optional(),
  contactPhone: optionalKyrgyzPhoneSchema
}).strict();
var createEventSchema = z.object({
  title: z.string().trim().min(4, "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F \u0434\u043E\u043B\u0436\u043D\u043E \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u043C\u0438\u043D\u0438\u043C\u0443\u043C 4 \u0441\u0438\u043C\u0432\u043E\u043B\u0430").max(200),
  description: z.string().trim().min(10, "\u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F (\u043C\u0438\u043D\u0438\u043C\u0443\u043C 10 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432)").max(5e3),
  category: z.string().trim().min(2).max(64),
  format: z.enum(EVENT_FORMATS).default("offline"),
  city: z.string().trim().min(2).max(100).default("\u0411\u0438\u0448\u043A\u0435\u043A"),
  location: z.string().trim().min(3, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0442\u043E\u0447\u043D\u044B\u0439 \u0430\u0434\u0440\u0435\u0441 \u0438\u043B\u0438 \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0443").max(255),
  meetingPoint: z.string().trim().max(255).optional().default(""),
  meetingLat: z.coerce.number().min(-90).max(90).nullable().optional(),
  meetingLng: z.coerce.number().min(-180).max(180).nullable().optional(),
  startAt: z.string().datetime({ offset: true, message: "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0443\u044E \u0434\u0430\u0442\u0443 \u043D\u0430\u0447\u0430\u043B\u0430" }),
  endAt: z.string().datetime({ offset: true, message: "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0443\u044E \u0434\u0430\u0442\u0443 \u043E\u043A\u043E\u043D\u0447\u0430\u043D\u0438\u044F" }),
  durationHours: z.coerce.number().positive("\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0434\u043E\u043B\u0436\u043D\u0430 \u0431\u044B\u0442\u044C \u0431\u043E\u043B\u044C\u0448\u0435 0").max(24, "\u041C\u0430\u043A\u0441\u0438\u043C\u0443\u043C 24 \u0447\u0430\u0441\u0430 \u0437\u0430 \u043E\u0434\u043D\u043E \u0441\u043E\u0431\u044B\u0442\u0438\u0435"),
  capacity: z.coerce.number().int().min(1, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043C\u0438\u043D\u0438\u043C\u0443\u043C 1 \u043C\u0435\u0441\u0442\u043E").max(5e3),
  requirements: z.string().trim().max(2e3).optional().default(""),
  whatToBring: z.string().trim().max(2e3).optional().default(""),
  minAge: z.coerce.number().int().min(12).max(99).optional().default(14),
  requiresParentalConsent: z.boolean().optional().default(false),
  coordinatorName: z.string().trim().max(120).optional().default(""),
  coordinatorPhone: optionalKyrgyzPhoneSchema,
  coordinatorEmail: z.string().trim().max(255).email("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 email \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u043E\u0440\u0430").or(z.literal("")).nullable().optional(),
  coordinatorTelegram: z.string().trim().max(120).optional().default(""),
  contactInfo: z.string().trim().max(255).optional().default(""),
  imageUrl: safeImageSchema.optional().default("/images/events/other.jpg"),
  status: z.enum(["draft", "published"]).optional().default("published")
}).strict().refine((d) => new Date(d.endAt).getTime() > new Date(d.startAt).getTime(), {
  message: "\u0412\u0440\u0435\u043C\u044F \u043E\u043A\u043E\u043D\u0447\u0430\u043D\u0438\u044F \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C \u043F\u043E\u0437\u0436\u0435 \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u043D\u0430\u0447\u0430\u043B\u0430",
  path: ["endAt"]
});
var updateEventSchema = z.object({
  title: z.string().trim().min(4).max(200).optional(),
  description: z.string().trim().min(10, "\u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F (\u043C\u0438\u043D\u0438\u043C\u0443\u043C 10 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432)").max(5e3).optional(),
  category: z.string().trim().min(2).max(64).optional(),
  format: z.enum(EVENT_FORMATS).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  location: z.string().trim().min(3).max(255).optional(),
  meetingPoint: z.string().trim().max(255).optional(),
  meetingLat: z.coerce.number().min(-90).max(90).nullable().optional(),
  meetingLng: z.coerce.number().min(-180).max(180).nullable().optional(),
  startAt: z.string().datetime({ offset: true }).optional(),
  endAt: z.string().datetime({ offset: true }).optional(),
  durationHours: z.coerce.number().positive().max(24).optional(),
  capacity: z.coerce.number().int().min(1).max(5e3).optional(),
  requirements: z.string().trim().max(2e3).optional(),
  whatToBring: z.string().trim().max(2e3).optional(),
  minAge: z.coerce.number().int().min(12).max(99).optional(),
  requiresParentalConsent: z.boolean().optional(),
  coordinatorName: z.string().trim().max(120).nullable().optional(),
  coordinatorPhone: optionalKyrgyzPhoneSchema,
  coordinatorEmail: z.string().trim().max(255).email("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 email \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u043E\u0440\u0430").or(z.literal("")).nullable().optional(),
  coordinatorTelegram: z.string().trim().max(120).nullable().optional(),
  contactInfo: z.string().trim().max(255).nullable().optional(),
  imageUrl: safeImageSchema.optional(),
  status: z.enum(["draft", "published", "cancelled", "completed", "archived"]).optional()
}).strict();
var createApplicationSchema = z.object({
  message: z.string().trim().max(1e3).optional().default(""),
  contactPhone: optionalKyrgyzPhoneSchema,
  parentalConsentAccepted: z.boolean().optional().default(false)
}).strict();
var joinWaitlistSchema = z.object({
  message: z.string().trim().max(1e3).optional().default(""),
  contactPhone: optionalKyrgyzPhoneSchema
}).strict();
var respondWaitlistSchema = z.object({
  accept: z.boolean()
}).strict();
var createInvitationSchema = z.object({
  volunteerUserId: z.string().uuid("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0438\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0430"),
  eventId: z.string().uuid("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0438\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F"),
  message: z.string().trim().max(1e3).optional().default("")
}).strict();
var respondInvitationSchema = z.object({
  accept: z.boolean()
}).strict();
var updateChecklistSchema = z.object({
  checklistState: z.record(z.string().max(64), z.boolean())
}).strict();
var reviewApplicationSchema = z.object({
  status: z.enum(["accepted", "rejected"]),
  note: z.string().trim().max(500).optional().default("")
}).strict();
var confirmAttendanceSchema = z.object({
  attendanceStatus: z.enum(["present", "absent"]).optional(),
  attended: z.boolean().optional(),
  note: z.string().trim().max(500).optional().default("")
}).strict().refine((v) => v.attendanceStatus !== void 0 || v.attended !== void 0, {
  message: "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0441\u0442\u0430\u0442\u0443\u0441 \u044F\u0432\u043A\u0438: \u043F\u0440\u0438\u0448\u0451\u043B \u0438\u043B\u0438 \u043D\u0435 \u043F\u0440\u0438\u0448\u0451\u043B"
});
var confirmHoursSchema = z.object({
  applicationId: z.string().uuid("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0438\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440 \u0437\u0430\u044F\u0432\u043A\u0438"),
  hours: z.coerce.number().positive("\u0427\u0430\u0441\u044B \u0434\u043E\u043B\u0436\u043D\u044B \u0431\u044B\u0442\u044C \u0431\u043E\u043B\u044C\u0448\u0435 0").max(24, "\u041D\u0435 \u0431\u043E\u043B\u0435\u0435 24 \u0447\u0430\u0441\u043E\u0432"),
  status: z.enum(["confirmed", "rejected"]).default("confirmed"),
  note: z.string().trim().max(500).optional().default("")
}).strict();
var createReviewSchema = z.object({
  eventId: z.string().uuid("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0438\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F"),
  rating: z.coerce.number().int().min(1, "\u041E\u0446\u0435\u043D\u043A\u0430 \u043E\u0442 1 \u0434\u043E 5").max(5, "\u041E\u0446\u0435\u043D\u043A\u0430 \u043E\u0442 1 \u0434\u043E 5"),
  comment: z.string().trim().min(10, "\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u043E\u0442\u0437\u044B\u0432 (\u043C\u0438\u043D\u0438\u043C\u0443\u043C 10 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432)").max(1500)
}).strict();
var createReportSchema = z.object({
  targetType: z.enum(REPORT_TARGET_TYPES),
  targetId: z.string().uuid("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0438\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440 \u043E\u0431\u044A\u0435\u043A\u0442\u0430"),
  reason: z.string().trim().min(3, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043F\u0440\u0438\u0447\u0438\u043D\u0443 \u0436\u0430\u043B\u043E\u0431\u044B").max(120),
  details: z.string().trim().max(1500).optional().default("")
}).strict();
var adminVerifyOrgSchema = z.object({
  verificationStatus: z.enum(VERIFICATION_STATUSES),
  verificationNote: z.string().trim().max(500).optional().default("")
}).strict();
var adminModerateEventSchema = z.object({
  status: z.enum(EVENT_STATUSES),
  reason: z.string().trim().max(500).optional().default("")
}).strict();
var adminBlockUserSchema = z.object({
  isBlocked: z.boolean(),
  blockedReason: z.string().trim().max(500).optional().default("")
}).strict();
var adminModerateReviewSchema = z.object({
  moderationStatus: z.enum(REVIEW_MODERATION_STATUSES)
}).strict();
var adminResolveReportSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  resolutionNote: z.string().trim().max(1e3).optional().default("")
}).strict();
var adminModerateHoursSchema = z.object({
  status: z.enum(["confirmed", "rejected"]),
  note: z.string().trim().max(500).optional().default("")
}).strict();
var adminCategorySchema = z.object({
  slug: z.string().trim().min(2).max(64).regex(/^[a-z0-9-]+$/, "Slug \u043C\u043E\u0436\u0435\u0442 \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u043B\u0430\u0442\u0438\u043D\u0441\u043A\u0438\u0435 \u0431\u0443\u043A\u0432\u044B, \u0446\u0438\u0444\u0440\u044B \u0438 \u0434\u0435\u0444\u0438\u0441"),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().default(""),
  icon: z.string().trim().max(64).optional().default("sparkles"),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(50),
  isActive: z.boolean().optional().default(true)
}).strict();

// server/services/auth.service.ts
import crypto3 from "node:crypto";
import { and as and3, eq as eq4, gt as gt2, isNull as isNull2, sql as sql3 } from "drizzle-orm";
init_crypto();

// server/utils/slug.ts
var CYRILLIC_MAP = {
  \u0430: "a",
  \u0431: "b",
  \u0432: "v",
  \u0433: "g",
  \u0434: "d",
  \u0435: "e",
  \u0451: "yo",
  \u0436: "zh",
  \u0437: "z",
  \u0438: "i",
  \u0439: "y",
  \u043A: "k",
  \u043B: "l",
  \u043C: "m",
  \u043D: "n",
  \u043E: "o",
  \u043F: "p",
  \u0440: "r",
  \u0441: "s",
  \u0442: "t",
  \u0443: "u",
  \u0444: "f",
  \u0445: "kh",
  \u0446: "ts",
  \u0447: "ch",
  \u0448: "sh",
  \u0449: "shch",
  \u044A: "",
  \u044B: "y",
  \u044C: "",
  \u044D: "e",
  \u044E: "yu",
  \u044F: "ya",
  \u04E9: "o",
  \u04AF: "u",
  \u04A3: "n"
};
function slugify(input) {
  const lower = input.toLowerCase().trim();
  let transliterated = "";
  for (const ch of lower) {
    transliterated += CYRILLIC_MAP[ch] ?? ch;
  }
  const clean = transliterated.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  return clean || "item";
}
function uniqueSlug(input, suffix) {
  const base = slugify(input);
  const tail = suffix || Math.random().toString(36).slice(2, 7);
  return `${base}-${tail}`;
}

// server/services/notifications.service.ts
import { and as and2, desc, eq as eq3, sql as sql2 } from "drizzle-orm";
async function createNotification(params) {
  const db = await getDb();
  await db.insert(schema_exports.notifications).values({
    userId: params.userId,
    type: params.type,
    title: params.title,
    body: params.body,
    link: params.link ?? null,
    isRead: false
  });
}
async function getUserNotifications(userId) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.notifications).where(eq3(schema_exports.notifications.userId, userId)).orderBy(desc(schema_exports.notifications.createdAt)).limit(100);
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    title: r.title,
    body: r.body,
    link: r.link,
    isRead: r.isRead,
    createdAt: r.createdAt.toISOString()
  }));
}
async function getUnreadCount(userId) {
  const db = await getDb();
  const rows = await db.select({ count: sql2`count(*)::int` }).from(schema_exports.notifications).where(and2(eq3(schema_exports.notifications.userId, userId), eq3(schema_exports.notifications.isRead, false)));
  return rows[0]?.count ?? 0;
}
async function markNotificationRead(userId, notificationId) {
  const db = await getDb();
  await db.update(schema_exports.notifications).set({ isRead: true }).where(and2(eq3(schema_exports.notifications.id, notificationId), eq3(schema_exports.notifications.userId, userId)));
}
async function markAllNotificationsRead(userId) {
  const db = await getDb();
  await db.update(schema_exports.notifications).set({ isRead: true }).where(and2(eq3(schema_exports.notifications.userId, userId), eq3(schema_exports.notifications.isRead, false)));
}

// server/services/auth.service.ts
async function getAuthUserById(userId) {
  const db = await getDb();
  const userRows = await db.select().from(schema_exports.users).where(eq4(schema_exports.users.id, userId)).limit(1);
  if (userRows.length === 0) return null;
  const user = userRows[0];
  const unreadNotificationsCount = await getUnreadCount(user.id);
  let volunteerProfile = null;
  if (user.role === "volunteer") {
    const vp = await db.select().from(schema_exports.volunteerProfiles).where(eq4(schema_exports.volunteerProfiles.userId, user.id)).limit(1);
    if (vp[0]) {
      volunteerProfile = {
        id: vp[0].id,
        userId: vp[0].userId,
        displayName: vp[0].displayName,
        city: vp[0].city,
        bio: vp[0].bio,
        interests: vp[0].interests,
        skills: vp[0].skills,
        volunteerDirections: vp[0].volunteerDirections,
        avatarUrl: vp[0].avatarUrl,
        isPublic: vp[0].isPublic,
        showInRating: vp[0].showInRating,
        isMinor: vp[0].isMinor,
        parentalConsentConfirmed: vp[0].parentalConsentConfirmed
      };
    }
  }
  let organization = null;
  if (user.role === "organization") {
    const orgs = await db.select().from(schema_exports.organizations).where(eq4(schema_exports.organizations.ownerUserId, user.id)).limit(1);
    if (orgs[0]) {
      const o = orgs[0];
      const evCount = await db.select({ count: sql3`count(*)::int` }).from(schema_exports.events).where(eq4(schema_exports.events.organizationId, o.id));
      organization = {
        id: o.id,
        ownerUserId: o.ownerUserId,
        name: o.name,
        slug: o.slug,
        description: o.description,
        mission: o.mission,
        focusAreas: o.focusAreas,
        organizationType: o.organizationType,
        logoUrl: o.logoUrl,
        city: o.city,
        address: o.address,
        website: o.website,
        socialLinks: o.socialLinks || {},
        contactsPrivacy: o.contactsPrivacy,
        contactEmail: o.contactEmail,
        contactPhone: o.contactPhone,
        verificationStatus: o.verificationStatus,
        verificationNote: o.verificationNote,
        isDemo: o.isDemo,
        eventsCount: evCount[0]?.count ?? 0,
        averageRating: null,
        reviewsCount: 0,
        createdAt: o.createdAt.toISOString()
      };
    }
  }
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isBlocked: user.isBlocked,
    isDemo: user.isDemo,
    createdAt: user.createdAt.toISOString(),
    volunteerProfile,
    organization,
    unreadNotificationsCount
  };
}
async function registerUser(res, input, userAgent) {
  const db = await getDb();
  const normalizedEmail = input.email.toLowerCase().trim();
  const existing = await db.select({ id: schema_exports.users.id }).from(schema_exports.users).where(eq4(schema_exports.users.email, normalizedEmail)).limit(1);
  if (existing.length > 0) {
    throw new HttpError(409, "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044E \u0441 \u0443\u043A\u0430\u0437\u0430\u043D\u043D\u044B\u043C\u0438 \u0434\u0430\u043D\u043D\u044B\u043C\u0438. \u0415\u0441\u043B\u0438 \u0443 \u0432\u0430\u0441 \u0443\u0436\u0435 \u0435\u0441\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442, \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u0432\u0445\u043E\u0434.", "REGISTRATION_CONFLICT");
  }
  const passwordHash = hashPassword(input.password);
  const createdUserId = await db.transaction(async (tx) => {
    const [newUser] = await tx.insert(schema_exports.users).values({
      email: normalizedEmail,
      passwordHash,
      // Strictly allow only volunteer or organization — NEVER admin
      role: input.accountType,
      isDemo: false
    }).returning({ id: schema_exports.users.id });
    if (input.accountType === "volunteer") {
      await tx.insert(schema_exports.volunteerProfiles).values({
        userId: newUser.id,
        displayName: input.displayName,
        city: input.city || "\u0411\u0438\u0448\u043A\u0435\u043A",
        bio: "",
        interests: [],
        skills: [],
        volunteerDirections: input.volunteerDirections || [],
        isPublic: !input.isMinor,
        // Safer default for minors
        showInRating: !input.isMinor,
        isMinor: Boolean(input.isMinor),
        parentalConsentConfirmed: Boolean(input.parentalConsentConfirmed)
      });
    } else {
      await tx.insert(schema_exports.organizations).values({
        ownerUserId: newUser.id,
        name: input.displayName,
        slug: uniqueSlug(input.displayName),
        organizationType: input.organizationType || "\u041D\u041A\u041E",
        city: input.city || "\u0411\u0438\u0448\u043A\u0435\u043A",
        description: input.description?.trim() || "",
        mission: "",
        focusAreas: input.focusAreas || [],
        contactEmail: normalizedEmail,
        contactPhone: input.contactPhone || null,
        verificationStatus: "pending",
        isDemo: false
      });
    }
    await tx.insert(schema_exports.notifications).values({
      userId: newUser.id,
      type: "welcome",
      title: "\u0414\u043E\u0431\u0440\u043E \u043F\u043E\u0436\u0430\u043B\u043E\u0432\u0430\u0442\u044C \u0432 VolnaGO!",
      body: input.accountType === "volunteer" ? "\u0417\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0430 \u0438 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043F\u0435\u0440\u0432\u043E\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0432 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0435." : "\u0417\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438. \u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430 \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u044E \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u044B.",
      link: input.accountType === "volunteer" ? "/dashboard/volunteer" : "/dashboard/organization"
    });
    if (input.accountType === "organization") {
      const admins = await tx.select({ id: schema_exports.users.id }).from(schema_exports.users).where(eq4(schema_exports.users.role, "admin"));
      for (const admin of admins) {
        await tx.insert(schema_exports.notifications).values({
          userId: admin.id,
          type: "org_verification_requested",
          title: `\u041D\u043E\u0432\u0430\u044F \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0435: \xAB${input.displayName}\xBB`,
          body: `\u0413\u043E\u0440\u043E\u0434: ${input.city || "\u0411\u0438\u0448\u043A\u0435\u043A"}, \u0442\u0438\u043F: ${input.organizationType || "\u041D\u041A\u041E"}. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043A\u0430\u0431\u0438\u043D\u0435\u0442 \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u044F \u0434\u043B\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F.`,
          link: "/founder?tab=organizations"
        });
      }
    }
    return newUser.id;
  });
  await createSession(res, createdUserId, userAgent);
  const authUser = await getAuthUserById(createdUserId);
  if (!authUser) throw new HttpError(500, "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F");
  return authUser;
}
async function loginUser(res, input, userAgent) {
  const db = await getDb();
  const normalizedEmail = input.email.toLowerCase().trim();
  const rows = await db.select().from(schema_exports.users).where(eq4(schema_exports.users.email, normalizedEmail)).limit(1);
  const user = rows[0];
  if (!user || !user.passwordHash) {
    throw new HttpError(401, "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 email \u0438\u043B\u0438 \u043F\u0430\u0440\u043E\u043B\u044C", "INVALID_CREDENTIALS");
  }
  if (!verifyPassword(input.password, user.passwordHash)) {
    throw new HttpError(401, "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 email \u0438\u043B\u0438 \u043F\u0430\u0440\u043E\u043B\u044C", "INVALID_CREDENTIALS");
  }
  if (user.isBlocked) {
    throw new HttpError(
      403,
      user.blockedReason ? `\u0410\u043A\u043A\u0430\u0443\u043D\u0442 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D: ${user.blockedReason}` : "\u0410\u043A\u043A\u0430\u0443\u043D\u0442 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C",
      "ACCOUNT_BLOCKED"
    );
  }
  await createSession(res, user.id, userAgent);
  const authUser = await getAuthUserById(user.id);
  if (!authUser) throw new HttpError(500, "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430");
  return authUser;
}
async function requestPasswordReset(email) {
  const db = await getDb();
  const normalizedEmail = email.toLowerCase().trim();
  const usersFound = await db.select({ id: schema_exports.users.id }).from(schema_exports.users).where(eq4(schema_exports.users.email, normalizedEmail)).limit(1);
  if (usersFound.length === 0) {
    return {
      message: "\u0415\u0441\u043B\u0438 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0441 \u0442\u0430\u043A\u0438\u043C email \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u0435\u0442, \u0438\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0438\u044F \u043F\u043E \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044E \u0434\u043E\u0441\u0442\u0443\u043F\u0430 \u0441\u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043D\u0430."
    };
  }
  const rawToken = generateOpaqueToken(24);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 1e3 * 60 * 30);
  await db.insert(schema_exports.passwordResetTokens).values({
    userId: usersFound[0].id,
    tokenHash,
    expiresAt
  });
  const isDev = process.env.NODE_ENV !== "production";
  return {
    message: "\u0415\u0441\u043B\u0438 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0441 \u0442\u0430\u043A\u0438\u043C email \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u0435\u0442, \u0438\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0438\u044F \u043F\u043E \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044E \u0434\u043E\u0441\u0442\u0443\u043F\u0430 \u0441\u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043D\u0430.",
    ...isDev ? { devResetToken: rawToken } : {}
  };
}
async function resetPassword(token, newPassword) {
  const db = await getDb();
  const tokenHash = hashToken(token);
  const now = /* @__PURE__ */ new Date();
  const rows = await db.select().from(schema_exports.passwordResetTokens).where(
    and3(
      eq4(schema_exports.passwordResetTokens.tokenHash, tokenHash),
      gt2(schema_exports.passwordResetTokens.expiresAt, now),
      isNull2(schema_exports.passwordResetTokens.usedAt)
    )
  ).limit(1);
  if (rows.length === 0) {
    throw new HttpError(400, "\u0421\u0441\u044B\u043B\u043A\u0430 \u0434\u043B\u044F \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F \u043D\u0435\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u0430 \u0438\u043B\u0438 \u0438\u0441\u0442\u0435\u043A\u043B\u0430", "INVALID_RESET_TOKEN");
  }
  const resetRow = rows[0];
  await db.transaction(async (tx) => {
    await tx.update(schema_exports.users).set({ passwordHash: hashPassword(newPassword), updatedAt: /* @__PURE__ */ new Date() }).where(eq4(schema_exports.users.id, resetRow.userId));
    await tx.update(schema_exports.passwordResetTokens).set({ usedAt: /* @__PURE__ */ new Date() }).where(eq4(schema_exports.passwordResetTokens.id, resetRow.id));
    await tx.delete(schema_exports.sessions).where(eq4(schema_exports.sessions.userId, resetRow.userId));
  });
}
async function changePassword(userId, currentPassword, newPassword) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.users).where(eq4(schema_exports.users.id, userId)).limit(1);
  if (rows.length === 0 || !rows[0].passwordHash) {
    throw new HttpError(404, "\u041F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  }
  if (!verifyPassword(currentPassword, rows[0].passwordHash)) {
    throw new HttpError(400, "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u0442\u0435\u043A\u0443\u0449\u0438\u0439 \u043F\u0430\u0440\u043E\u043B\u044C", "WRONG_PASSWORD");
  }
  await db.update(schema_exports.users).set({ passwordHash: hashPassword(newPassword), updatedAt: /* @__PURE__ */ new Date() }).where(eq4(schema_exports.users.id, userId));
}
function timingSafeMatch(input, expected) {
  const a = Buffer.from(input, "utf-8");
  const b = Buffer.from(expected, "utf-8");
  if (a.length !== b.length) return false;
  return crypto3.timingSafeEqual(a, b);
}
function getEnvCaseInsensitive(targetName) {
  const direct = process.env[targetName];
  if (direct && direct.trim()) return direct.trim();
  const lower = targetName.toLowerCase();
  for (const [k, v] of Object.entries(process.env)) {
    if (k.toLowerCase() === lower && v && v.trim()) {
      return v.trim();
    }
  }
  return "";
}
async function authenticateFounder(res, input, userAgent) {
  const configuredKey = getEnvCaseInsensitive("FOUNDER_ACCESS_KEY");
  const isProd = process.env.NODE_ENV === "production";
  if (isProd && !configuredKey) {
    throw new HttpError(
      503,
      "\u0421\u0435\u043A\u0440\u0435\u0442\u043D\u044B\u0439 \u043A\u043B\u044E\u0447 \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u044F (FOUNDER_ACCESS_KEY) \u0435\u0449\u0451 \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u0432 \u043F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0445 \u043E\u043A\u0440\u0443\u0436\u0435\u043D\u0438\u044F Vercel.",
      "FOUNDER_KEY_NOT_CONFIGURED"
    );
  }
  const effectiveKey = configuredKey || "volnago-founder-local";
  if (!timingSafeMatch(input.accessKey.trim(), effectiveKey)) {
    throw new HttpError(403, "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u0441\u0435\u043A\u0440\u0435\u0442\u043D\u044B\u0439 \u043A\u043B\u044E\u0447 \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u044F", "INVALID_FOUNDER_KEY");
  }
  const normalizedEmail = input.email.toLowerCase().trim();
  const pinnedEmail = getEnvCaseInsensitive("FOUNDER_EMAIL").toLowerCase();
  if (pinnedEmail && normalizedEmail !== pinnedEmail) {
    throw new HttpError(
      403,
      "\u0414\u043E\u0441\u0442\u0443\u043F \u0432 \u043A\u0430\u0431\u0438\u043D\u0435\u0442 \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u044F \u0440\u0430\u0437\u0440\u0435\u0448\u0451\u043D \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u043F\u0440\u0438\u0432\u044F\u0437\u0430\u043D\u043D\u043E\u0433\u043E email \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0430",
      "FOUNDER_EMAIL_MISMATCH"
    );
  }
  const db = await getDb();
  const existing = await db.select().from(schema_exports.users).where(eq4(schema_exports.users.email, normalizedEmail)).limit(1);
  let founderUserId;
  if (existing.length > 0) {
    const user = existing[0];
    if (!user.passwordHash || !verifyPassword(input.password, user.passwordHash)) {
      throw new HttpError(401, "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u043F\u0430\u0440\u043E\u043B\u044C \u043E\u0442 \u044D\u0442\u043E\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430", "INVALID_CREDENTIALS");
    }
    if (user.isBlocked) {
      throw new HttpError(403, "\u0410\u043A\u043A\u0430\u0443\u043D\u0442 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D", "ACCOUNT_BLOCKED");
    }
    founderUserId = user.id;
    if (user.role !== "admin") {
      await db.update(schema_exports.users).set({ role: "admin", updatedAt: /* @__PURE__ */ new Date() }).where(eq4(schema_exports.users.id, user.id));
    }
    await db.insert(schema_exports.adminAuditLogs).values({
      adminUserId: founderUserId,
      action: "founder_console_login",
      entityType: "user",
      entityId: founderUserId,
      metadata: { upgradedToAdmin: user.role !== "admin" }
    });
  } else {
    const [created] = await db.insert(schema_exports.users).values({
      email: normalizedEmail,
      passwordHash: hashPassword(input.password),
      role: "admin",
      isDemo: false
    }).returning({ id: schema_exports.users.id });
    founderUserId = created.id;
    await db.insert(schema_exports.adminAuditLogs).values({
      adminUserId: founderUserId,
      action: "founder_account_created",
      entityType: "user",
      entityId: founderUserId,
      metadata: { email: normalizedEmail }
    });
  }
  await createSession(res, founderUserId, userAgent);
  const authUser = await getAuthUserById(founderUserId);
  if (!authUser) throw new HttpError(500, "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u044F");
  return authUser;
}

// server/services/events.service.ts
import { and as and4, asc, desc as desc2, eq as eq5, gte, ilike, inArray, lte, ne, or as or2, sql as sql4 } from "drizzle-orm";
init_constants();
async function listEvents(params) {
  const db = await getDb();
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.min(48, Math.max(1, Number(params.pageSize) || 12));
  const offset = (page - 1) * pageSize;
  const conditions = [];
  if (params.organizationId && params.organizationId !== "all") {
    conditions.push(eq5(schema_exports.events.organizationId, params.organizationId));
  }
  if (params.status && params.status !== "all") {
    conditions.push(eq5(schema_exports.events.status, params.status));
  } else if (!params.includeArchived) {
    conditions.push(inArray(schema_exports.events.status, ["published", "completed"]));
  }
  if (!params.includeArchived) {
    conditions.push(ne(schema_exports.organizations.verificationStatus, "rejected"));
    conditions.push(eq5(schema_exports.users.isBlocked, false));
  }
  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim()}%`;
    conditions.push(
      or2(
        ilike(schema_exports.events.title, q),
        ilike(schema_exports.events.description, q),
        ilike(schema_exports.events.location, q),
        ilike(schema_exports.events.meetingPoint, q)
      )
    );
  }
  if (params.category && params.category !== "all") {
    conditions.push(eq5(schema_exports.events.category, params.category));
  }
  if (params.city && params.city !== "all") {
    conditions.push(eq5(schema_exports.events.city, params.city));
  }
  if (params.format && params.format !== "all") {
    conditions.push(eq5(schema_exports.events.format, params.format));
  }
  if (params.dateFrom) {
    const from = new Date(params.dateFrom);
    if (!Number.isNaN(from.getTime())) {
      conditions.push(gte(schema_exports.events.startAt, from));
    }
  }
  if (params.dateTo) {
    const to = new Date(params.dateTo);
    if (!Number.isNaN(to.getTime())) {
      to.setHours(23, 59, 59, 999);
      conditions.push(lte(schema_exports.events.startAt, to));
    }
  }
  if (params.onlyAvailable) {
    conditions.push(
      sql4`(SELECT count(*)::int FROM applications a WHERE a.event_id = ${schema_exports.events.id} AND a.status IN ('accepted', 'completed')) < ${schema_exports.events.capacity}`
    );
    conditions.push(eq5(schema_exports.events.status, "published"));
  }
  const whereClause = conditions.length > 0 ? and4(...conditions) : void 0;
  const countRows = await db.select({ total: sql4`count(*)::int` }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq5(schema_exports.events.organizationId, schema_exports.organizations.id)).innerJoin(schema_exports.users, eq5(schema_exports.organizations.ownerUserId, schema_exports.users.id)).where(whereClause);
  const total = countRows[0]?.total ?? 0;
  let orderBy = asc(schema_exports.events.startAt);
  switch (params.sort) {
    case "newest":
      orderBy = desc2(schema_exports.events.createdAt);
      break;
    case "date_desc":
      orderBy = desc2(schema_exports.events.startAt);
      break;
    case "duration_desc":
      orderBy = desc2(schema_exports.events.durationHours);
      break;
    case "spots_desc":
      orderBy = desc2(schema_exports.events.capacity);
      break;
    default:
      orderBy = asc(schema_exports.events.startAt);
  }
  const rows = await db.select({
    event: schema_exports.events,
    orgName: schema_exports.organizations.name,
    orgSlug: schema_exports.organizations.slug,
    orgLogo: schema_exports.organizations.logoUrl,
    orgVerification: schema_exports.organizations.verificationStatus
  }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq5(schema_exports.events.organizationId, schema_exports.organizations.id)).innerJoin(schema_exports.users, eq5(schema_exports.organizations.ownerUserId, schema_exports.users.id)).where(whereClause).orderBy(orderBy).limit(pageSize).offset(offset);
  const eventIds = rows.map((r) => r.event.id);
  const acceptedMap = /* @__PURE__ */ new Map();
  const waitlistMap = /* @__PURE__ */ new Map();
  if (eventIds.length > 0) {
    const [counts, waitCounts] = await Promise.all([
      db.select({
        eventId: schema_exports.applications.eventId,
        count: sql4`count(*)::int`
      }).from(schema_exports.applications).where(
        and4(
          inArray(schema_exports.applications.eventId, eventIds),
          inArray(schema_exports.applications.status, ["accepted", "completed"])
        )
      ).groupBy(schema_exports.applications.eventId),
      db.select({
        eventId: schema_exports.waitlistEntries.eventId,
        count: sql4`count(*)::int`
      }).from(schema_exports.waitlistEntries).where(
        and4(
          inArray(schema_exports.waitlistEntries.eventId, eventIds),
          inArray(schema_exports.waitlistEntries.status, ["waiting", "invited"])
        )
      ).groupBy(schema_exports.waitlistEntries.eventId)
    ]);
    for (const c of counts) acceptedMap.set(c.eventId, c.count);
    for (const w of waitCounts) waitlistMap.set(w.eventId, w.count);
  }
  const includeOrgPrivateFields = Boolean(params.includeArchived);
  const items = rows.map((r) => {
    const acceptedCount = acceptedMap.get(r.event.id) ?? 0;
    return {
      id: r.event.id,
      organizationId: r.event.organizationId,
      organizationName: r.orgName,
      organizationSlug: r.orgSlug,
      organizationLogoUrl: r.orgLogo,
      organizationVerificationStatus: r.orgVerification,
      title: r.event.title,
      slug: r.event.slug,
      description: r.event.description,
      category: r.event.category,
      format: r.event.format,
      city: r.event.city,
      location: r.event.location,
      meetingPoint: r.event.meetingPoint,
      meetingLat: r.event.meetingLat ? Number(r.event.meetingLat) : null,
      meetingLng: r.event.meetingLng ? Number(r.event.meetingLng) : null,
      startAt: r.event.startAt.toISOString(),
      endAt: r.event.endAt.toISOString(),
      durationHours: Number(r.event.durationHours),
      capacity: r.event.capacity,
      acceptedCount,
      spotsLeft: Math.max(0, r.event.capacity - acceptedCount),
      waitlistCount: waitlistMap.get(r.event.id) ?? 0,
      requirements: r.event.requirements,
      whatToBring: r.event.whatToBring,
      minAge: r.event.minAge,
      requiresParentalConsent: r.event.requiresParentalConsent,
      // Public listing NEVER leaks direct coordinator contacts
      coordinatorName: includeOrgPrivateFields ? r.event.coordinatorName : null,
      coordinatorPhone: includeOrgPrivateFields ? r.event.coordinatorPhone : null,
      coordinatorEmail: includeOrgPrivateFields ? r.event.coordinatorEmail : null,
      coordinatorTelegram: includeOrgPrivateFields ? r.event.coordinatorTelegram : null,
      contactInfo: includeOrgPrivateFields ? r.event.contactInfo : null,
      imageUrl: r.event.imageUrl,
      status: r.event.status,
      isDemo: r.event.isDemo,
      createdAt: r.event.createdAt.toISOString()
    };
  });
  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize))
  };
}
async function getProtectedEventContacts(eventId, _viewer) {
  const db = await getDb();
  const rows = await db.select({
    event: schema_exports.events,
    org: schema_exports.organizations
  }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq5(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq5(schema_exports.events.id, eventId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "EVENT_NOT_FOUND");
  }
  const { event, org } = rows[0];
  return {
    allowed: true,
    coordinatorName: event.coordinatorName || null,
    coordinatorPhone: event.coordinatorPhone || org.contactPhone || null,
    coordinatorEmail: event.coordinatorEmail || org.contactEmail || null,
    coordinatorTelegram: event.coordinatorTelegram || null,
    contactInfo: event.contactInfo || null,
    organizationPhone: org.contactPhone || null,
    organizationEmail: org.contactEmail || null,
    socialLinks: org.socialLinks || {}
  };
}
async function getEventBySlug(slug, viewer) {
  const db = await getDb();
  const rows = await db.select({
    event: schema_exports.events,
    org: schema_exports.organizations,
    ownerBlocked: schema_exports.users.isBlocked
  }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq5(schema_exports.events.organizationId, schema_exports.organizations.id)).innerJoin(schema_exports.users, eq5(schema_exports.organizations.ownerUserId, schema_exports.users.id)).where(eq5(schema_exports.events.slug, slug)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "EVENT_NOT_FOUND");
  }
  const { event, org, ownerBlocked } = rows[0];
  const isOwnerOrAdmin = viewer !== null && (viewer.role === "admin" || viewer.userId === org.ownerUserId);
  if ((event.status === "draft" || event.status === "moderated_hidden" || org.verificationStatus === "rejected" || ownerBlocked) && !isOwnerOrAdmin) {
    throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "EVENT_NOT_FOUND");
  }
  const [acceptedRows, waitlistCountRows] = await Promise.all([
    db.select({ count: sql4`count(*)::int` }).from(schema_exports.applications).where(
      and4(
        eq5(schema_exports.applications.eventId, event.id),
        inArray(schema_exports.applications.status, ["accepted", "completed"])
      )
    ),
    db.select({ count: sql4`count(*)::int` }).from(schema_exports.waitlistEntries).where(
      and4(
        eq5(schema_exports.waitlistEntries.eventId, event.id),
        inArray(schema_exports.waitlistEntries.status, ["waiting", "invited"])
      )
    )
  ]);
  const acceptedCount = acceptedRows[0]?.count ?? 0;
  const waitlistCount = waitlistCountRows[0]?.count ?? 0;
  let myApplication = null;
  let myWaitlist = null;
  let isAcceptedApplicant = false;
  if (viewer && viewer.role === "volunteer") {
    const [appRows, waitRows, vpRows] = await Promise.all([
      db.select().from(schema_exports.applications).where(
        and4(
          eq5(schema_exports.applications.eventId, event.id),
          eq5(schema_exports.applications.volunteerUserId, viewer.userId)
        )
      ).limit(1),
      db.select().from(schema_exports.waitlistEntries).where(
        and4(
          eq5(schema_exports.waitlistEntries.eventId, event.id),
          eq5(schema_exports.waitlistEntries.volunteerUserId, viewer.userId)
        )
      ).limit(1),
      db.select().from(schema_exports.volunteerProfiles).where(eq5(schema_exports.volunteerProfiles.userId, viewer.userId)).limit(1)
    ]);
    const vp = vpRows[0];
    if (waitRows[0] && (waitRows[0].status === "waiting" || waitRows[0].status === "invited")) {
      const w = waitRows[0];
      myWaitlist = {
        id: w.id,
        eventId: event.id,
        eventTitle: event.title,
        eventSlug: event.slug,
        volunteerUserId: w.volunteerUserId,
        volunteerName: vp?.displayName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
        volunteerCity: vp?.city ?? "\u0411\u0438\u0448\u043A\u0435\u043A",
        position: w.position,
        status: w.status,
        message: w.message,
        invitedAt: w.invitedAt?.toISOString() ?? null,
        expiresAt: w.expiresAt?.toISOString() ?? null,
        createdAt: w.createdAt.toISOString()
      };
    }
    if (appRows[0]) {
      const a = appRows[0];
      if (a.status === "accepted" || a.status === "completed") {
        isAcceptedApplicant = true;
      }
      const hrsRows = await db.select().from(schema_exports.volunteerHours).where(eq5(schema_exports.volunteerHours.applicationId, a.id)).limit(1);
      myApplication = {
        id: a.id,
        eventId: a.eventId,
        eventTitle: event.title,
        eventSlug: event.slug,
        eventStartAt: event.startAt.toISOString(),
        eventEndAt: event.endAt.toISOString(),
        eventCity: event.city,
        eventLocation: event.location,
        eventMeetingPoint: event.meetingPoint,
        eventWhatToBring: event.whatToBring,
        eventRequirements: event.requirements,
        eventDurationHours: Number(event.durationHours),
        eventStatus: event.status,
        organizationName: org.name,
        organizationSlug: org.slug,
        volunteerUserId: a.volunteerUserId,
        volunteerName: vp?.displayName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
        volunteerCity: vp?.city ?? "\u0411\u0438\u0448\u043A\u0435\u043A",
        volunteerAvatarUrl: vp?.avatarUrl ?? null,
        contactPhone: a.contactPhone,
        coordinatorSummary: isAcceptedApplicant ? {
          name: event.coordinatorName || null,
          phone: event.coordinatorPhone || org.contactPhone || null,
          email: event.coordinatorEmail || org.contactEmail || null,
          telegram: event.coordinatorTelegram || null,
          note: event.contactInfo || null
        } : null,
        status: a.status,
        message: a.message,
        parentalConsentAccepted: a.parentalConsentAccepted,
        attendanceConfirmed: a.attendanceConfirmed,
        attendanceStatus: a.attendanceStatus,
        attendanceConfirmedAt: a.attendanceConfirmedAt?.toISOString() ?? null,
        checklistState: a.checklistState || {},
        hoursRecord: hrsRows[0] ? {
          id: hrsRows[0].id,
          volunteerUserId: hrsRows[0].volunteerUserId,
          eventId: hrsRows[0].eventId,
          eventTitle: event.title,
          eventSlug: event.slug,
          eventStartAt: event.startAt.toISOString(),
          applicationId: hrsRows[0].applicationId,
          organizationId: hrsRows[0].organizationId,
          organizationName: org.name,
          hours: Number(hrsRows[0].hours),
          status: hrsRows[0].status,
          note: hrsRows[0].note,
          certificateCode: hrsRows[0].certificateCode ?? null,
          issuedAt: hrsRows[0].issuedAt?.toISOString() ?? null,
          participatedAt: hrsRows[0].participatedAt?.toISOString() ?? null,
          confirmedAt: hrsRows[0].confirmedAt?.toISOString() ?? null,
          isDemo: hrsRows[0].isDemo,
          createdAt: hrsRows[0].createdAt.toISOString()
        } : null,
        isDemo: a.isDemo,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString()
      };
    }
  }
  const canRevealContacts = viewer !== null;
  const reviewRows = await db.select({
    review: schema_exports.reviews,
    authorName: schema_exports.volunteerProfiles.displayName,
    authorAvatar: schema_exports.volunteerProfiles.avatarUrl
  }).from(schema_exports.reviews).leftJoin(
    schema_exports.volunteerProfiles,
    eq5(schema_exports.reviews.authorUserId, schema_exports.volunteerProfiles.userId)
  ).where(
    and4(
      eq5(schema_exports.reviews.eventId, event.id),
      eq5(schema_exports.reviews.moderationStatus, "approved")
    )
  ).orderBy(desc2(schema_exports.reviews.createdAt));
  const reviewsList = reviewRows.map((r) => ({
    id: r.review.id,
    authorUserId: r.review.authorUserId,
    authorName: r.authorName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
    authorAvatarUrl: r.authorAvatar ?? null,
    organizationId: r.review.organizationId,
    eventId: r.review.eventId,
    rating: r.review.rating,
    comment: r.review.comment,
    moderationStatus: r.review.moderationStatus,
    isDemo: r.review.isDemo,
    createdAt: r.review.createdAt.toISOString()
  }));
  return {
    id: event.id,
    organizationId: event.organizationId,
    organizationName: org.name,
    organizationSlug: org.slug,
    organizationLogoUrl: org.logoUrl,
    organizationVerificationStatus: org.verificationStatus,
    title: event.title,
    slug: event.slug,
    description: event.description,
    category: event.category,
    format: event.format,
    city: event.city,
    location: event.location,
    meetingPoint: event.meetingPoint,
    meetingLat: event.meetingLat ? Number(event.meetingLat) : null,
    meetingLng: event.meetingLng ? Number(event.meetingLng) : null,
    startAt: event.startAt.toISOString(),
    endAt: event.endAt.toISOString(),
    durationHours: Number(event.durationHours),
    capacity: event.capacity,
    acceptedCount,
    spotsLeft: Math.max(0, event.capacity - acceptedCount),
    waitlistCount,
    requirements: event.requirements,
    whatToBring: event.whatToBring,
    minAge: event.minAge,
    requiresParentalConsent: event.requiresParentalConsent,
    // Contacts stay hidden until revealed via server check
    coordinatorName: canRevealContacts ? event.coordinatorName : null,
    coordinatorPhone: null,
    coordinatorEmail: null,
    coordinatorTelegram: null,
    contactInfo: isAcceptedApplicant || isOwnerOrAdmin ? event.contactInfo : null,
    imageUrl: event.imageUrl,
    status: event.status,
    isDemo: event.isDemo,
    createdAt: event.createdAt.toISOString(),
    myApplication,
    myWaitlist,
    canRevealContacts,
    organizationSocialLinks: org.socialLinks || {},
    reviews: reviewsList
  };
}
async function createEventForOrg(ownerUserId, input) {
  const db = await getDb();
  const orgRows = await db.select().from(schema_exports.organizations).where(eq5(schema_exports.organizations.ownerUserId, ownerUserId)).limit(1);
  if (orgRows.length === 0) {
    throw new HttpError(404, "\u041F\u0440\u043E\u0444\u0438\u043B\u044C \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  }
  const org = orgRows[0];
  const slug = uniqueSlug(input.title);
  const defaultImg = getCategoryPhoto(input.category);
  const [created] = await db.insert(schema_exports.events).values({
    organizationId: org.id,
    title: input.title,
    slug,
    description: input.description,
    category: input.category,
    format: input.format,
    city: input.city,
    location: input.location,
    meetingPoint: input.meetingPoint || "",
    meetingLat: input.meetingLat != null ? input.meetingLat.toFixed(6) : null,
    meetingLng: input.meetingLng != null ? input.meetingLng.toFixed(6) : null,
    startAt: new Date(input.startAt),
    endAt: new Date(input.endAt),
    durationHours: input.durationHours.toFixed(2),
    capacity: input.capacity,
    requirements: input.requirements,
    whatToBring: input.whatToBring,
    minAge: input.minAge,
    requiresParentalConsent: input.requiresParentalConsent,
    coordinatorName: input.coordinatorName || null,
    coordinatorPhone: input.coordinatorPhone || null,
    coordinatorEmail: input.coordinatorEmail || null,
    coordinatorTelegram: input.coordinatorTelegram || null,
    contactInfo: input.contactInfo || null,
    imageUrl: input.imageUrl || defaultImg,
    status: input.status,
    isDemo: false
  }).returning();
  return {
    id: created.id,
    organizationId: org.id,
    organizationName: org.name,
    organizationSlug: org.slug,
    organizationLogoUrl: org.logoUrl,
    organizationVerificationStatus: org.verificationStatus,
    title: created.title,
    slug: created.slug,
    description: created.description,
    category: created.category,
    format: created.format,
    city: created.city,
    location: created.location,
    meetingPoint: created.meetingPoint,
    meetingLat: created.meetingLat ? Number(created.meetingLat) : null,
    meetingLng: created.meetingLng ? Number(created.meetingLng) : null,
    startAt: created.startAt.toISOString(),
    endAt: created.endAt.toISOString(),
    durationHours: Number(created.durationHours),
    capacity: created.capacity,
    acceptedCount: 0,
    spotsLeft: created.capacity,
    waitlistCount: 0,
    requirements: created.requirements,
    whatToBring: created.whatToBring,
    minAge: created.minAge,
    requiresParentalConsent: created.requiresParentalConsent,
    coordinatorName: created.coordinatorName,
    coordinatorPhone: created.coordinatorPhone,
    coordinatorEmail: created.coordinatorEmail,
    coordinatorTelegram: created.coordinatorTelegram,
    contactInfo: created.contactInfo,
    imageUrl: created.imageUrl,
    status: created.status,
    isDemo: created.isDemo,
    createdAt: created.createdAt.toISOString()
  };
}
async function updateEventForOrg(ownerUserId, eventId, input) {
  const db = await getDb();
  const rows = await db.select({
    event: schema_exports.events,
    org: schema_exports.organizations
  }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq5(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq5(schema_exports.events.id, eventId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "EVENT_NOT_FOUND");
  }
  const { event, org } = rows[0];
  if (org.ownerUserId !== ownerUserId) {
    throw new HttpError(403, "\u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u0440\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F", "FORBIDDEN");
  }
  const updateFields = { updatedAt: /* @__PURE__ */ new Date() };
  if (input.title !== void 0) updateFields.title = input.title;
  if (input.description !== void 0) updateFields.description = input.description;
  if (input.category !== void 0) updateFields.category = input.category;
  if (input.format !== void 0) updateFields.format = input.format;
  if (input.city !== void 0) updateFields.city = input.city;
  if (input.location !== void 0) updateFields.location = input.location;
  if (input.meetingPoint !== void 0) updateFields.meetingPoint = input.meetingPoint;
  if (input.meetingLat !== void 0)
    updateFields.meetingLat = input.meetingLat === null ? null : Number(input.meetingLat).toFixed(6);
  if (input.meetingLng !== void 0)
    updateFields.meetingLng = input.meetingLng === null ? null : Number(input.meetingLng).toFixed(6);
  if (input.startAt !== void 0) updateFields.startAt = new Date(String(input.startAt));
  if (input.endAt !== void 0) updateFields.endAt = new Date(String(input.endAt));
  if (input.durationHours !== void 0)
    updateFields.durationHours = Number(input.durationHours).toFixed(2);
  if (input.capacity !== void 0) updateFields.capacity = Number(input.capacity);
  if (input.requirements !== void 0) updateFields.requirements = input.requirements;
  if (input.whatToBring !== void 0) updateFields.whatToBring = input.whatToBring;
  if (input.minAge !== void 0) updateFields.minAge = Number(input.minAge);
  if (input.requiresParentalConsent !== void 0)
    updateFields.requiresParentalConsent = Boolean(input.requiresParentalConsent);
  if (input.coordinatorName !== void 0) updateFields.coordinatorName = input.coordinatorName || null;
  if (input.coordinatorPhone !== void 0) updateFields.coordinatorPhone = input.coordinatorPhone || null;
  if (input.coordinatorEmail !== void 0) updateFields.coordinatorEmail = input.coordinatorEmail || null;
  if (input.coordinatorTelegram !== void 0) updateFields.coordinatorTelegram = input.coordinatorTelegram || null;
  if (input.contactInfo !== void 0) updateFields.contactInfo = input.contactInfo || null;
  if (input.imageUrl !== void 0) {
    const nextImg = String(input.imageUrl).trim();
    updateFields.imageUrl = nextImg || getCategoryPhoto(String(input.category || event.category));
  }
  if (input.status !== void 0) updateFields.status = input.status;
  const finalStart = updateFields.startAt ?? event.startAt;
  const finalEnd = updateFields.endAt ?? event.endAt;
  if (finalEnd.getTime() <= finalStart.getTime()) {
    throw new HttpError(400, "\u0412\u0440\u0435\u043C\u044F \u043E\u043A\u043E\u043D\u0447\u0430\u043D\u0438\u044F \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C \u043F\u043E\u0437\u0436\u0435 \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u043D\u0430\u0447\u0430\u043B\u0430", "INVALID_DATES");
  }
  if (updateFields.capacity !== void 0) {
    const acceptedRows2 = await db.select({ count: sql4`count(*)::int` }).from(schema_exports.applications).where(
      and4(
        eq5(schema_exports.applications.eventId, eventId),
        inArray(schema_exports.applications.status, ["accepted", "completed"])
      )
    );
    const currentAccepted = acceptedRows2[0]?.count ?? 0;
    if (Number(updateFields.capacity) < currentAccepted) {
      throw new HttpError(
        400,
        `\u041D\u0435\u043B\u044C\u0437\u044F \u0443\u043C\u0435\u043D\u044C\u0448\u0438\u0442\u044C \u043B\u0438\u043C\u0438\u0442 \u043C\u0435\u0441\u0442 \u043D\u0438\u0436\u0435 \u0443\u0436\u0435 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u043D\u044B\u0445 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 (${currentAccepted})`,
        "CAPACITY_BELOW_ACCEPTED"
      );
    }
  }
  const [updated] = await db.update(schema_exports.events).set(updateFields).where(eq5(schema_exports.events.id, eventId)).returning();
  const dateChanged = updated.startAt.getTime() !== event.startAt.getTime() || updated.endAt.getTime() !== event.endAt.getTime();
  const locationChanged = updated.location !== event.location || updated.meetingPoint !== event.meetingPoint;
  const isCancelled = updated.status === "cancelled" && event.status !== "cancelled";
  if (dateChanged || locationChanged || isCancelled) {
    const activeApps = await db.select({ volunteerUserId: schema_exports.applications.volunteerUserId }).from(schema_exports.applications).where(
      and4(
        eq5(schema_exports.applications.eventId, eventId),
        inArray(schema_exports.applications.status, ["pending", "accepted"])
      )
    );
    for (const app of activeApps) {
      let type = "event_updated";
      let title = "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u044B \u0434\u0435\u0442\u0430\u043B\u0438 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F";
      let body = `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043E\u0431\u043D\u043E\u0432\u0438\u043B\u0430 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044E \u043F\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044E \xAB${updated.title}\xBB.`;
      if (isCancelled) {
        type = "event_cancelled";
        title = "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u043E";
        body = `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043E\u0442\u043C\u0435\u043D\u0438\u043B\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \xAB${updated.title}\xBB.`;
      } else if (dateChanged && locationChanged) {
        type = "event_rescheduled";
        title = "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u044B \u0434\u0430\u0442\u0430 \u0438 \u043C\u0435\u0441\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F";
        body = `\u0414\u043B\u044F \xAB${updated.title}\xBB \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u044B \u0434\u0430\u0442\u0430/\u0432\u0440\u0435\u043C\u044F \u0438 \u043C\u0435\u0441\u0442\u043E \u043F\u0440\u043E\u0432\u0435\u0434\u0435\u043D\u0438\u044F. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u0441\u043E\u0431\u044B\u0442\u0438\u044F.`;
      } else if (dateChanged) {
        type = "event_date_changed";
        title = "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0430 \u0434\u0430\u0442\u0430 \u0438\u043B\u0438 \u0432\u0440\u0435\u043C\u044F \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F";
        body = `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043E\u0431\u043D\u043E\u0432\u0438\u043B\u0430 \u0440\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \xAB${updated.title}\xBB. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043D\u043E\u0432\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \u043F\u0440\u043E\u0432\u0435\u0434\u0435\u043D\u0438\u044F.`;
      } else if (locationChanged) {
        type = "event_location_changed";
        title = "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u043E \u043C\u0435\u0441\u0442\u043E \u043F\u0440\u043E\u0432\u0435\u0434\u0435\u043D\u0438\u044F";
        body = `\u041E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u044B \u0430\u0434\u0440\u0435\u0441 \u0438\u043B\u0438 \u0442\u043E\u0447\u043A\u0430 \u0441\u0431\u043E\u0440\u0430 \u0434\u043B\u044F \xAB${updated.title}\xBB. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043D\u043E\u0432\u044B\u0435 \u0434\u0435\u0442\u0430\u043B\u0438.`;
      }
      await createNotification({
        userId: app.volunteerUserId,
        type,
        title,
        body,
        link: `/events/${updated.slug}`
      });
    }
    if (isCancelled) {
      const [cancelledWaitlist, cancelledInvites] = await Promise.all([
        db.update(schema_exports.waitlistEntries).set({ status: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(
          and4(
            eq5(schema_exports.waitlistEntries.eventId, eventId),
            inArray(schema_exports.waitlistEntries.status, ["waiting", "invited"])
          )
        ).returning({ volunteerUserId: schema_exports.waitlistEntries.volunteerUserId }),
        db.update(schema_exports.volunteerInvitations).set({ status: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(
          and4(
            eq5(schema_exports.volunteerInvitations.eventId, eventId),
            eq5(schema_exports.volunteerInvitations.status, "pending")
          )
        ).returning({ volunteerUserId: schema_exports.volunteerInvitations.volunteerUserId })
      ]);
      const notifiedAlready = new Set(activeApps.map((a) => a.volunteerUserId));
      for (const extra of [...cancelledWaitlist, ...cancelledInvites]) {
        if (notifiedAlready.has(extra.volunteerUserId)) continue;
        notifiedAlready.add(extra.volunteerUserId);
        await createNotification({
          userId: extra.volunteerUserId,
          type: "event_cancelled",
          title: "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u043E",
          body: `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043E\u0442\u043C\u0435\u043D\u0438\u043B\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \xAB${updated.title}\xBB.`,
          link: `/events/${updated.slug}`
        });
      }
    }
  }
  const [acceptedRows, waitlistRows] = await Promise.all([
    db.select({ count: sql4`count(*)::int` }).from(schema_exports.applications).where(
      and4(
        eq5(schema_exports.applications.eventId, eventId),
        inArray(schema_exports.applications.status, ["accepted", "completed"])
      )
    ),
    db.select({ count: sql4`count(*)::int` }).from(schema_exports.waitlistEntries).where(
      and4(
        eq5(schema_exports.waitlistEntries.eventId, eventId),
        inArray(schema_exports.waitlistEntries.status, ["waiting", "invited"])
      )
    )
  ]);
  const acceptedCount = acceptedRows[0]?.count ?? 0;
  return {
    id: updated.id,
    organizationId: org.id,
    organizationName: org.name,
    organizationSlug: org.slug,
    organizationLogoUrl: org.logoUrl,
    organizationVerificationStatus: org.verificationStatus,
    title: updated.title,
    slug: updated.slug,
    description: updated.description,
    category: updated.category,
    format: updated.format,
    city: updated.city,
    location: updated.location,
    meetingPoint: updated.meetingPoint,
    meetingLat: updated.meetingLat ? Number(updated.meetingLat) : null,
    meetingLng: updated.meetingLng ? Number(updated.meetingLng) : null,
    startAt: updated.startAt.toISOString(),
    endAt: updated.endAt.toISOString(),
    durationHours: Number(updated.durationHours),
    capacity: updated.capacity,
    acceptedCount,
    spotsLeft: Math.max(0, updated.capacity - acceptedCount),
    waitlistCount: waitlistRows[0]?.count ?? 0,
    requirements: updated.requirements,
    whatToBring: updated.whatToBring,
    minAge: updated.minAge,
    requiresParentalConsent: updated.requiresParentalConsent,
    coordinatorName: updated.coordinatorName,
    coordinatorPhone: updated.coordinatorPhone,
    coordinatorEmail: updated.coordinatorEmail,
    coordinatorTelegram: updated.coordinatorTelegram,
    contactInfo: updated.contactInfo,
    imageUrl: updated.imageUrl,
    status: updated.status,
    isDemo: updated.isDemo,
    createdAt: updated.createdAt.toISOString()
  };
}
async function deleteEventForOrg(ownerUserId, eventId) {
  const db = await getDb();
  const rows = await db.select({
    event: schema_exports.events,
    org: schema_exports.organizations
  }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq5(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq5(schema_exports.events.id, eventId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "EVENT_NOT_FOUND");
  }
  if (rows[0].org.ownerUserId !== ownerUserId) {
    throw new HttpError(403, "\u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u0443\u0434\u0430\u043B\u044F\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F", "FORBIDDEN");
  }
  const confirmedHours = await db.select({ count: sql4`count(*)::int` }).from(schema_exports.volunteerHours).where(
    and4(
      eq5(schema_exports.volunteerHours.eventId, eventId),
      eq5(schema_exports.volunteerHours.status, "confirmed")
    )
  );
  if ((confirmedHours[0]?.count ?? 0) > 0) {
    throw new HttpError(
      409,
      "\u041D\u0435\u043B\u044C\u0437\u044F \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0441 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u044B\u043C\u0438 \u0447\u0430\u0441\u0430\u043C\u0438 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432. \u041F\u0435\u0440\u0435\u0432\u0435\u0434\u0438\u0442\u0435 \u0435\u0433\u043E \u0432 \u0430\u0440\u0445\u0438\u0432.",
      "HAS_CONFIRMED_HOURS"
    );
  }
  await db.delete(schema_exports.events).where(eq5(schema_exports.events.id, eventId));
}

// server/services/organizations.service.ts
import { and as and5, desc as desc3, eq as eq6, ilike as ilike2, inArray as inArray2, or as or3, sql as sql5 } from "drizzle-orm";
async function listOrganizations(params) {
  const db = await getDb();
  const conditions = [
    eq6(schema_exports.organizations.verificationStatus, "verified"),
    eq6(schema_exports.users.isBlocked, false)
  ];
  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim()}%`;
    conditions.push(
      or3(
        ilike2(schema_exports.organizations.name, q),
        ilike2(schema_exports.organizations.description, q),
        ilike2(schema_exports.organizations.mission, q)
      )
    );
  }
  if (params.city && params.city !== "all") {
    conditions.push(eq6(schema_exports.organizations.city, params.city));
  }
  if (params.focusArea && params.focusArea !== "all") {
    conditions.push(sql5`${params.focusArea} = ANY(${schema_exports.organizations.focusAreas})`);
  }
  const rows = await db.select({ org: schema_exports.organizations }).from(schema_exports.organizations).innerJoin(schema_exports.users, eq6(schema_exports.organizations.ownerUserId, schema_exports.users.id)).where(conditions.length > 0 ? and5(...conditions) : void 0).orderBy(desc3(schema_exports.organizations.createdAt));
  if (rows.length === 0) return [];
  const orgRows = rows.map((r) => r.org);
  const orgIds = orgRows.map((o) => o.id);
  const eventCounts = await db.select({
    organizationId: schema_exports.events.organizationId,
    count: sql5`count(*)::int`
  }).from(schema_exports.events).where(
    and5(
      inArray2(schema_exports.events.organizationId, orgIds),
      inArray2(schema_exports.events.status, ["published", "completed"])
    )
  ).groupBy(schema_exports.events.organizationId);
  const reviewStats = await db.select({
    organizationId: schema_exports.reviews.organizationId,
    avg: sql5`round(avg(${schema_exports.reviews.rating})::numeric, 1)::float`,
    count: sql5`count(*)::int`
  }).from(schema_exports.reviews).where(
    and5(
      inArray2(schema_exports.reviews.organizationId, orgIds),
      eq6(schema_exports.reviews.moderationStatus, "approved")
    )
  ).groupBy(schema_exports.reviews.organizationId);
  const eventCountMap = new Map(eventCounts.map((e) => [e.organizationId, e.count]));
  const reviewMap = new Map(reviewStats.map((r) => [r.organizationId, r]));
  return orgRows.map((o) => {
    const rev = reviewMap.get(o.id);
    return {
      id: o.id,
      name: o.name,
      slug: o.slug,
      description: o.description,
      mission: o.mission,
      focusAreas: o.focusAreas,
      organizationType: o.organizationType,
      logoUrl: o.logoUrl,
      city: o.city,
      address: o.address,
      website: o.website,
      socialLinks: o.socialLinks || {},
      contactsPrivacy: o.contactsPrivacy,
      // Public listing NEVER returns direct phone/email
      verificationStatus: o.verificationStatus,
      isDemo: o.isDemo,
      eventsCount: eventCountMap.get(o.id) ?? 0,
      averageRating: rev ? rev.avg : null,
      reviewsCount: rev ? rev.count : 0,
      createdAt: o.createdAt.toISOString()
    };
  });
}
async function getProtectedOrganizationContacts(orgId, _viewer) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.organizations).where(eq6(schema_exports.organizations.id, orgId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  const org = rows[0];
  return {
    allowed: true,
    coordinatorName: null,
    coordinatorPhone: org.contactPhone || null,
    coordinatorEmail: org.contactEmail || null,
    coordinatorTelegram: null,
    contactInfo: null,
    organizationPhone: org.contactPhone || null,
    organizationEmail: org.contactEmail || null,
    socialLinks: org.socialLinks || {}
  };
}
async function getOrganizationBySlug(slug, viewer = null) {
  const db = await getDb();
  const normalizedSlug = slug.replace(/-demo$/, "");
  const rows = await db.select({ org: schema_exports.organizations, ownerBlocked: schema_exports.users.isBlocked }).from(schema_exports.organizations).innerJoin(schema_exports.users, eq6(schema_exports.organizations.ownerUserId, schema_exports.users.id)).where(or3(eq6(schema_exports.organizations.slug, slug), eq6(schema_exports.organizations.slug, normalizedSlug))).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430", "ORG_NOT_FOUND");
  }
  const { org: o, ownerBlocked } = rows[0];
  const isOwnerOrAdmin = viewer !== null && (viewer.role === "admin" || viewer.userId === o.ownerUserId);
  if ((o.verificationStatus === "rejected" || ownerBlocked) && !isOwnerOrAdmin) {
    throw new HttpError(404, "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430", "ORG_NOT_FOUND");
  }
  const evRows = await db.select().from(schema_exports.events).where(
    and5(
      eq6(schema_exports.events.organizationId, o.id),
      inArray2(schema_exports.events.status, ["published", "completed"])
    )
  ).orderBy(desc3(schema_exports.events.startAt));
  const evIds = evRows.map((e) => e.id);
  const acceptedMap = /* @__PURE__ */ new Map();
  if (evIds.length > 0) {
    const counts = await db.select({
      eventId: schema_exports.applications.eventId,
      count: sql5`count(*)::int`
    }).from(schema_exports.applications).where(
      and5(
        inArray2(schema_exports.applications.eventId, evIds),
        inArray2(schema_exports.applications.status, ["accepted", "completed"])
      )
    ).groupBy(schema_exports.applications.eventId);
    for (const c of counts) acceptedMap.set(c.eventId, c.count);
  }
  const eventsList = evRows.map((e) => {
    const acceptedCount = acceptedMap.get(e.id) ?? 0;
    return {
      id: e.id,
      organizationId: o.id,
      organizationName: o.name,
      organizationSlug: o.slug,
      organizationLogoUrl: o.logoUrl,
      organizationVerificationStatus: o.verificationStatus,
      title: e.title,
      slug: e.slug,
      description: e.description,
      category: e.category,
      format: e.format,
      city: e.city,
      location: e.location,
      meetingPoint: e.meetingPoint,
      meetingLat: e.meetingLat ? Number(e.meetingLat) : null,
      meetingLng: e.meetingLng ? Number(e.meetingLng) : null,
      startAt: e.startAt.toISOString(),
      endAt: e.endAt.toISOString(),
      durationHours: Number(e.durationHours),
      capacity: e.capacity,
      acceptedCount,
      spotsLeft: Math.max(0, e.capacity - acceptedCount),
      waitlistCount: 0,
      requirements: e.requirements,
      whatToBring: e.whatToBring,
      minAge: e.minAge,
      requiresParentalConsent: e.requiresParentalConsent,
      contactInfo: null,
      imageUrl: e.imageUrl,
      status: e.status,
      isDemo: e.isDemo,
      createdAt: e.createdAt.toISOString()
    };
  });
  const revRows = await db.select({
    review: schema_exports.reviews,
    authorName: schema_exports.volunteerProfiles.displayName,
    authorAvatar: schema_exports.volunteerProfiles.avatarUrl,
    eventTitle: schema_exports.events.title
  }).from(schema_exports.reviews).leftJoin(
    schema_exports.volunteerProfiles,
    eq6(schema_exports.reviews.authorUserId, schema_exports.volunteerProfiles.userId)
  ).leftJoin(schema_exports.events, eq6(schema_exports.reviews.eventId, schema_exports.events.id)).where(
    and5(
      eq6(schema_exports.reviews.organizationId, o.id),
      eq6(schema_exports.reviews.moderationStatus, "approved")
    )
  ).orderBy(desc3(schema_exports.reviews.createdAt));
  const reviewsList = revRows.map((r) => ({
    id: r.review.id,
    authorUserId: r.review.authorUserId,
    authorName: r.authorName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
    authorAvatarUrl: r.authorAvatar ?? null,
    organizationId: o.id,
    organizationName: o.name,
    eventId: r.review.eventId,
    eventTitle: r.eventTitle ?? void 0,
    rating: r.review.rating,
    comment: r.review.comment,
    moderationStatus: r.review.moderationStatus,
    isDemo: r.review.isDemo,
    createdAt: r.review.createdAt.toISOString()
  }));
  const avg = reviewsList.length > 0 ? Number(
    (reviewsList.reduce((acc, r) => acc + r.rating, 0) / reviewsList.length).toFixed(1)
  ) : null;
  return {
    organization: {
      id: o.id,
      name: o.name,
      slug: o.slug,
      description: o.description,
      mission: o.mission,
      focusAreas: o.focusAreas,
      organizationType: o.organizationType,
      logoUrl: o.logoUrl,
      city: o.city,
      address: o.address,
      website: o.website,
      socialLinks: o.socialLinks || {},
      contactsPrivacy: o.contactsPrivacy,
      verificationStatus: o.verificationStatus,
      isDemo: o.isDemo,
      eventsCount: eventsList.length,
      averageRating: avg,
      reviewsCount: reviewsList.length,
      createdAt: o.createdAt.toISOString()
    },
    events: eventsList,
    reviews: reviewsList
  };
}
async function updateOrganizationProfile(ownerUserId, input) {
  const db = await getDb();
  const orgRows = await db.select().from(schema_exports.organizations).where(eq6(schema_exports.organizations.ownerUserId, ownerUserId)).limit(1);
  if (orgRows.length === 0) {
    throw new HttpError(404, "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  }
  const updateFields = { updatedAt: /* @__PURE__ */ new Date() };
  const allowedKeys = [
    "name",
    "description",
    "mission",
    "focusAreas",
    "organizationType",
    "logoUrl",
    "city",
    "address",
    "website",
    "socialLinks",
    "contactsPrivacy",
    "contactEmail",
    "contactPhone"
  ];
  for (const key of allowedKeys) {
    if (input[key] !== void 0) {
      updateFields[key] = input[key] === "" ? null : input[key];
    }
  }
  const [updated] = await db.update(schema_exports.organizations).set(updateFields).where(eq6(schema_exports.organizations.id, orgRows[0].id)).returning();
  const evCount = await db.select({ count: sql5`count(*)::int` }).from(schema_exports.events).where(eq6(schema_exports.events.organizationId, updated.id));
  return {
    id: updated.id,
    ownerUserId: updated.ownerUserId,
    name: updated.name,
    slug: updated.slug,
    description: updated.description,
    mission: updated.mission,
    focusAreas: updated.focusAreas,
    organizationType: updated.organizationType,
    logoUrl: updated.logoUrl,
    city: updated.city,
    address: updated.address,
    website: updated.website,
    socialLinks: updated.socialLinks || {},
    contactsPrivacy: updated.contactsPrivacy,
    contactEmail: updated.contactEmail,
    contactPhone: updated.contactPhone,
    verificationStatus: updated.verificationStatus,
    verificationNote: updated.verificationNote,
    isDemo: updated.isDemo,
    eventsCount: evCount[0]?.count ?? 0,
    averageRating: null,
    reviewsCount: 0,
    createdAt: updated.createdAt.toISOString()
  };
}

// server/services/applications.service.ts
import { and as and6, desc as desc4, eq as eq7, inArray as inArray3, sql as sql6 } from "drizzle-orm";
init_constants();
async function applyToEvent(volunteerUserId, eventId, input) {
  const db = await getDb();
  const eventRows = await db.select({
    event: schema_exports.events,
    orgOwnerId: schema_exports.organizations.ownerUserId,
    orgName: schema_exports.organizations.name
  }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq7(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq7(schema_exports.events.id, eventId)).limit(1);
  if (eventRows.length === 0) {
    throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "EVENT_NOT_FOUND");
  }
  const { event, orgOwnerId } = eventRows[0];
  if (event.status !== "published") {
    throw new HttpError(400, "\u041D\u0430\u0431\u043E\u0440 \u043D\u0430 \u044D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0437\u0430\u043A\u0440\u044B\u0442", "EVENT_NOT_OPEN");
  }
  if (event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, "\u042D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0443\u0436\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u043B\u043E\u0441\u044C \u2014 \u043D\u0430\u0431\u043E\u0440 \u0437\u0430\u043A\u0440\u044B\u0442", "EVENT_ENDED");
  }
  const vpRows = await db.select().from(schema_exports.volunteerProfiles).where(eq7(schema_exports.volunteerProfiles.userId, volunteerUserId)).limit(1);
  const vp = vpRows[0];
  if (vp?.isMinor && !input.parentalConsentAccepted && !vp?.parentalConsentConfirmed) {
    throw new HttpError(
      400,
      "\u0414\u043B\u044F \u0443\u0447\u0430\u0441\u0442\u0438\u044F \u043D\u0435\u0441\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E\u043B\u0435\u0442\u043D\u0435\u0433\u043E \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u0435\u0439 \u0438\u043B\u0438 \u0437\u0430\u043A\u043E\u043D\u043D\u044B\u0445 \u043F\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u0438\u0442\u0435\u043B\u0435\u0439",
      "PARENTAL_CONSENT_REQUIRED"
    );
  }
  const safeContactPhone = vp?.isMinor ? null : input.contactPhone;
  const resultId = await db.transaction(async (tx) => {
    const acceptedCountRows = await tx.select({ count: sql6`count(*)::int` }).from(schema_exports.applications).where(
      and6(
        eq7(schema_exports.applications.eventId, eventId),
        inArray3(schema_exports.applications.status, ["accepted", "completed"])
      )
    );
    const acceptedCount = acceptedCountRows[0]?.count ?? 0;
    if (acceptedCount >= event.capacity) {
      throw new HttpError(
        400,
        "\u0412\u0441\u0435 \u043C\u0435\u0441\u0442\u0430 \u043D\u0430 \u044D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u0442\u044B. \u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u0432\u0441\u0442\u0430\u0442\u044C \u0432 \u043B\u0438\u0441\u0442 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F.",
        "EVENT_FULL"
      );
    }
    const existing = await tx.select().from(schema_exports.applications).where(
      and6(
        eq7(schema_exports.applications.eventId, eventId),
        eq7(schema_exports.applications.volunteerUserId, volunteerUserId)
      )
    ).limit(1);
    if (existing.length > 0) {
      const app = existing[0];
      if (app.status !== "cancelled" && app.status !== "withdrawn") {
        throw new HttpError(409, "\u0412\u044B \u0443\u0436\u0435 \u043F\u043E\u0434\u0430\u043B\u0438 \u0437\u0430\u044F\u0432\u043A\u0443 \u043D\u0430 \u044D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435", "DUPLICATE_APPLICATION");
      }
      const [reopened] = await tx.update(schema_exports.applications).set({
        status: "pending",
        message: input.message,
        contactPhone: safeContactPhone,
        parentalConsentAccepted: input.parentalConsentAccepted || Boolean(vp?.parentalConsentConfirmed),
        attendanceStatus: "unmarked",
        attendanceConfirmed: false,
        attendanceConfirmedAt: null,
        reviewedBy: null,
        reviewedAt: null,
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq7(schema_exports.applications.id, app.id)).returning({ id: schema_exports.applications.id });
      await tx.insert(schema_exports.applicationStatusHistory).values({
        applicationId: reopened.id,
        changedBy: volunteerUserId,
        fieldChanged: "status",
        fromValue: app.status,
        toValue: "pending",
        note: "\u041F\u043E\u0432\u0442\u043E\u0440\u043D\u0430\u044F \u043F\u043E\u0434\u0430\u0447\u0430 \u0437\u0430\u044F\u0432\u043A\u0438 \u043F\u043E\u0441\u043B\u0435 \u043E\u0442\u043C\u0435\u043D\u044B"
      });
      return reopened.id;
    }
    const [created] = await tx.insert(schema_exports.applications).values({
      eventId,
      volunteerUserId,
      status: "pending",
      message: input.message,
      contactPhone: safeContactPhone,
      parentalConsentAccepted: input.parentalConsentAccepted || Boolean(vp?.parentalConsentConfirmed),
      isDemo: false
    }).returning({ id: schema_exports.applications.id });
    await tx.insert(schema_exports.applicationStatusHistory).values({
      applicationId: created.id,
      changedBy: volunteerUserId,
      fieldChanged: "status",
      fromValue: null,
      toValue: "pending",
      note: "\u0417\u0430\u044F\u0432\u043A\u0430 \u043F\u043E\u0434\u0430\u043D\u0430 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u043C"
    });
    return created.id;
  });
  await createNotification({
    userId: orgOwnerId,
    type: "new_application",
    title: "\u041D\u043E\u0432\u0430\u044F \u0437\u0430\u044F\u0432\u043A\u0430 \u043E\u0442 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0430",
    body: `${vp?.displayName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440"} \u043F\u043E\u0434\u0430\u043B(\u0430) \u0437\u0430\u044F\u0432\u043A\u0443 \u043D\u0430 \u0443\u0447\u0430\u0441\u0442\u0438\u0435 \u0432 \xAB${event.title}\xBB. \u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0440\u0430\u0441\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u0438\u0435.`,
    link: "/dashboard/organization"
  });
  return { id: resultId, status: "pending" };
}
async function cancelVolunteerApplication(volunteerUserId, applicationId) {
  const db = await getDb();
  const rows = await db.select({
    app: schema_exports.applications,
    event: schema_exports.events,
    orgOwnerId: schema_exports.organizations.ownerUserId
  }).from(schema_exports.applications).innerJoin(schema_exports.events, eq7(schema_exports.applications.eventId, schema_exports.events.id)).innerJoin(schema_exports.organizations, eq7(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq7(schema_exports.applications.id, applicationId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  }
  const { app, event, orgOwnerId } = rows[0];
  if (app.volunteerUserId !== volunteerUserId) {
    throw new HttpError(403, "\u041D\u0435\u043B\u044C\u0437\u044F \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0447\u0443\u0436\u0443\u044E \u0437\u0430\u044F\u0432\u043A\u0443", "FORBIDDEN");
  }
  if (app.status !== "pending" && app.status !== "accepted") {
    throw new HttpError(400, "\u042D\u0442\u0443 \u0437\u0430\u044F\u0432\u043A\u0443 \u0443\u0436\u0435 \u043D\u0435\u043B\u044C\u0437\u044F \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C", "INVALID_TRANSITION");
  }
  if (event.startAt.getTime() <= Date.now() && app.status === "accepted") {
    throw new HttpError(
      400,
      "\u041D\u0435\u043B\u044C\u0437\u044F \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u0440\u0438\u043D\u044F\u0442\u0443\u044E \u0437\u0430\u044F\u0432\u043A\u0443 \u043F\u043E\u0441\u043B\u0435 \u043D\u0430\u0447\u0430\u043B\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F",
      "EVENT_STARTED"
    );
  }
  const wasAccepted = app.status === "accepted";
  await db.transaction(async (tx) => {
    await tx.update(schema_exports.applications).set({ status: "withdrawn", updatedAt: /* @__PURE__ */ new Date() }).where(eq7(schema_exports.applications.id, applicationId));
    await tx.insert(schema_exports.applicationStatusHistory).values({
      applicationId,
      changedBy: volunteerUserId,
      fieldChanged: "status",
      fromValue: app.status,
      toValue: "withdrawn",
      note: "\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043E\u0437\u0432\u0430\u043D\u0430 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u043C"
    });
  });
  const waitingRows = await db.select({ count: sql6`count(*)::int` }).from(schema_exports.waitlistEntries).where(
    and6(
      eq7(schema_exports.waitlistEntries.eventId, event.id),
      eq7(schema_exports.waitlistEntries.status, "waiting")
    )
  );
  const waitingCount = waitingRows[0]?.count ?? 0;
  await createNotification({
    userId: orgOwnerId,
    type: wasAccepted && waitingCount > 0 ? "spot_opened" : "application_cancelled",
    title: wasAccepted && waitingCount > 0 ? "\u041E\u0441\u0432\u043E\u0431\u043E\u0434\u0438\u043B\u043E\u0441\u044C \u043C\u0435\u0441\u0442\u043E \u2014 \u0435\u0441\u0442\u044C \u043B\u0438\u0441\u0442 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F" : "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u043E\u0442\u043E\u0437\u0432\u0430\u043B \u0437\u0430\u044F\u0432\u043A\u0443",
    body: wasAccepted && waitingCount > 0 ? `\u041D\u0430 \xAB${event.title}\xBB \u043E\u0441\u0432\u043E\u0431\u043E\u0434\u0438\u043B\u043E\u0441\u044C \u043C\u0435\u0441\u0442\u043E. \u0412 \u043B\u0438\u0441\u0442\u0435 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F ${waitingCount} \u0447\u0435\u043B. \u2014 \u0432\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0433\u043E \u043A\u0430\u043D\u0434\u0438\u0434\u0430\u0442\u0430.` : `\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u043E\u0442\u043C\u0435\u043D\u0438\u043B \u0437\u0430\u044F\u0432\u043A\u0443 \u043D\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \xAB${event.title}\xBB.`,
    link: "/dashboard/organization"
  });
}
async function updateParticipantChecklist(volunteerUserId, applicationId, checklistState) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.applications).where(eq7(schema_exports.applications.id, applicationId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  if (rows[0].volunteerUserId !== volunteerUserId) {
    throw new HttpError(403, "\u041D\u0435\u0442 \u043F\u0440\u0430\u0432 \u043D\u0430 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u044D\u0442\u043E\u0433\u043E \u0447\u0435\u043A-\u043B\u0438\u0441\u0442\u0430", "FORBIDDEN");
  }
  const merged = {
    ...rows[0].checklistState || {},
    ...checklistState
  };
  await db.update(schema_exports.applications).set({ checklistState: merged, updatedAt: /* @__PURE__ */ new Date() }).where(eq7(schema_exports.applications.id, applicationId));
  return merged;
}
async function reviewApplicationByOrg(orgOwnerUserId, applicationId, decision, note = "") {
  const db = await getDb();
  const rows = await db.select({
    app: schema_exports.applications,
    event: schema_exports.events,
    org: schema_exports.organizations
  }).from(schema_exports.applications).innerJoin(schema_exports.events, eq7(schema_exports.applications.eventId, schema_exports.events.id)).innerJoin(schema_exports.organizations, eq7(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq7(schema_exports.applications.id, applicationId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  }
  const { app, event, org } = rows[0];
  if (org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(
      403,
      "\u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u0440\u0430\u0441\u0441\u043C\u0430\u0442\u0440\u0438\u0432\u0430\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0438 \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430 \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F",
      "FORBIDDEN"
    );
  }
  if (app.status !== "pending") {
    throw new HttpError(400, "\u0417\u0430\u044F\u0432\u043A\u0430 \u0443\u0436\u0435 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u0430\u043D\u0430 \u0438\u043B\u0438 \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u0430", "INVALID_TRANSITION");
  }
  if (decision === "accepted" && event.status !== "published") {
    throw new HttpError(400, "\u041D\u0435\u043B\u044C\u0437\u044F \u043E\u0434\u043E\u0431\u0440\u0438\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443: \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u0430\u043A\u0442\u0438\u0432\u043D\u043E \u0438\u043B\u0438 \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u043E", "EVENT_NOT_OPEN");
  }
  await db.transaction(async (tx) => {
    if (decision === "accepted") {
      const acceptedRows = await tx.select({ count: sql6`count(*)::int` }).from(schema_exports.applications).where(
        and6(
          eq7(schema_exports.applications.eventId, event.id),
          inArray3(schema_exports.applications.status, ["accepted", "completed"])
        )
      );
      if ((acceptedRows[0]?.count ?? 0) >= event.capacity) {
        throw new HttpError(400, "\u0414\u043E\u0441\u0442\u0438\u0433\u043D\u0443\u0442 \u043B\u0438\u043C\u0438\u0442 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0434\u043B\u044F \u044D\u0442\u043E\u0433\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F", "EVENT_FULL");
      }
    }
    await tx.update(schema_exports.applications).set({
      status: decision,
      reviewedBy: orgOwnerUserId,
      reviewedAt: /* @__PURE__ */ new Date(),
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq7(schema_exports.applications.id, applicationId));
    await tx.insert(schema_exports.applicationStatusHistory).values({
      applicationId,
      changedBy: orgOwnerUserId,
      fieldChanged: "status",
      fromValue: app.status,
      toValue: decision,
      note
    });
  });
  await createNotification({
    userId: app.volunteerUserId,
    type: decision === "accepted" ? "application_accepted" : "application_rejected",
    title: decision === "accepted" ? "\u0412\u0430\u0448\u0430 \u0437\u0430\u044F\u0432\u043A\u0430 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0430!" : "\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0430",
    body: decision === "accepted" ? `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043E\u0434\u043E\u0431\u0440\u0438\u043B\u0430 \u0432\u0430\u0448\u0443 \u0437\u0430\u044F\u0432\u043A\u0443 \u043D\u0430 \xAB${event.title}\xBB. \u0412\u0430\u043C \u043E\u0442\u043A\u0440\u044B\u0442\u044B \u0442\u043E\u0447\u043A\u0430 \u0441\u0431\u043E\u0440\u0430 \u0438 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u043E\u0440\u0430.` : `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043D\u0435 \u0441\u043C\u043E\u0433\u043B\u0430 \u043F\u0440\u0438\u043D\u044F\u0442\u044C \u0432\u0430\u0448\u0443 \u0437\u0430\u044F\u0432\u043A\u0443 \u043D\u0430 \xAB${event.title}\xBB.`,
    link: `/events/${event.slug}`
  });
}
async function markAttendanceByOrg(orgOwnerUserId, applicationId, attendanceStatus, note = "") {
  const db = await getDb();
  const rows = await db.select({
    app: schema_exports.applications,
    event: schema_exports.events,
    org: schema_exports.organizations
  }).from(schema_exports.applications).innerJoin(schema_exports.events, eq7(schema_exports.applications.eventId, schema_exports.events.id)).innerJoin(schema_exports.organizations, eq7(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq7(schema_exports.applications.id, applicationId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  }
  const { app, event, org } = rows[0];
  if (org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(403, "\u041D\u0435\u0442 \u043F\u0440\u0430\u0432 \u043D\u0430 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C\u0438 \u0447\u0443\u0436\u043E\u0433\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F", "FORBIDDEN");
  }
  if (app.status !== "accepted" && app.status !== "completed") {
    throw new HttpError(
      400,
      "\u041E\u0442\u043C\u0435\u0442\u0438\u0442\u044C \u044F\u0432\u043A\u0443 \u043C\u043E\u0436\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u043D\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430",
      "INVALID_TRANSITION"
    );
  }
  if (attendanceStatus === "absent") {
    const confirmedHr = await db.select({ id: schema_exports.volunteerHours.id }).from(schema_exports.volunteerHours).where(
      and6(
        eq7(schema_exports.volunteerHours.applicationId, applicationId),
        eq7(schema_exports.volunteerHours.status, "confirmed")
      )
    ).limit(1);
    if (confirmedHr.length > 0) {
      throw new HttpError(
        409,
        "\u041D\u0435\u043B\u044C\u0437\u044F \u043E\u0442\u043C\u0435\u0442\u0438\u0442\u044C \xAB\u041D\u0435 \u043F\u0440\u0438\u0448\u0451\u043B\xBB: \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0443 \u0443\u0436\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u044B \u0447\u0430\u0441\u044B \u0437\u0430 \u044D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435",
        "HOURS_ALREADY_CONFIRMED"
      );
    }
  }
  const now = /* @__PURE__ */ new Date();
  const isPresent = attendanceStatus === "present";
  await db.transaction(async (tx) => {
    await tx.update(schema_exports.applications).set({
      attendanceStatus,
      attendanceConfirmed: isPresent,
      attendanceConfirmedAt: isPresent ? now : null,
      attendanceMarkedBy: orgOwnerUserId,
      attendanceMarkedAt: now,
      status: isPresent ? "completed" : "accepted",
      updatedAt: now
    }).where(eq7(schema_exports.applications.id, applicationId));
    await tx.insert(schema_exports.applicationStatusHistory).values({
      applicationId,
      changedBy: orgOwnerUserId,
      fieldChanged: "attendance",
      fromValue: app.attendanceStatus,
      toValue: attendanceStatus,
      note
    });
  });
  if (isPresent && app.attendanceStatus !== "present") {
    await createNotification({
      userId: app.volunteerUserId,
      type: "attendance_confirmed",
      title: "\u0412\u0430\u0448\u0435 \u0443\u0447\u0430\u0441\u0442\u0438\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E",
      body: `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043E\u0442\u043C\u0435\u0442\u0438\u043B\u0430 \u0432\u0430\u0448\u0443 \u044F\u0432\u043A\u0443 \u043D\u0430 \xAB${event.title}\xBB. \u041E\u0436\u0438\u0434\u0430\u0439\u0442\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u043A\u0438\u0445 \u0447\u0430\u0441\u043E\u0432.`,
      link: "/dashboard/volunteer"
    });
  }
  return {
    attendanceStatus,
    suggestedHours: isPresent ? Number(event.durationHours) : 0
  };
}
function sanitizeCsvCell(value) {
  const raw = value == null ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}
async function exportEventParticipantsCsv(orgOwnerUserId, eventId) {
  const db = await getDb();
  const evRows = await db.select({
    event: schema_exports.events,
    org: schema_exports.organizations
  }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq7(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq7(schema_exports.events.id, eventId)).limit(1);
  if (evRows.length === 0) throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E");
  if (evRows[0].org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(403, "\u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0442\u043E\u043B\u044C\u043A\u043E \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0445 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0439", "FORBIDDEN");
  }
  const { event } = evRows[0];
  const appRows = await db.select({
    app: schema_exports.applications,
    vpName: schema_exports.volunteerProfiles.displayName,
    vpCity: schema_exports.volunteerProfiles.city,
    vpIsMinor: schema_exports.volunteerProfiles.isMinor,
    hours: schema_exports.volunteerHours.hours,
    hoursStatus: schema_exports.volunteerHours.status
  }).from(schema_exports.applications).leftJoin(
    schema_exports.volunteerProfiles,
    eq7(schema_exports.applications.volunteerUserId, schema_exports.volunteerProfiles.userId)
  ).leftJoin(schema_exports.volunteerHours, eq7(schema_exports.volunteerHours.applicationId, schema_exports.applications.id)).where(eq7(schema_exports.applications.eventId, eventId)).orderBy(desc4(schema_exports.applications.createdAt));
  const headers = [
    "\u0418\u043C\u044F \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430",
    "\u0413\u043E\u0440\u043E\u0434",
    "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435",
    "\u0421\u0442\u0430\u0442\u0443\u0441 \u0437\u0430\u044F\u0432\u043A\u0438",
    "\u0421\u0442\u0430\u0442\u0443\u0441 \u044F\u0432\u043A\u0438",
    "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D\u043D\u044B\u0435 \u0447\u0430\u0441\u044B",
    "\u0414\u0430\u0442\u0430 \u0443\u0447\u0430\u0441\u0442\u0438\u044F",
    "\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u043D\u044B\u0439 \u0442\u0435\u043B\u0435\u0444\u043E\u043D (\u0435\u0441\u043B\u0438 \u0443\u043A\u0430\u0437\u0430\u043D)"
  ];
  const eventDateRu = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Asia/Bishkek",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(event.startAt);
  const lines = [headers.map(sanitizeCsvCell).join(",")];
  for (const r of appRows) {
    const confirmedHours = r.hoursStatus === "confirmed" && r.hours ? Number(r.hours) : 0;
    const allowedPhone = !r.vpIsMinor && (r.app.status === "accepted" || r.app.status === "completed") ? r.app.contactPhone || "" : "";
    lines.push(
      [
        r.vpName || "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
        r.vpCity || "",
        event.title,
        APPLICATION_STATUS_LABELS[r.app.status] || r.app.status,
        ATTENDANCE_STATUS_LABELS[r.app.attendanceStatus] || r.app.attendanceStatus,
        confirmedHours > 0 ? String(confirmedHours) : "0",
        eventDateRu,
        allowedPhone
      ].map(sanitizeCsvCell).join(",")
    );
  }
  const csv = `\uFEFF${lines.join("\r\n")}`;
  const safeSlug = event.slug.replace(/[^a-z0-9-_]/gi, "_").slice(0, 50);
  return { filename: `volnago-${safeSlug}-participants.csv`, csv };
}
async function hydrateApplications(rows, viewerIsOrg = false) {
  if (rows.length === 0) return [];
  const db = await getDb();
  const appIds = rows.map((r) => r.app.id);
  const hoursRows = await db.select().from(schema_exports.volunteerHours).where(inArray3(schema_exports.volunteerHours.applicationId, appIds));
  const hoursMap = new Map(hoursRows.map((h) => [h.applicationId, h]));
  return rows.map((r) => {
    const h = hoursMap.get(r.app.id);
    const isAcceptedOrDone = r.app.status === "accepted" || r.app.status === "completed";
    return {
      id: r.app.id,
      eventId: r.event.id,
      eventTitle: r.event.title,
      eventSlug: r.event.slug,
      eventStartAt: r.event.startAt.toISOString(),
      eventEndAt: r.event.endAt.toISOString(),
      eventCity: r.event.city,
      eventLocation: r.event.location,
      eventMeetingPoint: r.event.meetingPoint,
      eventWhatToBring: r.event.whatToBring,
      eventRequirements: r.event.requirements,
      eventDurationHours: Number(r.event.durationHours),
      eventStatus: r.event.status,
      organizationName: r.orgName,
      organizationSlug: r.orgSlug,
      volunteerUserId: r.app.volunteerUserId,
      volunteerName: r.vpName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
      volunteerCity: r.vpCity ?? "\u0411\u0438\u0448\u043A\u0435\u043A",
      volunteerAvatarUrl: r.vpAvatar ?? null,
      volunteerIsMinor: Boolean(r.vpIsMinor),
      // Only show adult volunteer's submitted phone to the owning org or the volunteer themselves
      contactPhone: r.vpIsMinor ? null : viewerIsOrg ? isAcceptedOrDone || r.app.status === "pending" ? r.app.contactPhone : null : r.app.contactPhone,
      coordinatorSummary: isAcceptedOrDone ? {
        name: r.event.coordinatorName || null,
        phone: r.event.coordinatorPhone || r.orgPhone || null,
        email: r.event.coordinatorEmail || r.orgEmail || null,
        telegram: r.event.coordinatorTelegram || null,
        note: r.event.contactInfo || null
      } : null,
      status: r.app.status,
      message: r.app.message,
      parentalConsentAccepted: r.app.parentalConsentAccepted,
      attendanceConfirmed: r.app.attendanceConfirmed,
      attendanceStatus: r.app.attendanceStatus,
      attendanceConfirmedAt: r.app.attendanceConfirmedAt?.toISOString() ?? null,
      checklistState: r.app.checklistState || {},
      hoursRecord: h ? {
        id: h.id,
        volunteerUserId: h.volunteerUserId,
        eventId: h.eventId,
        eventTitle: r.event.title,
        eventSlug: r.event.slug,
        eventStartAt: r.event.startAt.toISOString(),
        applicationId: h.applicationId,
        organizationId: h.organizationId,
        organizationName: r.orgName,
        hours: Number(h.hours),
        status: h.status,
        note: h.note,
        certificateCode: h.certificateCode ?? null,
        issuedAt: h.issuedAt?.toISOString() ?? null,
        participatedAt: h.participatedAt?.toISOString() ?? null,
        confirmedAt: h.confirmedAt?.toISOString() ?? null,
        isDemo: h.isDemo,
        createdAt: h.createdAt.toISOString()
      } : null,
      isDemo: r.app.isDemo,
      createdAt: r.app.createdAt.toISOString(),
      updatedAt: r.app.updatedAt.toISOString()
    };
  });
}
async function listVolunteerApplications(volunteerUserId) {
  const db = await getDb();
  const rows = await db.select({
    app: schema_exports.applications,
    event: schema_exports.events,
    orgName: schema_exports.organizations.name,
    orgSlug: schema_exports.organizations.slug,
    orgPhone: schema_exports.organizations.contactPhone,
    orgEmail: schema_exports.organizations.contactEmail,
    vpName: schema_exports.volunteerProfiles.displayName,
    vpCity: schema_exports.volunteerProfiles.city,
    vpAvatar: schema_exports.volunteerProfiles.avatarUrl,
    vpIsMinor: schema_exports.volunteerProfiles.isMinor
  }).from(schema_exports.applications).innerJoin(schema_exports.events, eq7(schema_exports.applications.eventId, schema_exports.events.id)).innerJoin(schema_exports.organizations, eq7(schema_exports.events.organizationId, schema_exports.organizations.id)).leftJoin(
    schema_exports.volunteerProfiles,
    eq7(schema_exports.applications.volunteerUserId, schema_exports.volunteerProfiles.userId)
  ).where(eq7(schema_exports.applications.volunteerUserId, volunteerUserId)).orderBy(desc4(schema_exports.applications.createdAt));
  return hydrateApplications(rows, false);
}
async function listOrganizationApplications(orgOwnerUserId, eventId, status) {
  const db = await getDb();
  const orgRows = await db.select().from(schema_exports.organizations).where(eq7(schema_exports.organizations.ownerUserId, orgOwnerUserId)).limit(1);
  if (orgRows.length === 0) return [];
  const org = orgRows[0];
  const conditions = [eq7(schema_exports.events.organizationId, org.id)];
  if (eventId && eventId !== "all") {
    conditions.push(eq7(schema_exports.applications.eventId, eventId));
  }
  if (status && status !== "all") {
    conditions.push(eq7(schema_exports.applications.status, status));
  }
  const rows = await db.select({
    app: schema_exports.applications,
    event: schema_exports.events,
    orgName: schema_exports.organizations.name,
    orgSlug: schema_exports.organizations.slug,
    orgPhone: schema_exports.organizations.contactPhone,
    orgEmail: schema_exports.organizations.contactEmail,
    vpName: schema_exports.volunteerProfiles.displayName,
    vpCity: schema_exports.volunteerProfiles.city,
    vpAvatar: schema_exports.volunteerProfiles.avatarUrl,
    vpIsMinor: schema_exports.volunteerProfiles.isMinor
  }).from(schema_exports.applications).innerJoin(schema_exports.events, eq7(schema_exports.applications.eventId, schema_exports.events.id)).innerJoin(schema_exports.organizations, eq7(schema_exports.events.organizationId, schema_exports.organizations.id)).leftJoin(
    schema_exports.volunteerProfiles,
    eq7(schema_exports.applications.volunteerUserId, schema_exports.volunteerProfiles.userId)
  ).where(and6(...conditions)).orderBy(desc4(schema_exports.applications.createdAt));
  return hydrateApplications(rows, true);
}

// server/services/waitlist.service.ts
import { and as and7, asc as asc2, desc as desc5, eq as eq8, inArray as inArray4, sql as sql7 } from "drizzle-orm";
async function joinEventWaitlist(volunteerUserId, eventId, input) {
  const db = await getDb();
  const evRows = await db.select({
    event: schema_exports.events,
    orgOwnerId: schema_exports.organizations.ownerUserId
  }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq8(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq8(schema_exports.events.id, eventId)).limit(1);
  if (evRows.length === 0) {
    throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "EVENT_NOT_FOUND");
  }
  const { event, orgOwnerId } = evRows[0];
  if (event.status !== "published") {
    throw new HttpError(400, "\u0417\u0430\u043F\u0438\u0441\u044C \u0432 \u043B\u0438\u0441\u0442 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u0445 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0439");
  }
  if (event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0443\u0436\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u043B\u043E\u0441\u044C", "EVENT_ENDED");
  }
  const vp = await db.select().from(schema_exports.volunteerProfiles).where(eq8(schema_exports.volunteerProfiles.userId, volunteerUserId)).limit(1);
  const safeContactPhone = vp[0]?.isMinor ? null : input.contactPhone;
  const existingApp = await db.select().from(schema_exports.applications).where(
    and7(
      eq8(schema_exports.applications.eventId, eventId),
      eq8(schema_exports.applications.volunteerUserId, volunteerUserId)
    )
  ).limit(1);
  if (existingApp[0] && existingApp[0].status !== "cancelled" && existingApp[0].status !== "withdrawn" && existingApp[0].status !== "rejected") {
    throw new HttpError(409, "\u0412\u044B \u0443\u0436\u0435 \u043F\u043E\u0434\u0430\u043B\u0438 \u0437\u0430\u044F\u0432\u043A\u0443 \u043D\u0430 \u044D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435", "ALREADY_APPLIED");
  }
  const acceptedRows = await db.select({ count: sql7`count(*)::int` }).from(schema_exports.applications).where(
    and7(
      eq8(schema_exports.applications.eventId, eventId),
      inArray4(schema_exports.applications.status, ["accepted", "completed"])
    )
  );
  const acceptedCount = acceptedRows[0]?.count ?? 0;
  if (acceptedCount < event.capacity) {
    throw new HttpError(
      400,
      "\u041D\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0435\u0449\u0451 \u0435\u0441\u0442\u044C \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0435 \u043C\u0435\u0441\u0442\u0430 \u2014 \u043F\u043E\u0434\u0430\u0439\u0442\u0435 \u043E\u0431\u044B\u0447\u043D\u0443\u044E \u0437\u0430\u044F\u0432\u043A\u0443",
      "SPOTS_AVAILABLE"
    );
  }
  const existingWait = await db.select().from(schema_exports.waitlistEntries).where(
    and7(
      eq8(schema_exports.waitlistEntries.eventId, eventId),
      eq8(schema_exports.waitlistEntries.volunteerUserId, volunteerUserId)
    )
  ).limit(1);
  const maxPosRows = await db.select({ maxPos: sql7`coalesce(max(${schema_exports.waitlistEntries.position}), 0)::int` }).from(schema_exports.waitlistEntries).where(eq8(schema_exports.waitlistEntries.eventId, eventId));
  const nextPosition = (maxPosRows[0]?.maxPos ?? 0) + 1;
  let entry;
  if (existingWait.length > 0) {
    const w = existingWait[0];
    if (w.status === "waiting" || w.status === "invited") {
      throw new HttpError(409, "\u0412\u044B \u0443\u0436\u0435 \u043D\u0430\u0445\u043E\u0434\u0438\u0442\u0435\u0441\u044C \u0432 \u043B\u0438\u0441\u0442\u0435 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F \u044D\u0442\u043E\u0433\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F", "DUPLICATE_WAITLIST");
    }
    const [updated] = await db.update(schema_exports.waitlistEntries).set({
      status: "waiting",
      position: nextPosition,
      message: input.message,
      contactPhone: safeContactPhone,
      invitedAt: null,
      expiresAt: null,
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq8(schema_exports.waitlistEntries.id, w.id)).returning();
    entry = updated;
  } else {
    const [created] = await db.insert(schema_exports.waitlistEntries).values({
      eventId,
      volunteerUserId,
      position: nextPosition,
      status: "waiting",
      message: input.message,
      contactPhone: safeContactPhone
    }).returning();
    entry = created;
  }
  await createNotification({
    userId: orgOwnerId,
    type: "waitlist_joined",
    title: "\u041D\u043E\u0432\u0430\u044F \u0437\u0430\u043F\u0438\u0441\u044C \u0432 \u043B\u0438\u0441\u0442 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F",
    body: `${vp[0]?.displayName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440"} \u0432\u0441\u0442\u0430\u043B(\u0430) \u0432 \u043B\u0438\u0441\u0442 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F \u043D\u0430 \xAB${event.title}\xBB (\u043F\u043E\u0437\u0438\u0446\u0438\u044F #${entry.position}).`,
    link: "/dashboard/organization"
  });
  return {
    id: entry.id,
    eventId: event.id,
    eventTitle: event.title,
    eventSlug: event.slug,
    volunteerUserId,
    volunteerName: vp[0]?.displayName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
    volunteerCity: vp[0]?.city ?? "\u0411\u0438\u0448\u043A\u0435\u043A",
    position: entry.position,
    status: entry.status,
    message: entry.message,
    invitedAt: entry.invitedAt?.toISOString() ?? null,
    expiresAt: entry.expiresAt?.toISOString() ?? null,
    createdAt: entry.createdAt.toISOString()
  };
}
async function cancelWaitlistEntry(volunteerUserId, waitlistId) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.waitlistEntries).where(eq8(schema_exports.waitlistEntries.id, waitlistId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u0417\u0430\u043F\u0438\u0441\u044C \u0432 \u043B\u0438\u0441\u0442\u0435 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  if (rows[0].volunteerUserId !== volunteerUserId) {
    throw new HttpError(403, "\u041D\u0435\u0442 \u043F\u0440\u0430\u0432 \u043D\u0430 \u043E\u0442\u043C\u0435\u043D\u0443 \u0447\u0443\u0436\u043E\u0439 \u0437\u0430\u043F\u0438\u0441\u0438", "FORBIDDEN");
  }
  await db.update(schema_exports.waitlistEntries).set({ status: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq8(schema_exports.waitlistEntries.id, waitlistId));
}
async function inviteFromWaitlistByOrg(orgOwnerUserId, waitlistId) {
  const db = await getDb();
  const rows = await db.select({
    entry: schema_exports.waitlistEntries,
    event: schema_exports.events,
    org: schema_exports.organizations
  }).from(schema_exports.waitlistEntries).innerJoin(schema_exports.events, eq8(schema_exports.waitlistEntries.eventId, schema_exports.events.id)).innerJoin(schema_exports.organizations, eq8(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq8(schema_exports.waitlistEntries.id, waitlistId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u0417\u0430\u043F\u0438\u0441\u044C \u0432 \u043B\u0438\u0441\u0442\u0435 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  const { entry, event, org } = rows[0];
  if (org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(403, "\u041C\u043E\u0436\u043D\u043E \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0430\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430 \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F", "FORBIDDEN");
  }
  if (entry.status !== "waiting") {
    throw new HttpError(400, "\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u0443\u0436\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0451\u043D \u0438\u043B\u0438 \u0432\u044B\u0448\u0435\u043B \u0438\u0437 \u043E\u0447\u0435\u0440\u0435\u0434\u0438", "INVALID_STATE");
  }
  if (event.status !== "published" || event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, "\u041D\u0435\u043B\u044C\u0437\u044F \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0430\u0442\u044C \u043D\u0430 \u043D\u0435\u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0435 \u0438\u043B\u0438 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0432\u0448\u0435\u0435\u0441\u044F \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435", "EVENT_NOT_OPEN");
  }
  const acceptedRows = await db.select({ count: sql7`count(*)::int` }).from(schema_exports.applications).where(
    and7(
      eq8(schema_exports.applications.eventId, event.id),
      inArray4(schema_exports.applications.status, ["accepted", "completed"])
    )
  );
  if ((acceptedRows[0]?.count ?? 0) >= event.capacity) {
    throw new HttpError(400, "\u0421\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0445 \u043C\u0435\u0441\u0442 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442. \u0423\u0432\u0435\u043B\u0438\u0447\u044C\u0442\u0435 \u0432\u043C\u0435\u0441\u0442\u0438\u043C\u043E\u0441\u0442\u044C \u0438\u043B\u0438 \u0434\u043E\u0436\u0434\u0438\u0442\u0435\u0441\u044C \u043E\u0441\u0432\u043E\u0431\u043E\u0436\u0434\u0435\u043D\u0438\u044F \u043C\u0435\u0441\u0442\u0430.", "EVENT_FULL");
  }
  const now = /* @__PURE__ */ new Date();
  const expiresAt = new Date(now.getTime() + 48 * 3600 * 1e3);
  await db.update(schema_exports.waitlistEntries).set({
    status: "invited",
    invitedAt: now,
    expiresAt,
    updatedAt: now
  }).where(eq8(schema_exports.waitlistEntries.id, waitlistId));
  await createNotification({
    userId: entry.volunteerUserId,
    type: "waitlist_invited",
    title: "\u041E\u0441\u0432\u043E\u0431\u043E\u0434\u0438\u043B\u043E\u0441\u044C \u043C\u0435\u0441\u0442\u043E! \u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u0443\u0447\u0430\u0441\u0442\u0438\u0435",
    body: `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0430\u0435\u0442 \u0432\u0430\u0441 \u0438\u0437 \u043B\u0438\u0441\u0442\u0430 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F \u043D\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \xAB${event.title}\xBB. \u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u0443\u0447\u0430\u0441\u0442\u0438\u0435 \u0432 \u0442\u0435\u0447\u0435\u043D\u0438\u0435 48 \u0447\u0430\u0441\u043E\u0432.`,
    link: `/events/${event.slug}`
  });
}
async function respondToWaitlistInvitation(volunteerUserId, waitlistId, accept) {
  const db = await getDb();
  const rows = await db.select({
    entry: schema_exports.waitlistEntries,
    event: schema_exports.events,
    org: schema_exports.organizations
  }).from(schema_exports.waitlistEntries).innerJoin(schema_exports.events, eq8(schema_exports.waitlistEntries.eventId, schema_exports.events.id)).innerJoin(schema_exports.organizations, eq8(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq8(schema_exports.waitlistEntries.id, waitlistId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E");
  const { entry, event, org } = rows[0];
  if (entry.volunteerUserId !== volunteerUserId) {
    throw new HttpError(403, "\u041D\u0435\u0442 \u043F\u0440\u0430\u0432 \u0434\u043B\u044F \u043E\u0442\u0432\u0435\u0442\u0430 \u043D\u0430 \u044D\u0442\u043E \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435", "FORBIDDEN");
  }
  if (entry.status !== "invited") {
    throw new HttpError(400, "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0430\u043A\u0442\u0438\u0432\u043D\u043E", "INVALID_STATE");
  }
  if (entry.expiresAt && entry.expiresAt.getTime() < Date.now()) {
    await db.update(schema_exports.waitlistEntries).set({ status: "declined", updatedAt: /* @__PURE__ */ new Date() }).where(eq8(schema_exports.waitlistEntries.id, waitlistId));
    throw new HttpError(400, "\u0421\u0440\u043E\u043A \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F \u0438\u0441\u0442\u0451\u043A", "INVITE_EXPIRED");
  }
  if (!accept) {
    await db.update(schema_exports.waitlistEntries).set({ status: "declined", updatedAt: /* @__PURE__ */ new Date() }).where(eq8(schema_exports.waitlistEntries.id, waitlistId));
    await createNotification({
      userId: org.ownerUserId,
      type: "waitlist_declined",
      title: "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0438\u0437 \u043B\u0438\u0441\u0442\u0430 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E",
      body: `\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u043E\u0442\u043A\u0430\u0437\u0430\u043B\u0441\u044F \u043E\u0442 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F \u043D\u0430 \xAB${event.title}\xBB. \u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0433\u043E \u043A\u0430\u043D\u0434\u0438\u0434\u0430\u0442\u0430.`,
      link: "/dashboard/organization"
    });
    return { status: "declined" };
  }
  if (event.status !== "published" || event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, "\u041D\u0430\u0431\u043E\u0440 \u043D\u0430 \u044D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442", "EVENT_NOT_OPEN");
  }
  const vpRows = await db.select().from(schema_exports.volunteerProfiles).where(eq8(schema_exports.volunteerProfiles.userId, volunteerUserId)).limit(1);
  const vp = vpRows[0];
  if (vp?.isMinor && !vp.parentalConsentConfirmed) {
    throw new HttpError(
      400,
      "\u0414\u043B\u044F \u0443\u0447\u0430\u0441\u0442\u0438\u044F \u043D\u0435\u0441\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E\u043B\u0435\u0442\u043D\u0435\u0433\u043E \u043D\u0435\u043E\u0431\u0445\u043E\u0434\u0438\u043C\u043E \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0435 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u0435\u0439 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u0440\u043E\u0444\u0438\u043B\u044F \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0430",
      "PARENTAL_CONSENT_REQUIRED"
    );
  }
  const safePhone = vp?.isMinor ? null : entry.contactPhone;
  await db.transaction(async (tx) => {
    const acceptedRows = await tx.select({ count: sql7`count(*)::int` }).from(schema_exports.applications).where(
      and7(
        eq8(schema_exports.applications.eventId, event.id),
        inArray4(schema_exports.applications.status, ["accepted", "completed"])
      )
    );
    if ((acceptedRows[0]?.count ?? 0) >= event.capacity) {
      throw new HttpError(409, "\u041A \u0441\u043E\u0436\u0430\u043B\u0435\u043D\u0438\u044E, \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u043E\u0435 \u043C\u0435\u0441\u0442\u043E \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u0442\u043E", "EVENT_FULL");
    }
    const existingApp = await tx.select().from(schema_exports.applications).where(
      and7(
        eq8(schema_exports.applications.eventId, event.id),
        eq8(schema_exports.applications.volunteerUserId, volunteerUserId)
      )
    ).limit(1);
    let appId;
    if (existingApp[0]) {
      const [upd] = await tx.update(schema_exports.applications).set({
        status: "accepted",
        attendanceStatus: "unmarked",
        attendanceConfirmed: false,
        attendanceConfirmedAt: null,
        message: entry.message || existingApp[0].message,
        contactPhone: safePhone || existingApp[0].contactPhone,
        parentalConsentAccepted: vp?.isMinor ? Boolean(vp.parentalConsentConfirmed) : true,
        reviewedAt: /* @__PURE__ */ new Date(),
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq8(schema_exports.applications.id, existingApp[0].id)).returning({ id: schema_exports.applications.id });
      appId = upd.id;
    } else {
      const [created] = await tx.insert(schema_exports.applications).values({
        eventId: event.id,
        volunteerUserId,
        status: "accepted",
        message: entry.message,
        contactPhone: safePhone,
        parentalConsentAccepted: vp?.isMinor ? Boolean(vp.parentalConsentConfirmed) : true,
        reviewedAt: /* @__PURE__ */ new Date()
      }).returning({ id: schema_exports.applications.id });
      appId = created.id;
    }
    await tx.insert(schema_exports.applicationStatusHistory).values({
      applicationId: appId,
      changedBy: volunteerUserId,
      fieldChanged: "status",
      fromValue: "waitlisted",
      toValue: "accepted",
      note: "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0438\u0437 \u043B\u0438\u0441\u0442\u0430 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F"
    });
    await tx.update(schema_exports.waitlistEntries).set({ status: "accepted", updatedAt: /* @__PURE__ */ new Date() }).where(eq8(schema_exports.waitlistEntries.id, waitlistId));
  });
  await createNotification({
    userId: org.ownerUserId,
    type: "waitlist_accepted",
    title: "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043B \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0438\u0437 \u043E\u0447\u0435\u0440\u0435\u0434\u0438",
    body: `\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u0438\u0437 \u043B\u0438\u0441\u0442\u0430 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043B \u0443\u0447\u0430\u0441\u0442\u0438\u0435 \u0432 \xAB${event.title}\xBB.`,
    link: "/dashboard/organization"
  });
  return { status: "accepted" };
}
async function listOrganizationWaitlist(orgOwnerUserId, eventId) {
  const db = await getDb();
  const orgRows = await db.select({ id: schema_exports.organizations.id }).from(schema_exports.organizations).where(eq8(schema_exports.organizations.ownerUserId, orgOwnerUserId)).limit(1);
  if (orgRows.length === 0) return [];
  const conditions = [eq8(schema_exports.events.organizationId, orgRows[0].id)];
  if (eventId) conditions.push(eq8(schema_exports.waitlistEntries.eventId, eventId));
  const rows = await db.select({
    entry: schema_exports.waitlistEntries,
    eventTitle: schema_exports.events.title,
    eventSlug: schema_exports.events.slug,
    vpName: schema_exports.volunteerProfiles.displayName,
    vpCity: schema_exports.volunteerProfiles.city
  }).from(schema_exports.waitlistEntries).innerJoin(schema_exports.events, eq8(schema_exports.waitlistEntries.eventId, schema_exports.events.id)).leftJoin(
    schema_exports.volunteerProfiles,
    eq8(schema_exports.waitlistEntries.volunteerUserId, schema_exports.volunteerProfiles.userId)
  ).where(and7(...conditions)).orderBy(asc2(schema_exports.waitlistEntries.position), desc5(schema_exports.waitlistEntries.createdAt));
  return rows.map((r) => ({
    id: r.entry.id,
    eventId: r.entry.eventId,
    eventTitle: r.eventTitle,
    eventSlug: r.eventSlug,
    volunteerUserId: r.entry.volunteerUserId,
    volunteerName: r.vpName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
    volunteerCity: r.vpCity ?? "\u0411\u0438\u0448\u043A\u0435\u043A",
    position: r.entry.position,
    status: r.entry.status,
    message: r.entry.message,
    invitedAt: r.entry.invitedAt?.toISOString() ?? null,
    expiresAt: r.entry.expiresAt?.toISOString() ?? null,
    createdAt: r.entry.createdAt.toISOString()
  }));
}
async function listVolunteerWaitlist(volunteerUserId) {
  const db = await getDb();
  const rows = await db.select({
    entry: schema_exports.waitlistEntries,
    eventTitle: schema_exports.events.title,
    eventSlug: schema_exports.events.slug,
    vpName: schema_exports.volunteerProfiles.displayName,
    vpCity: schema_exports.volunteerProfiles.city
  }).from(schema_exports.waitlistEntries).innerJoin(schema_exports.events, eq8(schema_exports.waitlistEntries.eventId, schema_exports.events.id)).leftJoin(
    schema_exports.volunteerProfiles,
    eq8(schema_exports.waitlistEntries.volunteerUserId, schema_exports.volunteerProfiles.userId)
  ).where(eq8(schema_exports.waitlistEntries.volunteerUserId, volunteerUserId)).orderBy(desc5(schema_exports.waitlistEntries.createdAt));
  return rows.map((r) => ({
    id: r.entry.id,
    eventId: r.entry.eventId,
    eventTitle: r.eventTitle,
    eventSlug: r.eventSlug,
    volunteerUserId: r.entry.volunteerUserId,
    volunteerName: r.vpName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
    volunteerCity: r.vpCity ?? "\u0411\u0438\u0448\u043A\u0435\u043A",
    position: r.entry.position,
    status: r.entry.status,
    message: r.entry.message,
    invitedAt: r.entry.invitedAt?.toISOString() ?? null,
    expiresAt: r.entry.expiresAt?.toISOString() ?? null,
    createdAt: r.entry.createdAt.toISOString()
  }));
}

// server/services/invitations.service.ts
import { and as and8, desc as desc6, eq as eq9, inArray as inArray5, sql as sql8 } from "drizzle-orm";
async function getOrgByOwner(ownerUserId) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.organizations).where(eq9(schema_exports.organizations.ownerUserId, ownerUserId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041F\u0440\u043E\u0444\u0438\u043B\u044C \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D", "ORG_NOT_FOUND");
  }
  return rows[0];
}
async function listPublicVolunteersForOrg(ownerUserId, params) {
  const db = await getDb();
  const org = await getOrgByOwner(ownerUserId);
  const rows = await db.select({
    profile: schema_exports.volunteerProfiles,
    userCreatedAt: schema_exports.users.createdAt
  }).from(schema_exports.volunteerProfiles).innerJoin(schema_exports.users, eq9(schema_exports.volunteerProfiles.userId, schema_exports.users.id)).where(
    and8(
      eq9(schema_exports.users.role, "volunteer"),
      eq9(schema_exports.users.isBlocked, false),
      eq9(schema_exports.volunteerProfiles.isPublic, true),
      sql8`(${schema_exports.volunteerProfiles.isMinor} = false OR ${schema_exports.volunteerProfiles.parentalConsentConfirmed} = true)`
    )
  ).orderBy(desc6(schema_exports.users.createdAt));
  if (rows.length === 0) return [];
  const volunteerIds = rows.map((r) => r.profile.userId);
  const orgEvents = await db.select({ id: schema_exports.events.id }).from(schema_exports.events).where(eq9(schema_exports.events.organizationId, org.id));
  const orgEventIds = orgEvents.map((e) => e.id);
  const [hoursAgg, completedAgg, orgInvites, orgApps] = await Promise.all([
    db.select({
      userId: schema_exports.volunteerHours.volunteerUserId,
      totalHours: sql8`coalesce(sum(${schema_exports.volunteerHours.hours}), 0)::float`
    }).from(schema_exports.volunteerHours).where(
      and8(
        inArray5(schema_exports.volunteerHours.volunteerUserId, volunteerIds),
        eq9(schema_exports.volunteerHours.status, "confirmed")
      )
    ).groupBy(schema_exports.volunteerHours.volunteerUserId),
    db.select({
      userId: schema_exports.applications.volunteerUserId,
      count: sql8`count(*)::int`
    }).from(schema_exports.applications).where(
      and8(
        inArray5(schema_exports.applications.volunteerUserId, volunteerIds),
        inArray5(schema_exports.applications.status, ["completed"])
      )
    ).groupBy(schema_exports.applications.volunteerUserId),
    db.select({
      id: schema_exports.volunteerInvitations.id,
      volunteerUserId: schema_exports.volunteerInvitations.volunteerUserId,
      eventId: schema_exports.volunteerInvitations.eventId,
      status: schema_exports.volunteerInvitations.status,
      eventTitle: schema_exports.events.title
    }).from(schema_exports.volunteerInvitations).innerJoin(schema_exports.events, eq9(schema_exports.volunteerInvitations.eventId, schema_exports.events.id)).where(
      and8(
        eq9(schema_exports.volunteerInvitations.organizationId, org.id),
        inArray5(schema_exports.volunteerInvitations.status, ["pending", "accepted", "declined"])
      )
    ).orderBy(desc6(schema_exports.volunteerInvitations.createdAt)),
    orgEventIds.length > 0 ? db.select({
      volunteerUserId: schema_exports.applications.volunteerUserId,
      eventId: schema_exports.applications.eventId
    }).from(schema_exports.applications).where(
      and8(
        inArray5(schema_exports.applications.eventId, orgEventIds),
        inArray5(schema_exports.applications.status, ["pending", "accepted", "completed"])
      )
    ) : Promise.resolve([])
  ]);
  const hoursMap = new Map(hoursAgg.map((h) => [h.userId, Math.round(h.totalHours * 10) / 10]));
  const completedMap = new Map(completedAgg.map((c) => [c.userId, c.count]));
  const invitedMap = /* @__PURE__ */ new Map();
  const sentInvitationsMap = /* @__PURE__ */ new Map();
  for (const inv of orgInvites) {
    if (inv.status === "pending" || inv.status === "accepted") {
      const arr = invitedMap.get(inv.volunteerUserId) ?? [];
      arr.push(inv.eventId);
      invitedMap.set(inv.volunteerUserId, arr);
    }
    const list = sentInvitationsMap.get(inv.volunteerUserId) ?? [];
    list.push({
      id: inv.id,
      eventId: inv.eventId,
      eventTitle: inv.eventTitle,
      status: inv.status
    });
    sentInvitationsMap.set(inv.volunteerUserId, list);
  }
  const appliedMap = /* @__PURE__ */ new Map();
  for (const app of orgApps) {
    const arr = appliedMap.get(app.volunteerUserId) ?? [];
    arr.push(app.eventId);
    appliedMap.set(app.volunteerUserId, arr);
  }
  let items = rows.map((r) => ({
    userId: r.profile.userId,
    displayName: r.profile.displayName,
    city: r.profile.city,
    bio: r.profile.bio,
    avatarUrl: r.profile.avatarUrl,
    interests: r.profile.interests,
    skills: r.profile.skills,
    volunteerDirections: r.profile.volunteerDirections,
    isMinor: r.profile.isMinor,
    confirmedHours: hoursMap.get(r.profile.userId) ?? 0,
    completedEvents: completedMap.get(r.profile.userId) ?? 0,
    invitedEventIds: invitedMap.get(r.profile.userId) ?? [],
    sentInvitations: sentInvitationsMap.get(r.profile.userId) ?? [],
    appliedEventIds: appliedMap.get(r.profile.userId) ?? [],
    createdAt: r.userCreatedAt.toISOString()
  }));
  if (params.city && params.city !== "all") {
    items = items.filter((v) => v.city === params.city);
  }
  if (params.direction && params.direction !== "all") {
    items = items.filter((v) => v.volunteerDirections.includes(params.direction));
  }
  if (params.skill && params.skill.trim()) {
    const sk = params.skill.trim().toLowerCase();
    items = items.filter(
      (v) => v.skills.some((s) => s.toLowerCase().includes(sk)) || v.interests.some((i) => i.toLowerCase().includes(sk))
    );
  }
  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    items = items.filter(
      (v) => v.displayName.toLowerCase().includes(q) || v.bio.toLowerCase().includes(q) || v.city.toLowerCase().includes(q) || v.skills.some((s) => s.toLowerCase().includes(q)) || v.interests.some((i) => i.toLowerCase().includes(q))
    );
  }
  if (params.sort === "events_desc") {
    items.sort((a, b) => b.completedEvents - a.completedEvents || b.confirmedHours - a.confirmedHours);
  } else if (params.sort === "newest") {
    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } else {
    items.sort((a, b) => b.confirmedHours - a.confirmedHours || b.completedEvents - a.completedEvents);
  }
  return items;
}
async function sendVolunteerInvitation(ownerUserId, input) {
  const db = await getDb();
  const org = await getOrgByOwner(ownerUserId);
  const eventRows = await db.select().from(schema_exports.events).where(and8(eq9(schema_exports.events.id, input.eventId), eq9(schema_exports.events.organizationId, org.id))).limit(1);
  if (eventRows.length === 0) {
    throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E \u0438\u043B\u0438 \u043D\u0435 \u043F\u0440\u0438\u043D\u0430\u0434\u043B\u0435\u0436\u0438\u0442 \u0432\u0430\u0448\u0435\u0439 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438", "EVENT_NOT_FOUND");
  }
  const event = eventRows[0];
  if (event.status !== "published") {
    throw new HttpError(400, "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0430\u0442\u044C \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432 \u043C\u043E\u0436\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F", "EVENT_NOT_OPEN");
  }
  if (event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, "\u041D\u0435\u043B\u044C\u0437\u044F \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0430\u0442\u044C \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u043E\u0432 \u043D\u0430 \u0443\u0436\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0432\u0448\u0435\u0435\u0441\u044F \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435", "EVENT_ENDED");
  }
  const volRows = await db.select({
    user: schema_exports.users,
    profile: schema_exports.volunteerProfiles
  }).from(schema_exports.users).innerJoin(schema_exports.volunteerProfiles, eq9(schema_exports.volunteerProfiles.userId, schema_exports.users.id)).where(
    and8(
      eq9(schema_exports.users.id, input.volunteerUserId),
      eq9(schema_exports.users.role, "volunteer"),
      eq9(schema_exports.users.isBlocked, false)
    )
  ).limit(1);
  if (volRows.length === 0) {
    throw new HttpError(404, "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D", "VOLUNTEER_NOT_FOUND");
  }
  if (!volRows[0].profile.isPublic) {
    throw new HttpError(403, "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u0441\u043A\u0440\u044B\u043B \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u043E\u0441\u0442\u0438", "VOLUNTEER_PRIVATE");
  }
  const acceptedRows = await db.select({ count: sql8`count(*)::int` }).from(schema_exports.applications).where(
    and8(
      eq9(schema_exports.applications.eventId, event.id),
      inArray5(schema_exports.applications.status, ["accepted", "completed"])
    )
  );
  if ((acceptedRows[0]?.count ?? 0) >= event.capacity) {
    throw new HttpError(409, "\u041D\u0430 \u044D\u0442\u043E\u043C \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0438 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435\u0442 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0445 \u043C\u0435\u0441\u0442", "EVENT_FULL");
  }
  const [existingApp, existingInv] = await Promise.all([
    db.select({ id: schema_exports.applications.id }).from(schema_exports.applications).where(
      and8(
        eq9(schema_exports.applications.eventId, event.id),
        eq9(schema_exports.applications.volunteerUserId, input.volunteerUserId),
        inArray5(schema_exports.applications.status, ["pending", "accepted", "completed"])
      )
    ).limit(1),
    db.select({ id: schema_exports.volunteerInvitations.id }).from(schema_exports.volunteerInvitations).where(
      and8(
        eq9(schema_exports.volunteerInvitations.eventId, event.id),
        eq9(schema_exports.volunteerInvitations.volunteerUserId, input.volunteerUserId),
        eq9(schema_exports.volunteerInvitations.status, "pending")
      )
    ).limit(1)
  ]);
  if (existingApp.length > 0) {
    throw new HttpError(409, "\u042D\u0442\u043E\u0442 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u0443\u0436\u0435 \u043E\u0442\u043A\u043B\u0438\u043A\u043D\u0443\u043B\u0441\u044F \u0438\u043B\u0438 \u0443\u0447\u0430\u0441\u0442\u0432\u0443\u0435\u0442 \u0432 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0438", "ALREADY_APPLIED");
  }
  if (existingInv.length > 0) {
    throw new HttpError(409, "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u044D\u0442\u043E\u043C\u0443 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0443 \u043D\u0430 \u0434\u0430\u043D\u043D\u043E\u0435 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0443\u0436\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E", "ALREADY_INVITED");
  }
  const [created] = await db.insert(schema_exports.volunteerInvitations).values({
    organizationId: org.id,
    eventId: event.id,
    volunteerUserId: input.volunteerUserId,
    invitedByUserId: ownerUserId,
    message: input.message.trim(),
    status: "pending"
  }).returning();
  await createNotification({
    userId: input.volunteerUserId,
    type: "event_invitation",
    title: `\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043E\u0442 \xAB${org.name}\xBB`,
    body: `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0430\u0435\u0442 \u0432\u0430\u0441 \u043D\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \xAB${event.title}\xBB. \u041F\u0435\u0440\u0435\u0439\u0434\u0438\u0442\u0435 \u0432 \u0440\u0430\u0437\u0434\u0435\u043B \xAB\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F\xBB, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u0438\u043D\u044F\u0442\u044C \u0438\u043B\u0438 \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u0442\u044C.`,
    link: "/dashboard/volunteer?tab=invitations"
  });
  return {
    id: created.id,
    organizationId: org.id,
    organizationName: org.name,
    organizationSlug: org.slug,
    organizationLogoUrl: org.logoUrl,
    eventId: event.id,
    eventTitle: event.title,
    eventSlug: event.slug,
    eventStartAt: event.startAt.toISOString(),
    eventCity: event.city,
    eventDurationHours: Number(event.durationHours),
    volunteerUserId: volRows[0].profile.userId,
    volunteerName: volRows[0].profile.displayName,
    volunteerCity: volRows[0].profile.city,
    volunteerAvatarUrl: volRows[0].profile.avatarUrl,
    message: created.message,
    status: created.status,
    respondedAt: created.respondedAt?.toISOString() ?? null,
    createdAt: created.createdAt.toISOString()
  };
}
async function listOrganizationInvitations(ownerUserId) {
  const db = await getDb();
  const org = await getOrgByOwner(ownerUserId);
  const rows = await db.select({
    inv: schema_exports.volunteerInvitations,
    event: schema_exports.events,
    profile: schema_exports.volunteerProfiles
  }).from(schema_exports.volunteerInvitations).innerJoin(schema_exports.events, eq9(schema_exports.volunteerInvitations.eventId, schema_exports.events.id)).innerJoin(
    schema_exports.volunteerProfiles,
    eq9(schema_exports.volunteerInvitations.volunteerUserId, schema_exports.volunteerProfiles.userId)
  ).where(eq9(schema_exports.volunteerInvitations.organizationId, org.id)).orderBy(desc6(schema_exports.volunteerInvitations.createdAt));
  return rows.map((r) => ({
    id: r.inv.id,
    organizationId: org.id,
    organizationName: org.name,
    organizationSlug: org.slug,
    organizationLogoUrl: org.logoUrl,
    eventId: r.event.id,
    eventTitle: r.event.title,
    eventSlug: r.event.slug,
    eventStartAt: r.event.startAt.toISOString(),
    eventCity: r.event.city,
    eventDurationHours: Number(r.event.durationHours),
    volunteerUserId: r.profile.userId,
    volunteerName: r.profile.displayName,
    volunteerCity: r.profile.city,
    volunteerAvatarUrl: r.profile.avatarUrl,
    message: r.inv.message,
    status: r.inv.status,
    respondedAt: r.inv.respondedAt?.toISOString() ?? null,
    createdAt: r.inv.createdAt.toISOString()
  }));
}
async function cancelOrganizationInvitation(ownerUserId, invitationId) {
  const db = await getDb();
  const org = await getOrgByOwner(ownerUserId);
  const rows = await db.select().from(schema_exports.volunteerInvitations).where(
    and8(
      eq9(schema_exports.volunteerInvitations.id, invitationId),
      eq9(schema_exports.volunteerInvitations.organizationId, org.id)
    )
  ).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "INVITATION_NOT_FOUND");
  }
  if (rows[0].status !== "pending") {
    throw new HttpError(400, "\u041E\u0442\u043E\u0437\u0432\u0430\u0442\u044C \u043C\u043E\u0436\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0432 \u0441\u0442\u0430\u0442\u0443\u0441\u0435 \u043E\u0436\u0438\u0434\u0430\u043D\u0438\u044F", "INVALID_STATUS");
  }
  await db.update(schema_exports.volunteerInvitations).set({ status: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq9(schema_exports.volunteerInvitations.id, invitationId));
}
async function listVolunteerInvitations(volunteerUserId) {
  const db = await getDb();
  const rows = await db.select({
    inv: schema_exports.volunteerInvitations,
    org: schema_exports.organizations,
    event: schema_exports.events,
    profile: schema_exports.volunteerProfiles
  }).from(schema_exports.volunteerInvitations).innerJoin(schema_exports.organizations, eq9(schema_exports.volunteerInvitations.organizationId, schema_exports.organizations.id)).innerJoin(schema_exports.events, eq9(schema_exports.volunteerInvitations.eventId, schema_exports.events.id)).innerJoin(
    schema_exports.volunteerProfiles,
    eq9(schema_exports.volunteerInvitations.volunteerUserId, schema_exports.volunteerProfiles.userId)
  ).where(eq9(schema_exports.volunteerInvitations.volunteerUserId, volunteerUserId)).orderBy(desc6(schema_exports.volunteerInvitations.createdAt));
  return rows.map((r) => ({
    id: r.inv.id,
    organizationId: r.org.id,
    organizationName: r.org.name,
    organizationSlug: r.org.slug,
    organizationLogoUrl: r.org.logoUrl,
    eventId: r.event.id,
    eventTitle: r.event.title,
    eventSlug: r.event.slug,
    eventStartAt: r.event.startAt.toISOString(),
    eventCity: r.event.city,
    eventDurationHours: Number(r.event.durationHours),
    volunteerUserId: r.profile.userId,
    volunteerName: r.profile.displayName,
    volunteerCity: r.profile.city,
    volunteerAvatarUrl: r.profile.avatarUrl,
    message: r.inv.message,
    status: r.inv.status,
    respondedAt: r.inv.respondedAt?.toISOString() ?? null,
    createdAt: r.inv.createdAt.toISOString()
  }));
}
async function respondToVolunteerInvitation(volunteerUserId, invitationId, accept) {
  const db = await getDb();
  const rows = await db.select({
    inv: schema_exports.volunteerInvitations,
    org: schema_exports.organizations,
    event: schema_exports.events,
    profile: schema_exports.volunteerProfiles
  }).from(schema_exports.volunteerInvitations).innerJoin(schema_exports.organizations, eq9(schema_exports.volunteerInvitations.organizationId, schema_exports.organizations.id)).innerJoin(schema_exports.events, eq9(schema_exports.volunteerInvitations.eventId, schema_exports.events.id)).innerJoin(
    schema_exports.volunteerProfiles,
    eq9(schema_exports.volunteerInvitations.volunteerUserId, schema_exports.volunteerProfiles.userId)
  ).where(
    and8(
      eq9(schema_exports.volunteerInvitations.id, invitationId),
      eq9(schema_exports.volunteerInvitations.volunteerUserId, volunteerUserId)
    )
  ).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "INVITATION_NOT_FOUND");
  }
  const { inv, org, event, profile } = rows[0];
  if (inv.status !== "pending") {
    throw new HttpError(409, "\u041D\u0430 \u044D\u0442\u043E \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0443\u0436\u0435 \u0431\u044B\u043B \u0434\u0430\u043D \u043E\u0442\u0432\u0435\u0442", "INVITATION_ALREADY_HANDLED");
  }
  const now = /* @__PURE__ */ new Date();
  if (!accept) {
    await db.update(schema_exports.volunteerInvitations).set({ status: "declined", respondedAt: now, updatedAt: now }).where(eq9(schema_exports.volunteerInvitations.id, inv.id));
    await createNotification({
      userId: org.ownerUserId,
      type: "invitation_declined",
      title: "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E",
      body: `\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440 ${profile.displayName} \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043D\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \xAB${event.title}\xBB.`,
      link: "/dashboard/organization"
    });
    return { status: "declined" };
  }
  if (event.status !== "published") {
    throw new HttpError(400, "\u041D\u0430\u0431\u043E\u0440 \u043D\u0430 \u044D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442", "EVENT_NOT_OPEN");
  }
  if (event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, "\u042D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0443\u0436\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u043B\u043E\u0441\u044C", "EVENT_ENDED");
  }
  if (profile.isMinor && !profile.parentalConsentConfirmed) {
    throw new HttpError(
      400,
      "\u0414\u043B\u044F \u0443\u0447\u0430\u0441\u0442\u0438\u044F \u043D\u0435\u0441\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E\u043B\u0435\u0442\u043D\u0435\u0433\u043E \u043D\u0435\u043E\u0431\u0445\u043E\u0434\u0438\u043C\u043E \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0435 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u0435\u0439 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u0440\u043E\u0444\u0438\u043B\u044F \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0430",
      "PARENTAL_CONSENT_REQUIRED"
    );
  }
  await db.transaction(async (tx) => {
    const acceptedCountRows = await tx.select({ count: sql8`count(*)::int` }).from(schema_exports.applications).where(
      and8(
        eq9(schema_exports.applications.eventId, event.id),
        inArray5(schema_exports.applications.status, ["accepted", "completed"])
      )
    );
    if ((acceptedCountRows[0]?.count ?? 0) >= event.capacity) {
      throw new HttpError(409, "\u041A \u0441\u043E\u0436\u0430\u043B\u0435\u043D\u0438\u044E, \u0432\u0441\u0435 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0435 \u043C\u0435\u0441\u0442\u0430 \u0443\u0436\u0435 \u0437\u0430\u043D\u044F\u0442\u044B", "EVENT_FULL");
    }
    const existingApp = await tx.select({ id: schema_exports.applications.id, status: schema_exports.applications.status }).from(schema_exports.applications).where(
      and8(
        eq9(schema_exports.applications.eventId, event.id),
        eq9(schema_exports.applications.volunteerUserId, volunteerUserId)
      )
    ).limit(1);
    let appId;
    let prevStatus = null;
    if (existingApp.length === 0) {
      const [inserted] = await tx.insert(schema_exports.applications).values({
        eventId: event.id,
        volunteerUserId,
        status: "accepted",
        message: "\u041F\u0440\u0438\u043D\u044F\u0442\u043E \u043F\u043E \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044E \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438",
        parentalConsentAccepted: profile.isMinor ? profile.parentalConsentConfirmed : true,
        reviewedAt: now,
        reviewedBy: org.ownerUserId,
        isDemo: false
      }).returning({ id: schema_exports.applications.id });
      appId = inserted.id;
    } else {
      prevStatus = existingApp[0].status;
      appId = existingApp[0].id;
      await tx.update(schema_exports.applications).set({
        status: "accepted",
        attendanceStatus: "unmarked",
        attendanceConfirmed: false,
        attendanceConfirmedAt: null,
        parentalConsentAccepted: profile.isMinor ? profile.parentalConsentConfirmed : true,
        reviewedAt: now,
        reviewedBy: org.ownerUserId,
        updatedAt: now
      }).where(eq9(schema_exports.applications.id, appId));
    }
    await tx.insert(schema_exports.applicationStatusHistory).values({
      applicationId: appId,
      changedBy: volunteerUserId,
      fieldChanged: "status",
      fromValue: prevStatus,
      toValue: "accepted",
      note: "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u043F\u0440\u0438\u043D\u044F\u043B \u043F\u0435\u0440\u0441\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438"
    });
    await tx.update(schema_exports.volunteerInvitations).set({ status: "accepted", respondedAt: now, updatedAt: now }).where(eq9(schema_exports.volunteerInvitations.id, inv.id));
  });
  await createNotification({
    userId: org.ownerUserId,
    type: "invitation_accepted",
    title: "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440 \u043F\u0440\u0438\u043D\u044F\u043B \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435!",
    body: `${profile.displayName} \u043F\u0440\u0438\u043D\u044F\u043B(\u0430) \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043D\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \xAB${event.title}\xBB \u0438 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D(\u0430) \u0432 \u0441\u043F\u0438\u0441\u043E\u043A \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432.`,
    link: "/dashboard/organization"
  });
  return { status: "accepted" };
}

// server/services/hours.service.ts
import { and as and9, desc as desc7, eq as eq10, sql as sql9 } from "drizzle-orm";
init_seed_runner();
async function confirmVolunteerHoursByOrg(orgOwnerUserId, input) {
  const db = await getDb();
  const rows = await db.select({
    app: schema_exports.applications,
    event: schema_exports.events,
    org: schema_exports.organizations
  }).from(schema_exports.applications).innerJoin(schema_exports.events, eq10(schema_exports.applications.eventId, schema_exports.events.id)).innerJoin(schema_exports.organizations, eq10(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq10(schema_exports.applications.id, input.applicationId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  }
  const { app, event, org } = rows[0];
  if (org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(
      403,
      "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0442\u044C \u0447\u0430\u0441\u044B \u043C\u043E\u0436\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F-\u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F",
      "FORBIDDEN"
    );
  }
  if (app.volunteerUserId === orgOwnerUserId) {
    throw new HttpError(403, "\u041D\u0435\u043B\u044C\u0437\u044F \u0441\u0430\u043C\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u043E \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0442\u044C \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u0447\u0430\u0441\u044B", "FORBIDDEN");
  }
  if (app.status !== "accepted" && app.status !== "completed") {
    throw new HttpError(400, "\u0427\u0430\u0441\u044B \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u043D\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430", "INVALID_STATE");
  }
  if (input.status === "confirmed" && app.attendanceStatus !== "present") {
    throw new HttpError(
      400,
      "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u044F\u0432\u043A\u0443 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \xAB\u041F\u0440\u0438\u0448\u0451\u043B\xBB. \u0414\u043B\u044F \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u043E\u0432\u0430\u0432\u0448\u0438\u0445 \u0438\u043B\u0438 \u043D\u0435\u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043D\u044B\u0445 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0447\u0430\u0441\u044B \u043D\u0435 \u043D\u0430\u0447\u0438\u0441\u043B\u044F\u044E\u0442\u0441\u044F.",
      "ATTENDANCE_REQUIRED"
    );
  }
  const existing = await db.select().from(schema_exports.volunteerHours).where(
    and9(
      eq10(schema_exports.volunteerHours.volunteerUserId, app.volunteerUserId),
      eq10(schema_exports.volunteerHours.eventId, event.id)
    )
  ).limit(1);
  if (existing.length > 0 && existing[0].status === "confirmed" && input.status === "confirmed") {
    throw new HttpError(
      409,
      "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u043A\u0438\u0435 \u0447\u0430\u0441\u044B \u0437\u0430 \u044D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u0443\u0436\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u044B. \u041F\u043E\u0432\u0442\u043E\u0440\u043D\u043E\u0435 \u043D\u0430\u0447\u0438\u0441\u043B\u0435\u043D\u0438\u0435 \u0437\u0430\u043F\u0440\u0435\u0449\u0435\u043D\u043E.",
      "HOURS_ALREADY_CONFIRMED"
    );
  }
  const now = /* @__PURE__ */ new Date();
  const record = await db.transaction(async (tx) => {
    let saved;
    if (existing.length > 0) {
      const prev = existing[0];
      const certCode = input.status === "confirmed" ? prev.certificateCode || generateCertificateCode() : prev.certificateCode;
      const [updated] = await tx.update(schema_exports.volunteerHours).set({
        hours: input.hours.toFixed(2),
        status: input.status,
        note: input.note,
        certificateCode: certCode,
        issuedAt: input.status === "confirmed" ? now : prev.issuedAt,
        participatedAt: event.startAt,
        confirmedBy: orgOwnerUserId,
        confirmedAt: input.status === "confirmed" ? now : null,
        updatedAt: now
      }).where(eq10(schema_exports.volunteerHours.id, prev.id)).returning();
      await tx.insert(schema_exports.volunteerHoursHistory).values({
        volunteerHoursId: updated.id,
        changedBy: orgOwnerUserId,
        fromStatus: prev.status,
        toStatus: input.status,
        hoursBefore: prev.hours,
        hoursAfter: updated.hours,
        note: input.note
      });
      saved = updated;
    } else {
      const certCode = input.status === "confirmed" ? generateCertificateCode() : null;
      const [created] = await tx.insert(schema_exports.volunteerHours).values({
        volunteerUserId: app.volunteerUserId,
        eventId: event.id,
        applicationId: app.id,
        organizationId: org.id,
        hours: input.hours.toFixed(2),
        status: input.status,
        note: input.note,
        certificateCode: certCode,
        issuedAt: input.status === "confirmed" ? now : null,
        participatedAt: event.startAt,
        confirmedBy: orgOwnerUserId,
        confirmedAt: input.status === "confirmed" ? now : null,
        isDemo: false
      }).returning();
      await tx.insert(schema_exports.volunteerHoursHistory).values({
        volunteerHoursId: created.id,
        changedBy: orgOwnerUserId,
        fromStatus: null,
        toStatus: input.status,
        hoursBefore: null,
        hoursAfter: created.hours,
        note: input.note
      });
      saved = created;
    }
    return saved;
  });
  await createNotification({
    userId: app.volunteerUserId,
    type: input.status === "confirmed" ? "hours_confirmed" : "hours_rejected",
    title: input.status === "confirmed" ? "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u044B \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u043A\u0438\u0435 \u0447\u0430\u0441\u044B!" : "\u0417\u0430\u043F\u0438\u0441\u044C \u043E \u0447\u0430\u0441\u0430\u0445 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0430",
    body: input.status === "confirmed" ? `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043B\u0430 ${input.hours} \u0447. \u0437\u0430 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \xAB${event.title}\xBB. \u0414\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F.` : `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0447\u0430\u0441\u043E\u0432 \u043F\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044E \xAB${event.title}\xBB.`,
    link: input.status === "confirmed" && record.certificateCode ? `/certificates/${record.certificateCode}` : "/dashboard/volunteer?tab=hours"
  });
  return {
    id: record.id,
    volunteerUserId: record.volunteerUserId,
    eventId: record.eventId,
    eventTitle: event.title,
    eventSlug: event.slug,
    eventStartAt: event.startAt.toISOString(),
    applicationId: record.applicationId,
    organizationId: record.organizationId,
    organizationName: org.name,
    hours: Number(record.hours),
    status: record.status,
    note: record.note,
    certificateCode: record.certificateCode ?? null,
    issuedAt: record.issuedAt?.toISOString() ?? null,
    participatedAt: record.participatedAt?.toISOString() ?? null,
    confirmedAt: record.confirmedAt?.toISOString() ?? null,
    isDemo: record.isDemo,
    createdAt: record.createdAt.toISOString()
  };
}
async function listVolunteerHours(volunteerUserId) {
  const db = await getDb();
  const rows = await db.select({
    hr: schema_exports.volunteerHours,
    eventTitle: schema_exports.events.title,
    eventSlug: schema_exports.events.slug,
    eventStartAt: schema_exports.events.startAt,
    orgName: schema_exports.organizations.name
  }).from(schema_exports.volunteerHours).innerJoin(schema_exports.events, eq10(schema_exports.volunteerHours.eventId, schema_exports.events.id)).innerJoin(
    schema_exports.organizations,
    eq10(schema_exports.volunteerHours.organizationId, schema_exports.organizations.id)
  ).where(eq10(schema_exports.volunteerHours.volunteerUserId, volunteerUserId)).orderBy(desc7(schema_exports.volunteerHours.createdAt));
  return rows.map((r) => ({
    id: r.hr.id,
    volunteerUserId: r.hr.volunteerUserId,
    eventId: r.hr.eventId,
    eventTitle: r.eventTitle,
    eventSlug: r.eventSlug,
    eventStartAt: r.eventStartAt.toISOString(),
    applicationId: r.hr.applicationId,
    organizationId: r.hr.organizationId,
    organizationName: r.orgName,
    hours: Number(r.hr.hours),
    status: r.hr.status,
    note: r.hr.note,
    certificateCode: r.hr.certificateCode ?? null,
    issuedAt: r.hr.issuedAt?.toISOString() ?? null,
    participatedAt: r.hr.participatedAt?.toISOString() ?? null,
    confirmedAt: r.hr.confirmedAt?.toISOString() ?? null,
    isDemo: r.hr.isDemo,
    createdAt: r.hr.createdAt.toISOString()
  }));
}
async function verifyCertificateByCode(code) {
  const normalized = code.trim().toUpperCase();
  if (!/^VG-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalized)) {
    throw new HttpError(404, "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0441 \u0442\u0430\u043A\u0438\u043C \u043A\u043E\u0434\u043E\u043C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "CERTIFICATE_NOT_FOUND");
  }
  const db = await getDb();
  const rows = await db.select({
    hr: schema_exports.volunteerHours,
    eventTitle: schema_exports.events.title,
    eventSlug: schema_exports.events.slug,
    eventCity: schema_exports.events.city,
    eventStartAt: schema_exports.events.startAt,
    orgName: schema_exports.organizations.name,
    orgSlug: schema_exports.organizations.slug,
    orgVerification: schema_exports.organizations.verificationStatus,
    vpName: schema_exports.volunteerProfiles.displayName,
    vpIsPublic: schema_exports.volunteerProfiles.isPublic,
    vpIsMinor: schema_exports.volunteerProfiles.isMinor
  }).from(schema_exports.volunteerHours).innerJoin(schema_exports.events, eq10(schema_exports.volunteerHours.eventId, schema_exports.events.id)).innerJoin(
    schema_exports.organizations,
    eq10(schema_exports.volunteerHours.organizationId, schema_exports.organizations.id)
  ).leftJoin(
    schema_exports.volunteerProfiles,
    eq10(schema_exports.volunteerHours.volunteerUserId, schema_exports.volunteerProfiles.userId)
  ).where(eq10(schema_exports.volunteerHours.certificateCode, normalized)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0441 \u0442\u0430\u043A\u0438\u043C \u043A\u043E\u0434\u043E\u043C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", "CERTIFICATE_NOT_FOUND");
  }
  const r = rows[0];
  const safeDisplayName = r.vpIsMinor && !r.vpIsPublic ? "\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A VolnaGO (\u043F\u0440\u0438\u0432\u0430\u0442\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C)" : r.vpName || "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440 VolnaGO";
  return {
    valid: r.hr.status === "confirmed",
    code: normalized,
    status: r.hr.status,
    volunteerDisplayName: safeDisplayName,
    organizationName: r.orgName,
    organizationSlug: r.orgSlug,
    organizationVerified: r.orgVerification === "verified",
    eventTitle: r.eventTitle,
    eventSlug: r.eventSlug,
    eventCity: r.eventCity,
    participatedAt: (r.hr.participatedAt || r.eventStartAt).toISOString(),
    hours: Number(r.hr.hours),
    issuedAt: (r.hr.issuedAt || r.hr.confirmedAt || r.hr.createdAt).toISOString()
  };
}
async function getPublicRating(city) {
  const db = await getDb();
  const conditions = [
    eq10(schema_exports.users.role, "volunteer"),
    eq10(schema_exports.users.isBlocked, false),
    eq10(schema_exports.volunteerProfiles.showInRating, true),
    eq10(schema_exports.volunteerProfiles.isPublic, true),
    // Never include unconsented minors in public leaderboard
    sql9`(${schema_exports.volunteerProfiles.isMinor} = false OR ${schema_exports.volunteerProfiles.parentalConsentConfirmed} = true)`
  ];
  if (city && city !== "all") {
    conditions.push(eq10(schema_exports.volunteerProfiles.city, city));
  }
  const rows = await db.select({
    userId: schema_exports.users.id,
    isDemo: schema_exports.users.isDemo,
    displayName: schema_exports.volunteerProfiles.displayName,
    city: schema_exports.volunteerProfiles.city,
    avatarUrl: schema_exports.volunteerProfiles.avatarUrl,
    confirmedHours: sql9`coalesce(sum(case when ${schema_exports.volunteerHours.status} = 'confirmed' then ${schema_exports.volunteerHours.hours}::numeric else 0 end), 0)::float`,
    completedEvents: sql9`count(distinct case when ${schema_exports.volunteerHours.status} = 'confirmed' then ${schema_exports.volunteerHours.eventId} else null end)::int`
  }).from(schema_exports.users).innerJoin(schema_exports.volunteerProfiles, eq10(schema_exports.users.id, schema_exports.volunteerProfiles.userId)).leftJoin(schema_exports.volunteerHours, eq10(schema_exports.users.id, schema_exports.volunteerHours.volunteerUserId)).where(and9(...conditions)).groupBy(
    schema_exports.users.id,
    schema_exports.users.isDemo,
    schema_exports.volunteerProfiles.displayName,
    schema_exports.volunteerProfiles.city,
    schema_exports.volunteerProfiles.avatarUrl
  ).orderBy(
    desc7(
      sql9`coalesce(sum(case when ${schema_exports.volunteerHours.status} = 'confirmed' then ${schema_exports.volunteerHours.hours}::numeric else 0 end), 0)`
    ),
    desc7(
      sql9`count(distinct case when ${schema_exports.volunteerHours.status} = 'confirmed' then ${schema_exports.volunteerHours.eventId} else null end)`
    )
  ).limit(100);
  return rows.filter((r) => r.confirmedHours > 0).map((r, idx) => ({
    rank: idx + 1,
    userId: r.userId,
    displayName: r.displayName,
    city: r.city,
    avatarUrl: r.avatarUrl,
    confirmedHours: Number(r.confirmedHours.toFixed(1)),
    completedEvents: r.completedEvents,
    isDemo: r.isDemo
  }));
}

// server/services/community.service.ts
import { and as and10, eq as eq11 } from "drizzle-orm";
async function createReview(volunteerUserId, input) {
  const db = await getDb();
  const appRows = await db.select({
    app: schema_exports.applications,
    event: schema_exports.events
  }).from(schema_exports.applications).innerJoin(schema_exports.events, eq11(schema_exports.applications.eventId, schema_exports.events.id)).where(
    and10(
      eq11(schema_exports.applications.eventId, input.eventId),
      eq11(schema_exports.applications.volunteerUserId, volunteerUserId)
    )
  ).limit(1);
  if (appRows.length === 0) {
    throw new HttpError(403, "\u041E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043E\u0442\u0437\u044B\u0432 \u043C\u043E\u0433\u0443\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0434\u0430\u043D\u043D\u043E\u0433\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F", "FORBIDDEN");
  }
  const { app, event } = appRows[0];
  const eligible = app.status === "completed" || app.attendanceConfirmed || app.status === "accepted" && event.status === "completed";
  if (!eligible) {
    throw new HttpError(
      400,
      "\u041E\u0442\u0437\u044B\u0432 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043F\u043E\u0441\u043B\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0438\u044F \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F \u0438\u043B\u0438 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u0432\u0430\u0448\u0435\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u0438\u044F",
      "PARTICIPATION_NOT_CONFIRMED"
    );
  }
  const existing = await db.select({ id: schema_exports.reviews.id }).from(schema_exports.reviews).where(
    and10(
      eq11(schema_exports.reviews.authorUserId, volunteerUserId),
      eq11(schema_exports.reviews.eventId, input.eventId)
    )
  ).limit(1);
  if (existing.length > 0) {
    throw new HttpError(409, "\u0412\u044B \u0443\u0436\u0435 \u043E\u0441\u0442\u0430\u0432\u0438\u043B\u0438 \u043E\u0442\u0437\u044B\u0432 \u043D\u0430 \u044D\u0442\u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435", "DUPLICATE_REVIEW");
  }
  const [created] = await db.insert(schema_exports.reviews).values({
    authorUserId: volunteerUserId,
    organizationId: event.organizationId,
    eventId: event.id,
    rating: input.rating,
    comment: input.comment,
    moderationStatus: "approved",
    isDemo: false
  }).returning();
  const [vp, orgRows] = await Promise.all([
    db.select().from(schema_exports.volunteerProfiles).where(eq11(schema_exports.volunteerProfiles.userId, volunteerUserId)).limit(1),
    db.select({ ownerUserId: schema_exports.organizations.ownerUserId }).from(schema_exports.organizations).where(eq11(schema_exports.organizations.id, event.organizationId)).limit(1)
  ]);
  if (orgRows[0]?.ownerUserId) {
    await createNotification({
      userId: orgRows[0].ownerUserId,
      type: "new_review",
      title: `\u041D\u043E\u0432\u044B\u0439 \u043E\u0442\u0437\u044B\u0432 (${input.rating}/5) \u043E \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0438`,
      body: `${vp[0]?.displayName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440"} \u043E\u0441\u0442\u0430\u0432\u0438\u043B(\u0430) \u043E\u0442\u0437\u044B\u0432 \u043D\u0430 \xAB${event.title}\xBB. \u0420\u0435\u0439\u0442\u0438\u043D\u0433 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438 \u043E\u0431\u043D\u043E\u0432\u043B\u0451\u043D.`,
      link: `/events/${event.slug}`
    });
  }
  return {
    id: created.id,
    authorUserId: created.authorUserId,
    authorName: vp[0]?.displayName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
    authorAvatarUrl: vp[0]?.avatarUrl ?? null,
    organizationId: created.organizationId,
    eventId: created.eventId,
    rating: created.rating,
    comment: created.comment,
    moderationStatus: created.moderationStatus,
    isDemo: created.isDemo,
    createdAt: created.createdAt.toISOString()
  };
}
async function createReport(reporterUserId, input) {
  const db = await getDb();
  const [created] = await db.insert(schema_exports.reports).values({
    reporterUserId,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason,
    details: input.details,
    status: "open"
  }).returning({ id: schema_exports.reports.id });
  const admins = await db.select({ id: schema_exports.users.id }).from(schema_exports.users).where(eq11(schema_exports.users.role, "admin"));
  for (const admin of admins) {
    await createNotification({
      userId: admin.id,
      type: "report_submitted",
      title: `\u041D\u043E\u0432\u0430\u044F \u0436\u0430\u043B\u043E\u0431\u0430: ${input.reason}`,
      body: input.details || "\u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u0432 \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \xAB\u0416\u0430\u043B\u043E\u0431\u044B\xBB \u043A\u0430\u0431\u0438\u043D\u0435\u0442\u0430 \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u044F.",
      link: "/founder?tab=reports"
    });
  }
  return created;
}
async function updateVolunteerProfile(volunteerUserId, input) {
  const db = await getDb();
  const existing = await db.select().from(schema_exports.volunteerProfiles).where(eq11(schema_exports.volunteerProfiles.userId, volunteerUserId)).limit(1);
  if (existing.length === 0) {
    throw new HttpError(404, "\u041F\u0440\u043E\u0444\u0438\u043B\u044C \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  }
  const updateFields = { updatedAt: /* @__PURE__ */ new Date() };
  const allowedKeys = [
    "displayName",
    "city",
    "bio",
    "interests",
    "skills",
    "volunteerDirections",
    "avatarUrl",
    "isPublic",
    "showInRating",
    "isMinor",
    "parentalConsentConfirmed",
    "guardianContactNote"
  ];
  for (const key of allowedKeys) {
    if (input[key] !== void 0) {
      updateFields[key] = input[key] === "" ? null : input[key];
    }
  }
  if (updateFields.isPublic === false) {
    updateFields.showInRating = false;
  }
  const [updated] = await db.update(schema_exports.volunteerProfiles).set(updateFields).where(eq11(schema_exports.volunteerProfiles.userId, volunteerUserId)).returning();
  return {
    id: updated.id,
    userId: updated.userId,
    displayName: updated.displayName,
    city: updated.city,
    bio: updated.bio,
    interests: updated.interests,
    skills: updated.skills,
    volunteerDirections: updated.volunteerDirections,
    avatarUrl: updated.avatarUrl,
    isPublic: updated.isPublic,
    showInRating: updated.showInRating,
    isMinor: updated.isMinor,
    parentalConsentConfirmed: updated.parentalConsentConfirmed
  };
}

// server/services/admin.service.ts
import { asc as asc3, desc as desc8, eq as eq12, sql as sql10 } from "drizzle-orm";
init_seed_runner();
async function logAdminAction(adminUserId, action, entityType, entityId, metadata = {}) {
  const db = await getDb();
  await db.insert(schema_exports.adminAuditLogs).values({
    adminUserId,
    action,
    entityType,
    entityId,
    metadata
  });
}
async function getPlatformStats() {
  const db = await getDb();
  const [volAll, volDemo, orgAll, orgDemo, evAll, evDemo, hrAll, hrDemo] = await Promise.all([
    db.select({ c: sql10`count(*)::int` }).from(schema_exports.users).where(sql10`${schema_exports.users.role} = 'volunteer' AND ${schema_exports.users.isBlocked} = false`),
    db.select({ c: sql10`count(*)::int` }).from(schema_exports.users).where(sql10`${schema_exports.users.role} = 'volunteer' AND ${schema_exports.users.isDemo} = true`),
    db.select({ c: sql10`count(*)::int` }).from(schema_exports.organizations).innerJoin(schema_exports.users, eq12(schema_exports.organizations.ownerUserId, schema_exports.users.id)).where(
      sql10`${schema_exports.organizations.verificationStatus} = 'verified' AND ${schema_exports.users.isBlocked} = false`
    ),
    db.select({ c: sql10`count(*)::int` }).from(schema_exports.organizations).where(eq12(schema_exports.organizations.isDemo, true)),
    db.select({ c: sql10`count(*)::int` }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq12(schema_exports.events.organizationId, schema_exports.organizations.id)).innerJoin(schema_exports.users, eq12(schema_exports.organizations.ownerUserId, schema_exports.users.id)).where(
      sql10`${schema_exports.events.status} IN ('published', 'completed') AND ${schema_exports.organizations.verificationStatus} != 'rejected' AND ${schema_exports.users.isBlocked} = false`
    ),
    db.select({ c: sql10`count(*)::int` }).from(schema_exports.events).where(sql10`${schema_exports.events.status} IN ('published', 'completed') AND ${schema_exports.events.isDemo} = true`),
    db.select({ total: sql10`coalesce(sum(${schema_exports.volunteerHours.hours}::numeric), 0)::float` }).from(schema_exports.volunteerHours).where(eq12(schema_exports.volunteerHours.status, "confirmed")),
    db.select({ total: sql10`coalesce(sum(${schema_exports.volunteerHours.hours}::numeric), 0)::float` }).from(schema_exports.volunteerHours).where(sql10`${schema_exports.volunteerHours.status} = 'confirmed' AND ${schema_exports.volunteerHours.isDemo} = true`)
  ]);
  const demoVol = volDemo[0]?.c ?? 0;
  const demoOrg = orgDemo[0]?.c ?? 0;
  const demoEv = evDemo[0]?.c ?? 0;
  const demoHr = Number((hrDemo[0]?.total ?? 0).toFixed(1));
  return {
    volunteersCount: volAll[0]?.c ?? 0,
    organizationsCount: orgAll[0]?.c ?? 0,
    eventsCount: evAll[0]?.c ?? 0,
    confirmedHours: Number((hrAll[0]?.total ?? 0).toFixed(1)),
    includesDemoData: demoVol > 0 || demoOrg > 0 || demoEv > 0 || demoHr > 0,
    demoCounts: {
      volunteers: demoVol,
      organizations: demoOrg,
      events: demoEv,
      confirmedHours: demoHr
    }
  };
}
async function listCategories(onlyActive = true) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.categories).where(onlyActive ? eq12(schema_exports.categories.isActive, true) : void 0).orderBy(asc3(schema_exports.categories.sortOrder), asc3(schema_exports.categories.name));
  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    icon: c.icon,
    sortOrder: c.sortOrder,
    isActive: c.isActive
  }));
}
async function getAdminOverview() {
  const db = await getDb();
  const [
    stats,
    usersList,
    orgsList,
    eventsList,
    hoursList,
    reviewsList,
    reportsList,
    catsList,
    auditList
  ] = await Promise.all([
    getPlatformStats(),
    db.select({
      id: schema_exports.users.id,
      email: schema_exports.users.email,
      role: schema_exports.users.role,
      isBlocked: schema_exports.users.isBlocked,
      blockedReason: schema_exports.users.blockedReason,
      isDemo: schema_exports.users.isDemo,
      createdAt: schema_exports.users.createdAt,
      displayName: schema_exports.volunteerProfiles.displayName,
      orgName: schema_exports.organizations.name
    }).from(schema_exports.users).leftJoin(schema_exports.volunteerProfiles, eq12(schema_exports.users.id, schema_exports.volunteerProfiles.userId)).leftJoin(schema_exports.organizations, eq12(schema_exports.users.id, schema_exports.organizations.ownerUserId)).orderBy(desc8(schema_exports.users.createdAt)).limit(200),
    db.select().from(schema_exports.organizations).orderBy(desc8(schema_exports.organizations.createdAt)).limit(200),
    db.select({
      event: schema_exports.events,
      orgName: schema_exports.organizations.name
    }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq12(schema_exports.events.organizationId, schema_exports.organizations.id)).orderBy(desc8(schema_exports.events.createdAt)).limit(200),
    db.select({
      hr: schema_exports.volunteerHours,
      volunteerEmail: schema_exports.users.email,
      volunteerName: schema_exports.volunteerProfiles.displayName,
      orgName: schema_exports.organizations.name,
      orgVerification: schema_exports.organizations.verificationStatus,
      eventTitle: schema_exports.events.title,
      eventSlug: schema_exports.events.slug
    }).from(schema_exports.volunteerHours).innerJoin(schema_exports.users, eq12(schema_exports.volunteerHours.volunteerUserId, schema_exports.users.id)).leftJoin(
      schema_exports.volunteerProfiles,
      eq12(schema_exports.volunteerHours.volunteerUserId, schema_exports.volunteerProfiles.userId)
    ).innerJoin(
      schema_exports.organizations,
      eq12(schema_exports.volunteerHours.organizationId, schema_exports.organizations.id)
    ).innerJoin(schema_exports.events, eq12(schema_exports.volunteerHours.eventId, schema_exports.events.id)).orderBy(desc8(schema_exports.volunteerHours.createdAt)).limit(200),
    db.select({
      review: schema_exports.reviews,
      authorName: schema_exports.volunteerProfiles.displayName,
      orgName: schema_exports.organizations.name,
      eventTitle: schema_exports.events.title
    }).from(schema_exports.reviews).leftJoin(
      schema_exports.volunteerProfiles,
      eq12(schema_exports.reviews.authorUserId, schema_exports.volunteerProfiles.userId)
    ).innerJoin(schema_exports.organizations, eq12(schema_exports.reviews.organizationId, schema_exports.organizations.id)).innerJoin(schema_exports.events, eq12(schema_exports.reviews.eventId, schema_exports.events.id)).orderBy(desc8(schema_exports.reviews.createdAt)).limit(200),
    db.select({
      report: schema_exports.reports,
      reporterEmail: schema_exports.users.email
    }).from(schema_exports.reports).innerJoin(schema_exports.users, eq12(schema_exports.reports.reporterUserId, schema_exports.users.id)).orderBy(desc8(schema_exports.reports.createdAt)).limit(200),
    listCategories(false),
    db.select({
      log: schema_exports.adminAuditLogs,
      adminEmail: schema_exports.users.email
    }).from(schema_exports.adminAuditLogs).leftJoin(schema_exports.users, eq12(schema_exports.adminAuditLogs.adminUserId, schema_exports.users.id)).orderBy(desc8(schema_exports.adminAuditLogs.createdAt)).limit(100)
  ]);
  return {
    stats,
    users: usersList.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      name: u.displayName || u.orgName || u.email,
      isBlocked: u.isBlocked,
      blockedReason: u.blockedReason,
      isDemo: u.isDemo,
      createdAt: u.createdAt.toISOString()
    })),
    organizations: orgsList.map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      city: o.city,
      organizationType: o.organizationType,
      description: o.description,
      mission: o.mission,
      website: o.website,
      contactEmail: o.contactEmail,
      contactPhone: o.contactPhone,
      verificationStatus: o.verificationStatus,
      verificationNote: o.verificationNote,
      isDemo: o.isDemo,
      createdAt: o.createdAt.toISOString()
    })),
    events: eventsList.map((e) => ({
      id: e.event.id,
      title: e.event.title,
      slug: e.event.slug,
      organizationName: e.orgName,
      category: e.event.category,
      city: e.event.city,
      startAt: e.event.startAt.toISOString(),
      status: e.event.status,
      isDemo: e.event.isDemo
    })),
    hours: hoursList.map(
      (h) => ({
        id: h.hr.id,
        volunteerUserId: h.hr.volunteerUserId,
        volunteerName: h.volunteerName || h.volunteerEmail,
        volunteerEmail: h.volunteerEmail,
        organizationId: h.hr.organizationId,
        organizationName: h.orgName,
        organizationVerified: h.orgVerification === "verified",
        eventId: h.hr.eventId,
        eventTitle: h.eventTitle,
        eventSlug: h.eventSlug,
        hours: Number(h.hr.hours),
        status: h.hr.status,
        certificateCode: h.hr.certificateCode ?? null,
        note: h.hr.note,
        confirmedAt: h.hr.confirmedAt?.toISOString() ?? null,
        createdAt: h.hr.createdAt.toISOString()
      })
    ),
    reviews: reviewsList.map(
      (r) => ({
        id: r.review.id,
        authorUserId: r.review.authorUserId,
        authorName: r.authorName ?? "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440",
        authorAvatarUrl: null,
        organizationId: r.review.organizationId,
        organizationName: r.orgName,
        eventId: r.review.eventId,
        eventTitle: r.eventTitle,
        rating: r.review.rating,
        comment: r.review.comment,
        moderationStatus: r.review.moderationStatus,
        isDemo: r.review.isDemo,
        createdAt: r.review.createdAt.toISOString()
      })
    ),
    reports: reportsList.map(
      (r) => ({
        id: r.report.id,
        reporterUserId: r.report.reporterUserId,
        reporterEmail: r.reporterEmail,
        targetType: r.report.targetType,
        targetId: r.report.targetId,
        reason: r.report.reason,
        details: r.report.details,
        status: r.report.status,
        resolutionNote: r.report.resolutionNote,
        resolvedAt: r.report.resolvedAt?.toISOString() ?? null,
        createdAt: r.report.createdAt.toISOString()
      })
    ),
    categories: catsList,
    founderSecurity: {
      hasCustomAccessKey: Object.entries(process.env).some(
        ([k, v]) => k.toLowerCase() === "founder_access_key" && Boolean(v?.trim())
      ),
      hasPinnedFounderEmail: Object.entries(process.env).some(
        ([k, v]) => k.toLowerCase() === "founder_email" && Boolean(v?.trim())
      )
    },
    auditLogs: auditList.map(
      (a) => ({
        id: a.log.id,
        adminUserId: a.log.adminUserId,
        adminEmail: a.adminEmail ?? null,
        action: a.log.action,
        entityType: a.log.entityType,
        entityId: a.log.entityId,
        metadata: a.log.metadata ?? {},
        createdAt: a.log.createdAt.toISOString()
      })
    )
  };
}
async function adminVerifyOrganization(adminUserId, orgId, status, note) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.organizations).where(eq12(schema_exports.organizations.id, orgId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  const org = rows[0];
  await db.update(schema_exports.organizations).set({
    verificationStatus: status,
    verificationNote: note || null,
    verifiedBy: adminUserId,
    verifiedAt: status === "verified" ? /* @__PURE__ */ new Date() : null,
    updatedAt: /* @__PURE__ */ new Date()
  }).where(eq12(schema_exports.organizations.id, orgId));
  await createNotification({
    userId: org.ownerUserId,
    type: "organization_verification",
    title: status === "verified" ? "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0430" : status === "rejected" ? "\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0430" : "\u0421\u0442\u0430\u0442\u0443\u0441 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438 \u043E\u0431\u043D\u043E\u0432\u043B\u0451\u043D",
    body: status === "verified" ? `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \xAB${org.name}\xBB \u043F\u0440\u043E\u0448\u043B\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443 \u0441\u043E\u0437\u0434\u0430\u0442\u0435\u043B\u0435\u043C VolnaGO \u0438 \u0442\u0435\u043F\u0435\u0440\u044C \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0435\u0442\u0441\u044F \u0432 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u043E\u043C \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0435.` : note || `\u0421\u0442\u0430\u0442\u0443\u0441 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u0438 \xAB${org.name}\xBB \u0438\u0437\u043C\u0435\u043D\u0451\u043D \u043D\u0430 \xAB${status}\xBB.`,
    link: "/dashboard/organization"
  });
  await logAdminAction(adminUserId, "verify_organization", "organization", orgId, {
    organizationName: org.name,
    verificationStatus: status,
    note
  });
}
async function adminDeleteOrganization(adminUserId, orgId) {
  const db = await getDb();
  const rows = await db.select({
    org: schema_exports.organizations,
    ownerRole: schema_exports.users.role
  }).from(schema_exports.organizations).innerJoin(schema_exports.users, eq12(schema_exports.organizations.ownerUserId, schema_exports.users.id)).where(eq12(schema_exports.organizations.id, orgId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430", "ORG_NOT_FOUND");
  }
  const { org, ownerRole } = rows[0];
  await db.transaction(async (tx) => {
    await tx.delete(schema_exports.organizations).where(eq12(schema_exports.organizations.id, orgId));
    if (ownerRole === "organization") {
      await tx.delete(schema_exports.users).where(eq12(schema_exports.users.id, org.ownerUserId));
    }
  });
  await logAdminAction(adminUserId, "delete_organization", "organization", orgId, {
    organizationName: org.name,
    slug: org.slug
  });
}
async function adminModerateEvent(adminUserId, eventId, status, reason) {
  const db = await getDb();
  const rows = await db.select({
    event: schema_exports.events,
    orgOwnerId: schema_exports.organizations.ownerUserId
  }).from(schema_exports.events).innerJoin(schema_exports.organizations, eq12(schema_exports.events.organizationId, schema_exports.organizations.id)).where(eq12(schema_exports.events.id, eventId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E");
  await db.update(schema_exports.events).set({ status, updatedAt: /* @__PURE__ */ new Date() }).where(eq12(schema_exports.events.id, eventId));
  await createNotification({
    userId: rows[0].orgOwnerId,
    type: "event_moderated",
    title: "\u0418\u0437\u043C\u0435\u043D\u0451\u043D \u0441\u0442\u0430\u0442\u0443\u0441 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F \u043C\u043E\u0434\u0435\u0440\u0430\u0442\u043E\u0440\u043E\u043C",
    body: `\u0421\u0442\u0430\u0442\u0443\u0441 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F \xAB${rows[0].event.title}\xBB \u0438\u0437\u043C\u0435\u043D\u0451\u043D \u043D\u0430 \xAB${status}\xBB. ${reason}`.trim(),
    link: "/dashboard/organization"
  });
  await logAdminAction(adminUserId, "moderate_event", "event", eventId, {
    title: rows[0].event.title,
    status,
    reason
  });
}
async function adminToggleUserBlock(adminUserId, targetUserId, isBlocked, blockedReason) {
  if (adminUserId === targetUserId) {
    throw new HttpError(400, "\u041D\u0435\u043B\u044C\u0437\u044F \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430");
  }
  const db = await getDb();
  const rows = await db.select().from(schema_exports.users).where(eq12(schema_exports.users.id, targetUserId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u041F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  await db.transaction(async (tx) => {
    await tx.update(schema_exports.users).set({
      isBlocked,
      blockedReason: isBlocked ? blockedReason || "\u041D\u0430\u0440\u0443\u0448\u0435\u043D\u0438\u0435 \u043F\u0440\u0430\u0432\u0438\u043B \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u044B" : null,
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq12(schema_exports.users.id, targetUserId));
    if (isBlocked) {
      await tx.delete(schema_exports.sessions).where(eq12(schema_exports.sessions.userId, targetUserId));
    }
  });
  await logAdminAction(
    adminUserId,
    isBlocked ? "block_user" : "unblock_user",
    "user",
    targetUserId,
    { email: rows[0].email, blockedReason }
  );
}
async function adminModerateVolunteerHours(adminUserId, hoursId, status, note) {
  const db = await getDb();
  const rows = await db.select({
    hr: schema_exports.volunteerHours,
    eventTitle: schema_exports.events.title,
    orgName: schema_exports.organizations.name,
    orgOwnerId: schema_exports.organizations.ownerUserId
  }).from(schema_exports.volunteerHours).innerJoin(schema_exports.events, eq12(schema_exports.volunteerHours.eventId, schema_exports.events.id)).innerJoin(
    schema_exports.organizations,
    eq12(schema_exports.volunteerHours.organizationId, schema_exports.organizations.id)
  ).where(eq12(schema_exports.volunteerHours.id, hoursId)).limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, "\u0417\u0430\u043F\u0438\u0441\u044C \u043E \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u043A\u0438\u0445 \u0447\u0430\u0441\u0430\u0445 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430", "HOURS_NOT_FOUND");
  }
  const { hr, eventTitle, orgName, orgOwnerId } = rows[0];
  const now = /* @__PURE__ */ new Date();
  const certCode = status === "confirmed" ? hr.certificateCode || generateCertificateCode() : hr.certificateCode;
  const finalNote = note.trim() || (status === "rejected" ? "\u0410\u043D\u043D\u0443\u043B\u0438\u0440\u043E\u0432\u0430\u043D\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u044B" : "\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u044B");
  await db.transaction(async (tx) => {
    await tx.update(schema_exports.volunteerHours).set({
      status,
      note: finalNote,
      certificateCode: certCode,
      issuedAt: status === "confirmed" ? hr.issuedAt || now : hr.issuedAt,
      confirmedAt: status === "confirmed" ? now : null,
      updatedAt: now
    }).where(eq12(schema_exports.volunteerHours.id, hoursId));
    await tx.insert(schema_exports.volunteerHoursHistory).values({
      volunteerHoursId: hoursId,
      changedBy: adminUserId,
      fromStatus: hr.status,
      toStatus: status,
      hoursBefore: hr.hours,
      hoursAfter: hr.hours,
      note: finalNote
    });
  });
  await Promise.all([
    createNotification({
      userId: hr.volunteerUserId,
      type: status === "rejected" ? "hours_revoked" : "hours_restored",
      title: status === "rejected" ? "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u043A\u0438\u0445 \u0447\u0430\u0441\u043E\u0432 \u0430\u043D\u043D\u0443\u043B\u0438\u0440\u043E\u0432\u0430\u043D\u043E" : "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0432\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u043A\u0438\u0445 \u0447\u0430\u0441\u043E\u0432 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E",
      body: status === "rejected" ? `\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044F VolnaGO \u0430\u043D\u043D\u0443\u043B\u0438\u0440\u043E\u0432\u0430\u043B\u0430 \u043D\u0430\u0447\u0438\u0441\u043B\u0435\u043D\u0438\u0435 (${Number(hr.hours)} \u0447.) \u0437\u0430 \xAB${eventTitle}\xBB. \u041F\u0440\u0438\u0447\u0438\u043D\u0430: ${finalNote}` : `\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044F VolnaGO \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u043B\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 (${Number(hr.hours)} \u0447.) \u0437\u0430 \xAB${eventTitle}\xBB.`,
      link: "/dashboard/volunteer?tab=hours"
    }),
    createNotification({
      userId: orgOwnerId,
      type: status === "rejected" ? "hours_revoked" : "hours_restored",
      title: status === "rejected" ? "\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440 \u0430\u043D\u043D\u0443\u043B\u0438\u0440\u043E\u0432\u0430\u043B \u0437\u0430\u043F\u0438\u0441\u044C \u043E \u0447\u0430\u0441\u0430\u0445" : "\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440 \u0432\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u043B \u0437\u0430\u043F\u0438\u0441\u044C \u043E \u0447\u0430\u0441\u0430\u0445",
      body: `\u041C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u0435 \xAB${eventTitle}\xBB (${Number(hr.hours)} \u0447., \u043A\u043E\u0434 ${certCode || "\u2014"}). \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439: ${finalNote}`,
      link: "/dashboard/organization?tab=participants"
    })
  ]);
  await logAdminAction(
    adminUserId,
    status === "rejected" ? "revoke_volunteer_hours" : "restore_volunteer_hours",
    "volunteer_hours",
    hoursId,
    {
      eventTitle,
      organizationName: orgName,
      hours: Number(hr.hours),
      certificateCode: certCode,
      note: finalNote
    }
  );
}
async function adminModerateReview(adminUserId, reviewId, moderationStatus) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.reviews).where(eq12(schema_exports.reviews.id, reviewId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u041E\u0442\u0437\u044B\u0432 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  await db.update(schema_exports.reviews).set({ moderationStatus, updatedAt: /* @__PURE__ */ new Date() }).where(eq12(schema_exports.reviews.id, reviewId));
  await logAdminAction(adminUserId, "moderate_review", "review", reviewId, { moderationStatus });
}
async function adminResolveReport(adminUserId, reportId, status, resolutionNote) {
  const db = await getDb();
  const rows = await db.select().from(schema_exports.reports).where(eq12(schema_exports.reports.id, reportId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, "\u0416\u0430\u043B\u043E\u0431\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  await db.update(schema_exports.reports).set({
    status,
    resolutionNote: resolutionNote || null,
    resolvedBy: adminUserId,
    resolvedAt: status === "resolved" || status === "dismissed" ? /* @__PURE__ */ new Date() : null
  }).where(eq12(schema_exports.reports.id, reportId));
  await logAdminAction(adminUserId, "resolve_report", "report", reportId, {
    status,
    resolutionNote
  });
}
async function adminUpsertCategory(adminUserId, input) {
  const db = await getDb();
  const existing = await db.select().from(schema_exports.categories).where(eq12(schema_exports.categories.slug, input.slug)).limit(1);
  let record;
  if (existing.length > 0) {
    const [updated] = await db.update(schema_exports.categories).set({
      name: input.name,
      description: input.description,
      icon: input.icon,
      sortOrder: input.sortOrder,
      isActive: input.isActive
    }).where(eq12(schema_exports.categories.id, existing[0].id)).returning();
    record = updated;
  } else {
    const [created] = await db.insert(schema_exports.categories).values(input).returning();
    record = created;
  }
  await logAdminAction(adminUserId, "upsert_category", "category", record.id, {
    slug: record.slug,
    name: record.name,
    isActive: record.isActive
  });
  return {
    id: record.id,
    slug: record.slug,
    name: record.name,
    description: record.description,
    icon: record.icon,
    sortOrder: record.sortOrder,
    isActive: record.isActive
  };
}

// server/app.ts
import { eq as eq13 } from "drizzle-orm";
function matchPath(pathname, pattern) {
  const pParts = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  const tParts = pattern.replace(/\/+$/, "").split("/").filter(Boolean);
  if (pParts.length !== tParts.length) return null;
  const params = {};
  for (let i = 0; i < tParts.length; i++) {
    if (tParts[i].startsWith(":")) {
      params[tParts[i].slice(1)] = decodeURIComponent(pParts[i]);
    } else if (tParts[i] !== pParts[i]) {
      return null;
    }
  }
  return params;
}
async function handleApiRequest(req, res) {
  try {
    const method = (req.method || "GET").toUpperCase();
    const parsedUrl = new URL(req.url || "/", "http://localhost");
    let pathname = parsedUrl.pathname.replace(/\/+$/, "") || "/";
    if (pathname === "/api/index" && parsedUrl.searchParams.has("__path")) {
      const rewritten = parsedUrl.searchParams.get("__path") || "";
      pathname = `/api/${rewritten.replace(/^\/+/, "")}`.replace(/\/+$/, "");
      parsedUrl.searchParams.delete("__path");
    }
    const query = parsedUrl.searchParams;
    const ip = getClientIp(req.headers, req.socket?.remoteAddress);
    if (method === "GET" && pathname === "/api/health") {
      await getDb();
      return sendJson(res, 200, { status: "ok", service: "VolnaGO API" });
    }
    if (method === "GET" && pathname === "/api/auth/me") {
      const session = await getSessionUser(req);
      if (!session || session.isBlocked) {
        return sendJson(res, 200, { user: null });
      }
      const user = await getAuthUserById(session.userId);
      return sendJson(res, 200, { user });
    }
    if (method === "POST" && pathname === "/api/auth/register") {
      enforceRateLimit(`auth:register:${ip}`, { limit: 25, windowMs: 15 * 60 * 1e3 });
      const body = registerSchema.parse(await readJsonBody(req));
      const user = await registerUser(res, body, req.headers["user-agent"]);
      return sendJson(res, 201, { user });
    }
    if (method === "POST" && pathname === "/api/auth/login") {
      enforceRateLimit(`auth:login:${ip}`, { limit: 40, windowMs: 15 * 60 * 1e3 });
      const body = loginSchema.parse(await readJsonBody(req));
      const user = await loginUser(res, body, req.headers["user-agent"]);
      return sendJson(res, 200, { user });
    }
    if (method === "POST" && pathname === "/api/founder/authenticate") {
      enforceRateLimit(`founder:auth:${ip}`, { limit: 8, windowMs: 15 * 60 * 1e3 });
      const body = founderAuthSchema.parse(await readJsonBody(req));
      const user = await authenticateFounder(res, body, req.headers["user-agent"]);
      return sendJson(res, 200, { user });
    }
    if (method === "POST" && pathname === "/api/auth/logout") {
      await destroySession(req, res);
      return sendJson(res, 200, { ok: true });
    }
    if (method === "POST" && pathname === "/api/auth/forgot-password") {
      enforceRateLimit(`auth:forgot:${ip}`, { limit: 15, windowMs: 15 * 60 * 1e3 });
      const body = forgotPasswordSchema.parse(await readJsonBody(req));
      const result = await requestPasswordReset(body.email);
      return sendJson(res, 200, result);
    }
    if (method === "POST" && pathname === "/api/auth/reset-password") {
      enforceRateLimit(`auth:reset:${ip}`, { limit: 15, windowMs: 15 * 60 * 1e3 });
      const body = resetPasswordSchema.parse(await readJsonBody(req));
      await resetPassword(body.token, body.newPassword);
      return sendJson(res, 200, { ok: true, message: "\u041F\u0430\u0440\u043E\u043B\u044C \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u043E\u0431\u043D\u043E\u0432\u043B\u0451\u043D" });
    }
    if (method === "POST" && pathname === "/api/auth/change-password") {
      const user = await requireAuth(req);
      const body = changePasswordSchema.parse(await readJsonBody(req));
      await changePassword(user.userId, body.currentPassword, body.newPassword);
      return sendJson(res, 200, { ok: true, message: "\u041F\u0430\u0440\u043E\u043B\u044C \u0438\u0437\u043C\u0435\u043D\u0451\u043D" });
    }
    if (method === "GET" && pathname === "/api/public/stats") {
      const stats = await getPlatformStats();
      return sendJson(res, 200, stats);
    }
    if (method === "GET" && pathname === "/api/categories") {
      const categories2 = await listCategories(true);
      return sendJson(res, 200, { categories: categories2 });
    }
    if (method === "GET" && pathname === "/api/rating") {
      const entries = await getPublicRating(query.get("city") || void 0);
      return sendJson(res, 200, { entries });
    }
    let params = matchPath(pathname, "/api/certificates/verify/:code");
    if (params && method === "GET") {
      enforceRateLimit(`cert:verify:${ip}`, {
        limit: 40,
        windowMs: 5 * 60 * 1e3,
        message: "\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u043C\u043D\u043E\u0433\u043E \u043F\u0440\u043E\u0432\u0435\u0440\u043E\u043A \u043A\u043E\u0434\u043E\u0432. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u0447\u0435\u0440\u0435\u0437 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043C\u0438\u043D\u0443\u0442."
      });
      const certificate = await verifyCertificateByCode(params.code);
      return sendJson(res, 200, { certificate });
    }
    if (method === "GET" && pathname === "/api/events") {
      const data = await listEvents({
        search: query.get("search") || void 0,
        category: query.get("category") || void 0,
        city: query.get("city") || void 0,
        format: query.get("format") || void 0,
        dateFrom: query.get("dateFrom") || void 0,
        dateTo: query.get("dateTo") || void 0,
        organizationId: query.get("organizationId") || void 0,
        onlyAvailable: query.get("onlyAvailable") === "true",
        sort: query.get("sort") || void 0,
        status: query.get("status") || void 0,
        page: query.get("page") ? Number(query.get("page")) : 1,
        pageSize: query.get("pageSize") ? Number(query.get("pageSize")) : 12
      });
      return sendJson(res, 200, data);
    }
    if (method === "POST" && pathname === "/api/events") {
      const user = await requireRole(req, ["organization"]);
      const body = createEventSchema.parse(await readJsonBody(req));
      const event = await createEventForOrg(user.userId, body);
      return sendJson(res, 201, { event });
    }
    params = matchPath(pathname, "/api/events/:eventId/contacts");
    if (params && method === "GET") {
      const user = await requireAuth(req);
      enforceRateLimit(`contacts:${user.userId}`, { limit: 60, windowMs: 10 * 60 * 1e3 });
      const contacts = await getProtectedEventContacts(params.eventId, user);
      return sendJson(res, 200, { contacts });
    }
    params = matchPath(pathname, "/api/events/:eventId/apply");
    if (params && method === "POST") {
      const user = await requireRole(req, ["volunteer"]);
      enforceRateLimit(`apply:${user.userId}`, { limit: 25, windowMs: 10 * 60 * 1e3 });
      const body = createApplicationSchema.parse(await readJsonBody(req));
      const application = await applyToEvent(user.userId, params.eventId, body);
      return sendJson(res, 201, { application });
    }
    params = matchPath(pathname, "/api/events/:eventId/waitlist");
    if (params && method === "POST") {
      const user = await requireRole(req, ["volunteer"]);
      enforceRateLimit(`waitlist:${user.userId}`, { limit: 25, windowMs: 10 * 60 * 1e3 });
      const body = joinWaitlistSchema.parse(await readJsonBody(req));
      const entry = await joinEventWaitlist(user.userId, params.eventId, body);
      return sendJson(res, 201, { entry });
    }
    params = matchPath(pathname, "/api/events/:slugOrId");
    if (params && method === "GET") {
      const viewer = await getSessionUser(req);
      const event = await getEventBySlug(params.slugOrId, viewer);
      return sendJson(res, 200, { event });
    }
    if (params && method === "PATCH") {
      const user = await requireRole(req, ["organization"]);
      const body = updateEventSchema.parse(await readJsonBody(req));
      const event = await updateEventForOrg(user.userId, params.slugOrId, body);
      return sendJson(res, 200, { event });
    }
    if (params && method === "DELETE") {
      const user = await requireRole(req, ["organization"]);
      await deleteEventForOrg(user.userId, params.slugOrId);
      return sendJson(res, 200, { ok: true });
    }
    if (method === "GET" && pathname === "/api/organizations") {
      const organizations2 = await listOrganizations({
        search: query.get("search") || void 0,
        city: query.get("city") || void 0,
        focusArea: query.get("focusArea") || void 0,
        verificationStatus: query.get("verificationStatus") || void 0
      });
      return sendJson(res, 200, { organizations: organizations2 });
    }
    params = matchPath(pathname, "/api/organizations/:orgId/contacts");
    if (params && method === "GET") {
      const user = await requireAuth(req);
      enforceRateLimit(`contacts:${user.userId}`, { limit: 60, windowMs: 10 * 60 * 1e3 });
      const contacts = await getProtectedOrganizationContacts(params.orgId, user);
      return sendJson(res, 200, { contacts });
    }
    params = matchPath(pathname, "/api/organizations/:slug");
    if (params && method === "GET") {
      const viewer = await getSessionUser(req);
      const data = await getOrganizationBySlug(params.slug, viewer);
      return sendJson(res, 200, data);
    }
    if (method === "PATCH" && pathname === "/api/volunteer/profile") {
      const user = await requireRole(req, ["volunteer"]);
      const body = updateVolunteerProfileSchema.parse(await readJsonBody(req));
      const profile = await updateVolunteerProfile(user.userId, body);
      return sendJson(res, 200, { profile });
    }
    if (method === "GET" && pathname === "/api/volunteer/applications") {
      const user = await requireRole(req, ["volunteer"]);
      const applications2 = await listVolunteerApplications(user.userId);
      return sendJson(res, 200, { applications: applications2 });
    }
    params = matchPath(pathname, "/api/volunteer/applications/:applicationId/cancel");
    if (params && method === "POST") {
      const user = await requireRole(req, ["volunteer"]);
      await cancelVolunteerApplication(user.userId, params.applicationId);
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/volunteer/applications/:applicationId/checklist");
    if (params && method === "PATCH") {
      const user = await requireRole(req, ["volunteer"]);
      const body = updateChecklistSchema.parse(await readJsonBody(req));
      const checklistState = await updateParticipantChecklist(
        user.userId,
        params.applicationId,
        body.checklistState
      );
      return sendJson(res, 200, { checklistState });
    }
    if (method === "GET" && pathname === "/api/volunteer/waitlist") {
      const user = await requireRole(req, ["volunteer"]);
      const waitlist = await listVolunteerWaitlist(user.userId);
      return sendJson(res, 200, { waitlist });
    }
    params = matchPath(pathname, "/api/volunteer/waitlist/:waitlistId/cancel");
    if (params && method === "POST") {
      const user = await requireRole(req, ["volunteer"]);
      await cancelWaitlistEntry(user.userId, params.waitlistId);
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/volunteer/waitlist/:waitlistId/respond");
    if (params && method === "POST") {
      const user = await requireRole(req, ["volunteer"]);
      const body = respondWaitlistSchema.parse(await readJsonBody(req));
      const result = await respondToWaitlistInvitation(user.userId, params.waitlistId, body.accept);
      return sendJson(res, 200, result);
    }
    if (method === "GET" && pathname === "/api/volunteer/hours") {
      const user = await requireRole(req, ["volunteer"]);
      const hours = await listVolunteerHours(user.userId);
      return sendJson(res, 200, { hours });
    }
    if (method === "PATCH" && pathname === "/api/organization/profile") {
      const user = await requireRole(req, ["organization"]);
      const body = updateOrganizationSchema.parse(await readJsonBody(req));
      const organization = await updateOrganizationProfile(user.userId, body);
      return sendJson(res, 200, { organization });
    }
    if (method === "GET" && pathname === "/api/organization/events") {
      const user = await requireRole(req, ["organization"]);
      const db = await getDb();
      const orgRows = await db.select({ id: schema_exports.organizations.id }).from(schema_exports.organizations).where(eq13(schema_exports.organizations.ownerUserId, user.userId)).limit(1);
      if (orgRows.length === 0) return sendJson(res, 200, { items: [], total: 0 });
      const data = await listEvents({
        organizationId: orgRows[0].id,
        status: "all",
        includeArchived: true,
        page: 1,
        pageSize: 48,
        sort: "date_desc"
      });
      return sendJson(res, 200, data);
    }
    params = matchPath(pathname, "/api/organization/events/:eventId/export.csv");
    if (params && method === "GET") {
      const user = await requireRole(req, ["organization"]);
      const { filename, csv } = await exportEventParticipantsCsv(user.userId, params.eventId);
      setSecurityHeaders(res);
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Cache-Control", "no-store");
      res.end(csv);
      return;
    }
    if (method === "GET" && pathname === "/api/organization/applications") {
      const user = await requireRole(req, ["organization"]);
      const applications2 = await listOrganizationApplications(
        user.userId,
        query.get("eventId") || void 0,
        query.get("status") || void 0
      );
      return sendJson(res, 200, { applications: applications2 });
    }
    params = matchPath(pathname, "/api/organization/applications/:applicationId/review");
    if (params && method === "POST") {
      const user = await requireRole(req, ["organization"]);
      const body = reviewApplicationSchema.parse(await readJsonBody(req));
      await reviewApplicationByOrg(user.userId, params.applicationId, body.status, body.note);
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/organization/applications/:applicationId/attendance");
    if (params && method === "POST") {
      const user = await requireRole(req, ["organization"]);
      const body = confirmAttendanceSchema.parse(await readJsonBody(req));
      const nextStatus = body.attendanceStatus ?? (body.attended ? "present" : "absent");
      const result = await markAttendanceByOrg(
        user.userId,
        params.applicationId,
        nextStatus,
        body.note
      );
      return sendJson(res, 200, { ok: true, ...result });
    }
    if (method === "GET" && pathname === "/api/organization/waitlist") {
      const user = await requireRole(req, ["organization"]);
      const waitlist = await listOrganizationWaitlist(
        user.userId,
        query.get("eventId") || void 0
      );
      return sendJson(res, 200, { waitlist });
    }
    params = matchPath(pathname, "/api/organization/waitlist/:waitlistId/invite");
    if (params && method === "POST") {
      const user = await requireRole(req, ["organization"]);
      await inviteFromWaitlistByOrg(user.userId, params.waitlistId);
      return sendJson(res, 200, { ok: true });
    }
    if (method === "POST" && pathname === "/api/organization/hours/confirm") {
      const user = await requireRole(req, ["organization"]);
      const body = confirmHoursSchema.parse(await readJsonBody(req));
      const record = await confirmVolunteerHoursByOrg(user.userId, body);
      return sendJson(res, 200, { record });
    }
    if (method === "GET" && pathname === "/api/organization/volunteers") {
      const user = await requireRole(req, ["organization"]);
      const volunteers = await listPublicVolunteersForOrg(user.userId, {
        search: query.get("search") || void 0,
        city: query.get("city") || void 0,
        direction: query.get("direction") || void 0,
        skill: query.get("skill") || void 0,
        sort: query.get("sort") || void 0
      });
      return sendJson(res, 200, { volunteers });
    }
    if (method === "GET" && pathname === "/api/organization/invitations") {
      const user = await requireRole(req, ["organization"]);
      const invitations = await listOrganizationInvitations(user.userId);
      return sendJson(res, 200, { invitations });
    }
    if (method === "POST" && pathname === "/api/organization/invitations") {
      const user = await requireRole(req, ["organization"]);
      enforceRateLimit(`org:invite:${user.userId}`, { limit: 40, windowMs: 15 * 60 * 1e3 });
      const body = createInvitationSchema.parse(await readJsonBody(req));
      const invitation = await sendVolunteerInvitation(user.userId, body);
      return sendJson(res, 201, { invitation });
    }
    params = matchPath(pathname, "/api/organization/invitations/:invitationId");
    if (params && method === "DELETE") {
      const user = await requireRole(req, ["organization"]);
      await cancelOrganizationInvitation(user.userId, params.invitationId);
      return sendJson(res, 200, { ok: true });
    }
    if (method === "GET" && pathname === "/api/volunteer/invitations") {
      const user = await requireRole(req, ["volunteer"]);
      const invitations = await listVolunteerInvitations(user.userId);
      return sendJson(res, 200, { invitations });
    }
    params = matchPath(pathname, "/api/volunteer/invitations/:invitationId/respond");
    if (params && method === "POST") {
      const user = await requireRole(req, ["volunteer"]);
      const body = respondInvitationSchema.parse(await readJsonBody(req));
      const result = await respondToVolunteerInvitation(user.userId, params.invitationId, body.accept);
      return sendJson(res, 200, result);
    }
    if (method === "POST" && pathname === "/api/reviews") {
      const user = await requireRole(req, ["volunteer"]);
      const body = createReviewSchema.parse(await readJsonBody(req));
      const review = await createReview(user.userId, body);
      return sendJson(res, 201, { review });
    }
    if (method === "POST" && pathname === "/api/reports") {
      const user = await requireAuth(req);
      const body = createReportSchema.parse(await readJsonBody(req));
      const report = await createReport(user.userId, body);
      return sendJson(res, 201, { report });
    }
    if (method === "GET" && pathname === "/api/notifications") {
      const user = await requireAuth(req);
      const notifications2 = await getUserNotifications(user.userId);
      return sendJson(res, 200, { notifications: notifications2 });
    }
    if (method === "POST" && pathname === "/api/notifications/read-all") {
      const user = await requireAuth(req);
      await markAllNotificationsRead(user.userId);
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/notifications/:id/read");
    if (params && method === "POST") {
      const user = await requireAuth(req);
      await markNotificationRead(user.userId, params.id);
      return sendJson(res, 200, { ok: true });
    }
    if (method === "GET" && pathname === "/api/admin/overview") {
      await requireRole(req, ["admin"]);
      const overview = await getAdminOverview();
      return sendJson(res, 200, overview);
    }
    params = matchPath(pathname, "/api/admin/organizations/:orgId/verify");
    if (params && method === "POST") {
      const admin = await requireRole(req, ["admin"]);
      const body = adminVerifyOrgSchema.parse(await readJsonBody(req));
      await adminVerifyOrganization(
        admin.userId,
        params.orgId,
        body.verificationStatus,
        body.verificationNote
      );
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/admin/organizations/:orgId");
    if (params && method === "DELETE") {
      const admin = await requireRole(req, ["admin"]);
      await adminDeleteOrganization(admin.userId, params.orgId);
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/admin/events/:eventId/moderate");
    if (params && method === "POST") {
      const admin = await requireRole(req, ["admin"]);
      const body = adminModerateEventSchema.parse(await readJsonBody(req));
      await adminModerateEvent(admin.userId, params.eventId, body.status, body.reason);
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/admin/users/:userId/block");
    if (params && method === "POST") {
      const admin = await requireRole(req, ["admin"]);
      const body = adminBlockUserSchema.parse(await readJsonBody(req));
      await adminToggleUserBlock(admin.userId, params.userId, body.isBlocked, body.blockedReason);
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/admin/hours/:hoursId/moderate");
    if (params && method === "POST") {
      const admin = await requireRole(req, ["admin"]);
      const body = adminModerateHoursSchema.parse(await readJsonBody(req));
      await adminModerateVolunteerHours(admin.userId, params.hoursId, body.status, body.note);
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/admin/reviews/:reviewId/moderate");
    if (params && method === "POST") {
      const admin = await requireRole(req, ["admin"]);
      const body = adminModerateReviewSchema.parse(await readJsonBody(req));
      await adminModerateReview(admin.userId, params.reviewId, body.moderationStatus);
      return sendJson(res, 200, { ok: true });
    }
    params = matchPath(pathname, "/api/admin/reports/:reportId/resolve");
    if (params && method === "POST") {
      const admin = await requireRole(req, ["admin"]);
      const body = adminResolveReportSchema.parse(await readJsonBody(req));
      await adminResolveReport(admin.userId, params.reportId, body.status, body.resolutionNote);
      return sendJson(res, 200, { ok: true });
    }
    if (method === "POST" && pathname === "/api/admin/categories") {
      const admin = await requireRole(req, ["admin"]);
      const body = adminCategorySchema.parse(await readJsonBody(req));
      const category = await adminUpsertCategory(admin.userId, body);
      return sendJson(res, 200, { category });
    }
    throw new HttpError(404, "\u041C\u0430\u0440\u0448\u0440\u0443\u0442 API \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D", "NOT_FOUND");
  } catch (err) {
    handleRouteError(res, err);
  }
}
export {
  handleApiRequest
};
