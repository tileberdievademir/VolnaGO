import { and, desc, eq, sql } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { HttpError } from '../utils/http';
import { createNotification } from './notifications.service';
import { generateCertificateCode } from '../db/seed-runner';
import type {
  CertificateVerificationDTO,
  RatingEntryDTO,
  VolunteerHourDTO,
} from '../../shared/types';
import type { HoursStatus } from '../../shared/constants';

export async function confirmVolunteerHoursByOrg(
  orgOwnerUserId: string,
  input: {
    applicationId: string;
    hours: number;
    status: 'confirmed' | 'rejected';
    note: string;
  },
): Promise<VolunteerHourDTO> {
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
    .where(eq(schema.applications.id, input.applicationId))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Заявка не найдена');
  }

  const { app, event, org } = rows[0];
  if (org.ownerUserId !== orgOwnerUserId) {
    throw new HttpError(
      403,
      'Подтверждать часы может только организация-организатор мероприятия',
      'FORBIDDEN',
    );
  }

  if (app.volunteerUserId === orgOwnerUserId) {
    throw new HttpError(403, 'Нельзя самостоятельно подтверждать собственные часы', 'FORBIDDEN');
  }

  if (app.status !== 'accepted' && app.status !== 'completed') {
    throw new HttpError(400, 'Часы можно подтвердить только для одобренного участника', 'INVALID_STATE');
  }

  // STRICT BUSINESS RULE: Hours can ONLY be confirmed when attendance is explicitly marked 'present'
  if (input.status === 'confirmed' && app.attendanceStatus !== 'present') {
    throw new HttpError(
      400,
      'Сначала отметьте явку участника «Пришёл». Для отсутствовавших или неотмеченных участников часы не начисляются.',
      'ATTENDANCE_REQUIRED',
    );
  }

  const existing = await db
    .select()
    .from(schema.volunteerHours)
    .where(
      and(
        eq(schema.volunteerHours.volunteerUserId, app.volunteerUserId),
        eq(schema.volunteerHours.eventId, event.id),
      ),
    )
    .limit(1);

  // Prevent accidental duplicate confirmation if already confirmed
  if (existing.length > 0 && existing[0].status === 'confirmed' && input.status === 'confirmed') {
    throw new HttpError(
      409,
      'Волонтёрские часы за это мероприятие уже подтверждены. Повторное начисление запрещено.',
      'HOURS_ALREADY_CONFIRMED',
    );
  }

  const now = new Date();
  const record = await db.transaction(async (tx) => {
    let saved;
    if (existing.length > 0) {
      const prev = existing[0];
      const certCode =
        input.status === 'confirmed'
          ? prev.certificateCode || generateCertificateCode()
          : prev.certificateCode;
      const [updated] = await tx
        .update(schema.volunteerHours)
        .set({
          hours: input.hours.toFixed(2),
          status: input.status,
          note: input.note,
          certificateCode: certCode,
          issuedAt: input.status === 'confirmed' ? now : prev.issuedAt,
          participatedAt: event.startAt,
          confirmedBy: orgOwnerUserId,
          confirmedAt: input.status === 'confirmed' ? now : null,
          updatedAt: now,
        })
        .where(eq(schema.volunteerHours.id, prev.id))
        .returning();

      await tx.insert(schema.volunteerHoursHistory).values({
        volunteerHoursId: updated.id,
        changedBy: orgOwnerUserId,
        fromStatus: prev.status,
        toStatus: input.status,
        hoursBefore: prev.hours,
        hoursAfter: updated.hours,
        note: input.note,
      });
      saved = updated;
    } else {
      const certCode = input.status === 'confirmed' ? generateCertificateCode() : null;
      const [created] = await tx
        .insert(schema.volunteerHours)
        .values({
          volunteerUserId: app.volunteerUserId,
          eventId: event.id,
          applicationId: app.id,
          organizationId: org.id,
          hours: input.hours.toFixed(2),
          status: input.status,
          note: input.note,
          certificateCode: certCode,
          issuedAt: input.status === 'confirmed' ? now : null,
          participatedAt: event.startAt,
          confirmedBy: orgOwnerUserId,
          confirmedAt: input.status === 'confirmed' ? now : null,
          isDemo: false,
        })
        .returning();

      await tx.insert(schema.volunteerHoursHistory).values({
        volunteerHoursId: created.id,
        changedBy: orgOwnerUserId,
        fromStatus: null,
        toStatus: input.status,
        hoursBefore: null,
        hoursAfter: created.hours,
        note: input.note,
      });
      saved = created;
    }
    return saved;
  });

  await createNotification({
    userId: app.volunteerUserId,
    type: input.status === 'confirmed' ? 'hours_confirmed' : 'hours_rejected',
    title:
      input.status === 'confirmed'
        ? 'Подтверждены волонтёрские часы!'
        : 'Запись о часах отклонена',
    body:
      input.status === 'confirmed'
        ? `Организация «${org.name}» подтвердила ${input.hours} ч. за мероприятие «${event.title}». Доступна карточка подтверждения.`
        : `Организация «${org.name}» отклонила подтверждение часов по мероприятию «${event.title}».`,
    link:
      input.status === 'confirmed' && record.certificateCode
        ? `/certificates/${record.certificateCode}`
        : '/dashboard/volunteer?tab=hours',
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
    status: record.status as HoursStatus,
    note: record.note,
    certificateCode: record.certificateCode ?? null,
    issuedAt: record.issuedAt?.toISOString() ?? null,
    participatedAt: record.participatedAt?.toISOString() ?? null,
    confirmedAt: record.confirmedAt?.toISOString() ?? null,
    isDemo: record.isDemo,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function listVolunteerHours(volunteerUserId: string): Promise<VolunteerHourDTO[]> {
  const db = await getDb();
  const rows = await db
    .select({
      hr: schema.volunteerHours,
      eventTitle: schema.events.title,
      eventSlug: schema.events.slug,
      eventStartAt: schema.events.startAt,
      orgName: schema.organizations.name,
    })
    .from(schema.volunteerHours)
    .innerJoin(schema.events, eq(schema.volunteerHours.eventId, schema.events.id))
    .innerJoin(
      schema.organizations,
      eq(schema.volunteerHours.organizationId, schema.organizations.id),
    )
    .where(eq(schema.volunteerHours.volunteerUserId, volunteerUserId))
    .orderBy(desc(schema.volunteerHours.createdAt));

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
    status: r.hr.status as HoursStatus,
    note: r.hr.note,
    certificateCode: r.hr.certificateCode ?? null,
    issuedAt: r.hr.issuedAt?.toISOString() ?? null,
    participatedAt: r.hr.participatedAt?.toISOString() ?? null,
    confirmedAt: r.hr.confirmedAt?.toISOString() ?? null,
    isDemo: r.hr.isDemo,
    createdAt: r.hr.createdAt.toISOString(),
  }));
}

export async function verifyCertificateByCode(code: string): Promise<CertificateVerificationDTO> {
  const normalized = code.trim().toUpperCase();
  if (!/^VG-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalized)) {
    throw new HttpError(404, 'Подтверждение с таким кодом не найдено', 'CERTIFICATE_NOT_FOUND');
  }

  const db = await getDb();
  const rows = await db
    .select({
      hr: schema.volunteerHours,
      eventTitle: schema.events.title,
      eventSlug: schema.events.slug,
      eventCity: schema.events.city,
      eventStartAt: schema.events.startAt,
      orgName: schema.organizations.name,
      orgSlug: schema.organizations.slug,
      orgVerification: schema.organizations.verificationStatus,
      vpName: schema.volunteerProfiles.displayName,
      vpIsPublic: schema.volunteerProfiles.isPublic,
      vpIsMinor: schema.volunteerProfiles.isMinor,
    })
    .from(schema.volunteerHours)
    .innerJoin(schema.events, eq(schema.volunteerHours.eventId, schema.events.id))
    .innerJoin(
      schema.organizations,
      eq(schema.volunteerHours.organizationId, schema.organizations.id),
    )
    .leftJoin(
      schema.volunteerProfiles,
      eq(schema.volunteerHours.volunteerUserId, schema.volunteerProfiles.userId),
    )
    .where(eq(schema.volunteerHours.certificateCode, normalized))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Подтверждение с таким кодом не найдено', 'CERTIFICATE_NOT_FOUND');
  }

  const r = rows[0];
  // Protect minor / private volunteer identity on public verification while showing valid name if public
  const safeDisplayName =
    r.vpIsMinor && !r.vpIsPublic
      ? 'Участник VolnaGO (приватный профиль)'
      : r.vpName || 'Волонтёр VolnaGO';

  return {
    valid: r.hr.status === 'confirmed',
    code: normalized,
    status: r.hr.status as HoursStatus,
    volunteerDisplayName: safeDisplayName,
    organizationName: r.orgName,
    organizationSlug: r.orgSlug,
    organizationVerified: r.orgVerification === 'verified',
    eventTitle: r.eventTitle,
    eventSlug: r.eventSlug,
    eventCity: r.eventCity,
    participatedAt: (r.hr.participatedAt || r.eventStartAt).toISOString(),
    hours: Number(r.hr.hours),
    issuedAt: (r.hr.issuedAt || r.hr.confirmedAt || r.hr.createdAt).toISOString(),
  };
}

export async function getPublicRating(city?: string): Promise<RatingEntryDTO[]> {
  const db = await getDb();

  const conditions = [
    eq(schema.users.role, 'volunteer'),
    eq(schema.users.isBlocked, false),
    eq(schema.volunteerProfiles.showInRating, true),
    eq(schema.volunteerProfiles.isPublic, true),
    // Never include unconsented minors in public leaderboard
    sql`(${schema.volunteerProfiles.isMinor} = false OR ${schema.volunteerProfiles.parentalConsentConfirmed} = true)`,
  ];
  if (city && city !== 'all') {
    conditions.push(eq(schema.volunteerProfiles.city, city));
  }

  const rows = await db
    .select({
      userId: schema.users.id,
      isDemo: schema.users.isDemo,
      displayName: schema.volunteerProfiles.displayName,
      city: schema.volunteerProfiles.city,
      avatarUrl: schema.volunteerProfiles.avatarUrl,
      confirmedHours: sql<number>`coalesce(sum(case when ${schema.volunteerHours.status} = 'confirmed' then ${schema.volunteerHours.hours}::numeric else 0 end), 0)::float`,
      completedEvents: sql<number>`count(distinct case when ${schema.volunteerHours.status} = 'confirmed' then ${schema.volunteerHours.eventId} else null end)::int`,
    })
    .from(schema.users)
    .innerJoin(schema.volunteerProfiles, eq(schema.users.id, schema.volunteerProfiles.userId))
    .leftJoin(schema.volunteerHours, eq(schema.users.id, schema.volunteerHours.volunteerUserId))
    .where(and(...conditions))
    .groupBy(
      schema.users.id,
      schema.users.isDemo,
      schema.volunteerProfiles.displayName,
      schema.volunteerProfiles.city,
      schema.volunteerProfiles.avatarUrl,
    )
    .orderBy(
      desc(
        sql`coalesce(sum(case when ${schema.volunteerHours.status} = 'confirmed' then ${schema.volunteerHours.hours}::numeric else 0 end), 0)`,
      ),
      desc(
        sql`count(distinct case when ${schema.volunteerHours.status} = 'confirmed' then ${schema.volunteerHours.eventId} else null end)`,
      ),
    )
    .limit(100);

  return rows
    .filter((r) => r.confirmedHours > 0)
    .map((r, idx) => ({
      rank: idx + 1,
      userId: r.userId,
      displayName: r.displayName,
      city: r.city,
      avatarUrl: r.avatarUrl,
      confirmedHours: Number(r.confirmedHours.toFixed(1)),
      completedEvents: r.completedEvents,
      isDemo: r.isDemo,
    }));
}
