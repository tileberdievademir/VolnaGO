import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { HttpError } from '../utils/http';
import { createNotification } from './notifications.service';
import type { PublicVolunteerDTO, VolunteerInvitationDTO } from '../../shared/types';
import type { InvitationStatus } from '../../shared/constants';

async function getOrgByOwner(ownerUserId: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.ownerUserId, ownerUserId))
    .limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, 'Профиль организации не найден', 'ORG_NOT_FOUND');
  }
  return rows[0];
}

export async function listPublicVolunteersForOrg(
  ownerUserId: string,
  params: {
    search?: string;
    city?: string;
    direction?: string;
    skill?: string;
    sort?: string;
  },
): Promise<PublicVolunteerDTO[]> {
  const db = await getDb();
  const org = await getOrgByOwner(ownerUserId);

  // Load all public, non-blocked volunteer profiles (never returns email, phone, or private notes)
  const rows = await db
    .select({
      profile: schema.volunteerProfiles,
      userCreatedAt: schema.users.createdAt,
    })
    .from(schema.volunteerProfiles)
    .innerJoin(schema.users, eq(schema.volunteerProfiles.userId, schema.users.id))
    .where(
      and(
        eq(schema.users.role, 'volunteer'),
        eq(schema.users.isBlocked, false),
        eq(schema.volunteerProfiles.isPublic, true),
        sql`(${schema.volunteerProfiles.isMinor} = false OR ${schema.volunteerProfiles.parentalConsentConfirmed} = true)`,
      ),
    )
    .orderBy(desc(schema.users.createdAt));

  if (rows.length === 0) return [];

  const volunteerIds = rows.map((r) => r.profile.userId);

  // Aggregate confirmed hours, completed events, existing invitations from this org, and active apps to this org's events
  const orgEvents = await db
    .select({ id: schema.events.id })
    .from(schema.events)
    .where(eq(schema.events.organizationId, org.id));
  const orgEventIds = orgEvents.map((e) => e.id);

  const [hoursAgg, completedAgg, orgInvites, orgApps] = await Promise.all([
    db
      .select({
        userId: schema.volunteerHours.volunteerUserId,
        totalHours: sql<number>`coalesce(sum(${schema.volunteerHours.hours}), 0)::float`,
      })
      .from(schema.volunteerHours)
      .where(
        and(
          inArray(schema.volunteerHours.volunteerUserId, volunteerIds),
          eq(schema.volunteerHours.status, 'confirmed'),
        ),
      )
      .groupBy(schema.volunteerHours.volunteerUserId),
    db
      .select({
        userId: schema.applications.volunteerUserId,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.applications)
      .where(
        and(
          inArray(schema.applications.volunteerUserId, volunteerIds),
          inArray(schema.applications.status, ['completed']),
        ),
      )
      .groupBy(schema.applications.volunteerUserId),
    db
      .select({
        id: schema.volunteerInvitations.id,
        volunteerUserId: schema.volunteerInvitations.volunteerUserId,
        eventId: schema.volunteerInvitations.eventId,
        status: schema.volunteerInvitations.status,
        eventTitle: schema.events.title,
      })
      .from(schema.volunteerInvitations)
      .innerJoin(schema.events, eq(schema.volunteerInvitations.eventId, schema.events.id))
      .where(
        and(
          eq(schema.volunteerInvitations.organizationId, org.id),
          inArray(schema.volunteerInvitations.status, ['pending', 'accepted', 'declined']),
        ),
      )
      .orderBy(desc(schema.volunteerInvitations.createdAt)),
    orgEventIds.length > 0
      ? db
          .select({
            volunteerUserId: schema.applications.volunteerUserId,
            eventId: schema.applications.eventId,
          })
          .from(schema.applications)
          .where(
            and(
              inArray(schema.applications.eventId, orgEventIds),
              inArray(schema.applications.status, ['pending', 'accepted', 'completed']),
            ),
          )
      : Promise.resolve([]),
  ]);

  const hoursMap = new Map(hoursAgg.map((h) => [h.userId, Math.round(h.totalHours * 10) / 10]));
  const completedMap = new Map(completedAgg.map((c) => [c.userId, c.count]));
  const invitedMap = new Map<string, string[]>();
  const sentInvitationsMap = new Map<
    string,
    Array<{ id: string; eventId: string; eventTitle: string; status: InvitationStatus }>
  >();
  for (const inv of orgInvites) {
    if (inv.status === 'pending' || inv.status === 'accepted') {
      const arr = invitedMap.get(inv.volunteerUserId) ?? [];
      arr.push(inv.eventId);
      invitedMap.set(inv.volunteerUserId, arr);
    }
    const list = sentInvitationsMap.get(inv.volunteerUserId) ?? [];
    list.push({
      id: inv.id,
      eventId: inv.eventId,
      eventTitle: inv.eventTitle,
      status: inv.status as InvitationStatus,
    });
    sentInvitationsMap.set(inv.volunteerUserId, list);
  }
  const appliedMap = new Map<string, string[]>();
  for (const app of orgApps) {
    const arr = appliedMap.get(app.volunteerUserId) ?? [];
    arr.push(app.eventId);
    appliedMap.set(app.volunteerUserId, arr);
  }

  let items: PublicVolunteerDTO[] = rows.map((r) => ({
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
    createdAt: r.userCreatedAt.toISOString(),
  }));

  // Apply filters
  if (params.city && params.city !== 'all') {
    items = items.filter((v) => v.city === params.city);
  }
  if (params.direction && params.direction !== 'all') {
    items = items.filter((v) => v.volunteerDirections.includes(params.direction!));
  }
  if (params.skill && params.skill.trim()) {
    const sk = params.skill.trim().toLowerCase();
    items = items.filter((v) =>
      v.skills.some((s) => s.toLowerCase().includes(sk)) ||
      v.interests.some((i) => i.toLowerCase().includes(sk)),
    );
  }
  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    items = items.filter(
      (v) =>
        v.displayName.toLowerCase().includes(q) ||
        v.bio.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.skills.some((s) => s.toLowerCase().includes(q)) ||
        v.interests.some((i) => i.toLowerCase().includes(q)),
    );
  }

  // Sort
  if (params.sort === 'events_desc') {
    items.sort((a, b) => b.completedEvents - a.completedEvents || b.confirmedHours - a.confirmedHours);
  } else if (params.sort === 'newest') {
    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } else {
    items.sort((a, b) => b.confirmedHours - a.confirmedHours || b.completedEvents - a.completedEvents);
  }

  return items;
}

export async function sendVolunteerInvitation(
  ownerUserId: string,
  input: { volunteerUserId: string; eventId: string; message: string },
): Promise<VolunteerInvitationDTO> {
  const db = await getDb();
  const org = await getOrgByOwner(ownerUserId);

  const eventRows = await db
    .select()
    .from(schema.events)
    .where(and(eq(schema.events.id, input.eventId), eq(schema.events.organizationId, org.id)))
    .limit(1);
  if (eventRows.length === 0) {
    throw new HttpError(404, 'Мероприятие не найдено или не принадлежит вашей организации', 'EVENT_NOT_FOUND');
  }
  const event = eventRows[0];
  if (event.status !== 'published') {
    throw new HttpError(400, 'Приглашать волонтёров можно только на опубликованные мероприятия', 'EVENT_NOT_OPEN');
  }
  if (event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, 'Нельзя приглашать волонтёров на уже завершившееся мероприятие', 'EVENT_ENDED');
  }

  const volRows = await db
    .select({
      user: schema.users,
      profile: schema.volunteerProfiles,
    })
    .from(schema.users)
    .innerJoin(schema.volunteerProfiles, eq(schema.volunteerProfiles.userId, schema.users.id))
    .where(
      and(
        eq(schema.users.id, input.volunteerUserId),
        eq(schema.users.role, 'volunteer'),
        eq(schema.users.isBlocked, false),
      ),
    )
    .limit(1);

  if (volRows.length === 0) {
    throw new HttpError(404, 'Волонтёр не найден', 'VOLUNTEER_NOT_FOUND');
  }
  if (!volRows[0].profile.isPublic) {
    throw new HttpError(403, 'Волонтёр скрыл профиль в настройках приватности', 'VOLUNTEER_PRIVATE');
  }

  // Check capacity
  const acceptedRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.applications)
    .where(
      and(
        eq(schema.applications.eventId, event.id),
        inArray(schema.applications.status, ['accepted', 'completed']),
      ),
    );
  if ((acceptedRows[0]?.count ?? 0) >= event.capacity) {
    throw new HttpError(409, 'На этом мероприятии больше нет свободных мест', 'EVENT_FULL');
  }

  // Prevent duplicate invitation or active application
  const [existingApp, existingInv] = await Promise.all([
    db
      .select({ id: schema.applications.id })
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, event.id),
          eq(schema.applications.volunteerUserId, input.volunteerUserId),
          inArray(schema.applications.status, ['pending', 'accepted', 'completed']),
        ),
      )
      .limit(1),
    db
      .select({ id: schema.volunteerInvitations.id })
      .from(schema.volunteerInvitations)
      .where(
        and(
          eq(schema.volunteerInvitations.eventId, event.id),
          eq(schema.volunteerInvitations.volunteerUserId, input.volunteerUserId),
          eq(schema.volunteerInvitations.status, 'pending'),
        ),
      )
      .limit(1),
  ]);

  if (existingApp.length > 0) {
    throw new HttpError(409, 'Этот волонтёр уже откликнулся или участвует в мероприятии', 'ALREADY_APPLIED');
  }
  if (existingInv.length > 0) {
    throw new HttpError(409, 'Приглашение этому волонтёру на данное мероприятие уже отправлено', 'ALREADY_INVITED');
  }

  const [created] = await db
    .insert(schema.volunteerInvitations)
    .values({
      organizationId: org.id,
      eventId: event.id,
      volunteerUserId: input.volunteerUserId,
      invitedByUserId: ownerUserId,
      message: input.message.trim(),
      status: 'pending',
    })
    .returning();

  await createNotification({
    userId: input.volunteerUserId,
    type: 'event_invitation',
    title: `Приглашение от «${org.name}»`,
    body: `Организация приглашает вас на мероприятие «${event.title}». Перейдите в раздел «Приглашения», чтобы принять или отклонить.`,
    link: '/dashboard/volunteer?tab=invitations',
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
    status: created.status as InvitationStatus,
    respondedAt: created.respondedAt?.toISOString() ?? null,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function listOrganizationInvitations(ownerUserId: string): Promise<VolunteerInvitationDTO[]> {
  const db = await getDb();
  const org = await getOrgByOwner(ownerUserId);

  const rows = await db
    .select({
      inv: schema.volunteerInvitations,
      event: schema.events,
      profile: schema.volunteerProfiles,
    })
    .from(schema.volunteerInvitations)
    .innerJoin(schema.events, eq(schema.volunteerInvitations.eventId, schema.events.id))
    .innerJoin(
      schema.volunteerProfiles,
      eq(schema.volunteerInvitations.volunteerUserId, schema.volunteerProfiles.userId),
    )
    .where(eq(schema.volunteerInvitations.organizationId, org.id))
    .orderBy(desc(schema.volunteerInvitations.createdAt));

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
    status: r.inv.status as InvitationStatus,
    respondedAt: r.inv.respondedAt?.toISOString() ?? null,
    createdAt: r.inv.createdAt.toISOString(),
  }));
}

export async function cancelOrganizationInvitation(
  ownerUserId: string,
  invitationId: string,
): Promise<void> {
  const db = await getDb();
  const org = await getOrgByOwner(ownerUserId);

  const rows = await db
    .select()
    .from(schema.volunteerInvitations)
    .where(
      and(
        eq(schema.volunteerInvitations.id, invitationId),
        eq(schema.volunteerInvitations.organizationId, org.id),
      ),
    )
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Приглашение не найдено', 'INVITATION_NOT_FOUND');
  }
  if (rows[0].status !== 'pending') {
    throw new HttpError(400, 'Отозвать можно только приглашение в статусе ожидания', 'INVALID_STATUS');
  }

  await db
    .update(schema.volunteerInvitations)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(eq(schema.volunteerInvitations.id, invitationId));
}

export async function listVolunteerInvitations(volunteerUserId: string): Promise<VolunteerInvitationDTO[]> {
  const db = await getDb();
  const rows = await db
    .select({
      inv: schema.volunteerInvitations,
      org: schema.organizations,
      event: schema.events,
      profile: schema.volunteerProfiles,
    })
    .from(schema.volunteerInvitations)
    .innerJoin(schema.organizations, eq(schema.volunteerInvitations.organizationId, schema.organizations.id))
    .innerJoin(schema.events, eq(schema.volunteerInvitations.eventId, schema.events.id))
    .innerJoin(
      schema.volunteerProfiles,
      eq(schema.volunteerInvitations.volunteerUserId, schema.volunteerProfiles.userId),
    )
    .where(eq(schema.volunteerInvitations.volunteerUserId, volunteerUserId))
    .orderBy(desc(schema.volunteerInvitations.createdAt));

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
    status: r.inv.status as InvitationStatus,
    respondedAt: r.inv.respondedAt?.toISOString() ?? null,
    createdAt: r.inv.createdAt.toISOString(),
  }));
}

export async function respondToVolunteerInvitation(
  volunteerUserId: string,
  invitationId: string,
  accept: boolean,
): Promise<{ status: InvitationStatus }> {
  const db = await getDb();
  const rows = await db
    .select({
      inv: schema.volunteerInvitations,
      org: schema.organizations,
      event: schema.events,
      profile: schema.volunteerProfiles,
    })
    .from(schema.volunteerInvitations)
    .innerJoin(schema.organizations, eq(schema.volunteerInvitations.organizationId, schema.organizations.id))
    .innerJoin(schema.events, eq(schema.volunteerInvitations.eventId, schema.events.id))
    .innerJoin(
      schema.volunteerProfiles,
      eq(schema.volunteerInvitations.volunteerUserId, schema.volunteerProfiles.userId),
    )
    .where(
      and(
        eq(schema.volunteerInvitations.id, invitationId),
        eq(schema.volunteerInvitations.volunteerUserId, volunteerUserId),
      ),
    )
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Приглашение не найдено', 'INVITATION_NOT_FOUND');
  }

  const { inv, org, event, profile } = rows[0];
  if (inv.status !== 'pending') {
    throw new HttpError(409, 'На это приглашение уже был дан ответ', 'INVITATION_ALREADY_HANDLED');
  }

  const now = new Date();

  if (!accept) {
    await db
      .update(schema.volunteerInvitations)
      .set({ status: 'declined', respondedAt: now, updatedAt: now })
      .where(eq(schema.volunteerInvitations.id, inv.id));

    await createNotification({
      userId: org.ownerUserId,
      type: 'invitation_declined',
      title: 'Приглашение отклонено',
      body: `Волонтёр ${profile.displayName} отклонил приглашение на мероприятие «${event.title}».`,
      link: '/dashboard/organization',
    });

    return { status: 'declined' };
  }

  if (event.status !== 'published') {
    throw new HttpError(400, 'Набор на это мероприятие уже закрыт', 'EVENT_NOT_OPEN');
  }
  if (event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, 'Это мероприятие уже завершилось', 'EVENT_ENDED');
  }
  if (profile.isMinor && !profile.parentalConsentConfirmed) {
    throw new HttpError(
      400,
      'Для участия несовершеннолетнего необходимо подтвердить согласие родителей в настройках профиля волонтёра',
      'PARENTAL_CONSENT_REQUIRED',
    );
  }

  await db.transaction(async (tx) => {
    const acceptedCountRows = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, event.id),
          inArray(schema.applications.status, ['accepted', 'completed']),
        ),
      );
    if ((acceptedCountRows[0]?.count ?? 0) >= event.capacity) {
      throw new HttpError(409, 'К сожалению, все свободные места уже заняты', 'EVENT_FULL');
    }

    // Query ANY existing row (including withdrawn/cancelled/rejected) to respect unique(event_id, volunteer_user_id)
    const existingApp = await tx
      .select({ id: schema.applications.id, status: schema.applications.status })
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, event.id),
          eq(schema.applications.volunteerUserId, volunteerUserId),
        ),
      )
      .limit(1);

    let appId: string;
    let prevStatus: string | null = null;
    if (existingApp.length === 0) {
      const [inserted] = await tx
        .insert(schema.applications)
        .values({
          eventId: event.id,
          volunteerUserId,
          status: 'accepted',
          message: 'Принято по приглашению организации',
          parentalConsentAccepted: profile.isMinor ? profile.parentalConsentConfirmed : true,
          reviewedAt: now,
          reviewedBy: org.ownerUserId,
          isDemo: false,
        })
        .returning({ id: schema.applications.id });
      appId = inserted.id;
    } else {
      prevStatus = existingApp[0].status;
      appId = existingApp[0].id;
      await tx
        .update(schema.applications)
        .set({
          status: 'accepted',
          attendanceStatus: 'unmarked',
          attendanceConfirmed: false,
          attendanceConfirmedAt: null,
          parentalConsentAccepted: profile.isMinor ? profile.parentalConsentConfirmed : true,
          reviewedAt: now,
          reviewedBy: org.ownerUserId,
          updatedAt: now,
        })
        .where(eq(schema.applications.id, appId));
    }

    await tx.insert(schema.applicationStatusHistory).values({
      applicationId: appId,
      changedBy: volunteerUserId,
      fieldChanged: 'status',
      fromValue: prevStatus,
      toValue: 'accepted',
      note: 'Волонтёр принял персональное приглашение организации',
    });

    await tx
      .update(schema.volunteerInvitations)
      .set({ status: 'accepted', respondedAt: now, updatedAt: now })
      .where(eq(schema.volunteerInvitations.id, inv.id));
  });

  await createNotification({
    userId: org.ownerUserId,
    type: 'invitation_accepted',
    title: 'Волонтёр принял приглашение!',
    body: `${profile.displayName} принял(а) приглашение на мероприятие «${event.title}» и добавлен(а) в список участников.`,
    link: '/dashboard/organization',
  });

  return { status: 'accepted' };
}
