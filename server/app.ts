import type { IncomingMessage, ServerResponse } from 'node:http';
import { URL } from 'node:url';
import { getSessionUser, requireAuth, requireRole, destroySession } from './auth/session';
import { handleRouteError, HttpError, readJsonBody, sendJson, setSecurityHeaders } from './utils/http';
import { enforceRateLimit, getClientIp } from './utils/rateLimit';
import {
  adminBlockUserSchema,
  adminCategorySchema,
  adminModerateEventSchema,
  adminModerateHoursSchema,
  adminModerateReviewSchema,
  adminResolveReportSchema,
  adminVerifyOrgSchema,
  changePasswordSchema,
  confirmAttendanceSchema,
  confirmHoursSchema,
  createApplicationSchema,
  createEventSchema,
  createInvitationSchema,
  createReportSchema,
  createReviewSchema,
  forgotPasswordSchema,
  founderAuthSchema,
  joinWaitlistSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  respondInvitationSchema,
  respondWaitlistSchema,
  reviewApplicationSchema,
  updateChecklistSchema,
  updateEventSchema,
  updateOrganizationSchema,
  updateVolunteerProfileSchema,
} from './validation/schemas';
import {
  authenticateFounder,
  changePassword,
  getAuthUserById,
  loginUser,
  registerUser,
  requestPasswordReset,
  resetPassword,
} from './services/auth.service';
import {
  createEventForOrg,
  deleteEventForOrg,
  getEventBySlug,
  getProtectedEventContacts,
  listEvents,
  updateEventForOrg,
} from './services/events.service';
import {
  getOrganizationBySlug,
  getProtectedOrganizationContacts,
  listOrganizations,
  updateOrganizationProfile,
} from './services/organizations.service';
import {
  applyToEvent,
  cancelVolunteerApplication,
  exportEventParticipantsCsv,
  listOrganizationApplications,
  listVolunteerApplications,
  markAttendanceByOrg,
  reviewApplicationByOrg,
  updateParticipantChecklist,
} from './services/applications.service';
import {
  cancelWaitlistEntry,
  inviteFromWaitlistByOrg,
  joinEventWaitlist,
  listOrganizationWaitlist,
  listVolunteerWaitlist,
  respondToWaitlistInvitation,
} from './services/waitlist.service';
import {
  cancelOrganizationInvitation,
  listOrganizationInvitations,
  listPublicVolunteersForOrg,
  listVolunteerInvitations,
  respondToVolunteerInvitation,
  sendVolunteerInvitation,
} from './services/invitations.service';
import {
  confirmVolunteerHoursByOrg,
  getPublicRating,
  listVolunteerHours,
  verifyCertificateByCode,
} from './services/hours.service';
import {
  createReport,
  createReview,
  updateVolunteerProfile,
} from './services/community.service';
import {
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './services/notifications.service';
import {
  adminDeleteOrganization,
  adminModerateEvent,
  adminModerateVolunteerHours,
  adminModerateReview,
  adminResolveReport,
  adminToggleUserBlock,
  adminUpsertCategory,
  adminVerifyOrganization,
  getAdminOverview,
  getPlatformStats,
  listCategories,
} from './services/admin.service';
import { getDb, schema } from './db';
import { eq } from 'drizzle-orm';

function matchPath(pathname: string, pattern: string): Record<string, string> | null {
  const pParts = pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  const tParts = pattern.replace(/\/+$/, '').split('/').filter(Boolean);
  if (pParts.length !== tParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < tParts.length; i++) {
    if (tParts[i].startsWith(':')) {
      params[tParts[i].slice(1)] = decodeURIComponent(pParts[i]);
    } else if (tParts[i] !== pParts[i]) {
      return null;
    }
  }
  return params;
}

export async function handleApiRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const method = (req.method || 'GET').toUpperCase();
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    let pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
    // Support Vercel rewrite `/api/(.*) -> /api/index?__path=$1`
    if (pathname === '/api/index' && parsedUrl.searchParams.has('__path')) {
      const rewritten = parsedUrl.searchParams.get('__path') || '';
      pathname = `/api/${rewritten.replace(/^\/+/, '')}`.replace(/\/+$/, '');
      parsedUrl.searchParams.delete('__path');
    }
    const query = parsedUrl.searchParams;
    const ip = getClientIp(req.headers, req.socket?.remoteAddress);

    // Health check
    if (method === 'GET' && pathname === '/api/health') {
      await getDb();
      return sendJson(res, 200, { status: 'ok', service: 'VolnaGO API' });
    }

    // ==================== AUTH ====================
    if (method === 'GET' && pathname === '/api/auth/me') {
      const session = await getSessionUser(req);
      if (!session || session.isBlocked) {
        return sendJson(res, 200, { user: null });
      }
      const user = await getAuthUserById(session.userId);
      return sendJson(res, 200, { user });
    }

    if (method === 'POST' && pathname === '/api/auth/register') {
      enforceRateLimit(`auth:register:${ip}`, { limit: 25, windowMs: 15 * 60 * 1000 });
      const body = registerSchema.parse(await readJsonBody(req));
      const user = await registerUser(res, body, req.headers['user-agent']);
      return sendJson(res, 201, { user });
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      enforceRateLimit(`auth:login:${ip}`, { limit: 40, windowMs: 15 * 60 * 1000 });
      const body = loginSchema.parse(await readJsonBody(req));
      const user = await loginUser(res, body, req.headers['user-agent']);
      return sendJson(res, 200, { user });
    }

    if (method === 'POST' && pathname === '/api/founder/authenticate') {
      enforceRateLimit(`founder:auth:${ip}`, { limit: 8, windowMs: 15 * 60 * 1000 });
      const body = founderAuthSchema.parse(await readJsonBody(req));
      const user = await authenticateFounder(res, body, req.headers['user-agent']);
      return sendJson(res, 200, { user });
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      await destroySession(req, res);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'POST' && pathname === '/api/auth/forgot-password') {
      enforceRateLimit(`auth:forgot:${ip}`, { limit: 15, windowMs: 15 * 60 * 1000 });
      const body = forgotPasswordSchema.parse(await readJsonBody(req));
      const result = await requestPasswordReset(body.email);
      return sendJson(res, 200, result);
    }

    if (method === 'POST' && pathname === '/api/auth/reset-password') {
      enforceRateLimit(`auth:reset:${ip}`, { limit: 15, windowMs: 15 * 60 * 1000 });
      const body = resetPasswordSchema.parse(await readJsonBody(req));
      await resetPassword(body.token, body.newPassword);
      return sendJson(res, 200, { ok: true, message: 'Пароль успешно обновлён' });
    }

    if (method === 'POST' && pathname === '/api/auth/change-password') {
      const user = await requireAuth(req);
      const body = changePasswordSchema.parse(await readJsonBody(req));
      await changePassword(user.userId, body.currentPassword, body.newPassword);
      return sendJson(res, 200, { ok: true, message: 'Пароль изменён' });
    }

    // ==================== PUBLIC ====================
    if (method === 'GET' && pathname === '/api/public/stats') {
      const stats = await getPlatformStats();
      return sendJson(res, 200, stats);
    }

    if (method === 'GET' && pathname === '/api/categories') {
      const categories = await listCategories(true);
      return sendJson(res, 200, { categories });
    }

    if (method === 'GET' && pathname === '/api/rating') {
      const entries = await getPublicRating(query.get('city') || undefined);
      return sendJson(res, 200, { entries });
    }

    // ==================== CERTIFICATES VERIFICATION ====================
    let params = matchPath(pathname, '/api/certificates/verify/:code');
    if (params && method === 'GET') {
      enforceRateLimit(`cert:verify:${ip}`, {
        limit: 40,
        windowMs: 5 * 60 * 1000,
        message: 'Слишком много проверок кодов. Повторите через несколько минут.',
      });
      const certificate = await verifyCertificateByCode(params.code);
      return sendJson(res, 200, { certificate });
    }

    // ==================== EVENTS ====================
    if (method === 'GET' && pathname === '/api/events') {
      const data = await listEvents({
        search: query.get('search') || undefined,
        category: query.get('category') || undefined,
        city: query.get('city') || undefined,
        format: query.get('format') || undefined,
        dateFrom: query.get('dateFrom') || undefined,
        dateTo: query.get('dateTo') || undefined,
        organizationId: query.get('organizationId') || undefined,
        onlyAvailable: query.get('onlyAvailable') === 'true',
        sort: query.get('sort') || undefined,
        status: query.get('status') || undefined,
        page: query.get('page') ? Number(query.get('page')) : 1,
        pageSize: query.get('pageSize') ? Number(query.get('pageSize')) : 12,
      });
      return sendJson(res, 200, data);
    }

    if (method === 'POST' && pathname === '/api/events') {
      const user = await requireRole(req, ['organization']);
      const body = createEventSchema.parse(await readJsonBody(req));
      const event = await createEventForOrg(user.userId, body);
      return sendJson(res, 201, { event });
    }

    params = matchPath(pathname, '/api/events/:eventId/contacts');
    if (params && method === 'GET') {
      const user = await requireAuth(req);
      enforceRateLimit(`contacts:${user.userId}`, { limit: 60, windowMs: 10 * 60 * 1000 });
      const contacts = await getProtectedEventContacts(params.eventId, user);
      return sendJson(res, 200, { contacts });
    }

    params = matchPath(pathname, '/api/events/:eventId/apply');
    if (params && method === 'POST') {
      const user = await requireRole(req, ['volunteer']);
      enforceRateLimit(`apply:${user.userId}`, { limit: 25, windowMs: 10 * 60 * 1000 });
      const body = createApplicationSchema.parse(await readJsonBody(req));
      const application = await applyToEvent(user.userId, params.eventId, body);
      return sendJson(res, 201, { application });
    }

    params = matchPath(pathname, '/api/events/:eventId/waitlist');
    if (params && method === 'POST') {
      const user = await requireRole(req, ['volunteer']);
      enforceRateLimit(`waitlist:${user.userId}`, { limit: 25, windowMs: 10 * 60 * 1000 });
      const body = joinWaitlistSchema.parse(await readJsonBody(req));
      const entry = await joinEventWaitlist(user.userId, params.eventId, body);
      return sendJson(res, 201, { entry });
    }

    params = matchPath(pathname, '/api/events/:slugOrId');
    if (params && method === 'GET') {
      const viewer = await getSessionUser(req);
      const event = await getEventBySlug(params.slugOrId, viewer);
      return sendJson(res, 200, { event });
    }
    if (params && method === 'PATCH') {
      const user = await requireRole(req, ['organization']);
      const body = updateEventSchema.parse(await readJsonBody(req));
      const event = await updateEventForOrg(user.userId, params.slugOrId, body);
      return sendJson(res, 200, { event });
    }
    if (params && method === 'DELETE') {
      const user = await requireRole(req, ['organization']);
      await deleteEventForOrg(user.userId, params.slugOrId);
      return sendJson(res, 200, { ok: true });
    }

    // ==================== ORGANIZATIONS ====================
    if (method === 'GET' && pathname === '/api/organizations') {
      const organizations = await listOrganizations({
        search: query.get('search') || undefined,
        city: query.get('city') || undefined,
        focusArea: query.get('focusArea') || undefined,
        verificationStatus: query.get('verificationStatus') || undefined,
      });
      return sendJson(res, 200, { organizations });
    }

    params = matchPath(pathname, '/api/organizations/:orgId/contacts');
    if (params && method === 'GET') {
      const user = await requireAuth(req);
      enforceRateLimit(`contacts:${user.userId}`, { limit: 60, windowMs: 10 * 60 * 1000 });
      const contacts = await getProtectedOrganizationContacts(params.orgId, user);
      return sendJson(res, 200, { contacts });
    }

    params = matchPath(pathname, '/api/organizations/:slug');
    if (params && method === 'GET') {
      const viewer = await getSessionUser(req);
      const data = await getOrganizationBySlug(params.slug, viewer);
      return sendJson(res, 200, data);
    }

    // ==================== VOLUNTEER DASHBOARD ====================
    if (method === 'PATCH' && pathname === '/api/volunteer/profile') {
      const user = await requireRole(req, ['volunteer']);
      const body = updateVolunteerProfileSchema.parse(await readJsonBody(req));
      const profile = await updateVolunteerProfile(user.userId, body);
      return sendJson(res, 200, { profile });
    }

    if (method === 'GET' && pathname === '/api/volunteer/applications') {
      const user = await requireRole(req, ['volunteer']);
      const applications = await listVolunteerApplications(user.userId);
      return sendJson(res, 200, { applications });
    }

    params = matchPath(pathname, '/api/volunteer/applications/:applicationId/cancel');
    if (params && method === 'POST') {
      const user = await requireRole(req, ['volunteer']);
      await cancelVolunteerApplication(user.userId, params.applicationId);
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/volunteer/applications/:applicationId/checklist');
    if (params && method === 'PATCH') {
      const user = await requireRole(req, ['volunteer']);
      const body = updateChecklistSchema.parse(await readJsonBody(req));
      const checklistState = await updateParticipantChecklist(
        user.userId,
        params.applicationId,
        body.checklistState,
      );
      return sendJson(res, 200, { checklistState });
    }

    if (method === 'GET' && pathname === '/api/volunteer/waitlist') {
      const user = await requireRole(req, ['volunteer']);
      const waitlist = await listVolunteerWaitlist(user.userId);
      return sendJson(res, 200, { waitlist });
    }

    params = matchPath(pathname, '/api/volunteer/waitlist/:waitlistId/cancel');
    if (params && method === 'POST') {
      const user = await requireRole(req, ['volunteer']);
      await cancelWaitlistEntry(user.userId, params.waitlistId);
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/volunteer/waitlist/:waitlistId/respond');
    if (params && method === 'POST') {
      const user = await requireRole(req, ['volunteer']);
      const body = respondWaitlistSchema.parse(await readJsonBody(req));
      const result = await respondToWaitlistInvitation(user.userId, params.waitlistId, body.accept);
      return sendJson(res, 200, result);
    }

    if (method === 'GET' && pathname === '/api/volunteer/hours') {
      const user = await requireRole(req, ['volunteer']);
      const hours = await listVolunteerHours(user.userId);
      return sendJson(res, 200, { hours });
    }

    // ==================== ORGANIZATION DASHBOARD ====================
    if (method === 'PATCH' && pathname === '/api/organization/profile') {
      const user = await requireRole(req, ['organization']);
      const body = updateOrganizationSchema.parse(await readJsonBody(req));
      const organization = await updateOrganizationProfile(user.userId, body);
      return sendJson(res, 200, { organization });
    }

    if (method === 'GET' && pathname === '/api/organization/events') {
      const user = await requireRole(req, ['organization']);
      const db = await getDb();
      const orgRows = await db
        .select({ id: schema.organizations.id })
        .from(schema.organizations)
        .where(eq(schema.organizations.ownerUserId, user.userId))
        .limit(1);
      if (orgRows.length === 0) return sendJson(res, 200, { items: [], total: 0 });
      const data = await listEvents({
        organizationId: orgRows[0].id,
        status: 'all',
        includeArchived: true,
        page: 1,
        pageSize: 48,
        sort: 'date_desc',
      });
      return sendJson(res, 200, data);
    }

    params = matchPath(pathname, '/api/organization/events/:eventId/export.csv');
    if (params && method === 'GET') {
      const user = await requireRole(req, ['organization']);
      const { filename, csv } = await exportEventParticipantsCsv(user.userId, params.eventId);
      setSecurityHeaders(res);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.end(csv);
      return;
    }

    if (method === 'GET' && pathname === '/api/organization/applications') {
      const user = await requireRole(req, ['organization']);
      const applications = await listOrganizationApplications(
        user.userId,
        query.get('eventId') || undefined,
        query.get('status') || undefined,
      );
      return sendJson(res, 200, { applications });
    }

    params = matchPath(pathname, '/api/organization/applications/:applicationId/review');
    if (params && method === 'POST') {
      const user = await requireRole(req, ['organization']);
      const body = reviewApplicationSchema.parse(await readJsonBody(req));
      await reviewApplicationByOrg(user.userId, params.applicationId, body.status, body.note);
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/organization/applications/:applicationId/attendance');
    if (params && method === 'POST') {
      const user = await requireRole(req, ['organization']);
      const body = confirmAttendanceSchema.parse(await readJsonBody(req));
      const nextStatus: 'present' | 'absent' =
        body.attendanceStatus ?? (body.attended ? 'present' : 'absent');
      const result = await markAttendanceByOrg(
        user.userId,
        params.applicationId,
        nextStatus,
        body.note,
      );
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (method === 'GET' && pathname === '/api/organization/waitlist') {
      const user = await requireRole(req, ['organization']);
      const waitlist = await listOrganizationWaitlist(
        user.userId,
        query.get('eventId') || undefined,
      );
      return sendJson(res, 200, { waitlist });
    }

    params = matchPath(pathname, '/api/organization/waitlist/:waitlistId/invite');
    if (params && method === 'POST') {
      const user = await requireRole(req, ['organization']);
      await inviteFromWaitlistByOrg(user.userId, params.waitlistId);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'POST' && pathname === '/api/organization/hours/confirm') {
      const user = await requireRole(req, ['organization']);
      const body = confirmHoursSchema.parse(await readJsonBody(req));
      const record = await confirmVolunteerHoursByOrg(user.userId, body);
      return sendJson(res, 200, { record });
    }

    // ==================== VOLUNTEER DIRECTORY & INVITATIONS ====================
    if (method === 'GET' && pathname === '/api/organization/volunteers') {
      const user = await requireRole(req, ['organization']);
      const volunteers = await listPublicVolunteersForOrg(user.userId, {
        search: query.get('search') || undefined,
        city: query.get('city') || undefined,
        direction: query.get('direction') || undefined,
        skill: query.get('skill') || undefined,
        sort: query.get('sort') || undefined,
      });
      return sendJson(res, 200, { volunteers });
    }

    if (method === 'GET' && pathname === '/api/organization/invitations') {
      const user = await requireRole(req, ['organization']);
      const invitations = await listOrganizationInvitations(user.userId);
      return sendJson(res, 200, { invitations });
    }

    if (method === 'POST' && pathname === '/api/organization/invitations') {
      const user = await requireRole(req, ['organization']);
      enforceRateLimit(`org:invite:${user.userId}`, { limit: 40, windowMs: 15 * 60 * 1000 });
      const body = createInvitationSchema.parse(await readJsonBody(req));
      const invitation = await sendVolunteerInvitation(user.userId, body);
      return sendJson(res, 201, { invitation });
    }

    params = matchPath(pathname, '/api/organization/invitations/:invitationId');
    if (params && method === 'DELETE') {
      const user = await requireRole(req, ['organization']);
      await cancelOrganizationInvitation(user.userId, params.invitationId);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'GET' && pathname === '/api/volunteer/invitations') {
      const user = await requireRole(req, ['volunteer']);
      const invitations = await listVolunteerInvitations(user.userId);
      return sendJson(res, 200, { invitations });
    }

    params = matchPath(pathname, '/api/volunteer/invitations/:invitationId/respond');
    if (params && method === 'POST') {
      const user = await requireRole(req, ['volunteer']);
      const body = respondInvitationSchema.parse(await readJsonBody(req));
      const result = await respondToVolunteerInvitation(user.userId, params.invitationId, body.accept);
      return sendJson(res, 200, result);
    }

    // ==================== REVIEWS & REPORTS ====================
    if (method === 'POST' && pathname === '/api/reviews') {
      const user = await requireRole(req, ['volunteer']);
      const body = createReviewSchema.parse(await readJsonBody(req));
      const review = await createReview(user.userId, body);
      return sendJson(res, 201, { review });
    }

    if (method === 'POST' && pathname === '/api/reports') {
      const user = await requireAuth(req);
      const body = createReportSchema.parse(await readJsonBody(req));
      const report = await createReport(user.userId, body);
      return sendJson(res, 201, { report });
    }

    // ==================== NOTIFICATIONS ====================
    if (method === 'GET' && pathname === '/api/notifications') {
      const user = await requireAuth(req);
      const notifications = await getUserNotifications(user.userId);
      return sendJson(res, 200, { notifications });
    }

    if (method === 'POST' && pathname === '/api/notifications/read-all') {
      const user = await requireAuth(req);
      await markAllNotificationsRead(user.userId);
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/notifications/:id/read');
    if (params && method === 'POST') {
      const user = await requireAuth(req);
      await markNotificationRead(user.userId, params.id);
      return sendJson(res, 200, { ok: true });
    }

    // ==================== ADMIN ====================
    if (method === 'GET' && pathname === '/api/admin/overview') {
      await requireRole(req, ['admin']);
      const overview = await getAdminOverview();
      return sendJson(res, 200, overview);
    }

    params = matchPath(pathname, '/api/admin/organizations/:orgId/verify');
    if (params && method === 'POST') {
      const admin = await requireRole(req, ['admin']);
      const body = adminVerifyOrgSchema.parse(await readJsonBody(req));
      await adminVerifyOrganization(
        admin.userId,
        params.orgId,
        body.verificationStatus,
        body.verificationNote,
      );
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/admin/organizations/:orgId');
    if (params && method === 'DELETE') {
      const admin = await requireRole(req, ['admin']);
      await adminDeleteOrganization(admin.userId, params.orgId);
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/admin/events/:eventId/moderate');
    if (params && method === 'POST') {
      const admin = await requireRole(req, ['admin']);
      const body = adminModerateEventSchema.parse(await readJsonBody(req));
      await adminModerateEvent(admin.userId, params.eventId, body.status, body.reason);
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/admin/users/:userId/block');
    if (params && method === 'POST') {
      const admin = await requireRole(req, ['admin']);
      const body = adminBlockUserSchema.parse(await readJsonBody(req));
      await adminToggleUserBlock(admin.userId, params.userId, body.isBlocked, body.blockedReason);
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/admin/hours/:hoursId/moderate');
    if (params && method === 'POST') {
      const admin = await requireRole(req, ['admin']);
      const body = adminModerateHoursSchema.parse(await readJsonBody(req));
      await adminModerateVolunteerHours(admin.userId, params.hoursId, body.status, body.note);
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/admin/reviews/:reviewId/moderate');
    if (params && method === 'POST') {
      const admin = await requireRole(req, ['admin']);
      const body = adminModerateReviewSchema.parse(await readJsonBody(req));
      await adminModerateReview(admin.userId, params.reviewId, body.moderationStatus);
      return sendJson(res, 200, { ok: true });
    }

    params = matchPath(pathname, '/api/admin/reports/:reportId/resolve');
    if (params && method === 'POST') {
      const admin = await requireRole(req, ['admin']);
      const body = adminResolveReportSchema.parse(await readJsonBody(req));
      await adminResolveReport(admin.userId, params.reportId, body.status, body.resolutionNote);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'POST' && pathname === '/api/admin/categories') {
      const admin = await requireRole(req, ['admin']);
      const body = adminCategorySchema.parse(await readJsonBody(req));
      const category = await adminUpsertCategory(admin.userId, body);
      return sendJson(res, 200, { category });
    }

    throw new HttpError(404, 'Маршрут API не найден', 'NOT_FOUND');
  } catch (err) {
    handleRouteError(res, err);
  }
}
