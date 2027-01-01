import { asc, desc, eq, sql } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { HttpError } from '../utils/http';
import { createNotification } from './notifications.service';
import { generateCertificateCode } from '../db/seed-runner';
import type {
  AdminAuditLogDTO,
  AdminVolunteerHourDTO,
  CategoryDTO,
  PlatformStatsDTO,
  ReportDTO,
  ReviewDTO,
} from '../../shared/types';
import type {
  EventStatus,
  HoursStatus,
  ReportStatus,
  ReportTargetType,
  ReviewModerationStatus,
  UserRole,
  VerificationStatus,
} from '../../shared/constants';

async function logAdminAction(
  adminUserId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  const db = await getDb();
  await db.insert(schema.adminAuditLogs).values({
    adminUserId,
    action,
    entityType,
    entityId,
    metadata,
  });
}

export async function getPlatformStats(): Promise<PlatformStatsDTO> {
  const db = await getDb();

  const [volAll, volDemo, orgAll, orgDemo, evAll, evDemo, hrAll, hrDemo] = await Promise.all([
    db
      .select({ c: sql<number>`count(*)::int` })
      .from(schema.users)
      .where(sql`${schema.users.role} = 'volunteer' AND ${schema.users.isBlocked} = false`),
    db
      .select({ c: sql<number>`count(*)::int` })
      .from(schema.users)
      .where(sql`${schema.users.role} = 'volunteer' AND ${schema.users.isDemo} = true`),
    db
      .select({ c: sql<number>`count(*)::int` })
      .from(schema.organizations)
      .innerJoin(schema.users, eq(schema.organizations.ownerUserId, schema.users.id))
      .where(
        sql`${schema.organizations.verificationStatus} = 'verified' AND ${schema.users.isBlocked} = false`,
      ),
    db
      .select({ c: sql<number>`count(*)::int` })
      .from(schema.organizations)
      .where(eq(schema.organizations.isDemo, true)),
    db
      .select({ c: sql<number>`count(*)::int` })
      .from(schema.events)
      .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
      .innerJoin(schema.users, eq(schema.organizations.ownerUserId, schema.users.id))
      .where(
        sql`${schema.events.status} IN ('published', 'completed') AND ${schema.organizations.verificationStatus} != 'rejected' AND ${schema.users.isBlocked} = false`,
      ),
    db
      .select({ c: sql<number>`count(*)::int` })
      .from(schema.events)
      .where(sql`${schema.events.status} IN ('published', 'completed') AND ${schema.events.isDemo} = true`),
    db
      .select({ total: sql<number>`coalesce(sum(${schema.volunteerHours.hours}::numeric), 0)::float` })
      .from(schema.volunteerHours)
      .where(eq(schema.volunteerHours.status, 'confirmed')),
    db
      .select({ total: sql<number>`coalesce(sum(${schema.volunteerHours.hours}::numeric), 0)::float` })
      .from(schema.volunteerHours)
      .where(sql`${schema.volunteerHours.status} = 'confirmed' AND ${schema.volunteerHours.isDemo} = true`),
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
      confirmedHours: demoHr,
    },
  };
}

export async function listCategories(onlyActive = true): Promise<CategoryDTO[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.categories)
    .where(onlyActive ? eq(schema.categories.isActive, true) : undefined)
    .orderBy(asc(schema.categories.sortOrder), asc(schema.categories.name));

  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    icon: c.icon,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
  }));
}

export async function getAdminOverview() {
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
    auditList,
  ] = await Promise.all([
      getPlatformStats(),
      db
        .select({
          id: schema.users.id,
          email: schema.users.email,
          role: schema.users.role,
          isBlocked: schema.users.isBlocked,
          blockedReason: schema.users.blockedReason,
          isDemo: schema.users.isDemo,
          createdAt: schema.users.createdAt,
          displayName: schema.volunteerProfiles.displayName,
          orgName: schema.organizations.name,
        })
        .from(schema.users)
        .leftJoin(schema.volunteerProfiles, eq(schema.users.id, schema.volunteerProfiles.userId))
        .leftJoin(schema.organizations, eq(schema.users.id, schema.organizations.ownerUserId))
        .orderBy(desc(schema.users.createdAt))
        .limit(200),
      db.select().from(schema.organizations).orderBy(desc(schema.organizations.createdAt)).limit(200),
      db
        .select({
          event: schema.events,
          orgName: schema.organizations.name,
        })
        .from(schema.events)
        .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
        .orderBy(desc(schema.events.createdAt))
        .limit(200),
      db
        .select({
          hr: schema.volunteerHours,
          volunteerEmail: schema.users.email,
          volunteerName: schema.volunteerProfiles.displayName,
          orgName: schema.organizations.name,
          orgVerification: schema.organizations.verificationStatus,
          eventTitle: schema.events.title,
          eventSlug: schema.events.slug,
        })
        .from(schema.volunteerHours)
        .innerJoin(schema.users, eq(schema.volunteerHours.volunteerUserId, schema.users.id))
        .leftJoin(
          schema.volunteerProfiles,
          eq(schema.volunteerHours.volunteerUserId, schema.volunteerProfiles.userId),
        )
        .innerJoin(
          schema.organizations,
          eq(schema.volunteerHours.organizationId, schema.organizations.id),
        )
        .innerJoin(schema.events, eq(schema.volunteerHours.eventId, schema.events.id))
        .orderBy(desc(schema.volunteerHours.createdAt))
        .limit(200),
      db
        .select({
          review: schema.reviews,
          authorName: schema.volunteerProfiles.displayName,
          orgName: schema.organizations.name,
          eventTitle: schema.events.title,
        })
        .from(schema.reviews)
        .leftJoin(
          schema.volunteerProfiles,
          eq(schema.reviews.authorUserId, schema.volunteerProfiles.userId),
        )
        .innerJoin(schema.organizations, eq(schema.reviews.organizationId, schema.organizations.id))
        .innerJoin(schema.events, eq(schema.reviews.eventId, schema.events.id))
        .orderBy(desc(schema.reviews.createdAt))
        .limit(200),
      db
        .select({
          report: schema.reports,
          reporterEmail: schema.users.email,
        })
        .from(schema.reports)
        .innerJoin(schema.users, eq(schema.reports.reporterUserId, schema.users.id))
        .orderBy(desc(schema.reports.createdAt))
        .limit(200),
      listCategories(false),
      db
        .select({
          log: schema.adminAuditLogs,
          adminEmail: schema.users.email,
        })
        .from(schema.adminAuditLogs)
        .leftJoin(schema.users, eq(schema.adminAuditLogs.adminUserId, schema.users.id))
        .orderBy(desc(schema.adminAuditLogs.createdAt))
        .limit(100),
    ]);

  return {
    stats,
    users: usersList.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role as UserRole,
      name: u.displayName || u.orgName || u.email,
      isBlocked: u.isBlocked,
      blockedReason: u.blockedReason,
      isDemo: u.isDemo,
      createdAt: u.createdAt.toISOString(),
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
      verificationStatus: o.verificationStatus as VerificationStatus,
      verificationNote: o.verificationNote,
      isDemo: o.isDemo,
      createdAt: o.createdAt.toISOString(),
    })),
    events: eventsList.map((e) => ({
      id: e.event.id,
      title: e.event.title,
      slug: e.event.slug,
      organizationName: e.orgName,
      category: e.event.category,
      city: e.event.city,
      startAt: e.event.startAt.toISOString(),
      status: e.event.status as EventStatus,
      isDemo: e.event.isDemo,
    })),
    hours: hoursList.map(
      (h): AdminVolunteerHourDTO => ({
        id: h.hr.id,
        volunteerUserId: h.hr.volunteerUserId,
        volunteerName: h.volunteerName || h.volunteerEmail,
        volunteerEmail: h.volunteerEmail,
        organizationId: h.hr.organizationId,
        organizationName: h.orgName,
        organizationVerified: h.orgVerification === 'verified',
        eventId: h.hr.eventId,
        eventTitle: h.eventTitle,
        eventSlug: h.eventSlug,
        hours: Number(h.hr.hours),
        status: h.hr.status as HoursStatus,
        certificateCode: h.hr.certificateCode ?? null,
        note: h.hr.note,
        confirmedAt: h.hr.confirmedAt?.toISOString() ?? null,
        createdAt: h.hr.createdAt.toISOString(),
      }),
    ),
    reviews: reviewsList.map(
      (r): ReviewDTO => ({
        id: r.review.id,
        authorUserId: r.review.authorUserId,
        authorName: r.authorName ?? 'Волонтёр',
        authorAvatarUrl: null,
        organizationId: r.review.organizationId,
        organizationName: r.orgName,
        eventId: r.review.eventId,
        eventTitle: r.eventTitle,
        rating: r.review.rating,
        comment: r.review.comment,
        moderationStatus: r.review.moderationStatus as ReviewModerationStatus,
        isDemo: r.review.isDemo,
        createdAt: r.review.createdAt.toISOString(),
      }),
    ),
    reports: reportsList.map(
      (r): ReportDTO => ({
        id: r.report.id,
        reporterUserId: r.report.reporterUserId,
        reporterEmail: r.reporterEmail,
        targetType: r.report.targetType as ReportTargetType,
        targetId: r.report.targetId,
        reason: r.report.reason,
        details: r.report.details,
        status: r.report.status as ReportStatus,
        resolutionNote: r.report.resolutionNote,
        resolvedAt: r.report.resolvedAt?.toISOString() ?? null,
        createdAt: r.report.createdAt.toISOString(),
      }),
    ),
    categories: catsList,
    founderSecurity: {
      hasCustomAccessKey: Object.entries(process.env).some(
        ([k, v]) => k.toLowerCase() === 'founder_access_key' && Boolean(v?.trim()),
      ),
      hasPinnedFounderEmail: Object.entries(process.env).some(
        ([k, v]) => k.toLowerCase() === 'founder_email' && Boolean(v?.trim()),
      ),
    },
    auditLogs: auditList.map(
      (a): AdminAuditLogDTO => ({
        id: a.log.id,
        adminUserId: a.log.adminUserId,
        adminEmail: a.adminEmail ?? null,
        action: a.log.action,
        entityType: a.log.entityType,
        entityId: a.log.entityId,
        metadata: (a.log.metadata as Record<string, unknown>) ?? {},
        createdAt: a.log.createdAt.toISOString(),
      }),
    ),
  };
}

export async function adminVerifyOrganization(
  adminUserId: string,
  orgId: string,
  status: VerificationStatus,
  note: string,
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, orgId))
    .limit(1);
  if (rows.length === 0) throw new HttpError(404, 'Организация не найдена');

  const org = rows[0];
  await db
    .update(schema.organizations)
    .set({
      verificationStatus: status,
      verificationNote: note || null,
      verifiedBy: adminUserId,
      verifiedAt: status === 'verified' ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(schema.organizations.id, orgId));

  await createNotification({
    userId: org.ownerUserId,
    type: 'organization_verification',
    title:
      status === 'verified'
        ? 'Организация подтверждена'
        : status === 'rejected'
          ? 'Проверка организации отклонена'
          : 'Статус проверки организации обновлён',
    body:
      status === 'verified'
        ? `Организация «${org.name}» прошла проверку создателем VolnaGO и теперь отображается в публичном каталоге.`
        : note || `Статус проверки организации «${org.name}» изменён на «${status}».`,
    link: '/dashboard/organization',
  });

  await logAdminAction(adminUserId, 'verify_organization', 'organization', orgId, {
    organizationName: org.name,
    verificationStatus: status,
    note,
  });
}

export async function adminDeleteOrganization(
  adminUserId: string,
  orgId: string,
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select({
      org: schema.organizations,
      ownerRole: schema.users.role,
    })
    .from(schema.organizations)
    .innerJoin(schema.users, eq(schema.organizations.ownerUserId, schema.users.id))
    .where(eq(schema.organizations.id, orgId))
    .limit(1);
  if (rows.length === 0) {
    throw new HttpError(404, 'Организация не найдена', 'ORG_NOT_FOUND');
  }
  const { org, ownerRole } = rows[0];
  await db.transaction(async (tx) => {
    await tx.delete(schema.organizations).where(eq(schema.organizations.id, orgId));
    // Also remove the owning organization user account so no orphan role='organization' account remains
    if (ownerRole === 'organization') {
      await tx.delete(schema.users).where(eq(schema.users.id, org.ownerUserId));
    }
  });
  await logAdminAction(adminUserId, 'delete_organization', 'organization', orgId, {
    organizationName: org.name,
    slug: org.slug,
  });
}

export async function adminModerateEvent(
  adminUserId: string,
  eventId: string,
  status: EventStatus,
  reason: string,
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select({
      event: schema.events,
      orgOwnerId: schema.organizations.ownerUserId,
    })
    .from(schema.events)
    .innerJoin(schema.organizations, eq(schema.events.organizationId, schema.organizations.id))
    .where(eq(schema.events.id, eventId))
    .limit(1);
  if (rows.length === 0) throw new HttpError(404, 'Мероприятие не найдено');

  await db
    .update(schema.events)
    .set({ status, updatedAt: new Date() })
    .where(eq(schema.events.id, eventId));

  await createNotification({
    userId: rows[0].orgOwnerId,
    type: 'event_moderated',
    title: 'Изменён статус мероприятия модератором',
    body: `Статус мероприятия «${rows[0].event.title}» изменён на «${status}». ${reason}`.trim(),
    link: '/dashboard/organization',
  });

  await logAdminAction(adminUserId, 'moderate_event', 'event', eventId, {
    title: rows[0].event.title,
    status,
    reason,
  });
}

export async function adminToggleUserBlock(
  adminUserId: string,
  targetUserId: string,
  isBlocked: boolean,
  blockedReason: string,
): Promise<void> {
  if (adminUserId === targetUserId) {
    throw new HttpError(400, 'Нельзя заблокировать собственный аккаунт администратора');
  }

  const db = await getDb();
  const rows = await db.select().from(schema.users).where(eq(schema.users.id, targetUserId)).limit(1);
  if (rows.length === 0) throw new HttpError(404, 'Пользователь не найден');

  await db.transaction(async (tx) => {
    await tx
      .update(schema.users)
      .set({
        isBlocked,
        blockedReason: isBlocked ? blockedReason || 'Нарушение правил платформы' : null,
        updatedAt: new Date(),
      })
      .where(eq(schema.users.id, targetUserId));

    if (isBlocked) {
      await tx.delete(schema.sessions).where(eq(schema.sessions.userId, targetUserId));
    }
  });

  await logAdminAction(
    adminUserId,
    isBlocked ? 'block_user' : 'unblock_user',
    'user',
    targetUserId,
    { email: rows[0].email, blockedReason },
  );
}

export async function adminModerateVolunteerHours(
  adminUserId: string,
  hoursId: string,
  status: 'confirmed' | 'rejected',
  note: string,
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select({
      hr: schema.volunteerHours,
      eventTitle: schema.events.title,
      orgName: schema.organizations.name,
      orgOwnerId: schema.organizations.ownerUserId,
    })
    .from(schema.volunteerHours)
    .innerJoin(schema.events, eq(schema.volunteerHours.eventId, schema.events.id))
    .innerJoin(
      schema.organizations,
      eq(schema.volunteerHours.organizationId, schema.organizations.id),
    )
    .where(eq(schema.volunteerHours.id, hoursId))
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(404, 'Запись о волонтёрских часах не найдена', 'HOURS_NOT_FOUND');
  }

  const { hr, eventTitle, orgName, orgOwnerId } = rows[0];
  const now = new Date();
  const certCode =
    status === 'confirmed' ? hr.certificateCode || generateCertificateCode() : hr.certificateCode;
  const finalNote =
    note.trim() ||
    (status === 'rejected'
      ? 'Аннулировано администратором платформы'
      : 'Восстановлено администратором платформы');

  await db.transaction(async (tx) => {
    await tx
      .update(schema.volunteerHours)
      .set({
        status,
        note: finalNote,
        certificateCode: certCode,
        issuedAt: status === 'confirmed' ? hr.issuedAt || now : hr.issuedAt,
        confirmedAt: status === 'confirmed' ? now : null,
        updatedAt: now,
      })
      .where(eq(schema.volunteerHours.id, hoursId));

    await tx.insert(schema.volunteerHoursHistory).values({
      volunteerHoursId: hoursId,
      changedBy: adminUserId,
      fromStatus: hr.status,
      toStatus: status,
      hoursBefore: hr.hours,
      hoursAfter: hr.hours,
      note: finalNote,
    });
  });

  await Promise.all([
    createNotification({
      userId: hr.volunteerUserId,
      type: status === 'rejected' ? 'hours_revoked' : 'hours_restored',
      title:
        status === 'rejected'
          ? 'Подтверждение волонтёрских часов аннулировано'
          : 'Подтверждение волонтёрских часов восстановлено',
      body:
        status === 'rejected'
          ? `Администрация VolnaGO аннулировала начисление (${Number(hr.hours)} ч.) за «${eventTitle}». Причина: ${finalNote}`
          : `Администрация VolnaGO восстановила подтверждение (${Number(hr.hours)} ч.) за «${eventTitle}».`,
      link: '/dashboard/volunteer?tab=hours',
    }),
    createNotification({
      userId: orgOwnerId,
      type: status === 'rejected' ? 'hours_revoked' : 'hours_restored',
      title:
        status === 'rejected'
          ? 'Администратор аннулировал запись о часах'
          : 'Администратор восстановил запись о часах',
      body: `Мероприятие «${eventTitle}» (${Number(hr.hours)} ч., код ${certCode || '—'}). Комментарий: ${finalNote}`,
      link: '/dashboard/organization?tab=participants',
    }),
  ]);

  await logAdminAction(
    adminUserId,
    status === 'rejected' ? 'revoke_volunteer_hours' : 'restore_volunteer_hours',
    'volunteer_hours',
    hoursId,
    {
      eventTitle,
      organizationName: orgName,
      hours: Number(hr.hours),
      certificateCode: certCode,
      note: finalNote,
    },
  );
}

export async function adminModerateReview(
  adminUserId: string,
  reviewId: string,
  moderationStatus: ReviewModerationStatus,
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.reviews)
    .where(eq(schema.reviews.id, reviewId))
    .limit(1);
  if (rows.length === 0) throw new HttpError(404, 'Отзыв не найден');

  await db
    .update(schema.reviews)
    .set({ moderationStatus, updatedAt: new Date() })
    .where(eq(schema.reviews.id, reviewId));

  await logAdminAction(adminUserId, 'moderate_review', 'review', reviewId, { moderationStatus });
}

export async function adminResolveReport(
  adminUserId: string,
  reportId: string,
  status: ReportStatus,
  resolutionNote: string,
): Promise<void> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.reports)
    .where(eq(schema.reports.id, reportId))
    .limit(1);
  if (rows.length === 0) throw new HttpError(404, 'Жалоба не найдена');

  await db
    .update(schema.reports)
    .set({
      status,
      resolutionNote: resolutionNote || null,
      resolvedBy: adminUserId,
      resolvedAt: status === 'resolved' || status === 'dismissed' ? new Date() : null,
    })
    .where(eq(schema.reports.id, reportId));

  await logAdminAction(adminUserId, 'resolve_report', 'report', reportId, {
    status,
    resolutionNote,
  });
}

export async function adminUpsertCategory(
  adminUserId: string,
  input: {
    slug: string;
    name: string;
    description: string;
    icon: string;
    sortOrder: number;
    isActive: boolean;
  },
): Promise<CategoryDTO> {
  const db = await getDb();
  const existing = await db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.slug, input.slug))
    .limit(1);

  let record;
  if (existing.length > 0) {
    const [updated] = await db
      .update(schema.categories)
      .set({
        name: input.name,
        description: input.description,
        icon: input.icon,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      })
      .where(eq(schema.categories.id, existing[0].id))
      .returning();
    record = updated;
  } else {
    const [created] = await db.insert(schema.categories).values(input).returning();
    record = created;
  }

  await logAdminAction(adminUserId, 'upsert_category', 'category', record.id, {
    slug: record.slug,
    name: record.name,
    isActive: record.isActive,
  });

  return {
    id: record.id,
    slug: record.slug,
    name: record.name,
    description: record.description,
    icon: record.icon,
    sortOrder: record.sortOrder,
    isActive: record.isActive,
  };
}
