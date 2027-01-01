import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { HttpError } from '../utils/http';
import { createNotification } from './notifications.service';
import type { WaitlistEntryDTO } from '../../shared/types';
import type { WaitlistStatus } from '../../shared/constants';

export async function joinEventWaitlist(
  volunteerUserId: string,
  eventId: string,
  input: { message: string; contactPhone?: string | null },
): Promise<WaitlistEntryDTO> {
  const db = await getDb();

  const evRows = await db
    .select({
      event: schema.events,
      orgOwnerId: schema.organizations.ownerUserId,
    })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.events.id, eventId))
    .limit(1);

  if (evRows.length === 0) {
    throw new HttpError(404, 'Мероприятие не найдено', 'EVENT_NOT_FOUND');
  }
  const { event, orgOwnerId } = evRows[0];
  if (event.status !== 'published') {
    throw new HttpError(400, 'Запись в лист ожидания доступна только для открытых мероприятий');
  }
  if (event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, 'Мероприятие уже завершилось', 'EVENT_ENDED');
  }

  const vp = await db
    .select()
    .from(schema.volunteerProfiles)
    .where(eq(schema.volunteerProfiles.userId, volunteerUserId))
    .limit(1);
  const safeContactPhone = vp[0]?.isMinor ? null : input.contactPhone;

  // Ensure user doesn't already have an active application
  const existingApp = await db
    .select()
    .from(schema.applications)
    .where(
      and(
        eq(schema.applications.eventId, eventId),
        eq(schema.applications.volunteerUserId, volunteerUserId),
      ),
    )
    .limit(1);

  if (
    existingApp[0] &&
    existingApp[0].status !== 'cancelled' &&
    existingApp[0].status !== 'withdrawn' &&
    existingApp[0].status !== 'rejected'
  ) {
    throw new HttpError(409, 'Вы уже подали заявку на это мероприятие', 'ALREADY_APPLIED');
  }

  // Check if spots are actually full
  const acceptedRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.applications)
    .where(
      and(
        eq(schema.applications.eventId, eventId),
        inArray(schema.applications.status, ['accepted', 'completed']),
      ),
    );
  const acceptedCount = acceptedRows[0]?.count ?? 0;
  if (acceptedCount < event.capacity) {
    throw new HttpError(
      400,
      'На мероприятие ещё есть свободные места — подайте обычную заявку',
      'SPOTS_AVAILABLE',
    );
  }

  // Duplicate check in waitlist
  const existingWait = await db
    .select()
    .from(schema.waitlistEntries)
    .where(
      and(
        eq(schema.waitlistEntries.eventId, eventId),
        eq(schema.waitlistEntries.volunteerUserId, volunteerUserId),
      ),
    )
    .limit(1);

  const maxPosRows = await db
    .select({ maxPos: sql<number>`coalesce(max(${schema.waitlistEntries.position}), 0)::int` })
    .from(schema.waitlistEntries)
    .where(eq(schema.waitlistEntries.eventId, eventId));
  const nextPosition = (maxPosRows[0]?.maxPos ?? 0) + 1;

  let entry;
  if (existingWait.length > 0) {
    const w = existingWait[0];
    if (w.status === 'waiting' || w.status === 'invited') {
      throw new HttpError(409, 'Вы уже находитесь в листе ожидания этого мероприятия', 'DUPLICATE_WAITLIST');
    }
    const [updated] = await db
      .update(schema.waitlistEntries)
      .set({
        status: 'waiting',
        position: nextPosition,
        message: input.message,
        contactPhone: safeContactPhone,
        invitedAt: null,
        expiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(schema.waitlistEntries.id, w.id))
      .returning();
    entry = updated;
  } else {
    const [created] = await db
      .insert(schema.waitlistEntries)
      .values({
        eventId,
        volunteerUserId,
        position: nextPosition,
        status: 'waiting',
        message: input.message,
        contactPhone: safeContactPhone,
      })
      .returning();
    entry = created;
  }

  await createNotification({
    userId: orgOwnerId,
    type: 'waitlist_joined',
    title: 'Новая запись в лист ожидания',
    body: `${vp[0]?.displayName ?? 'Волонтёр'} встал(а) в лист ожидания на «${event.title}» (позиция #${entry.position}).`,
    link: '/dashboard/organization',
  });

  return {
    id: entry.id,
    eventId: event.id,
    eventTitle: event.title,
    eventSlug: event.slug,
    volunteerUserId,
    volunteerName: vp[0]?.displayName ?? 'Волонтёр',
    volunteerCity: vp[0]?.city ?? 'Бишкек',
    position: entry.position,
    status: entry.status as WaitlistStatus,
    message: entry.message,
    invitedAt: entry.invitedAt?.toISOString() ?? null,
    expiresAt: entry.expiresAt?.toISOString() ?? null,
    createdAt: entry.createdAt.toISOString(),
  };
}

export async function cancelWaitlistEntry(
  volunteerUserId: string,
  waitlistId: string,
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.waitlistEntries)
    .where(eq(schema.waitlistEntries.id, waitlistId))
    .limit(1);

  if (rows.length === 0) throw new HttpError(404, 'Запись в листе ожидания не найдена');
  if (rows[0].volunteerUserId !== volunteerUserId) {
    throw new HttpError(403, 'Нет прав на отмену чужой записи', 'FORBIDDEN');
  }

  await db
    .update(schema.waitlistEntries)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(eq(schema.waitlistEntries.id, waitlistId));
}

export async function inviteFromWaitlistByOrg(
  orgOwnerUserId: string,
  waitlistId: string,
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select({
      entry: schema.waitlistEntries,
      event: schema.events,
      org: schema.organizations,
    })
    .from(schema.waitlistEntries)
    .innerJoin(schema.events, eq(schema.waitlistEntries.eventId, schema.events.id))
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.waitlistEntries.id, waitlistId))
    .limit(1);

  if (rows.length === 0) throw new HttpError(404, 'Запись в листе ожидания не найдена');
  const { entry, event, org } = rows[0];

  if (org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(403, 'Можно приглашать участников только на собственные мероприятия', 'FORBIDDEN');
  }
  if (entry.status !== 'waiting') {
    throw new HttpError(400, 'Участник уже приглашён или вышел из очереди', 'INVALID_STATE');
  }
  if (event.status !== 'published' || event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, 'Нельзя приглашать на неактивное или завершившееся мероприятие', 'EVENT_NOT_OPEN');
  }

  // Verify there is actually a free spot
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
    throw new HttpError(400, 'Свободных мест пока нет. Увеличьте вместимость или дождитесь освобождения места.', 'EVENT_FULL');
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 48 * 3600 * 1000); // 48 hours to confirm

  await db
    .update(schema.waitlistEntries)
    .set({
      status: 'invited',
      invitedAt: now,
      expiresAt,
      updatedAt: now,
    })
    .where(eq(schema.waitlistEntries.id, waitlistId));

  await createNotification({
    userId: entry.volunteerUserId,
    type: 'waitlist_invited',
    title: 'Освободилось место! Подтвердите участие',
    body: `Организация «${org.name}» приглашает вас из листа ожидания на мероприятие «${event.title}». Подтвердите участие в течение 48 часов.`,
    link: `/events/${event.slug}`,
  });
}

export async function respondToWaitlistInvitation(
  volunteerUserId: string,
  waitlistId: string,
  accept: boolean,
): Promise<{ status: string }> {
  const db = await getDb();
  const rows = await db
    .select({
      entry: schema.waitlistEntries,
      event: schema.events,
      org: schema.organizations,
    })
    .from(schema.waitlistEntries)
    .innerJoin(schema.events, eq(schema.waitlistEntries.eventId, schema.events.id))
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.waitlistEntries.id, waitlistId))
    .limit(1);

  if (rows.length === 0) throw new HttpError(404, 'Приглашение не найдено');
  const { entry, event, org } = rows[0];

  if (entry.volunteerUserId !== volunteerUserId) {
    throw new HttpError(403, 'Нет прав для ответа на это приглашение', 'FORBIDDEN');
  }
  if (entry.status !== 'invited') {
    throw new HttpError(400, 'Приглашение больше не активно', 'INVALID_STATE');
  }
  if (entry.expiresAt && entry.expiresAt.getTime() < Date.now()) {
    await db
      .update(schema.waitlistEntries)
      .set({ status: 'declined', updatedAt: new Date() })
      .where(eq(schema.waitlistEntries.id, waitlistId));
    throw new HttpError(400, 'Срок действия приглашения истёк', 'INVITE_EXPIRED');
  }

  if (!accept) {
    await db
      .update(schema.waitlistEntries)
      .set({ status: 'declined', updatedAt: new Date() })
      .where(eq(schema.waitlistEntries.id, waitlistId));

    await createNotification({
      userId: org.ownerUserId,
      type: 'waitlist_declined',
      title: 'Приглашение из листа ожидания отклонено',
      body: `Участник отказался от приглашения на «${event.title}». Вы можете пригласить следующего кандидата.`,
      link: '/dashboard/organization',
    });
    return { status: 'declined' };
  }

  if (event.status !== 'published' || event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, 'Набор на это мероприятие уже закрыт', 'EVENT_NOT_OPEN');
  }

  const vpRows = await db
    .select()
    .from(schema.volunteerProfiles)
    .where(eq(schema.volunteerProfiles.userId, volunteerUserId))
    .limit(1);
  const vp = vpRows[0];
  if (vp?.isMinor && !vp.parentalConsentConfirmed) {
    throw new HttpError(
      400,
      'Для участия несовершеннолетнего необходимо подтвердить согласие родителей в настройках профиля волонтёра',
      'PARENTAL_CONSENT_REQUIRED',
    );
  }
  const safePhone = vp?.isMinor ? null : entry.contactPhone;

  // Atomic acceptance & seat check
  await db.transaction(async (tx) => {
    const acceptedRows = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, event.id),
          inArray(schema.applications.status, ['accepted', 'completed']),
        ),
      );
    if ((acceptedRows[0]?.count ?? 0) >= event.capacity) {
      throw new HttpError(409, 'К сожалению, свободное место уже занято', 'EVENT_FULL');
    }

    const existingApp = await tx
      .select()
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, event.id),
          eq(schema.applications.volunteerUserId, volunteerUserId),
        ),
      )
      .limit(1);

    let appId: string;
    if (existingApp[0]) {
      const [upd] = await tx
        .update(schema.applications)
        .set({
          status: 'accepted',
          attendanceStatus: 'unmarked',
          attendanceConfirmed: false,
          attendanceConfirmedAt: null,
          message: entry.message || existingApp[0].message,
          contactPhone: safePhone || existingApp[0].contactPhone,
          parentalConsentAccepted: vp?.isMinor ? Boolean(vp.parentalConsentConfirmed) : true,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.applications.id, existingApp[0].id))
        .returning({ id: schema.applications.id });
      appId = upd.id;
    } else {
      const [created] = await tx
        .insert(schema.applications)
        .values({
          eventId: event.id,
          volunteerUserId,
          status: 'accepted',
          message: entry.message,
          contactPhone: safePhone,
          parentalConsentAccepted: vp?.isMinor ? Boolean(vp.parentalConsentConfirmed) : true,
          reviewedAt: new Date(),
        })
        .returning({ id: schema.applications.id });
      appId = created.id;
    }

    await tx.insert(schema.applicationStatusHistory).values({
      applicationId: appId,
      changedBy: volunteerUserId,
      fieldChanged: 'status',
      fromValue: 'waitlisted',
      toValue: 'accepted',
      note: 'Подтверждено приглашение из листа ожидания',
    });

    await tx
      .update(schema.waitlistEntries)
      .set({ status: 'accepted', updatedAt: new Date() })
      .where(eq(schema.waitlistEntries.id, waitlistId));
  });

  await createNotification({
    userId: org.ownerUserId,
    type: 'waitlist_accepted',
    title: 'Волонтёр подтвердил приглашение из очереди',
    body: `Участник из листа ожидания подтвердил участие в «${event.title}».`,
    link: '/dashboard/organization',
  });

  return { status: 'accepted' };
}

export async function listOrganizationWaitlist(
  orgOwnerUserId: string,
  eventId?: string,
): Promise<WaitlistEntryDTO[]> {
  const db = await getDb();
  const orgRows = await db
    .select({ id: schema.organizations.id })
    .from(schema.organizations)
    .where(eq(schema.organizations.ownerUserId, orgOwnerUserId))
    .limit(1);
  if (orgRows.length === 0) return [];

  const conditions = [eq(schema.events.organizationId, orgRows[0].id)];
  if (eventId) conditions.push(eq(schema.waitlistEntries.eventId, eventId));

  const rows = await db
    .select({
      entry: schema.waitlistEntries,
      eventTitle: schema.events.title,
      eventSlug: schema.events.slug,
      vpName: schema.volunteerProfiles.displayName,
      vpCity: schema.volunteerProfiles.city,
    })
    .from(schema.waitlistEntries)
    .innerJoin(schema.events, eq(schema.waitlistEntries.eventId, schema.events.id))
    .leftJoin(
      schema.volunteerProfiles,
      eq(schema.waitlistEntries.volunteerUserId, schema.volunteerProfiles.userId),
    )
    .where(and(...conditions))
    .orderBy(asc(schema.waitlistEntries.position), desc(schema.waitlistEntries.createdAt));

  return rows.map((r) => ({
    id: r.entry.id,
    eventId: r.entry.eventId,
    eventTitle: r.eventTitle,
    eventSlug: r.eventSlug,
    volunteerUserId: r.entry.volunteerUserId,
    volunteerName: r.vpName ?? 'Волонтёр',
    volunteerCity: r.vpCity ?? 'Бишкек',
    position: r.entry.position,
    status: r.entry.status as WaitlistStatus,
    message: r.entry.message,
    invitedAt: r.entry.invitedAt?.toISOString() ?? null,
    expiresAt: r.entry.expiresAt?.toISOString() ?? null,
    createdAt: r.entry.createdAt.toISOString(),
  }));
}

export async function listVolunteerWaitlist(volunteerUserId: string): Promise<WaitlistEntryDTO[]> {
  const db = await getDb();
  const rows = await db
    .select({
      entry: schema.waitlistEntries,
      eventTitle: schema.events.title,
      eventSlug: schema.events.slug,
      vpName: schema.volunteerProfiles.displayName,
      vpCity: schema.volunteerProfiles.city,
    })
    .from(schema.waitlistEntries)
    .innerJoin(schema.events, eq(schema.waitlistEntries.eventId, schema.events.id))
    .leftJoin(
      schema.volunteerProfiles,
      eq(schema.waitlistEntries.volunteerUserId, schema.volunteerProfiles.userId),
    )
    .where(eq(schema.waitlistEntries.volunteerUserId, volunteerUserId))
    .orderBy(desc(schema.waitlistEntries.createdAt));

  return rows.map((r) => ({
    id: r.entry.id,
    eventId: r.entry.eventId,
    eventTitle: r.eventTitle,
    eventSlug: r.eventSlug,
    volunteerUserId: r.entry.volunteerUserId,
    volunteerName: r.vpName ?? 'Волонтёр',
    volunteerCity: r.vpCity ?? 'Бишкек',
    position: r.entry.position,
    status: r.entry.status as WaitlistStatus,
    message: r.entry.message,
    invitedAt: r.entry.invitedAt?.toISOString() ?? null,
    expiresAt: r.entry.expiresAt?.toISOString() ?? null,
    createdAt: r.entry.createdAt.toISOString(),
  }));
}
