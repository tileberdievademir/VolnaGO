import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { handleApiRequest } from '../server/app';
import { getDb, resetTestDb } from '../server/db';
import { ensureBaseData } from '../server/db/seed-runner';
import { clearRateLimits } from '../server/utils/rateLimit';
import { normalizeKyrgyzPhone } from '../server/utils/phone';
import { buildGoogleCalendarUrl, buildIcsContent } from '../src/lib/calendar';

let server: http.Server;
let baseUrl: string;

async function req(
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
  const sessionPair = setCookie.split(';')[0] || '';
  const contentType = res.headers.get('content-type') || '';
  let data: any;
  let rawBytes: Uint8Array | null = null;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    rawBytes = new Uint8Array(await res.arrayBuffer());
    data = new TextDecoder('utf-8').decode(rawBytes);
  }
  return { status: res.status, data, rawBytes, cookie: sessionPair, contentType };
}

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.USE_PGLITE = 'true';
  clearRateLimits();
  await resetTestDb();
  const db = await getDb();
  await ensureBaseData(db);

  server = http.createServer((request, response) => {
    void handleApiRequest(request, response);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await resetTestDb();
});

describe('VolunGo Production Suite — Wave 1 & Wave 2 Full Verification', () => {
  let vol1Cookie = '';
  let vol2Cookie = '';
  let vol3Cookie = '';
  let orgACookie = '';
  let orgBCookie = '';
  let adminCookie = '';
  let orgAId = '';
  let eventId = '';
  let eventSlug = '';
  let app1Id = '';
  let app3Id = '';
  let waitlistId = '';
  let issuedCertificateCode = '';

  it('1. Валидация телефонов Кыргызстана (+996) и генерация календаря Asia/Bishkek', () => {
    expect(normalizeKyrgyzPhone('0555 123 456')).toBe('+996555123456');
    expect(normalizeKyrgyzPhone('+996 (700) 99-88-77')).toBe('+996700998877');
    expect(normalizeKyrgyzPhone('12345')).toBeNull();
    expect(normalizeKyrgyzPhone('abc+996555111222')).toBeNull();

    const cal = {
      title: 'Посадка деревьев',
      description: 'Встреча у входа',
      startAt: '2026-05-10T04:00:00.000Z', // 10:00 Asia/Bishkek (UTC+6)
      endAt: '2026-05-10T07:00:00.000Z', // 13:00 Asia/Bishkek (UTC+6)
      location: 'Бишкек, Ботанический сад',
      meetingPoint: 'Главные ворота',
      url: 'https://volungo.kg/events/tree-planting',
    };
    const ics = buildIcsContent(cal);
    expect(ics).toContain('TZID:Asia/Bishkek');
    expect(ics).toContain('DTSTART;TZID=Asia/Bishkek:20260510T100000');
    expect(ics).toContain('DTEND;TZID=Asia/Bishkek:20260510T130000');
    const gcal = buildGoogleCalendarUrl(cal);
    expect(gcal).toContain('ctz=Asia%2FBishkek');
    expect(gcal).toContain('20260510T100000%2F20260510T130000');
  });

  it('2. Регистрация, вход, получение профиля и защита от роли admin', async () => {
    const badAdmin = await req('/api/auth/register', {
      method: 'POST',
      body: {
        email: 'bad-admin@volungo.kg',
        password: 'Password123!',
        accountType: 'admin',
        displayName: 'Fake Admin',
        city: 'Бишкек',
      },
    });
    expect(badAdmin.status).toBe(400);

    const v1 = await req('/api/auth/register', {
      method: 'POST',
      body: {
        email: 'vol1.prod@volungo.kg',
        password: 'Password123!',
        accountType: 'volunteer',
        displayName: '=CMD|vol1 Нурлан', // Also tests CSV Formula Injection sanitization later!
        city: 'Бишкек',
      },
    });
    expect(v1.status).toBe(201);
    vol1Cookie = v1.cookie;

    const me = await req('/api/auth/me', { cookie: vol1Cookie });
    expect(me.status).toBe(200);
    expect(me.data.user.role).toBe('volunteer');
    expect(me.data.user.volunteerProfile.displayName).toBe('=CMD|vol1 Нурлан');

    const v2 = await req('/api/auth/register', {
      method: 'POST',
      body: {
        email: 'vol2.prod@volungo.kg',
        password: 'Password123!',
        accountType: 'volunteer',
        displayName: 'Айпери Очередь',
        city: 'Бишкек',
      },
    });
    expect(v2.status).toBe(201);
    vol2Cookie = v2.cookie;

    const v3 = await req('/api/auth/register', {
      method: 'POST',
      body: {
        email: 'vol3.prod@volungo.kg',
        password: 'Password123!',
        accountType: 'volunteer',
        displayName: 'Бектур Отклонённый',
        city: 'Бишкек',
      },
    });
    expect(v3.status).toBe(201);
    vol3Cookie = v3.cookie;

    const login = await req('/api/auth/login', {
      method: 'POST',
      body: { email: 'vol1.prod@volungo.kg', password: 'Password123!' },
    });
    expect(login.status).toBe(200);
    vol1Cookie = login.cookie;
  });

  it('3. Создание мероприятия с полными полями, изоляция организаций и backend-фильтрация', async () => {
    const regA = await req('/api/auth/register', {
      method: 'POST',
      body: {
        email: 'org-prod-a@volungo.kg',
        password: 'Password123!',
        accountType: 'organization',
        displayName: 'Эко Фонд Ала-Тоо',
        city: 'Бишкек',
      },
    });
    expect(regA.status).toBe(201);
    orgACookie = regA.cookie;
    orgAId = regA.data.user.organization.id;

    const regB = await req('/api/auth/register', {
      method: 'POST',
      body: {
        email: 'org-prod-b@volungo.kg',
        password: 'Password123!',
        accountType: 'organization',
        displayName: 'Чужая Организация Б',
        city: 'Ош',
      },
    });
    expect(regB.status).toBe(201);
    orgBCookie = regB.cookie;

    const startAt = new Date(Date.now() + 86400000 * 6).toISOString();
    const endAt = new Date(Date.now() + 86400000 * 6 + 4 * 3600 * 1000).toISOString();

    // Capacity = 1 to rigorously test seat limit + waitlist!
    const created = await req('/api/events', {
      method: 'POST',
      cookie: orgACookie,
      body: {
        title: 'Уникальная посадка сосен в парке',
        description: 'Высаживаем молодые хвойные деревья вместе с экологами Бишкека.',
        category: 'ecology',
        format: 'offline',
        city: 'Бишкек',
        location: 'Парк Победы, Южная магистраль',
        meetingPoint: 'Возле центральной арки в 09:45',
        startAt,
        endAt,
        durationHours: 4,
        capacity: 1,
        requirements: 'Удобная обувь',
        whatToBring: 'Вода, перчатки, головной убор',
        minAge: 14,
        requiresParentalConsent: true,
        coordinatorName: 'Азамат Координатор',
        coordinatorPhone: '0555 777 888',
        coordinatorEmail: 'azamat@alatoo.kg',
        coordinatorTelegram: '@azamat_eco',
        contactInfo: 'Ищите зелёный флаг',
        imageUrl: '/images/events/ecology.jpg',
        status: 'published',
      },
    });
    expect(created.status).toBe(201);
    eventId = created.data.event.id;
    eventSlug = created.data.event.slug;
    expect(created.data.event.coordinatorPhone).toBe('+996555777888');

    // Org B cannot edit Org A's event
    const hijack = await req(`/api/events/${eventId}`, {
      method: 'PATCH',
      cookie: orgBCookie,
      body: { title: 'Перехвачено' },
    });
    expect(hijack.status).toBe(403);

    // Backend catalog filtering: search + category + organizationId + onlyAvailable
    const filtered = await req(
      `/api/events?search=${encodeURIComponent('сосен')}&category=ecology&organizationId=${orgAId}&onlyAvailable=true`,
    );
    expect(filtered.status).toBe(200);
    expect(filtered.data.items.length).toBe(1);
    expect(filtered.data.items[0].id).toBe(eventId);
    // Public catalog MUST NOT expose coordinatorPhone/email
    expect(filtered.data.items[0].coordinatorPhone).toBeNull();
  });

  it('4. Защита контактов, подача заявки, защита дублей, одобрение и отклонение', async () => {
    // Unauthenticated contacts request -> 401
    const anonContacts = await req(`/api/events/${eventId}/contacts`);
    expect(anonContacts.status).toBe(401);

    // Any authenticated user can reveal coordinator & organization contacts
    const authContacts = await req(`/api/events/${eventId}/contacts`, { cookie: vol1Cookie });
    expect(authContacts.status).toBe(200);
    expect(authContacts.data.contacts.allowed).toBe(true);
    expect(authContacts.data.contacts.coordinatorPhone).toBe('+996555777888');
    expect(authContacts.data.contacts.coordinatorEmail).toBe('azamat@alatoo.kg');
    expect(authContacts.data.contacts.coordinatorTelegram).toBe('@azamat_eco');

    // Data URL image update on event works and persists
    const tinyPngDataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const imgUpd = await req(`/api/events/${eventId}`, {
      method: 'PATCH',
      cookie: orgACookie,
      body: { imageUrl: tinyPngDataUrl },
    });
    expect(imgUpd.status).toBe(200);
    expect(imgUpd.data.event.imageUrl).toBe(tinyPngDataUrl);

    // Clean production database has zero seeded demo organizations
    const initialOrgs = await req('/api/organizations');
    expect(initialOrgs.status).toBe(200);
    expect(initialOrgs.data.organizations.length).toBe(0);

    // Invalid Kyrgyz phone rejected on server -> 400
    const badPhoneApply = await req(`/api/events/${eventId}/apply`, {
      method: 'POST',
      cookie: vol1Cookie,
      body: { message: 'Хочу!', contactPhone: 'invalid-phone', parentalConsentAccepted: true },
    });
    expect(badPhoneApply.status).toBe(400);

    // Vol 1 & Vol 3 apply
    const a1 = await req(`/api/events/${eventId}/apply`, {
      method: 'POST',
      cookie: vol1Cookie,
      body: { message: 'Готов помочь!', contactPhone: '0700 111 222', parentalConsentAccepted: true },
    });
    expect(a1.status).toBe(201);
    app1Id = a1.data.application.id;

    // Duplicate application blocked -> 409
    const dup = await req(`/api/events/${eventId}/apply`, {
      method: 'POST',
      cookie: vol1Cookie,
      body: { message: 'Повтор', parentalConsentAccepted: true },
    });
    expect(dup.status).toBe(409);

    const a3 = await req(`/api/events/${eventId}/apply`, {
      method: 'POST',
      cookie: vol3Cookie,
      body: { message: 'Тоже хочу', parentalConsentAccepted: true },
    });
    expect(a3.status).toBe(201);
    app3Id = a3.data.application.id;

    // Org A rejects Vol 3 and accepts Vol 1 (now capacity 1/1 is FULL)
    const rej3 = await req(`/api/organization/applications/${app3Id}/review`, {
      method: 'POST',
      cookie: orgACookie,
      body: { status: 'rejected' },
    });
    expect(rej3.status).toBe(200);

    const acc1 = await req(`/api/organization/applications/${app1Id}/review`, {
      method: 'POST',
      cookie: orgACookie,
      body: { status: 'accepted' },
    });
    expect(acc1.status).toBe(200);

    // Accepted Vol 1 CAN now reveal protected contacts!
    const okContacts = await req(`/api/events/${eventId}/contacts`, { cookie: vol1Cookie });
    expect(okContacts.status).toBe(200);
    expect(okContacts.data.contacts.allowed).toBe(true);
    expect(okContacts.data.contacts.coordinatorPhone).toBe('+996555777888');

    // Checklist persistence for Vol 1
    const chk = await req(`/api/volunteer/applications/${app1Id}/checklist`, {
      method: 'PATCH',
      cookie: vol1Cookie,
      body: { checklistState: { read_description: true, save_address: true } },
    });
    expect(chk.status).toBe(200);
    expect(chk.data.checklistState.read_description).toBe(true);
  });

  it('5. Проверка лимита мест и полный сценарий листа ожидания (waitlist)', async () => {
    // Event is now full (1/1): onlyAvailable=true must exclude it!
    const avail = await req(`/api/events?organizationId=${orgAId}&onlyAvailable=true`);
    expect(avail.data.items.length).toBe(0);

    // Vol 2 normal apply fails with EVENT_FULL (400)
    const fullApply = await req(`/api/events/${eventId}/apply`, {
      method: 'POST',
      cookie: vol2Cookie,
      body: { message: 'Нет мест?', parentalConsentAccepted: true },
    });
    expect(fullApply.status).toBe(400);

    // Vol 2 joins waitlist -> 201
    const wl = await req(`/api/events/${eventId}/waitlist`, {
      method: 'POST',
      cookie: vol2Cookie,
      body: { message: 'Жду место!', contactPhone: '+996550222333' },
    });
    expect(wl.status).toBe(201);
    expect(wl.data.entry.position).toBe(1);
    waitlistId = wl.data.entry.id;

    // Duplicate waitlist join -> 409
    const dupWl = await req(`/api/events/${eventId}/waitlist`, {
      method: 'POST',
      cookie: vol2Cookie,
      body: { message: 'Ещё раз' },
    });
    expect(dupWl.status).toBe(409);

    // Org A increases capacity to 2 so a spot opens, then invites Vol 2
    await req(`/api/events/${eventId}`, {
      method: 'PATCH',
      cookie: orgACookie,
      body: { capacity: 2 },
    });

    const invite = await req(`/api/organization/waitlist/${waitlistId}/invite`, {
      method: 'POST',
      cookie: orgACookie,
    });
    expect(invite.status).toBe(200);

    // Before Vol 2 accepts, seat is NOT automatically occupied (still 1 accepted)
    const beforeAccept = await req(`/api/events/${eventSlug}`);
    expect(beforeAccept.data.event.acceptedCount).toBe(1);

    // Vol 2 confirms invitation -> becomes accepted participant (acceptedCount = 2)
    const respond = await req(`/api/volunteer/waitlist/${waitlistId}/respond`, {
      method: 'POST',
      cookie: vol2Cookie,
      body: { accept: true },
    });
    expect(respond.status).toBe(200);

    const afterAccept = await req(`/api/events/${eventSlug}`);
    expect(afterAccept.data.event.acceptedCount).toBe(2);
  });

  it('6. Отметка явки (Пришёл/Не пришёл), подтверждение часов, защита дублей, CSV и сертификат', async () => {
    // Cannot confirm hours BEFORE marking attendance 'present' -> 400
    const prematureHours = await req('/api/organization/hours/confirm', {
      method: 'POST',
      cookie: orgACookie,
      body: { applicationId: app1Id, hours: 4, status: 'confirmed' },
    });
    expect(prematureHours.status).toBe(400);

    // Mark 'absent' -> still cannot confirm hours -> 400
    const markAbsent = await req(`/api/organization/applications/${app1Id}/attendance`, {
      method: 'POST',
      cookie: orgACookie,
      body: { attendanceStatus: 'absent' },
    });
    expect(markAbsent.status).toBe(200);

    const hoursForAbsent = await req('/api/organization/hours/confirm', {
      method: 'POST',
      cookie: orgACookie,
      body: { applicationId: app1Id, hours: 4, status: 'confirmed' },
    });
    expect(hoursForAbsent.status).toBe(400);

    // Correct attendance to 'present' -> now org can confirm hours
    const markPresent = await req(`/api/organization/applications/${app1Id}/attendance`, {
      method: 'POST',
      cookie: orgACookie,
      body: { attendanceStatus: 'present' },
    });
    expect(markPresent.status).toBe(200);
    expect(markPresent.data.suggestedHours).toBe(4);

    // Volunteer cannot self-confirm hours -> 403
    const volHack = await req('/api/organization/hours/confirm', {
      method: 'POST',
      cookie: vol1Cookie,
      body: { applicationId: app1Id, hours: 4, status: 'confirmed' },
    });
    expect(volHack.status).toBe(403);

    // Org A confirms hours -> generates unpredictable VG-XXXX-XXXX-XXXX certificate code
    const confirmHrs = await req('/api/organization/hours/confirm', {
      method: 'POST',
      cookie: orgACookie,
      body: { applicationId: app1Id, hours: 4, status: 'confirmed', note: 'Отлично помог!' },
    });
    expect(confirmHrs.status).toBe(200);
    issuedCertificateCode = confirmHrs.data.record.certificateCode;
    expect(issuedCertificateCode).toMatch(/^VG-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    // Duplicate hours confirmation blocked -> 409
    const dupHrs = await req('/api/organization/hours/confirm', {
      method: 'POST',
      cookie: orgACookie,
      body: { applicationId: app1Id, hours: 4, status: 'confirmed' },
    });
    expect(dupHrs.status).toBe(409);

    // Public certificate verification returns valid data WITHOUT private email/phone
    const verifyRes = await req(`/api/certificates/verify/${issuedCertificateCode}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.data.certificate.valid).toBe(true);
    expect(verifyRes.data.certificate.hours).toBe(4);
    expect(verifyRes.data.certificate.organizationName).toBe('Эко Фонд Ала-Тоо');
    expect(verifyRes.data.certificate.email).toBeUndefined();
    expect(verifyRes.data.certificate.phone).toBeUndefined();

    // Fake certificate code -> 404
    const fakeCert = await req('/api/certificates/verify/VG-FAKE-0000-9999');
    expect(fakeCert.status).toBe(404);

    // CSV Export: Org B forbidden (403), Org A gets UTF-8 BOM + Formula Injection protected CSV
    const csvForbidden = await req(`/api/organization/events/${eventId}/export.csv`, {
      cookie: orgBCookie,
    });
    expect(csvForbidden.status).toBe(403);

    const csvRes = await req(`/api/organization/events/${eventId}/export.csv`, {
      cookie: orgACookie,
    });
    expect(csvRes.status).toBe(200);
    expect(csvRes.contentType).toContain('text/csv');
    // Verify raw UTF-8 BOM bytes (0xEF 0xBB 0xBF) for Excel Cyrillic compatibility
    expect(Array.from(csvRes.rawBytes?.slice(0, 3) || [])).toEqual([0xef, 0xbb, 0xbf]);
    const csvText = String(csvRes.data);
    // Neutralized formula prefix: "'=CMD|vol1 Нурлан"
    expect(csvText).toContain(`"'=CMD|vol1 Нурлан"`);
    expect(csvText).toContain('Пришёл');
    expect(csvText).not.toContain('Password123');
  });

  it('7. Доступ администратора, верификация организации и безопасная обработка ошибок', async () => {
    const noAdmin = await req('/api/admin/overview', { cookie: orgACookie });
    expect(noAdmin.status).toBe(403);

    process.env.FOUNDER_ACCESS_KEY = 'integration-founder-key-2026';
    const adminLogin = await req('/api/founder/authenticate', {
      method: 'POST',
      body: {
        email: 'founder.integration@volnago.kg',
        password: 'AdminVolnaGo2026!',
        accessKey: 'integration-founder-key-2026',
      },
    });
    expect(adminLogin.status).toBe(200);
    adminCookie = adminLogin.cookie;

    const verifyOrg = await req(`/api/admin/organizations/${orgAId}/verify`, {
      method: 'POST',
      cookie: adminCookie,
      body: { verificationStatus: 'verified', verificationNote: 'Проверено администратором' },
    });
    expect(verifyOrg.status).toBe(200);

    // Certificate verification now reflects organizationVerified: true
    const certAfter = await req(`/api/certificates/verify/${issuedCertificateCode}`);
    expect(certAfter.data.certificate.organizationVerified).toBe(true);

    // Invalid UUID returns clean 400 without SQL leakage
    const badId = await req('/api/events/not-a-uuid/contacts', { cookie: vol1Cookie });
    expect(badId.status).toBe(400);
    expect(JSON.stringify(badId.data)).not.toContain('SELECT');
  });
});
