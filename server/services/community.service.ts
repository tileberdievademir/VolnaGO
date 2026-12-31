import { and, eq } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { HttpError } from '../utils/http';
import { createNotification } from './notifications.service';
import type { ReviewDTO, VolunteerProfileDTO } from '../../shared/types';
import type { ReviewModerationStatus } from '../../shared/constants';

export async function createReview(
  volunteerUserId: string,
  input: { eventId: string; rating: number; comment: string },
): Promise<ReviewDTO> {
  const db = await getDb();

  // Verify the volunteer actually completed / attended this event
  const appRows = await db
    .select({
      app: schema.applications,
      event: schema.events,
    })
    .from(schema.applications)
    .innerJoin(schema.events, eq(schema.applications.eventId, schema.events.id))
    .where(
      and(
        eq(schema.applications.eventId, input.eventId),
        eq(schema.applications.volunteerUserId, volunteerUserId),
      ),
    )
    .limit(1);

  if (appRows.length === 0) {
    throw new HttpError(403, 'Оставить отзыв могут только участники данного мероприятия', 'FORBIDDEN');
  }

  const { app, event } = appRows[0];
  const eligible =
    app.status === 'completed' ||
    app.attendanceConfirmed ||
    (app.status === 'accepted' && event.status === 'completed');
  if (!eligible) {
    throw new HttpError(
      400,
      'Отзыв доступен после завершения мероприятия или подтверждения вашего участия',
      'PARTICIPATION_NOT_CONFIRMED',
    );
  }

  const existing = await db
    .select({ id: schema.reviews.id })
    .from(schema.reviews)
    .where(
      and(
        eq(schema.reviews.authorUserId, volunteerUserId),
        eq(schema.reviews.eventId, input.eventId),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    throw new HttpError(409, 'Вы уже оставили отзыв на это мероприятие', 'DUPLICATE_REVIEW');
  }

  const [created] = await db
    .insert(schema.reviews)
    .values({
      authorUserId: volunteerUserId,
      organizationId: event.organizationId,
      eventId: event.id,
      rating: input.rating,
      comment: input.comment,
      moderationStatus: 'approved',
      isDemo: false,
    })
    .returning();

  const [vp, orgRows] = await Promise.all([
    db
      .select()
      .from(schema.volunteerProfiles)
      .where(eq(schema.volunteerProfiles.userId, volunteerUserId))
      .limit(1),
    db
      .select({ ownerUserId: schema.organizations.ownerUserId })
      .from(schema.organizations)
      .where(eq(schema.organizations.id, event.organizationId))
      .limit(1),
  ]);

  if (orgRows[0]?.ownerUserId) {
    await createNotification({
      userId: orgRows[0].ownerUserId,
      type: 'new_review',
      title: `Новый отзыв (${input.rating}/5) о мероприятии`,
      body: `${vp[0]?.displayName ?? 'Волонтёр'} оставил(а) отзыв на «${event.title}». Рейтинг организации обновлён.`,
      link: `/events/${event.slug}`,
    });
  }

  return {
    id: created.id,
    authorUserId: created.authorUserId,
    authorName: vp[0]?.displayName ?? 'Волонтёр',
    authorAvatarUrl: vp[0]?.avatarUrl ?? null,
    organizationId: created.organizationId,
    eventId: created.eventId,
    rating: created.rating,
    comment: created.comment,
    moderationStatus: created.moderationStatus as ReviewModerationStatus,
    isDemo: created.isDemo,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function createReport(
  reporterUserId: string,
  input: { targetType: string; targetId: string; reason: string; details: string },
): Promise<{ id: string }> {
  const db = await getDb();
  const [created] = await db
    .insert(schema.reports)
    .values({
      reporterUserId,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason,
      details: input.details,
      status: 'open',
    })
    .returning({ id: schema.reports.id });

  // Notify founder/admins of new moderation report
  const admins = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.role, 'admin'));
  for (const admin of admins) {
    await createNotification({
      userId: admin.id,
      type: 'report_submitted',
      title: `Новая жалоба: ${input.reason}`,
      body: input.details || 'Проверьте обращение в разделе «Жалобы» кабинета создателя.',
      link: '/founder?tab=reports',
    });
  }

  return created;
}

export async function updateVolunteerProfile(
  volunteerUserId: string,
  input: Record<string, unknown>,
): Promise<VolunteerProfileDTO> {
  const db = await getDb();
  const existing = await db
    .select()
    .from(schema.volunteerProfiles)
    .where(eq(schema.volunteerProfiles.userId, volunteerUserId))
    .limit(1);

  if (existing.length === 0) {
    throw new HttpError(404, 'Профиль волонтёра не найден');
  }

  const updateFields: Record<string, unknown> = { updatedAt: new Date() };
  const allowedKeys = [
    'displayName',
    'city',
    'bio',
    'interests',
    'skills',
    'volunteerDirections',
    'avatarUrl',
    'isPublic',
    'showInRating',
    'isMinor',
    'parentalConsentConfirmed',
    'guardianContactNote',
  ];
  for (const key of allowedKeys) {
    if (input[key] !== undefined) {
      updateFields[key] = input[key] === '' ? null : input[key];
    }
  }

  // If volunteer disables public profile, also hide from public rating automatically
  if (updateFields.isPublic === false) {
    updateFields.showInRating = false;
  }

  const [updated] = await db
    .update(schema.volunteerProfiles)
    .set(updateFields)
    .where(eq(schema.volunteerProfiles.userId, volunteerUserId))
    .returning();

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
    parentalConsentConfirmed: updated.parentalConsentConfirmed,
  };
}
