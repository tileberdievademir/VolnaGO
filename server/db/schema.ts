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
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: text('password_hash'),
    authProviderId: varchar('auth_provider_id', { length: 255 }),
    role: varchar('role', { length: 32 }).notNull().default('volunteer'),
    isBlocked: boolean('is_blocked').notNull().default(false),
    blockedReason: text('blocked_reason'),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_users_role').on(table.role),
    check('chk_users_role', sql`${table.role} IN ('volunteer', 'organization', 'admin')`),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_sessions_user_id').on(table.userId),
    index('idx_sessions_expires_at').on(table.expiresAt),
  ],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_password_reset_user').on(table.userId)],
);

export const volunteerProfiles = pgTable(
  'volunteer_profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    displayName: varchar('display_name', { length: 120 }).notNull(),
    city: varchar('city', { length: 100 }).notNull().default('Бишкек'),
    bio: text('bio').notNull().default(''),
    interests: text('interests')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    skills: text('skills')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    volunteerDirections: text('volunteer_directions')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    avatarUrl: text('avatar_url'),
    isPublic: boolean('is_public').notNull().default(true),
    showInRating: boolean('show_in_rating').notNull().default(true),
    isMinor: boolean('is_minor').notNull().default(false),
    parentalConsentConfirmed: boolean('parental_consent_confirmed').notNull().default(false),
    guardianContactNote: text('guardian_contact_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_volunteer_profiles_city').on(table.city),
    index('idx_volunteer_profiles_rating').on(table.showInRating, table.isPublic),
  ],
);

export const organizations = pgTable(
  'organizations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerUserId: uuid('owner_user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 180 }).notNull(),
    slug: varchar('slug', { length: 200 }).notNull().unique(),
    description: text('description').notNull().default(''),
    mission: text('mission').notNull().default(''),
    focusAreas: text('focus_areas')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    organizationType: varchar('organization_type', { length: 80 }).notNull().default('НКО'),
    logoUrl: text('logo_url'),
    city: varchar('city', { length: 100 }).notNull().default('Бишкек'),
    address: varchar('address', { length: 255 }),
    website: varchar('website', { length: 255 }),
    socialLinks: jsonb('social_links').notNull().default(sql`'{}'::jsonb`),
    contactsPrivacy: varchar('contacts_privacy', { length: 32 }).notNull().default('accepted_only'),
    contactEmail: varchar('contact_email', { length: 255 }),
    contactPhone: varchar('contact_phone', { length: 60 }),
    verificationStatus: varchar('verification_status', { length: 32 }).notNull().default('pending'),
    verificationNote: text('verification_note'),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    verifiedBy: uuid('verified_by').references(() => users.id, { onDelete: 'set null' }),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_organizations_city').on(table.city),
    index('idx_organizations_verification').on(table.verificationStatus),
    check(
      'chk_organizations_verification',
      sql`${table.verificationStatus} IN ('pending', 'verified', 'rejected')`,
    ),
    check(
      'chk_organizations_contacts_privacy',
      sql`${table.contactsPrivacy} IN ('authenticated', 'accepted_only', 'hidden')`,
    ),
  ],
);

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: varchar('slug', { length: 64 }).notNull().unique(),
    name: varchar('name', { length: 120 }).notNull(),
    description: text('description').notNull().default(''),
    icon: varchar('icon', { length: 64 }).notNull().default('sparkles'),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_categories_active_order').on(table.isActive, table.sortOrder)],
);

export const events = pgTable(
  'events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 200 }).notNull(),
    slug: varchar('slug', { length: 220 }).notNull().unique(),
    description: text('description').notNull(),
    category: varchar('category', { length: 64 }).notNull(),
    format: varchar('format', { length: 32 }).notNull().default('offline'),
    city: varchar('city', { length: 100 }).notNull().default('Бишкек'),
    location: varchar('location', { length: 255 }).notNull(),
    meetingPoint: varchar('meeting_point', { length: 255 }).notNull().default(''),
    meetingLat: numeric('meeting_lat', { precision: 9, scale: 6 }),
    meetingLng: numeric('meeting_lng', { precision: 9, scale: 6 }),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    durationHours: numeric('duration_hours', { precision: 5, scale: 2 }).notNull(),
    capacity: integer('capacity').notNull(),
    requirements: text('requirements').notNull().default(''),
    whatToBring: text('what_to_bring').notNull().default(''),
    minAge: integer('min_age').notNull().default(14),
    requiresParentalConsent: boolean('requires_parental_consent').notNull().default(false),
    coordinatorName: varchar('coordinator_name', { length: 120 }),
    coordinatorPhone: varchar('coordinator_phone', { length: 40 }),
    coordinatorEmail: varchar('coordinator_email', { length: 255 }),
    coordinatorTelegram: varchar('coordinator_telegram', { length: 120 }),
    contactInfo: varchar('contact_info', { length: 255 }),
    imageUrl: text('image_url').notNull(),
    status: varchar('status', { length: 32 }).notNull().default('published'),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_events_org').on(table.organizationId),
    index('idx_events_category').on(table.category),
    index('idx_events_city').on(table.city),
    index('idx_events_status_start').on(table.status, table.startAt),
    check('chk_events_format', sql`${table.format} IN ('offline', 'online', 'hybrid')`),
    check(
      'chk_events_status',
      sql`${table.status} IN ('draft', 'published', 'cancelled', 'completed', 'archived', 'moderated_hidden')`,
    ),
    check('chk_events_capacity', sql`${table.capacity} > 0`),
    check('chk_events_duration', sql`${table.durationHours} > 0`),
    check('chk_events_dates', sql`${table.endAt} > ${table.startAt}`),
  ],
);

export const applications = pgTable(
  'applications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    volunteerUserId: uuid('volunteer_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: varchar('status', { length: 32 }).notNull().default('pending'),
    message: text('message').notNull().default(''),
    contactPhone: varchar('contact_phone', { length: 40 }),
    parentalConsentAccepted: boolean('parental_consent_accepted').notNull().default(false),
    attendanceConfirmed: boolean('attendance_confirmed').notNull().default(false),
    attendanceStatus: varchar('attendance_status', { length: 32 }).notNull().default('unmarked'),
    attendanceConfirmedAt: timestamp('attendance_confirmed_at', { withTimezone: true }),
    attendanceMarkedBy: uuid('attendance_marked_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    attendanceMarkedAt: timestamp('attendance_marked_at', { withTimezone: true }),
    checklistState: jsonb('checklist_state').notNull().default(sql`'{}'::jsonb`),
    reviewedBy: uuid('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('uq_applications_event_volunteer').on(table.eventId, table.volunteerUserId),
    index('idx_applications_volunteer').on(table.volunteerUserId),
    index('idx_applications_event_status').on(table.eventId, table.status),
    check(
      'chk_applications_status',
      sql`${table.status} IN ('pending', 'accepted', 'rejected', 'cancelled', 'withdrawn', 'completed', 'waitlisted')`,
    ),
    check(
      'chk_applications_attendance_status',
      sql`${table.attendanceStatus} IN ('unmarked', 'present', 'absent')`,
    ),
  ],
);

export const waitlistEntries = pgTable(
  'waitlist_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    volunteerUserId: uuid('volunteer_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    status: varchar('status', { length: 32 }).notNull().default('waiting'),
    message: text('message').notNull().default(''),
    contactPhone: varchar('contact_phone', { length: 40 }),
    invitedAt: timestamp('invited_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('uq_waitlist_event_volunteer').on(table.eventId, table.volunteerUserId),
    index('idx_waitlist_event_status_pos').on(table.eventId, table.status, table.position),
    check(
      'chk_waitlist_status',
      sql`${table.status} IN ('waiting', 'invited', 'accepted', 'declined', 'cancelled')`,
    ),
    check('chk_waitlist_position', sql`${table.position} > 0`),
  ],
);

export const applicationStatusHistory = pgTable(
  'application_status_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    changedBy: uuid('changed_by').references(() => users.id, { onDelete: 'set null' }),
    fieldChanged: varchar('field_changed', { length: 32 }).notNull().default('status'),
    fromValue: varchar('from_value', { length: 64 }),
    toValue: varchar('to_value', { length: 64 }).notNull(),
    note: text('note').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_app_history_app_id').on(table.applicationId, table.createdAt)],
);

export const volunteerHours = pgTable(
  'volunteer_hours',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    volunteerUserId: uuid('volunteer_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    applicationId: uuid('application_id')
      .unique()
      .references(() => applications.id, { onDelete: 'set null' }),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    hours: numeric('hours', { precision: 5, scale: 2 }).notNull(),
    status: varchar('status', { length: 32 }).notNull().default('pending'),
    note: text('note').notNull().default(''),
    certificateCode: varchar('certificate_code', { length: 40 }).unique(),
    issuedAt: timestamp('issued_at', { withTimezone: true }),
    participatedAt: timestamp('participated_at', { withTimezone: true }),
    confirmedBy: uuid('confirmed_by').references(() => users.id, { onDelete: 'set null' }),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('uq_volunteer_hours_user_event').on(table.volunteerUserId, table.eventId),
    index('idx_volunteer_hours_user_status').on(table.volunteerUserId, table.status),
    index('idx_volunteer_hours_org').on(table.organizationId),
    check('chk_volunteer_hours_status', sql`${table.status} IN ('pending', 'confirmed', 'rejected')`),
    check('chk_volunteer_hours_value', sql`${table.hours} > 0 AND ${table.hours} <= 24`),
  ],
);

export const volunteerHoursHistory = pgTable(
  'volunteer_hours_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    volunteerHoursId: uuid('volunteer_hours_id')
      .notNull()
      .references(() => volunteerHours.id, { onDelete: 'cascade' }),
    changedBy: uuid('changed_by').references(() => users.id, { onDelete: 'set null' }),
    fromStatus: varchar('from_status', { length: 32 }),
    toStatus: varchar('to_status', { length: 32 }).notNull(),
    hoursBefore: numeric('hours_before', { precision: 5, scale: 2 }),
    hoursAfter: numeric('hours_after', { precision: 5, scale: 2 }).notNull(),
    note: text('note').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_hours_history_id').on(table.volunteerHoursId, table.createdAt)],
);

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull(),
    moderationStatus: varchar('moderation_status', { length: 32 }).notNull().default('approved'),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('uq_reviews_author_event').on(table.authorUserId, table.eventId),
    index('idx_reviews_org_status').on(table.organizationId, table.moderationStatus),
    check('chk_reviews_rating', sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
    check(
      'chk_reviews_moderation',
      sql`${table.moderationStatus} IN ('pending', 'approved', 'hidden')`,
    ),
  ],
);

export const reports = pgTable(
  'reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reporterUserId: uuid('reporter_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    targetType: varchar('target_type', { length: 32 }).notNull(),
    targetId: uuid('target_id').notNull(),
    reason: varchar('reason', { length: 120 }).notNull(),
    details: text('details').notNull().default(''),
    status: varchar('status', { length: 32 }).notNull().default('open'),
    resolutionNote: text('resolution_note'),
    resolvedBy: uuid('resolved_by').references(() => users.id, { onDelete: 'set null' }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_reports_status').on(table.status),
    check(
      'chk_reports_target_type',
      sql`${table.targetType} IN ('event', 'organization', 'user', 'review')`,
    ),
    check(
      'chk_reports_status',
      sql`${table.status} IN ('open', 'in_review', 'resolved', 'dismissed')`,
    ),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 64 }).notNull(),
    title: varchar('title', { length: 200 }).notNull(),
    body: text('body').notNull(),
    link: varchar('link', { length: 255 }),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_notifications_user_read').on(table.userId, table.isRead, table.createdAt)],
);

export const adminAuditLogs = pgTable(
  'admin_audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    adminUserId: uuid('admin_user_id').references(() => users.id, { onDelete: 'set null' }),
    action: varchar('action', { length: 100 }).notNull(),
    entityType: varchar('entity_type', { length: 64 }).notNull(),
    entityId: varchar('entity_id', { length: 100 }),
    metadata: jsonb('metadata').notNull().default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_audit_created').on(table.createdAt)],
);

export const systemSettings = pgTable('system_settings', {
  key: varchar('key', { length: 100 }).primaryKey(),
  value: jsonb('value').notNull(),
  description: text('description').notNull().default(''),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const volunteerInvitations = pgTable(
  'volunteer_invitations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    volunteerUserId: uuid('volunteer_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    invitedByUserId: uuid('invited_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    message: text('message').notNull().default(''),
    status: varchar('status', { length: 24 }).notNull().default('pending'),
    respondedAt: timestamp('responded_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_invitations_org').on(table.organizationId, table.createdAt),
    index('idx_invitations_volunteer').on(table.volunteerUserId, table.status),
    index('idx_invitations_event_volunteer').on(table.eventId, table.volunteerUserId),
    check(
      'chk_invitations_status',
      sql`${table.status} IN ('pending', 'accepted', 'declined', 'cancelled')`,
    ),
  ],
);
