import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { HttpError } from '../utils/http';
import { createNotification } from './notifications.service';
import type { ApplicationDTO } from '../../shared/types';
import {
  APPLICATION_STATUS_LABELS,
  ATTENDANCE_STATUS_LABELS,
  type ApplicationStatus,
  type AttendanceStatus,
  type EventStatus,
  type HoursStatus,
} from '../../shared/constants';

export async function applyToEvent(
  volunteerUserId: string,
  eventId: string,
  input: { message: string; contactPhone?: string | null; parentalConsentAccepted: boolean },
): Promise<{ id: string; status: ApplicationStatus }> {
  const db = await getDb();

  const eventRows = await db
    .select({
      event: schema.events,
      orgOwnerId: schema.organizations.ownerUserId,
      orgName: schema.organizations.name,
    })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.events.id, eventId))
    .limit(1);

  if (eventRows.length === 0) {
    throw new HttpError(404, 'Мероприятие не найдено', 'EVENT_NOT_FOUND');
  }

  const { event, orgOwnerId } = eventRows[0];
  if (event.status !== 'published') {
    throw new HttpError(400, 'Набор на это мероприятие закрыт', 'EVENT_NOT_OPEN');
  }
  if (event.endAt.getTime() <= Date.now()) {
    throw new HttpError(400, 'Это мероприятие уже завершилось — набор закрыт', 'EVENT_ENDED');
  }

  // Check minor safety / parental consent requirement
  const vpRows = await db
    .select()
    .from(schema.volunteerProfiles)
    .where(eq(schema.volunteerProfiles.userId, volunteerUserId))
    .limit(1);
  const vp = vpRows[0];

  if (
    vp?.isMinor &&
    !input.parentalConsentAccepted &&
    !vp?.parentalConsentConfirmed
  ) {
    throw new HttpError(
      400,
      'Для участия несовершеннолетнего требуется подтверждение согласия родителей или законных представителей',
      'PARENTAL_CONSENT_REQUIRED',
    );
  }

  // Never store minor personal phone directly on application
  const safeContactPhone = vp?.isMinor ? null : input.contactPhone;

  const resultId = await db.transaction(async (tx) => {
    // Capacity check inside transaction
    const acceptedCountRows = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, eventId),
          inArray(schema.applications.status, ['accepted', 'completed']),
        ),
      );
    const acceptedCount = acceptedCountRows[0]?.count ?? 0;
    if (acceptedCount >= event.capacity) {
      throw new HttpError(
        400,
        'Все места на это мероприятие уже заняты. Вы можете встать в лист ожидания.',
        'EVENT_FULL',
      );
    }

    // Duplicate check
    const existing = await tx
      .select()
      .from(schema.applications)
      .where(
        and(
          eq(schema.applications.eventId, eventId),
          eq(schema.applications.volunteerUserId, volunteerUserId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      const app = existing[0];
      if (app.status !== 'cancelled' && app.status !== 'withdrawn') {
        throw new HttpError(409, 'Вы уже подали заявку на это мероприятие', 'DUPLICATE_APPLICATION');
      }
      const [reopened] = await tx
        .update(schema.applications)
        .set({
          status: 'pending',
          message: input.message,
          contactPhone: safeContactPhone,
          parentalConsentAccepted:
            input.parentalConsentAccepted || Boolean(vp?.parentalConsentConfirmed),
          attendanceStatus: 'unmarked',
          attendanceConfirmed: false,
          attendanceConfirmedAt: null,
          reviewedBy: null,
          reviewedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(schema.applications.id, app.id))
        .returning({ id: schema.applications.id });

      await tx.insert(schema.applicationStatusHistory).values({
        applicationId: reopened.id,
        changedBy: volunteerUserId,
        fieldChanged: 'status',
        fromValue: app.status,
        toValue: 'pending',
        note: 'Повторная подача заявки после отмены',
      });
      return reopened.id;
    }

    const [created] = await tx
      .insert(schema.applications)
      .values({
        eventId,
        volunteerUserId,
        status: 'pending',
        message: input.message,
        contactPhone: safeContactPhone,
        parentalConsentAccepted:
          input.parentalConsentAccepted || Boolean(vp?.parentalConsentConfirmed),
        isDemo: false,
      })
      .returning({ id: schema.applications.id });

    await tx.insert(schema.applicationStatusHistory).values({
      applicationId: created.id,
      changedBy: volunteerUserId,
      fieldChanged: 'status',
      fromValue: null,
      toValue: 'pending',
      note: 'Заявка подана волонтёром',
    });

    return created.id;
  });

  await createNotification({
    userId: orgOwnerId,
    type: 'new_application',
    title: 'Новая заявка от волонтёра',
    body: `${vp?.displayName ?? 'Волонтёр'} подал(а) заявку на участие в «${event.title}». Требуется рассмотрение.`,
    link: '/dashboard/organization',
  });

  return { id: resultId, status: 'pending' };
}

export async function cancelVolunteerApplication(
  volunteerUserId: string,
  applicationId: string,
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select({
      app: schema.applications,
      event: schema.events,
      orgOwnerId: schema.organizations.ownerUserId,
    })
    .from(schema.applications)
    .innerJoin(schema.events, eq(schema.applications.eventId, schema.events.id))
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.applications.id, applicationId))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Заявка не найдена');
  }

  const { app, event, orgOwnerId } = rows[0];
  if (app.volunteerUserId !== volunteerUserId) {
    throw new HttpError(403, 'Нельзя отменить чужую заявку', 'FORBIDDEN');
  }

  if (app.status !== 'pending' && app.status !== 'accepted') {
    throw new HttpError(400, 'Эту заявку уже нельзя отменить', 'INVALID_TRANSITION');
  }

  if (event.startAt.getTime() <= Date.now() && app.status === 'accepted') {
    throw new HttpError(
      400,
      'Нельзя отменить принятую заявку после начала мероприятия',
      'EVENT_STARTED',
    );
  }

  const wasAccepted = app.status === 'accepted';
  await db.transaction(async (tx) => {
    await tx
      .update(schema.applications)
      .set({ status: 'withdrawn', updatedAt: new Date() })
      .where(eq(schema.applications.id, applicationId));

    await tx.insert(schema.applicationStatusHistory).values({
      applicationId,
      changedBy: volunteerUserId,
      fieldChanged: 'status',
      fromValue: app.status,
      toValue: 'withdrawn',
      note: 'Заявка отозвана волонтёром',
    });
  });

  const waitingRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.waitlistEntries)
    .where(
      and(
        eq(schema.waitlistEntries.eventId, event.id),
        eq(schema.waitlistEntries.status, 'waiting'),
      ),
    );
  const waitingCount = waitingRows[0]?.count ?? 0;

  await createNotification({
    userId: orgOwnerId,
    type: wasAccepted && waitingCount > 0 ? 'spot_opened' : 'application_cancelled',
    title:
      wasAccepted && waitingCount > 0
        ? 'Освободилось место — есть лист ожидания'
        : 'Волонтёр отозвал заявку',
    body:
      wasAccepted && waitingCount > 0
        ? `На «${event.title}» освободилось место. В листе ожидания ${waitingCount} чел. — вы можете пригласить следующего кандидата.`
        : `Волонтёр отменил заявку на мероприятие «${event.title}».`,
    link: '/dashboard/organization',
  });
}

export async function updateParticipantChecklist(
  volunteerUserId: string,
  applicationId: string,
  checklistState: Record<string, boolean>,
): Promise<Record<string, boolean>> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.applications)
    .where(eq(schema.applications.id, applicationId))
    .limit(1);

  if (rows.length === 0) throw new HttpError(404, 'Заявка не найдена');
  if (rows[0].volunteerUserId !== volunteerUserId) {
    throw new HttpError(403, 'Нет прав на изменение этого чек-листа', 'FORBIDDEN');
  }

  const merged = {
    ...((rows[0].checklistState as Record<string, boolean>) || {}),
    ...checklistState,
  };

  await db
    .update(schema.applications)
    .set({ checklistState: merged, updatedAt: new Date() })
    .where(eq(schema.applications.id, applicationId));

  return merged;
}

export async function reviewApplicationByOrg(
  orgOwnerUserId: string,
  applicationId: string,
  decision: 'accepted' | 'rejected',
  note = '',
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select({
      app: schema.applications,
      event: schema.events,
      org: schema.organizations,
    })
    .from(schema.applications)
    .innerJoin(schema.events, eq(schema.applications.eventId, schema.events.id))
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.applications.id, applicationId))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Заявка не найдена');
  }

  const { app, event, org } = rows[0];
  if (org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(
      403,
      'Вы можете рассматривать заявки только на собственные мероприятия',
      'FORBIDDEN',
    );
  }

  if (app.status !== 'pending') {
    throw new HttpError(400, 'Заявка уже обработана или отменена', 'INVALID_TRANSITION');
  }

  if (decision === 'accepted' && event.status !== 'published') {
    throw new HttpError(400, 'Нельзя одобрить заявку: мероприятие не активно или отменено', 'EVENT_NOT_OPEN');
  }

  await db.transaction(async (tx) => {
    if (decision === 'accepted') {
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
        throw new HttpError(400, 'Достигнут лимит участников для этого мероприятия', 'EVENT_FULL');
      }
    }

    await tx
      .update(schema.applications)
      .set({
        status: decision,
        reviewedBy: orgOwnerUserId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.applications.id, applicationId));

    await tx.insert(schema.applicationStatusHistory).values({
      applicationId,
      changedBy: orgOwnerUserId,
      fieldChanged: 'status',
      fromValue: app.status,
      toValue: decision,
      note,
    });
  });

  await createNotification({
    userId: app.volunteerUserId,
    type: decision === 'accepted' ? 'application_accepted' : 'application_rejected',
    title: decision === 'accepted' ? 'Ваша заявка одобрена!' : 'Заявка отклонена',
    body:
      decision === 'accepted'
        ? `Организация «${org.name}» одобрила вашу заявку на «${event.title}». Вам открыты точка сбора и контакты координатора.`
        : `Организация «${org.name}» не смогла принять вашу заявку на «${event.title}».`,
    link: `/events/${event.slug}`,
  });
}

export async function markAttendanceByOrg(
  orgOwnerUserId: string,
  applicationId: string,
  attendanceStatus: 'present' | 'absent',
  note = '',
): Promise<{ attendanceStatus: AttendanceStatus; suggestedHours: number }> {
  const db = await getDb();
  const rows = await db
    .select({
      app: schema.applications,
      event: schema.events,
      org: schema.organizations,
    })
    .from(schema.applications)
    .innerJoin(schema.events, eq(schema.applications.eventId, schema.events.id))
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.applications.id, applicationId))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Заявка не найдена');
  }

  const { app, event, org } = rows[0];
  if (org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(403, 'Нет прав на управление участниками чужого мероприятия', 'FORBIDDEN');
  }

  if (app.status !== 'accepted' && app.status !== 'completed') {
    throw new HttpError(
      400,
      'Отметить явку можно только для одобренного участника',
      'INVALID_TRANSITION',
    );
  }

  if (attendanceStatus === 'absent') {
    const confirmedHr = await db
      .select({ id: schema.volunteerHours.id })
      .from(schema.volunteerHours)
      .where(
        and(
          eq(schema.volunteerHours.applicationId, applicationId),
          eq(schema.volunteerHours.status, 'confirmed'),
        ),
      )
      .limit(1);
    if (confirmedHr.length > 0) {
      throw new HttpError(
        409,
        'Нельзя отметить «Не пришёл»: волонтёру уже подтверждены часы за это мероприятие',
        'HOURS_ALREADY_CONFIRMED',
      );
    }
  }

  const now = new Date();
  const isPresent = attendanceStatus === 'present';

  await db.transaction(async (tx) => {
    await tx
      .update(schema.applications)
      .set({
        attendanceStatus,
        attendanceConfirmed: isPresent,
        attendanceConfirmedAt: isPresent ? now : null,
        attendanceMarkedBy: orgOwnerUserId,
        attendanceMarkedAt: now,
        status: isPresent ? 'completed' : 'accepted',
        updatedAt: now,
      })
      .where(eq(schema.applications.id, applicationId));

    await tx.insert(schema.applicationStatusHistory).values({
      applicationId,
      changedBy: orgOwnerUserId,
      fieldChanged: 'attendance',
      fromValue: app.attendanceStatus,
      toValue: attendanceStatus,
      note,
    });
  });

  if (isPresent && app.attendanceStatus !== 'present') {
    await createNotification({
      userId: app.volunteerUserId,
      type: 'attendance_confirmed',
      title: 'Ваше участие подтверждено',
      body: `Организация «${org.name}» отметила вашу явку на «${event.title}». Ожидайте подтверждения волонтёрских часов.`,
      link: '/dashboard/volunteer',
    });
  }

  return {
    attendanceStatus,
    suggestedHours: isPresent ? Number(event.durationHours) : 0,
  };
}

function sanitizeCsvCell(value: unknown): string {
  const raw = value == null ? '' : String(value);
  // Neutralize Excel / Google Sheets CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function exportEventParticipantsCsv(
  orgOwnerUserId: string,
  eventId: string,
): Promise<{ filename: string; csv: string }> {
  const db = await getDb();
  const evRows = await db
    .select({
      event: schema.events,
      org: schema.organizations,
    })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.events.id, eventId))
    .limit(1);

  if (evRows.length === 0) throw new HttpError(404, 'Мероприятие не найдено');
  if (evRows[0].org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(403, 'Вы можете экспортировать участников только собственных мероприятий', 'FORBIDDEN');
  }

  const { event } = evRows[0];
  const appRows = await db
    .select({
      app: schema.applications,
      vpName: schema.volunteerProfiles.displayName,
      vpCity: schema.volunteerProfiles.city,
      vpIsMinor: schema.volunteerProfiles.isMinor,
      hours: schema.volunteerHours.hours,
      hoursStatus: schema.volunteerHours.status,
    })
    .from(schema.applications)
    .leftJoin(
      schema.volunteerProfiles,
      eq(schema.applications.volunteerUserId, schema.volunteerProfiles.userId),
    )
    .leftJoin(schema.volunteerHours, eq(schema.volunteerHours.applicationId, schema.applications.id))
    .where(eq(schema.applications.eventId, eventId))
    .orderBy(desc(schema.applications.createdAt));

  const headers = [
    'Имя участника',
    'Город',
    'Мероприятие',
    'Статус заявки',
    'Статус явки',
    'Подтверждённые часы',
    'Дата участия',
    'Контактный телефон (если указан)',
  ];

  const eventDateRu = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Asia/Bishkek',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(event.startAt);

  const lines = [headers.map(sanitizeCsvCell).join(',')];

  for (const r of appRows) {
    const confirmedHours = r.hoursStatus === 'confirmed' && r.hours ? Number(r.hours) : 0;
    // Never include minor contacts or unapproved applicant phones
    const allowedPhone =
      !r.vpIsMinor && (r.app.status === 'accepted' || r.app.status === 'completed')
        ? r.app.contactPhone || ''
        : '';

    lines.push(
      [
        r.vpName || 'Волонтёр',
        r.vpCity || '',
        event.title,
        APPLICATION_STATUS_LABELS[r.app.status as ApplicationStatus] || r.app.status,
        ATTENDANCE_STATUS_LABELS[r.app.attendanceStatus as AttendanceStatus] || r.app.attendanceStatus,
        confirmedHours > 0 ? String(confirmedHours) : '0',
        eventDateRu,
        allowedPhone,
      ]
        .map(sanitizeCsvCell)
        .join(','),
    );
  }

  // UTF-8 BOM for proper Cyrillic rendering in Microsoft Excel
  const csv = `\uFEFF${lines.join('\r\n')}`;
  const safeSlug = event.slug.replace(/[^a-z0-9-_]/gi, '_').slice(0, 50);
  return { filename: `volnago-${safeSlug}-participants.csv`, csv };
}

async function hydrateApplications(
  rows: Array<{
    app: typeof schema.applications.$inferSelect;
    event: typeof schema.events.$inferSelect;
    orgName: string;
    orgSlug: string;
    orgPhone: string | null;
    orgEmail: string | null;
    vpName: string | null;
    vpCity: string | null;
    vpAvatar: string | null;
    vpIsMinor: boolean | null;
  }>,
  viewerIsOrg = false,
): Promise<ApplicationDTO[]> {
  if (rows.length === 0) return [];
  const db = await getDb();
  const appIds = rows.map((r) => r.app.id);
  const hoursRows = await db
    .select()
    .from(schema.volunteerHours)
    .where(inArray(schema.volunteerHours.applicationId, appIds));
  const hoursMap = new Map(hoursRows.map((h) => [h.applicationId, h]));

  return rows.map((r) => {
    const h = hoursMap.get(r.app.id);
    const isAcceptedOrDone = r.app.status === 'accepted' || r.app.status === 'completed';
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
      eventStatus: r.event.status as EventStatus,
      organizationName: r.orgName,
      organizationSlug: r.orgSlug,
      volunteerUserId: r.app.volunteerUserId,
      volunteerName: r.vpName ?? 'Волонтёр',
      volunteerCity: r.vpCity ?? 'Бишкек',
      volunteerAvatarUrl: r.vpAvatar ?? null,
      volunteerIsMinor: Boolean(r.vpIsMinor),
      // Only show adult volunteer's submitted phone to the owning org or the volunteer themselves
      contactPhone:
        r.vpIsMinor ? null : viewerIsOrg ? (isAcceptedOrDone || r.app.status === 'pending' ? r.app.contactPhone : null) : r.app.contactPhone,
      coordinatorSummary: isAcceptedOrDone
        ? {
            name: r.event.coordinatorName || null,
            phone: r.event.coordinatorPhone || r.orgPhone || null,
            email: r.event.coordinatorEmail || r.orgEmail || null,
            telegram: r.event.coordinatorTelegram || null,
            note: r.event.contactInfo || null,
          }
        : null,
      status: r.app.status as ApplicationStatus,
      message: r.app.message,
      parentalConsentAccepted: r.app.parentalConsentAccepted,
      attendanceConfirmed: r.app.attendanceConfirmed,
      attendanceStatus: r.app.attendanceStatus as AttendanceStatus,
      attendanceConfirmedAt: r.app.attendanceConfirmedAt?.toISOString() ?? null,
      checklistState: (r.app.checklistState as Record<string, boolean>) || {},
      hoursRecord: h
        ? {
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
            status: h.status as HoursStatus,
            note: h.note,
            certificateCode: h.certificateCode ?? null,
            issuedAt: h.issuedAt?.toISOString() ?? null,
            participatedAt: h.participatedAt?.toISOString() ?? null,
            confirmedAt: h.confirmedAt?.toISOString() ?? null,
            isDemo: h.isDemo,
            createdAt: h.createdAt.toISOString(),
          }
        : null,
      isDemo: r.app.isDemo,
      createdAt: r.app.createdAt.toISOString(),
      updatedAt: r.app.updatedAt.toISOString(),
    };
  });
}

export async function listVolunteerApplications(volunteerUserId: string): Promise<ApplicationDTO[]> {
  const db = await getDb();
  const rows = await db
    .select({
      app: schema.applications,
      event: schema.events,
      orgName: schema.organizations.name,
      orgSlug: schema.organizations.slug,
      orgPhone: schema.organizations.contactPhone,
      orgEmail: schema.organizations.contactEmail,
      vpName: schema.volunteerProfiles.displayName,
      vpCity: schema.volunteerProfiles.city,
      vpAvatar: schema.volunteerProfiles.avatarUrl,
      vpIsMinor: schema.volunteerProfiles.isMinor,
    })
    .from(schema.applications)
    .innerJoin(schema.events, eq(schema.applications.eventId, schema.events.id))
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .leftJoin(
      schema.volunteerProfiles,
      eq(schema.applications.volunteerUserId, schema.volunteerProfiles.userId),
    )
    .where(eq(schema.applications.volunteerUserId, volunteerUserId))
    .orderBy(desc(schema.applications.createdAt));

  return hydrateApplications(rows, false);
}

export async function listOrganizationApplications(
  orgOwnerUserId: string,
  eventId?: string,
  status?: string,
): Promise<ApplicationDTO[]> {
  const db = await getDb();
  const orgRows = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.ownerUserId, orgOwnerUserId))
    .limit(1);
  if (orgRows.length === 0) return [];
  const org = orgRows[0];

  const conditions = [eq(schema.events.organizationId, org.id)];
  if (eventId && eventId !== 'all') {
    conditions.push(eq(schema.applications.eventId, eventId));
  }
  if (status && status !== 'all') {
    conditions.push(eq(schema.applications.status, status));
  }

  const rows = await db
    .select({
      app: schema.applications,
      event: schema.events,
      orgName: schema.organizations.name,
      orgSlug: schema.organizations.slug,
      orgPhone: schema.organizations.contactPhone,
      orgEmail: schema.organizations.contactEmail,
      vpName: schema.volunteerProfiles.displayName,
      vpCity: schema.volunteerProfiles.city,
      vpAvatar: schema.volunteerProfiles.avatarUrl,
      vpIsMinor: schema.volunteerProfiles.isMinor,
    })
    .from(schema.applications)
    .innerJoin(schema.events, eq(schema.applications.eventId, schema.events.id))
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .leftJoin(
      schema.volunteerProfiles,
      eq(schema.applications.volunteerUserId, schema.volunteerProfiles.userId),
    )
    .where(and(...conditions))
    .orderBy(desc(schema.applications.createdAt));

  return hydrateApplications(rows, true);
}
