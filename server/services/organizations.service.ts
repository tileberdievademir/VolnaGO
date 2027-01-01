import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { HttpError } from '../utils/http';
import type {
  EventCardDTO,
  OrganizationSummaryDTO,
  ProtectedContactsDTO,
  ReviewDTO,
  SocialLinks,
} from '../../shared/types';
import type {
  ContactsPrivacyMode,
  EventFormat,
  EventStatus,
  ReviewModerationStatus,
  VerificationStatus,
} from '../../shared/constants';
import type { SessionContext } from '../auth/session';

export async function listOrganizations(params: {
  search?: string;
  city?: string;
  focusArea?: string;
  verificationStatus?: string;
}): Promise<OrganizationSummaryDTO[]> {
  const db = await getDb();
  // Public directory strictly shows only verified organizations with active (non-blocked) owners
  const conditions = [
    eq(schema.organizations.verificationStatus, 'verified'),
    eq(schema.users.isBlocked, false),
  ];

  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim()}%`;
    conditions.push(
      or(
        ilike(schema.organizations.name, q),
        ilike(schema.organizations.description, q),
        ilike(schema.organizations.mission, q),
      )!,
    );
  }

  if (params.city && params.city !== 'all') {
    conditions.push(eq(schema.organizations.city, params.city));
  }

  if (params.focusArea && params.focusArea !== 'all') {
    conditions.push(sql`${params.focusArea} = ANY(${schema.organizations.focusAreas})`);
  }

  const rows = await db
    .select({ org: schema.organizations })
    .from(schema.organizations)
    .innerJoin(schema.users, eq(schema.organizations.ownerUserId, schema.users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.organizations.createdAt));

  if (rows.length === 0) return [];

  const orgRows = rows.map((r) => r.org);
  const orgIds = orgRows.map((o) => o.id);

  const eventCounts = await db
    .select({
      organizationId: schema.events.organizationId,
      count: sql<number>`count(*)::int`,
    })
    .from(schema.events)
    .where(
      and(
        inArray(schema.events.organizationId, orgIds),
        inArray(schema.events.status, ['published', 'completed']),
      ),
    )
    .groupBy(schema.events.organizationId);

  const reviewStats = await db
    .select({
      organizationId: schema.reviews.organizationId,
      avg: sql<number>`round(avg(${schema.reviews.rating})::numeric, 1)::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(schema.reviews)
    .where(
      and(
        inArray(schema.reviews.organizationId, orgIds),
        eq(schema.reviews.moderationStatus, 'approved'),
      ),
    )
    .groupBy(schema.reviews.organizationId);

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
      socialLinks: (o.socialLinks as SocialLinks) || {},
      contactsPrivacy: o.contactsPrivacy as ContactsPrivacyMode,
      // Public listing NEVER returns direct phone/email
      verificationStatus: o.verificationStatus as VerificationStatus,
      isDemo: o.isDemo,
      eventsCount: eventCountMap.get(o.id) ?? 0,
      averageRating: rev ? rev.avg : null,
      reviewsCount: rev ? rev.count : 0,
      createdAt: o.createdAt.toISOString(),
    };
  });
}

export async function getProtectedOrganizationContacts(
  orgId: string,
  _viewer: SessionContext,
): Promise<ProtectedContactsDTO> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, orgId))
    .limit(1);
  if (rows.length === 0) throw new HttpError(404, 'Организация не найдена');

  const org = rows[0];

  // Any authenticated user can view organization contacts
  return {
    allowed: true,
    coordinatorName: null,
    coordinatorPhone: org.contactPhone || null,
    coordinatorEmail: org.contactEmail || null,
    coordinatorTelegram: null,
    contactInfo: null,
    organizationPhone: org.contactPhone || null,
    organizationEmail: org.contactEmail || null,
    socialLinks: (org.socialLinks as SocialLinks) || {},
  };
}

export async function getOrganizationBySlug(
  slug: string,
  viewer: SessionContext | null = null,
): Promise<{
  organization: OrganizationSummaryDTO;
  events: EventCardDTO[];
  reviews: ReviewDTO[];
}> {
  const db = await getDb();
  const normalizedSlug = slug.replace(/-demo$/, '');
  const rows = await db
    .select({ org: schema.organizations, ownerBlocked: schema.users.isBlocked })
    .from(schema.organizations)
    .innerJoin(schema.users, eq(schema.organizations.ownerUserId, schema.users.id))
    .where(or(eq(schema.organizations.slug, slug), eq(schema.organizations.slug, normalizedSlug)))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Организация не найдена', 'ORG_NOT_FOUND');
  }

  const { org: o, ownerBlocked } = rows[0];
  const isOwnerOrAdmin =
    viewer !== null && (viewer.role === 'admin' || viewer.userId === o.ownerUserId);
  if ((o.verificationStatus === 'rejected' || ownerBlocked) && !isOwnerOrAdmin) {
    throw new HttpError(404, 'Организация не найдена', 'ORG_NOT_FOUND');
  }

  const evRows = await db
    .select()
    .from(schema.events)
    .where(
      and(
        eq(schema.events.organizationId, o.id),
        inArray(schema.events.status, ['published', 'completed']),
      ),
    )
    .orderBy(desc(schema.events.startAt));

  const evIds = evRows.map((e) => e.id);
  const acceptedMap = new Map<string, number>();
  if (evIds.length > 0) {
    const counts = await db
      .select({
        eventId: schema.applications.eventId,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.applications)
      .where(
        and(
          inArray(schema.applications.eventId, evIds),
          inArray(schema.applications.status, ['accepted', 'completed']),
        ),
      )
      .groupBy(schema.applications.eventId);
    for (const c of counts) acceptedMap.set(c.eventId, c.count);
  }

  const eventsList: EventCardDTO[] = evRows.map((e) => {
    const acceptedCount = acceptedMap.get(e.id) ?? 0;
    return {
      id: e.id,
      organizationId: o.id,
      organizationName: o.name,
      organizationSlug: o.slug,
      organizationLogoUrl: o.logoUrl,
      organizationVerificationStatus: o.verificationStatus as VerificationStatus,
      title: e.title,
      slug: e.slug,
      description: e.description,
      category: e.category,
      format: e.format as EventFormat,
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
      status: e.status as EventStatus,
      isDemo: e.isDemo,
      createdAt: e.createdAt.toISOString(),
    };
  });

  const revRows = await db
    .select({
      review: schema.reviews,
      authorName: schema.volunteerProfiles.displayName,
      authorAvatar: schema.volunteerProfiles.avatarUrl,
      eventTitle: schema.events.title,
    })
    .from(schema.reviews)
    .leftJoin(
      schema.volunteerProfiles,
      eq(schema.reviews.authorUserId, schema.volunteerProfiles.userId),
    )
    .leftJoin(schema.events, eq(schema.reviews.eventId, schema.events.id))
    .where(
      and(
        eq(schema.reviews.organizationId, o.id),
        eq(schema.reviews.moderationStatus, 'approved'),
      ),
    )
    .orderBy(desc(schema.reviews.createdAt));

  const reviewsList: ReviewDTO[] = revRows.map((r) => ({
    id: r.review.id,
    authorUserId: r.review.authorUserId,
    authorName: r.authorName ?? 'Волонтёр',
    authorAvatarUrl: r.authorAvatar ?? null,
    organizationId: o.id,
    organizationName: o.name,
    eventId: r.review.eventId,
    eventTitle: r.eventTitle ?? undefined,
    rating: r.review.rating,
    comment: r.review.comment,
    moderationStatus: r.review.moderationStatus as ReviewModerationStatus,
    isDemo: r.review.isDemo,
    createdAt: r.review.createdAt.toISOString(),
  }));

  const avg =
    reviewsList.length > 0
      ? Number(
          (reviewsList.reduce((acc, r) => acc + r.rating, 0) / reviewsList.length).toFixed(1),
        )
      : null;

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
      socialLinks: (o.socialLinks as SocialLinks) || {},
      contactsPrivacy: o.contactsPrivacy as ContactsPrivacyMode,
      verificationStatus: o.verificationStatus as VerificationStatus,
      isDemo: o.isDemo,
      eventsCount: eventsList.length,
      averageRating: avg,
      reviewsCount: reviewsList.length,
      createdAt: o.createdAt.toISOString(),
    },
    events: eventsList,
    reviews: reviewsList,
  };
}

export async function updateOrganizationProfile(
  ownerUserId: string,
  input: Record<string, unknown>,
): Promise<OrganizationSummaryDTO> {
  const db = await getDb();
  const orgRows = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.ownerUserId, ownerUserId))
    .limit(1);

  if (orgRows.length === 0) {
    throw new HttpError(404, 'Организация не найдена');
  }

  const updateFields: Record<string, unknown> = { updatedAt: new Date() };
  const allowedKeys = [
    'name',
    'description',
    'mission',
    'focusAreas',
    'organizationType',
    'logoUrl',
    'city',
    'address',
    'website',
    'socialLinks',
    'contactsPrivacy',
    'contactEmail',
    'contactPhone',
  ];
  for (const key of allowedKeys) {
    if (input[key] !== undefined) {
      updateFields[key] = input[key] === '' ? null : input[key];
    }
  }

  const [updated] = await db
    .update(schema.organizations)
    .set(updateFields)
    .where(eq(schema.organizations.id, orgRows[0].id))
    .returning();

  const evCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.events)
    .where(eq(schema.events.organizationId, updated.id));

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
    socialLinks: (updated.socialLinks as SocialLinks) || {},
    contactsPrivacy: updated.contactsPrivacy as ContactsPrivacyMode,
    contactEmail: updated.contactEmail,
    contactPhone: updated.contactPhone,
    verificationStatus: updated.verificationStatus as VerificationStatus,
    verificationNote: updated.verificationNote,
    isDemo: updated.isDemo,
    eventsCount: evCount[0]?.count ?? 0,
    averageRating: null,
    reviewsCount: 0,
    createdAt: updated.createdAt.toISOString(),
  };
}
