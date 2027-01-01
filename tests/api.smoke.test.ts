import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { inArray } from 'drizzle-orm';
import { handleApiRequest } from '../server/app';
import { getDb, resetTestDb, schema } from '../server/db';
import { ensureBaseData } from '../server/db/seed-runner';
import { clearRateLimits } from '../server/utils/rateLimit';

let server: http.Server;
let baseUrl: string;
const createdUserIds: string[] = [];

async function api(
  path: string,
  options: { method?: string; body?: unknown; cookie?: string } = {},
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers: {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(options.cookie ? { Cookie: options.cookie } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const setCookie = res.headers.get('set-cookie') || '';
  const cookie = setCookie.split(';')[0] || '';
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data, cookie };
}

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.USE_PGLITE = 'true';
  clearRateLimits();
  await resetTestDb();
  const db = await getDb();
  await ensureBaseData(db);

  server = http.createServer((req, res) => {
    void handleApiRequest(req, res);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  // Explicit cleanup of created smoke-test records (works cleanly for both PGlite and external DB)
  try {
    if (createdUserIds.length > 0) {
      const db = await getDb();
      await db.delete(schema.users).where(inArray(schema.users.id, createdUserIds));
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await resetTestDb();
  }
});

describe('VolunGo API Smoke Test (Health, Full CRUD, Application, Hours, Cleanup)', () => {
  it('проверяет health/БД, CRUD мероприятия, отклик, смену статуса, контакты, часы и очистку', async () => {
    // 1. Health & DB check
    const health = await api('/api/health');
    expect(health.status).toBe(200);
    expect(health.data.status).toBe('ok');

    const stats = await api('/api/public/stats');
    expect(stats.status).toBe(200);
    expect(stats.data.includesDemoData).toBe(false);
    expect(stats.data.eventsCount).toBe(0);
    expect(stats.data.organizationsCount).toBe(0);

    const cats = await api('/api/categories');
    expect(cats.status).toBe(200);
    expect(cats.data.categories.length).toBeGreaterThanOrEqual(11);

    // 2. Register temporary smoke organization & volunteer
    const suffix = Date.now();
    const orgReg = await api('/api/auth/register', {
      method: 'POST',
      body: {
        email: `smoke-org-${suffix}@volungo.kg`,
        password: 'SmokePassword123!',
        accountType: 'organization',
        displayName: 'Smoke Организация Бишкек',
        city: 'Бишкек',
        description: 'Помогаем развивать городские экологические проекты в Бишкеке.',
        contactPhone: '+996 555 112 233',
        focusAreas: ['ecology', 'education'],
      },
    });
    expect(orgReg.status).toBe(201);
    expect(orgReg.data.user.organization.description).toContain('экологические');
    expect(orgReg.data.user.organization.contactPhone).toBe('+996555112233');
    expect(orgReg.data.user.organization.focusAreas).toEqual(['ecology', 'education']);
    createdUserIds.push(orgReg.data.user.id);
    const orgCookie = orgReg.cookie;

    // Verify newly registered unverified org is hidden from public /api/organizations
    const pubOrgsBefore = await api('/api/organizations');
    expect(pubOrgsBefore.status).toBe(200);
    expect(
      pubOrgsBefore.data.organizations.some(
        (o: { id: string }) => o.id === orgReg.data.user.organization.id,
      ),
    ).toBe(false);

    // Verify smart website & social link normalization (bare domain & @handle)
    const orgProfilePatch = await api('/api/organization/profile', {
      method: 'PATCH',
      cookie: orgCookie,
      body: {
        website: 'smoke-org.kg',
        socialLinks: { telegram: '@smoke_org_kg', instagram: '@smoke_insta' },
      },
    });
    expect(orgProfilePatch.status).toBe(200);
    expect(orgProfilePatch.data.organization.website).toBe('https://smoke-org.kg');
    expect(orgProfilePatch.data.organization.socialLinks.telegram).toBe('https://t.me/smoke_org_kg');
    expect(orgProfilePatch.data.organization.socialLinks.instagram).toBe('https://instagram.com/smoke_insta');

    const volReg = await api('/api/auth/register', {
      method: 'POST',
      body: {
        email: `smoke-vol-${suffix}@volungo.kg`,
        password: 'SmokePassword123!',
        accountType: 'volunteer',
        displayName: 'Smoke Волонтёр',
        city: 'Бишкек',
        volunteerDirections: ['ecology', 'animals'],
      },
    });
    expect(volReg.status).toBe(201);
    expect(volReg.data.user.volunteerProfile.volunteerDirections).toEqual(['ecology', 'animals']);
    createdUserIds.push(volReg.data.user.id);
    const volCookie = volReg.cookie;

    const startAt = new Date(Date.now() + 86400000 * 3).toISOString();
    const endAt = new Date(Date.now() + 86400000 * 3 + 3 * 3600 * 1000).toISOString();
    const tinyJpgDataUrl =
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';

    // 3. CREATE Event #1 (for Delete verification)
    const tempEv = await api('/api/events', {
      method: 'POST',
      cookie: orgCookie,
      body: {
        title: 'Временное событие для проверки CRUD',
        description: 'Проверка полного цикла создания, чтения, редактирования и удаления события.',
        category: 'ecology',
        format: 'offline',
        city: 'Бишкек',
        location: 'Парк Дубовый',
        meetingPoint: 'Центральный вход',
        startAt,
        endAt,
        durationHours: 3,
        capacity: 10,
        coordinatorName: 'Куратор Smoke',
        coordinatorPhone: '+996 555 909 808',
        imageUrl: tinyJpgDataUrl,
        status: 'draft',
      },
    });
    expect(tempEv.status).toBe(201);
    const tempId = tempEv.data.event.id;
    const tempSlug = tempEv.data.event.slug;
    expect(tempEv.data.event.imageUrl).toBe(tinyJpgDataUrl);

    // 4. READ & UPDATE Event #1
    const readEv = await api(`/api/events/${tempSlug}`, { cookie: orgCookie });
    expect(readEv.status).toBe(200);
    expect(readEv.data.event.title).toBe('Временное событие для проверки CRUD');

    const updEv = await api(`/api/events/${tempId}`, {
      method: 'PATCH',
      cookie: orgCookie,
      body: { title: 'Обновлённое событие CRUD', status: 'published' },
    });
    expect(updEv.status).toBe(200);
    expect(updEv.data.event.title).toBe('Обновлённое событие CRUD');
    expect(updEv.data.event.coordinatorPhone).toBe('+996555909808');

    // 5. DELETE Event #1 & verify 404
    const delForbidden = await api(`/api/events/${tempId}`, {
      method: 'DELETE',
      cookie: volCookie,
    });
    expect(delForbidden.status).toBe(403);

    const delOk = await api(`/api/events/${tempId}`, {
      method: 'DELETE',
      cookie: orgCookie,
    });
    expect(delOk.status).toBe(200);

    const readDeleted = await api(`/api/events/${tempSlug}`, { cookie: orgCookie });
    expect(readDeleted.status).toBe(404);

    // 6. CREATE Event #2 -> Contacts -> Apply -> Accept -> Attendance -> Confirm Hours -> Verify VG-code
    const liveEv = await api('/api/events', {
      method: 'POST',
      cookie: orgCookie,
      body: {
        title: 'Помощь приюту — smoke-проверка',
        description: 'Выгул собак и уборка вольеров совместно с волонтёрами города Бишкек.',
        category: 'animals',
        format: 'offline',
        city: 'Бишкек',
        location: 'с. Новопокровка',
        meetingPoint: 'Остановка у ЦУМа',
        startAt,
        endAt,
        durationHours: 3,
        capacity: 5,
        coordinatorName: 'Алина',
        coordinatorPhone: '0700 444 555',
        coordinatorEmail: 'alina-smoke@volungo.kg',
        imageUrl: '/images/events/animals.jpg',
        status: 'published',
      },
    });
    expect(liveEv.status).toBe(201);
    const liveEventId = liveEv.data.event.id;

    // Contacts: guest -> 401, authenticated volunteer -> 200 with phone & email
    expect((await api(`/api/events/${liveEventId}/contacts`)).status).toBe(401);
    const contacts = await api(`/api/events/${liveEventId}/contacts`, { cookie: volCookie });
    expect(contacts.status).toBe(200);
    expect(contacts.data.contacts.allowed).toBe(true);
    expect(contacts.data.contacts.coordinatorPhone).toBe('+996700444555');

    // Apply -> Approve -> Mark present -> Confirm hours -> Verify code
    const apply = await api(`/api/events/${liveEventId}/apply`, {
      method: 'POST',
      cookie: volCookie,
      body: { message: 'Готов помочь!', contactPhone: '0555 102 030', parentalConsentAccepted: true },
    });
    expect(apply.status).toBe(201);
    const appId = apply.data.application.id;

    const accept = await api(`/api/organization/applications/${appId}/review`, {
      method: 'POST',
      cookie: orgCookie,
      body: { status: 'accepted' },
    });
    expect(accept.status).toBe(200);

    const attend = await api(`/api/organization/applications/${appId}/attendance`, {
      method: 'POST',
      cookie: orgCookie,
      body: { attendanceStatus: 'present' },
    });
    expect(attend.status).toBe(200);

    const confirm = await api('/api/organization/hours/confirm', {
      method: 'POST',
      cookie: orgCookie,
      body: { applicationId: appId, hours: 3, status: 'confirmed', note: 'Спасибо!' },
    });
    expect(confirm.status).toBe(200);
    const code = confirm.data.record.certificateCode;
    expect(code).toMatch(/^VG-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    // Cannot mark 'absent' after hours are already confirmed -> 409 integrity lock
    const badAbsentAfterHours = await api(`/api/organization/applications/${appId}/attendance`, {
      method: 'POST',
      cookie: orgCookie,
      body: { attendanceStatus: 'absent' },
    });
    expect(badAbsentAfterHours.status).toBe(409);

    // Event with confirmed hours cannot be hard-deleted (data integrity protection -> 409)
    const delProtected = await api(`/api/events/${liveEventId}`, {
      method: 'DELETE',
      cookie: orgCookie,
    });
    expect(delProtected.status).toBe(409);

    // Public verification succeeds
    const verified = await api(`/api/certificates/verify/${code}`);
    expect(verified.status).toBe(200);
    expect(verified.data.certificate.valid).toBe(true);
    expect(verified.data.certificate.hours).toBe(3);

    // 7. Volunteer directory & direct invitation flow (org -> volunteer -> accept -> auto-accepted application)
    const inviteEv = await api('/api/events', {
      method: 'POST',
      cookie: orgCookie,
      body: {
        title: 'Событие для проверки приглашения волонтёров',
        description: 'Проверяем базу волонтёров и отправку персонального приглашения от организации.',
        category: 'ecology',
        format: 'offline',
        city: 'Бишкек',
        location: 'Парк Победы',
        startAt,
        endAt,
        durationHours: 2,
        capacity: 10,
        status: 'published',
      },
    });
    expect(inviteEv.status).toBe(201);
    const inviteEventId = inviteEv.data.event.id;

    const dirRes = await api('/api/organization/volunteers?city=Бишкек&direction=ecology', {
      cookie: orgCookie,
    });
    expect(dirRes.status).toBe(200);
    const foundVol = dirRes.data.volunteers.find(
      (v: { userId: string }) => v.userId === volReg.data.user.id,
    );
    expect(foundVol).toBeTruthy();
    expect(foundVol.confirmedHours).toBe(3);

    const sendInv = await api('/api/organization/invitations', {
      method: 'POST',
      cookie: orgCookie,
      body: {
        volunteerUserId: volReg.data.user.id,
        eventId: inviteEventId,
        message: 'Будем рады видеть вас в нашей команде!',
      },
    });
    expect(sendInv.status).toBe(201);
    const invId = sendInv.data.invitation.id;

    // Duplicate pending invitation is blocked with 409
    const dupInv = await api('/api/organization/invitations', {
      method: 'POST',
      cookie: orgCookie,
      body: {
        volunteerUserId: volReg.data.user.id,
        eventId: inviteEventId,
        message: 'Повтор',
      },
    });
    expect(dupInv.status).toBe(409);

    const volInvs = await api('/api/volunteer/invitations', { cookie: volCookie });
    expect(volInvs.status).toBe(200);
    expect(volInvs.data.invitations.some((i: { id: string }) => i.id === invId)).toBe(true);

    const acceptInv = await api(`/api/volunteer/invitations/${invId}/respond`, {
      method: 'POST',
      cookie: volCookie,
      body: { accept: true },
    });
    expect(acceptInv.status).toBe(200);
    expect(acceptInv.data.status).toBe('accepted');

    // Withdraw and re-invite to the SAME event -> must cleanly update existing application without unique-key crash!
    const volAppsMid = await api('/api/volunteer/applications', { cookie: volCookie });
    const inviteApp = volAppsMid.data.applications.find(
      (a: { eventId: string; status: string }) =>
        a.eventId === inviteEventId && a.status === 'accepted',
    );
    expect(inviteApp).toBeTruthy();

    const withdrawRes = await api(`/api/volunteer/applications/${inviteApp.id}/cancel`, {
      method: 'POST',
      cookie: volCookie,
    });
    expect(withdrawRes.status).toBe(200);

    const reInvite = await api('/api/organization/invitations', {
      method: 'POST',
      cookie: orgCookie,
      body: {
        volunteerUserId: volReg.data.user.id,
        eventId: inviteEventId,
        message: 'Повторное приглашение после отмены',
      },
    });
    expect(reInvite.status).toBe(201);

    const reAccept = await api(`/api/volunteer/invitations/${reInvite.data.invitation.id}/respond`, {
      method: 'POST',
      cookie: volCookie,
      body: { accept: true },
    });
    expect(reAccept.status).toBe(200);
    expect(reAccept.data.status).toBe('accepted');

    const volAppsAfter = await api('/api/volunteer/applications', { cookie: volCookie });
    expect(
      volAppsAfter.data.applications.some(
        (a: { eventId: string; status: string }) =>
          a.eventId === inviteEventId && a.status === 'accepted',
      ),
    ).toBe(true);

    // 8. Exclusive Founder Console authentication (wrong key -> 403, valid key -> admin session + verify org)
    process.env.FOUNDER_ACCESS_KEY = 'secret-founder-smoke-key-2026';
    const badFounder = await api('/api/founder/authenticate', {
      method: 'POST',
      body: {
        email: `founder-${suffix}@volnago.kg`,
        password: 'FounderPassword123!',
        accessKey: 'wrong-key-attempt',
      },
    });
    expect(badFounder.status).toBe(403);

    const okFounder = await api('/api/founder/authenticate', {
      method: 'POST',
      body: {
        email: `founder-${suffix}@volnago.kg`,
        password: 'FounderPassword123!',
        accessKey: 'secret-founder-smoke-key-2026',
      },
    });
    expect(okFounder.status).toBe(200);
    expect(okFounder.data.user.role).toBe('admin');
    createdUserIds.push(okFounder.data.user.id);
    const founderCookie = okFounder.cookie;

    const verifyOrgRes = await api(
      `/api/admin/organizations/${orgReg.data.user.organization.id}/verify`,
      {
        method: 'POST',
        cookie: founderCookie,
        body: { verificationStatus: 'verified', verificationNote: 'Проверено создателем' },
      },
    );
    expect(verifyOrgRes.status).toBe(200);

    // 9. Public catalog hides unverified orgs until approved; now orgReg appears!
    const pubOrgsAfterVerify = await api('/api/organizations');
    expect(pubOrgsAfterVerify.status).toBe(200);
    expect(
      pubOrgsAfterVerify.data.organizations.some(
        (o: { id: string }) => o.id === orgReg.data.user.organization.id,
      ),
    ).toBe(true);

    // 10. Full cycle: complete event -> volunteer review -> org rating recalculation
    const completeEv = await api(`/api/events/${liveEventId}`, {
      method: 'PATCH',
      cookie: orgCookie,
      body: { status: 'completed' },
    });
    expect(completeEv.status).toBe(200);

    const reviewRes = await api('/api/reviews', {
      method: 'POST',
      cookie: volCookie,
      body: {
        eventId: liveEventId,
        rating: 5,
        comment: 'Отличная организация, всё прошло чётко и душевно!',
      },
    });
    expect(reviewRes.status).toBe(201);

    const orgPublicProfile = await api(
      `/api/organizations/${orgReg.data.user.organization.slug}`,
    );
    expect(orgPublicProfile.status).toBe(200);
    expect(orgPublicProfile.data.organization.averageRating).toBe(5);
    expect(orgPublicProfile.data.organization.reviewsCount).toBe(1);

    // 11. Founder Console hours oversight: inspect VG-code, revoke suspicious hours, verify invalid, then restore
    const overviewRes = await api('/api/admin/overview', { cookie: founderCookie });
    expect(overviewRes.status).toBe(200);
    const issuedHour = overviewRes.data.hours.find(
      (h: { certificateCode: string }) => h.certificateCode === code,
    );
    expect(issuedHour).toBeTruthy();
    expect(issuedHour.status).toBe('confirmed');

    const revokeRes = await api(`/api/admin/hours/${issuedHour.id}/moderate`, {
      method: 'POST',
      cookie: founderCookie,
      body: { status: 'rejected', note: 'Проверка аннулирования основателем' },
    });
    expect(revokeRes.status).toBe(200);

    const certAfterRevoke = await api(`/api/certificates/verify/${code}`);
    expect(certAfterRevoke.status).toBe(200);
    expect(certAfterRevoke.data.certificate.valid).toBe(false);
    expect(certAfterRevoke.data.certificate.status).toBe('rejected');

    const restoreRes = await api(`/api/admin/hours/${issuedHour.id}/moderate`, {
      method: 'POST',
      cookie: founderCookie,
      body: { status: 'confirmed', note: 'Подтверждение восстановлено' },
    });
    expect(restoreRes.status).toBe(200);

    const certAfterRestore = await api(`/api/certificates/verify/${code}`);
    expect(certAfterRestore.status).toBe(200);
    expect(certAfterRestore.data.certificate.valid).toBe(true);
  });
});
