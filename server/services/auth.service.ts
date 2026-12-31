import crypto from 'node:crypto';
import type { ServerResponse } from 'node:http';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { generateOpaqueToken, hashPassword, hashToken, verifyPassword } from '../auth/crypto';
import { createSession } from '../auth/session';
import { HttpError } from '../utils/http';
import { uniqueSlug } from '../utils/slug';
import { getUnreadCount } from './notifications.service';
import type { AuthUser } from '../../shared/types';
import type { UserRole, VerificationStatus } from '../../shared/constants';

export async function getAuthUserById(userId: string): Promise<AuthUser | null> {
  const db = await getDb();
  const userRows = await db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  if (userRows.length === 0) return null;
  const user = userRows[0];

  const unreadNotificationsCount = await getUnreadCount(user.id);

  let volunteerProfile = null;
  if (user.role === 'volunteer') {
    const vp = await db
      .select()
      .from(schema.volunteerProfiles)
      .where(eq(schema.volunteerProfiles.userId, user.id))
      .limit(1);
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
        parentalConsentConfirmed: vp[0].parentalConsentConfirmed,
      };
    }
  }

  let organization = null;
  if (user.role === 'organization') {
    const orgs = await db
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.ownerUserId, user.id))
      .limit(1);
    if (orgs[0]) {
      const o = orgs[0];
      const evCount = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.events)
        .where(eq(schema.events.organizationId, o.id));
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
        socialLinks: (o.socialLinks as Record<string, string>) || {},
        contactsPrivacy: o.contactsPrivacy as 'authenticated' | 'accepted_only' | 'hidden',
        contactEmail: o.contactEmail,
        contactPhone: o.contactPhone,
        verificationStatus: o.verificationStatus as VerificationStatus,
        verificationNote: o.verificationNote,
        isDemo: o.isDemo,
        eventsCount: evCount[0]?.count ?? 0,
        averageRating: null,
        reviewsCount: 0,
        createdAt: o.createdAt.toISOString(),
      };
    }
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role as UserRole,
    isBlocked: user.isBlocked,
    isDemo: user.isDemo,
    createdAt: user.createdAt.toISOString(),
    volunteerProfile,
    organization,
    unreadNotificationsCount,
  };
}

export async function registerUser(
  res: ServerResponse,
  input: {
    email: string;
    password: string;
    accountType: 'volunteer' | 'organization';
    displayName: string;
    city: string;
    organizationType?: string;
    description?: string;
    contactPhone?: string | null;
    focusAreas?: string[];
    volunteerDirections?: string[];
    isMinor?: boolean;
    parentalConsentConfirmed?: boolean;
  },
  userAgent?: string,
): Promise<AuthUser> {
  const db = await getDb();
  const normalizedEmail = input.email.toLowerCase().trim();

  const existing = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, normalizedEmail))
    .limit(1);

  if (existing.length > 0) {
    throw new HttpError(409, 'Не удалось завершить регистрацию с указанными данными. Если у вас уже есть аккаунт, выполните вход.', 'REGISTRATION_CONFLICT');
  }

  const passwordHash = hashPassword(input.password);

  const createdUserId = await db.transaction(async (tx) => {
    const [newUser] = await tx
      .insert(schema.users)
      .values({
        email: normalizedEmail,
        passwordHash,
        // Strictly allow only volunteer or organization — NEVER admin
        role: input.accountType,
        isDemo: false,
      })
      .returning({ id: schema.users.id });

    if (input.accountType === 'volunteer') {
      await tx.insert(schema.volunteerProfiles).values({
        userId: newUser.id,
        displayName: input.displayName,
        city: input.city || 'Бишкек',
        bio: '',
        interests: [],
        skills: [],
        volunteerDirections: input.volunteerDirections || [],
        isPublic: !input.isMinor, // Safer default for minors
        showInRating: !input.isMinor,
        isMinor: Boolean(input.isMinor),
        parentalConsentConfirmed: Boolean(input.parentalConsentConfirmed),
      });
    } else {
      await tx.insert(schema.organizations).values({
        ownerUserId: newUser.id,
        name: input.displayName,
        slug: uniqueSlug(input.displayName),
        organizationType: input.organizationType || 'НКО',
        city: input.city || 'Бишкек',
        description: input.description?.trim() || '',
        mission: '',
        focusAreas: input.focusAreas || [],
        contactEmail: normalizedEmail,
        contactPhone: input.contactPhone || null,
        verificationStatus: 'pending',
        isDemo: false,
      });
    }

    await tx.insert(schema.notifications).values({
      userId: newUser.id,
      type: 'welcome',
      title: 'Добро пожаловать в VolnaGO!',
      body:
        input.accountType === 'volunteer'
          ? 'Заполните профиль волонтёра и выберите первое мероприятие в каталоге.'
          : 'Заполните карточку организации. Заявка на проверку организации отправлена создателю платформы.',
      link: input.accountType === 'volunteer' ? '/dashboard/volunteer' : '/dashboard/organization',
    });

    // Notify founder/admins immediately when a new organization registers for verification
    if (input.accountType === 'organization') {
      const admins = await tx
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.role, 'admin'));
      for (const admin of admins) {
        await tx.insert(schema.notifications).values({
          userId: admin.id,
          type: 'org_verification_requested',
          title: `Новая организация на проверке: «${input.displayName}»`,
          body: `Город: ${input.city || 'Бишкек'}, тип: ${input.organizationType || 'НКО'}. Откройте кабинет создателя для подтверждения.`,
          link: '/founder?tab=organizations',
        });
      }
    }

    return newUser.id;
  });

  await createSession(res, createdUserId, userAgent);
  const authUser = await getAuthUserById(createdUserId);
  if (!authUser) throw new HttpError(500, 'Не удалось загрузить профиль пользователя');
  return authUser;
}

export async function loginUser(
  res: ServerResponse,
  input: { email: string; password: string },
  userAgent?: string,
): Promise<AuthUser> {
  const db = await getDb();
  const normalizedEmail = input.email.toLowerCase().trim();

  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, normalizedEmail))
    .limit(1);

  const user = rows[0];
  if (!user || !user.passwordHash) {
    throw new HttpError(401, 'Неверный email или пароль', 'INVALID_CREDENTIALS');
  }
  if (!verifyPassword(input.password, user.passwordHash)) {
    throw new HttpError(401, 'Неверный email или пароль', 'INVALID_CREDENTIALS');
  }

  if (user.isBlocked) {
    throw new HttpError(
      403,
      user.blockedReason
        ? `Аккаунт заблокирован: ${user.blockedReason}`
        : 'Аккаунт заблокирован администратором',
      'ACCOUNT_BLOCKED',
    );
  }

  await createSession(res, user.id, userAgent);
  const authUser = await getAuthUserById(user.id);
  if (!authUser) throw new HttpError(500, 'Не удалось загрузить данные аккаунта');
  return authUser;
}

export async function requestPasswordReset(email: string): Promise<{ message: string; devResetToken?: string }> {
  const db = await getDb();
  const normalizedEmail = email.toLowerCase().trim();
  const usersFound = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, normalizedEmail))
    .limit(1);

  // Always return generic response to prevent account enumeration
  if (usersFound.length === 0) {
    return {
      message: 'Если аккаунт с таким email существует, инструкция по восстановлению доступа сформирована.',
    };
  }

  const rawToken = generateOpaqueToken(24);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 minutes

  await db.insert(schema.passwordResetTokens).values({
    userId: usersFound[0].id,
    tokenHash,
    expiresAt,
  });

  // In non-production mode (when external SMTP email service is not connected), expose token in response for local testing only
  const isDev = process.env.NODE_ENV !== 'production';
  return {
    message: 'Если аккаунт с таким email существует, инструкция по восстановлению доступа сформирована.',
    ...(isDev ? { devResetToken: rawToken } : {}),
  };
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const db = await getDb();
  const tokenHash = hashToken(token);
  const now = new Date();

  const rows = await db
    .select()
    .from(schema.passwordResetTokens)
    .where(
      and(
        eq(schema.passwordResetTokens.tokenHash, tokenHash),
        gt(schema.passwordResetTokens.expiresAt, now),
        isNull(schema.passwordResetTokens.usedAt),
      ),
    )
    .limit(1);

  if (rows.length === 0) {
    throw new HttpError(400, 'Ссылка для восстановления недействительна или истекла', 'INVALID_RESET_TOKEN');
  }

  const resetRow = rows[0];
  await db.transaction(async (tx) => {
    await tx
      .update(schema.users)
      .set({ passwordHash: hashPassword(newPassword), updatedAt: new Date() })
      .where(eq(schema.users.id, resetRow.userId));

    await tx
      .update(schema.passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(schema.passwordResetTokens.id, resetRow.id));

    // Invalidate all existing sessions on password reset
    await tx.delete(schema.sessions).where(eq(schema.sessions.userId, resetRow.userId));
  });
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const db = await getDb();
  const rows = await db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  if (rows.length === 0 || !rows[0].passwordHash) {
    throw new HttpError(404, 'Пользователь не найден');
  }

  if (!verifyPassword(currentPassword, rows[0].passwordHash)) {
    throw new HttpError(400, 'Неверный текущий пароль', 'WRONG_PASSWORD');
  }

  await db
    .update(schema.users)
    .set({ passwordHash: hashPassword(newPassword), updatedAt: new Date() })
    .where(eq(schema.users.id, userId));
}

function timingSafeMatch(input: string, expected: string): boolean {
  const a = Buffer.from(input, 'utf-8');
  const b = Buffer.from(expected, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getEnvCaseInsensitive(targetName: string): string {
  const direct = process.env[targetName];
  if (direct && direct.trim()) return direct.trim();
  const lower = targetName.toLowerCase();
  for (const [k, v] of Object.entries(process.env)) {
    if (k.toLowerCase() === lower && v && v.trim()) {
      return v.trim();
    }
  }
  return '';
}

export async function authenticateFounder(
  res: ServerResponse,
  input: { email: string; password: string; accessKey: string },
  userAgent?: string,
): Promise<AuthUser> {
  const configuredKey = getEnvCaseInsensitive('FOUNDER_ACCESS_KEY');
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd && !configuredKey) {
    throw new HttpError(
      503,
      'Секретный ключ создателя (FOUNDER_ACCESS_KEY) ещё не настроен в переменных окружения Vercel.',
      'FOUNDER_KEY_NOT_CONFIGURED',
    );
  }

  const effectiveKey = configuredKey || 'volnago-founder-local';
  if (!timingSafeMatch(input.accessKey.trim(), effectiveKey)) {
    throw new HttpError(403, 'Неверный секретный ключ создателя', 'INVALID_FOUNDER_KEY');
  }

  const normalizedEmail = input.email.toLowerCase().trim();
  const pinnedEmail = getEnvCaseInsensitive('FOUNDER_EMAIL').toLowerCase();
  if (pinnedEmail && normalizedEmail !== pinnedEmail) {
    throw new HttpError(
      403,
      'Доступ в кабинет создателя разрешён только для привязанного email владельца',
      'FOUNDER_EMAIL_MISMATCH',
    );
  }

  const db = await getDb();
  const existing = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, normalizedEmail))
    .limit(1);

  let founderUserId: string;

  if (existing.length > 0) {
    const user = existing[0];
    if (!user.passwordHash || !verifyPassword(input.password, user.passwordHash)) {
      throw new HttpError(401, 'Неверный пароль от этого аккаунта', 'INVALID_CREDENTIALS');
    }
    if (user.isBlocked) {
      throw new HttpError(403, 'Аккаунт заблокирован', 'ACCOUNT_BLOCKED');
    }
    founderUserId = user.id;
    if (user.role !== 'admin') {
      await db
        .update(schema.users)
        .set({ role: 'admin', updatedAt: new Date() })
        .where(eq(schema.users.id, user.id));
    }
    await db.insert(schema.adminAuditLogs).values({
      adminUserId: founderUserId,
      action: 'founder_console_login',
      entityType: 'user',
      entityId: founderUserId,
      metadata: { upgradedToAdmin: user.role !== 'admin' },
    });
  } else {
    const [created] = await db
      .insert(schema.users)
      .values({
        email: normalizedEmail,
        passwordHash: hashPassword(input.password),
        role: 'admin',
        isDemo: false,
      })
      .returning({ id: schema.users.id });
    founderUserId = created.id;
    await db.insert(schema.adminAuditLogs).values({
      adminUserId: founderUserId,
      action: 'founder_account_created',
      entityType: 'user',
      entityId: founderUserId,
      metadata: { email: normalizedEmail },
    });
  }

  await createSession(res, founderUserId, userAgent);
  const authUser = await getAuthUserById(founderUserId);
  if (!authUser) throw new HttpError(500, 'Не удалось загрузить профиль создателя');
  return authUser;
}
