import { and, asc, desc, eq, gte, ilike, inArray, lte, ne, or, sql } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { HttpError } from '../utils/http';
import { uniqueSlug } from '../utils/slug';
import { createNotification } from './notifications.service';
import type {
  EventCardDTO,
  EventDetailDTO,
  PaginatedResponse,
  ProtectedContactsDTO,
  ReviewDTO,
  SocialLinks,
  WaitlistEntryDTO,
} from '../../shared/types';
import {
  getCategoryPhoto,
  type ApplicationStatus,
  type AttendanceStatus,
  type EventFormat,
  type EventStatus,
  type HoursStatus,
  type ReviewModerationStatus,
  type VerificationStatus,
  type WaitlistStatus,
} from '../../shared/constants';
import type { SessionContext } from '../auth/session';

export interface ListEventsParams {
  search?: string;
  category?: string;
  city?: string;
  format?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  status?: string;
  organizationId?: string;
  onlyAvailable?: boolean;
  includeArchived?: boolean;
  page?: number;
  pageSize?: number;
}

export async function listEvents(params: ListEventsParams): Promise<PaginatedResponse<EventCardDTO>> {
  const db = await getDb();
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.min(48, Math.max(1, Number(params.pageSize) || 12));
  const offset = (page - 1) * pageSize;

  const conditions = [];

  if (params.organizationId && params.organizationId !== 'all') {
    conditions.push(eq(schema.events.organizationId, params.organizationId));
  }

  if (params.status && params.status !== 'all') {
    conditions.push(eq(schema.events.status, params.status));
  } else if (!params.includeArchived) {
    conditions.push(inArray(schema.events.status, ['published', 'completed']));
  }

  // Public catalog strictly hides events from rejected organizations or blocked owners
  if (!params.includeArchived) {
    conditions.push(ne(schema.organizations.verificationStatus, 'rejected'));
    conditions.push(eq(schema.users.isBlocked, false));
  }

  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim()}%`;
    conditions.push(
      or(
        ilike(schema.events.title, q),
        ilike(schema.events.description, q),
        ilike(schema.events.location, q),
        ilike(schema.events.meetingPoint, q),
      ),
    );
  }

  if (params.category && params.category !== 'all') {
    conditions.push(eq(schema.events.category, params.category));
  }

  if (params.city && params.city !== 'all') {
    conditions.push(eq(schema.events.city, params.city));
  }

  if (params.format && params.format !== 'all') {
    conditions.push(eq(schema.events.format, params.format));
  }

  if (params.dateFrom) {
    const from = new Date(params.dateFrom);
    if (!Number.isNaN(from.getTime())) {
      conditions.push(gte(schema.events.startAt, from));
    }
  }

  if (params.dateTo) {
    const to = new Date(params.dateTo);
    if (!Number.isNaN(to.getTime())) {
      to.setHours(23, 59, 59, 999);
      conditions.push(lte(schema.events.startAt, to));
    }
  }

  // SQL-level availability filter (accepted/completed count < capacity)
  if (params.onlyAvailable) {
    conditions.push(
      sql`(SELECT count(*)::int FROM applications a WHERE a.event_id = ${schema.events.id} AND a.status IN ('accepted', 'completed')) < ${schema.events.capacity}`,
    );
    conditions.push(eq(schema.events.status, 'published'));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const countRows = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .innerJoin(schema.users, eq(schema.organizations.ownerUserId, schema.users.id))
    .where(whereClause);
  const total = countRows[0]?.total ?? 0;

  let orderBy = asc(schema.events.startAt);
  switch (params.sort) {
    case 'newest':
      orderBy = desc(schema.events.createdAt);
      break;
    case 'date_desc':
      orderBy = desc(schema.events.startAt);
      break;
    case 'duration_desc':
      orderBy = desc(schema.events.durationHours);
      break;
    case 'spots_desc':
      orderBy = desc(schema.events.capacity);
      break;
    default:
      orderBy = asc(schema.events.startAt);
  }

  const rows = await db
    .select({
      event: schema.events,
      orgName: schema.organizations.name,
      orgSlug: schema.organizations.slug,
      orgLogo: schema.organizations.logoUrl,
      orgVerification: schema.organizations.verificationStatus,
    })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .innerJoin(schema.users, eq(schema.organizations.ownerUserId, schema.users.id))
    .where(whereClause)
    .orderBy(orderBy)
    .limit(pageSize)
    .offset(offset);

  const eventIds = rows.map((r) => r.event.id);
  const acceptedMap = new Map<string, number>();
  const waitlistMap = new Map<string, number>();

  if (eventIds.length > 0) {
    const [counts, waitCounts] = await Promise.all([
      db
        .select({
          eventId: schema.applications.eventId,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.applications)
        .where(
          and(
            inArray(schema.applications.eventId, eventIds),
            inArray(schema.applications.status, ['accepted', 'completed']),
          ),
        )
        .groupBy(schema.applications.eventId),
      db
        .select({
          eventId: schema.waitlistEntries.eventId,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.waitlistEntries)
        .where(
          and(
            inArray(schema.waitlistEntries.eventId, eventIds),
            inArray(schema.waitlistEntries.status, ['waiting', 'invited']),
          ),
        )
        .groupBy(schema.waitlistEntries.eventId),
    ]);

    for (const c of counts) acceptedMap.set(c.eventId, c.count);
    for (const w of waitCounts) waitlistMap.set(w.eventId, w.count);
  }

  const includeOrgPrivateFields = Boolean(params.includeArchived);

  const items: EventCardDTO[] = rows.map((r) => {
    const acceptedCount = acceptedMap.get(r.event.id) ?? 0;
    return {
      id: r.event.id,
      organizationId: r.event.organizationId,
      organizationName: r.orgName,
      organizationSlug: r.orgSlug,
      organizationLogoUrl: r.orgLogo,
      organizationVerificationStatus: r.orgVerification as VerificationStatus,
      title: r.event.title,
      slug: r.event.slug,
      description: r.event.description,
      category: r.event.category,
      format: r.event.format as EventFormat,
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
      status: r.event.status as EventStatus,
      isDemo: r.event.isDemo,
      createdAt: r.event.createdAt.toISOString(),
    };
  });

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getProtectedEventContacts(
  eventId: string,
  _viewer: SessionContext,
): Promise<ProtectedContactsDTO> {
  const db = await getDb();
  const rows = await db
    .select({
      event: schema.events,
      org: schema.organizations,
    })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.events.id, eventId))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Мероприятие не найдено', 'EVENT_NOT_FOUND');
  }

  const { event, org } = rows[0];

  // Any authenticated user can view event & organization contacts
  return {
    allowed: true,
    coordinatorName: event.coordinatorName || null,
    coordinatorPhone: event.coordinatorPhone || org.contactPhone || null,
    coordinatorEmail: event.coordinatorEmail || org.contactEmail || null,
    coordinatorTelegram: event.coordinatorTelegram || null,
    contactInfo: event.contactInfo || null,
    organizationPhone: org.contactPhone || null,
    organizationEmail: org.contactEmail || null,
    socialLinks: (org.socialLinks as SocialLinks) || {},
  };
}

export async function getEventBySlug(
  slug: string,
  viewer: SessionContext | null,
): Promise<EventDetailDTO> {
  const db = await getDb();
  const rows = await db
    .select({
      event: schema.events,
      org: schema.organizations,
      ownerBlocked: schema.users.isBlocked,
    })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .innerJoin(schema.users, eq(schema.organizations.ownerUserId, schema.users.id))
    .where(eq(schema.events.slug, slug))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Мероприятие не найдено', 'EVENT_NOT_FOUND');
  }

  const { event, org, ownerBlocked } = rows[0];
  const isOwnerOrAdmin =
    viewer !== null && (viewer.role === 'admin' || viewer.userId === org.ownerUserId);

  if (
    (event.status === 'draft' ||
      event.status === 'moderated_hidden' ||
      org.verificationStatus === 'rejected' ||
      ownerBlocked) &&
    !isOwnerOrAdmin
  ) {
    throw new HttpError(404, 'Мероприятие не найдено', 'EVENT_NOT_FOUND');
  }

  const [acceptedRows, waitlistCountRows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, event.id),
          inArray(schema.applications.status, ['accepted', 'completed']),
        ),
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.waitlistEntries)
      .where(
        and(
          eq(schema.waitlistEntries.eventId, event.id),
          inArray(schema.waitlistEntries.status, ['waiting', 'invited']),
        ),
      ),
  ]);
  const acceptedCount = acceptedRows[0]?.count ?? 0;
  const waitlistCount = waitlistCountRows[0]?.count ?? 0;

  let myApplication = null;
  let myWaitlist: WaitlistEntryDTO | null = null;
  let isAcceptedApplicant = false;

  if (viewer && viewer.role === 'volunteer') {
    const [appRows, waitRows, vpRows] = await Promise.all([
      db
        .select()
        .from(schema.applications)
        .where(
          and(
            eq(schema.applications.eventId, event.id),
            eq(schema.applications.volunteerUserId, viewer.userId),
          ),
        )
        .limit(1),
      db
        .select()
        .from(schema.waitlistEntries)
        .where(
          and(
            eq(schema.waitlistEntries.eventId, event.id),
            eq(schema.waitlistEntries.volunteerUserId, viewer.userId),
          ),
        )
        .limit(1),
      db
        .select()
        .from(schema.volunteerProfiles)
        .where(eq(schema.volunteerProfiles.userId, viewer.userId))
        .limit(1),
    ]);

    const vp = vpRows[0];

    if (waitRows[0] && (waitRows[0].status === 'waiting' || waitRows[0].status === 'invited')) {
      const w = waitRows[0];
      myWaitlist = {
        id: w.id,
        eventId: event.id,
        eventTitle: event.title,
        eventSlug: event.slug,
        volunteerUserId: w.volunteerUserId,
        volunteerName: vp?.displayName ?? 'Волонтёр',
        volunteerCity: vp?.city ?? 'Бишкек',
        position: w.position,
        status: w.status as WaitlistStatus,
        message: w.message,
        invitedAt: w.invitedAt?.toISOString() ?? null,
        expiresAt: w.expiresAt?.toISOString() ?? null,
        createdAt: w.createdAt.toISOString(),
      };
    }

    if (appRows[0]) {
      const a = appRows[0];
      if (a.status === 'accepted' || a.status === 'completed') {
        isAcceptedApplicant = true;
      }

      const hrsRows = await db
        .select()
        .from(schema.volunteerHours)
        .where(eq(schema.volunteerHours.applicationId, a.id))
        .limit(1);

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
        eventStatus: event.status as EventStatus,
        organizationName: org.name,
        organizationSlug: org.slug,
        volunteerUserId: a.volunteerUserId,
        volunteerName: vp?.displayName ?? 'Волонтёр',
        volunteerCity: vp?.city ?? 'Бишкек',
        volunteerAvatarUrl: vp?.avatarUrl ?? null,
        contactPhone: a.contactPhone,
        coordinatorSummary: isAcceptedApplicant
          ? {
              name: event.coordinatorName || null,
              phone: event.coordinatorPhone || org.contactPhone || null,
              email: event.coordinatorEmail || org.contactEmail || null,
              telegram: event.coordinatorTelegram || null,
              note: event.contactInfo || null,
            }
          : null,
        status: a.status as ApplicationStatus,
        message: a.message,
        parentalConsentAccepted: a.parentalConsentAccepted,
        attendanceConfirmed: a.attendanceConfirmed,
        attendanceStatus: a.attendanceStatus as AttendanceStatus,
        attendanceConfirmedAt: a.attendanceConfirmedAt?.toISOString() ?? null,
        checklistState: (a.checklistState as Record<string, boolean>) || {},
        hoursRecord: hrsRows[0]
          ? {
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
              status: hrsRows[0].status as HoursStatus,
              note: hrsRows[0].note,
              certificateCode: hrsRows[0].certificateCode ?? null,
              issuedAt: hrsRows[0].issuedAt?.toISOString() ?? null,
              participatedAt: hrsRows[0].participatedAt?.toISOString() ?? null,
              confirmedAt: hrsRows[0].confirmedAt?.toISOString() ?? null,
              isDemo: hrsRows[0].isDemo,
              createdAt: hrsRows[0].createdAt.toISOString(),
            }
          : null,
        isDemo: a.isDemo,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
      };
    }
  }

  const canRevealContacts = viewer !== null;

  const reviewRows = await db
    .select({
      review: schema.reviews,
      authorName: schema.volunteerProfiles.displayName,
      authorAvatar: schema.volunteerProfiles.avatarUrl,
    })
    .from(schema.reviews)
    .leftJoin(
      schema.volunteerProfiles,
      eq(schema.reviews.authorUserId, schema.volunteerProfiles.userId),
    )
    .where(
      and(
        eq(schema.reviews.eventId, event.id),
        eq(schema.reviews.moderationStatus, 'approved'),
      ),
    )
    .orderBy(desc(schema.reviews.createdAt));

  const reviewsList: ReviewDTO[] = reviewRows.map((r) => ({
    id: r.review.id,
    authorUserId: r.review.authorUserId,
    authorName: r.authorName ?? 'Волонтёр',
    authorAvatarUrl: r.authorAvatar ?? null,
    organizationId: r.review.organizationId,
    eventId: r.review.eventId,
    rating: r.review.rating,
    comment: r.review.comment,
    moderationStatus: r.review.moderationStatus as ReviewModerationStatus,
    isDemo: r.review.isDemo,
    createdAt: r.review.createdAt.toISOString(),
  }));

  return {
    id: event.id,
    organizationId: event.organizationId,
    organizationName: org.name,
    organizationSlug: org.slug,
    organizationLogoUrl: org.logoUrl,
    organizationVerificationStatus: org.verificationStatus as VerificationStatus,
    title: event.title,
    slug: event.slug,
    description: event.description,
    category: event.category,
    format: event.format as EventFormat,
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
    status: event.status as EventStatus,
    isDemo: event.isDemo,
    createdAt: event.createdAt.toISOString(),
    myApplication,
    myWaitlist,
    canRevealContacts,
    organizationSocialLinks: (org.socialLinks as SocialLinks) || {},
    reviews: reviewsList,
  };
}

export async function createEventForOrg(
  ownerUserId: string,
  input: {
    title: string;
    description: string;
    category: string;
    format: EventFormat;
    city: string;
    location: string;
    meetingPoint: string;
    meetingLat?: number | null;
    meetingLng?: number | null;
    startAt: string;
    endAt: string;
    durationHours: number;
    capacity: number;
    requirements: string;
    whatToBring: string;
    minAge: number;
    requiresParentalConsent: boolean;
    coordinatorName: string;
    coordinatorPhone?: string | null;
    coordinatorEmail?: string | null;
    coordinatorTelegram: string;
    contactInfo: string;
    imageUrl: string;
    status: 'draft' | 'published';
  },
): Promise<EventCardDTO> {
  const db = await getDb();
  const orgRows = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.ownerUserId, ownerUserId))
    .limit(1);

  if (orgRows.length === 0) {
    throw new HttpError(404, 'Профиль организации не найден');
  }

  const org = orgRows[0];
  const slug = uniqueSlug(input.title);
  const defaultImg = getCategoryPhoto(input.category);

  const [created] = await db
    .insert(schema.events)
    .values({
      organizationId: org.id,
      title: input.title,
      slug,
      description: input.description,
      category: input.category,
      format: input.format,
      city: input.city,
      location: input.location,
      meetingPoint: input.meetingPoint || '',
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
      isDemo: false,
    })
    .returning();

  return {
    id: created.id,
    organizationId: org.id,
    organizationName: org.name,
    organizationSlug: org.slug,
    organizationLogoUrl: org.logoUrl,
    organizationVerificationStatus: org.verificationStatus as VerificationStatus,
    title: created.title,
    slug: created.slug,
    description: created.description,
    category: created.category,
    format: created.format as EventFormat,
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
    status: created.status as EventStatus,
    isDemo: created.isDemo,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function updateEventForOrg(
  ownerUserId: string,
  eventId: string,
  input: Record<string, unknown>,
): Promise<EventCardDTO> {
  const db = await getDb();
  const rows = await db
    .select({
      event: schema.events,
      org: schema.organizations,
    })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.events.id, eventId))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Мероприятие не найдено', 'EVENT_NOT_FOUND');
  }

  const { event, org } = rows[0];
  if (org.ownerUserId !== ownerUserId) {
    throw new HttpError(403, 'Вы можете редактировать только собственные мероприятия', 'FORBIDDEN');
  }

  const updateFields: Record<string, unknown> = { updatedAt: new Date() };
  if (input.title !== undefined) updateFields.title = input.title;
  if (input.description !== undefined) updateFields.description = input.description;
  if (input.category !== undefined) updateFields.category = input.category;
  if (input.format !== undefined) updateFields.format = input.format;
  if (input.city !== undefined) updateFields.city = input.city;
  if (input.location !== undefined) updateFields.location = input.location;
  if (input.meetingPoint !== undefined) updateFields.meetingPoint = input.meetingPoint;
  if (input.meetingLat !== undefined)
    updateFields.meetingLat = input.meetingLat === null ? null : Number(input.meetingLat).toFixed(6);
  if (input.meetingLng !== undefined)
    updateFields.meetingLng = input.meetingLng === null ? null : Number(input.meetingLng).toFixed(6);
  if (input.startAt !== undefined) updateFields.startAt = new Date(String(input.startAt));
  if (input.endAt !== undefined) updateFields.endAt = new Date(String(input.endAt));
  if (input.durationHours !== undefined)
    updateFields.durationHours = Number(input.durationHours).toFixed(2);
  if (input.capacity !== undefined) updateFields.capacity = Number(input.capacity);
  if (input.requirements !== undefined) updateFields.requirements = input.requirements;
  if (input.whatToBring !== undefined) updateFields.whatToBring = input.whatToBring;
  if (input.minAge !== undefined) updateFields.minAge = Number(input.minAge);
  if (input.requiresParentalConsent !== undefined)
    updateFields.requiresParentalConsent = Boolean(input.requiresParentalConsent);
  if (input.coordinatorName !== undefined) updateFields.coordinatorName = input.coordinatorName || null;
  if (input.coordinatorPhone !== undefined) updateFields.coordinatorPhone = input.coordinatorPhone || null;
  if (input.coordinatorEmail !== undefined) updateFields.coordinatorEmail = input.coordinatorEmail || null;
  if (input.coordinatorTelegram !== undefined) updateFields.coordinatorTelegram = input.coordinatorTelegram || null;
  if (input.contactInfo !== undefined) updateFields.contactInfo = input.contactInfo || null;
  if (input.imageUrl !== undefined) {
    const nextImg = String(input.imageUrl).trim();
    updateFields.imageUrl = nextImg || getCategoryPhoto(String(input.category || event.category));
  }
  if (input.status !== undefined) updateFields.status = input.status;

  const finalStart = (updateFields.startAt as Date | undefined) ?? event.startAt;
  const finalEnd = (updateFields.endAt as Date | undefined) ?? event.endAt;
  if (finalEnd.getTime() <= finalStart.getTime()) {
    throw new HttpError(400, 'Время окончания должно быть позже времени начала', 'INVALID_DATES');
  }

  if (updateFields.capacity !== undefined) {
    const acceptedRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, eventId),
          inArray(schema.applications.status, ['accepted', 'completed']),
        ),
      );
    const currentAccepted = acceptedRows[0]?.count ?? 0;
    if (Number(updateFields.capacity) < currentAccepted) {
      throw new HttpError(
        400,
        `Нельзя уменьшить лимит мест ниже уже одобренных участников (${currentAccepted})`,
        'CAPACITY_BELOW_ACCEPTED',
      );
    }
  }

  const [updated] = await db
    .update(schema.events)
    .set(updateFields)
    .where(eq(schema.events.id, eventId))
    .returning();

  // Targeted notifications when date/time, location, meeting point, or status changed
  const dateChanged =
    updated.startAt.getTime() !== event.startAt.getTime() ||
    updated.endAt.getTime() !== event.endAt.getTime();
  const locationChanged =
    updated.location !== event.location || updated.meetingPoint !== event.meetingPoint;
  const isCancelled = updated.status === 'cancelled' && event.status !== 'cancelled';

  if (dateChanged || locationChanged || isCancelled) {
    const activeApps = await db
      .select({ volunteerUserId: schema.applications.volunteerUserId })
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, eventId),
          inArray(schema.applications.status, ['pending', 'accepted']),
        ),
      );

    for (const app of activeApps) {
      let type = 'event_updated';
      let title = 'Изменены детали мероприятия';
      let body = `Организация «${org.name}» обновила информацию по мероприятию «${updated.title}».`;

      if (isCancelled) {
        type = 'event_cancelled';
        title = 'Мероприятие отменено';
        body = `Организация «${org.name}» отменила мероприятие «${updated.title}».`;
      } else if (dateChanged && locationChanged) {
        type = 'event_rescheduled';
        title = 'Изменены дата и место мероприятия';
        body = `Для «${updated.title}» обновлены дата/время и место проведения. Проверьте карточку события.`;
      } else if (dateChanged) {
        type = 'event_date_changed';
        title = 'Изменена дата или время мероприятия';
        body = `Организация обновила расписание «${updated.title}». Проверьте новое время проведения.`;
      } else if (locationChanged) {
        type = 'event_location_changed';
        title = 'Изменено место проведения';
        body = `Обновлены адрес или точка сбора для «${updated.title}». Проверьте новые детали.`;
      }

      await createNotification({
        userId: app.volunteerUserId,
        type,
        title,
        body,
        link: `/events/${updated.slug}`,
      });
    }

    if (isCancelled) {
      // Cancel pending invitations & waiting/invited waitlist entries cleanly when event is cancelled
      const [cancelledWaitlist, cancelledInvites] = await Promise.all([
        db
          .update(schema.waitlistEntries)
          .set({ status: 'cancelled', updatedAt: new Date() })
          .where(
            and(
              eq(schema.waitlistEntries.eventId, eventId),
              inArray(schema.waitlistEntries.status, ['waiting', 'invited']),
            ),
          )
          .returning({ volunteerUserId: schema.waitlistEntries.volunteerUserId }),
        db
          .update(schema.volunteerInvitations)
          .set({ status: 'cancelled', updatedAt: new Date() })
          .where(
            and(
              eq(schema.volunteerInvitations.eventId, eventId),
              eq(schema.volunteerInvitations.status, 'pending'),
            ),
          )
          .returning({ volunteerUserId: schema.volunteerInvitations.volunteerUserId }),
      ]);

      const notifiedAlready = new Set(activeApps.map((a) => a.volunteerUserId));
      for (const extra of [...cancelledWaitlist, ...cancelledInvites]) {
        if (notifiedAlready.has(extra.volunteerUserId)) continue;
        notifiedAlready.add(extra.volunteerUserId);
        await createNotification({
          userId: extra.volunteerUserId,
          type: 'event_cancelled',
          title: 'Мероприятие отменено',
          body: `Организация «${org.name}» отменила мероприятие «${updated.title}».`,
          link: `/events/${updated.slug}`,
        });
      }
    }
  }

  const [acceptedRows, waitlistRows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, eventId),
          inArray(schema.applications.status, ['accepted', 'completed']),
        ),
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.waitlistEntries)
      .where(
        and(
          eq(schema.waitlistEntries.eventId, eventId),
          inArray(schema.waitlistEntries.status, ['waiting', 'invited']),
        ),
      ),
  ]);
  const acceptedCount = acceptedRows[0]?.count ?? 0;

  return {
    id: updated.id,
    organizationId: org.id,
    organizationName: org.name,
    organizationSlug: org.slug,
    organizationLogoUrl: org.logoUrl,
    organizationVerificationStatus: org.verificationStatus as VerificationStatus,
    title: updated.title,
    slug: updated.slug,
    description: updated.description,
    category: updated.category,
    format: updated.format as EventFormat,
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
    status: updated.status as EventStatus,
    isDemo: updated.isDemo,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function deleteEventForOrg(ownerUserId: string, eventId: string): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select({
      event: schema.events,
      org: schema.organizations,
    })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.events.id, eventId))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Мероприятие не найдено', 'EVENT_NOT_FOUND');
  }

  if (rows[0].org.ownerUserId !== ownerUserId) {
    throw new HttpError(403, 'Вы можете удалять только собственные мероприятия', 'FORBIDDEN');
  }

  // Protect volunteer hour history: events with confirmed hours must be archived, not deleted
  const confirmedHours = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.volunteerHours)
    .where(
      and(
        eq(schema.volunteerHours.eventId, eventId),
        eq(schema.volunteerHours.status, 'confirmed'),
      ),
    );
  if ((confirmedHours[0]?.count ?? 0) > 0) {
    throw new HttpError(
      409,
      'Нельзя удалить мероприятие с подтверждёнными часами волонтёров. Переведите его в архив.',
      'HAS_CONFIRMED_HOURS',
    );
  }

  await db.delete(schema.events).where(eq(schema.events.id, eventId));
}
