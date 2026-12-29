import type { IncomingMessage, ServerResponse } from 'node:http';
import { and, eq, gt } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { generateOpaqueToken, hashToken } from './crypto';
import { appendSetCookie, HttpError, parseCookies } from '../utils/http';
import type { UserRole } from '../../shared/constants';

export const SESSION_COOKIE_NAME = 'volungo_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export interface SessionContext {
  userId: string;
  email: string;
  role: UserRole;
  isBlocked: boolean;
  isDemo: boolean;
  sessionId: string;
}

export async function createSession(
  res: ServerResponse,
  userId: string,
  userAgent?: string,
): Promise<string> {
  const db = await getDb();
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(schema.sessions).values({
    userId,
    tokenHash,
    expiresAt,
    userAgent: userAgent?.slice(0, 250) || null,
  });

  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isProd) parts.push('Secure');

  appendSetCookie(res, parts.join('; '));
  return rawToken;
}

export async function destroySession(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (rawToken) {
    const db = await getDb();
    const tokenHash = hashToken(rawToken);
    await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, tokenHash));
  }

  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isProd) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

export async function getSessionUser(req: IncomingMessage): Promise<SessionContext | null> {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const db = await getDb();
  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const rows = await db
    .select({
      sessionId: schema.sessions.id,
      userId: schema.users.id,
      email: schema.users.email,
      role: schema.users.role,
      isBlocked: schema.users.isBlocked,
      isDemo: schema.users.isDemo,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(and(eq(schema.sessions.tokenHash, tokenHash), gt(schema.sessions.expiresAt, now)))
    .limit(1);

  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    sessionId: row.sessionId,
    userId: row.userId,
    email: row.email,
    role: row.role as UserRole,
    isBlocked: row.isBlocked,
    isDemo: row.isDemo,
  };
}

export async function requireAuth(req: IncomingMessage): Promise<SessionContext> {
  const user = await getSessionUser(req);
  if (!user) {
    throw new HttpError(401, 'Необходима авторизация', 'UNAUTHORIZED');
  }
  if (user.isBlocked) {
    throw new HttpError(403, 'Ваш аккаунт заблокирован администратором', 'ACCOUNT_BLOCKED');
  }
  return user;
}

export async function requireRole(
  req: IncomingMessage,
  allowedRoles: UserRole[],
): Promise<SessionContext> {
  const user = await requireAuth(req);
  if (!allowedRoles.includes(user.role)) {
    throw new HttpError(403, 'Недостаточно прав для выполнения этого действия', 'FORBIDDEN');
  }
  return user;
}
