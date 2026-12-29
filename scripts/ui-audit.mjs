import fs from 'node:fs';
import { chromium } from 'playwright-core';

const BASE_URL = process.env.UI_AUDIT_URL || 'http://127.0.0.1:5173';

function findBrowserExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

const FORBIDDEN_UI_TEXT = ['Демо-запись', 'Тестовые данные', 'Тестовый режим', 'Временная заглушка'];

async function auditRoute(page, route, viewportLabel) {
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  const onConsole = (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  };
  const onPageError = (err) => {
    pageErrors.push(err.message);
  };
  const onResponse = (res) => {
    if (res.status() >= 400 && !res.url().includes('/api/auth/me')) {
      failedRequests.push(`${res.status()} ${res.url()}`);
    }
  };

  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('response', onResponse);

  try {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle', timeout: 25000 });
    // Scroll down and back up to verify full page render & image decoding
    await page.evaluate(async () => {
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise((r) => setTimeout(r, 250));
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(450);

    const metrics = await page.evaluate((forbidden) => {
      const imgs = Array.from(document.querySelectorAll('img'));
      const brokenImgs = imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute('src') || img.alt || 'unknown');

      const bodyText = document.body.innerText || '';
      const foundForbidden = forbidden.filter((w) => bodyText.includes(w));

      const scrollWidth = document.documentElement.scrollWidth;
      const innerWidth = window.innerWidth;
      const bodyFontSize = parseFloat(getComputedStyle(document.body).fontSize || '16');

      return {
        imgCount: imgs.length,
        brokenImgs,
        foundForbidden,
        scrollWidth,
        innerWidth,
        hasHorizontalOverflow: scrollWidth > innerWidth + 1,
        bodyFontSize,
      };
    }, FORBIDDEN_UI_TEXT);

    const issues = [];
    if (consoleErrors.length) issues.push(`console.error: ${consoleErrors.join(' | ')}`);
    if (pageErrors.length) issues.push(`pageerror: ${pageErrors.join(' | ')}`);
    if (failedRequests.length) issues.push(`HTTP>=400: ${failedRequests.join(' | ')}`);
    if (metrics.brokenImgs.length) issues.push(`broken images: ${metrics.brokenImgs.join(', ')}`);
    if (metrics.foundForbidden.length)
      issues.push(`forbidden UI text: ${metrics.foundForbidden.join(', ')}`);
    if (metrics.hasHorizontalOverflow)
      issues.push(`horizontal overflow: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`);
    if (metrics.bodyFontSize < 16) issues.push(`body font-size too small: ${metrics.bodyFontSize}px`);

    const status = issues.length === 0 ? 'PASS' : 'FAIL';
    console.log(
      `[${status}] ${viewportLabel.padEnd(7)} ${route.padEnd(32)} imgs=${metrics.imgCount} broken=${metrics.brokenImgs.length} overflow=${metrics.scrollWidth}/${metrics.innerWidth}`,
    );
    if (issues.length) {
      for (const issue of issues) console.error(`   ↳ ${issue}`);
    }
    return { route, viewport: viewportLabel, ok: issues.length === 0, issues };
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
    page.off('response', onResponse);
  }
}

async function login(page, email, password) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await Promise.all([
    page.waitForURL(/\/dashboard\//, { timeout: 15000 }),
    page.click('button[type="submit"]'),
  ]);
  await page.waitForTimeout(400);
}

async function main() {
  const executablePath = findBrowserExecutable();
  if (!executablePath) {
    console.error('[ui-audit] Chromium/Chrome/Edge не найден в системе.');
    process.exit(2);
  }

  console.log(`[ui-audit] Запуск headless Chromium: ${executablePath}`);
  console.log(`[ui-audit] Целевой URL: ${BASE_URL}`);

  const browser = await chromium.launch({ executablePath, headless: true });
  const results = [];

  try {
    const viewports = [
      { label: 'desktop', width: 1440, height: 900 },
      { label: 'mobile', width: 375, height: 812 },
    ];

    const publicRoutes = [
      '/',
      '/events',
      '/events/posadka-derevev-botanicheskii-sad',
      '/organizations',
      '/organizations/zelenyi-bishkek',
      '/rating',
      '/verify',
    ];

    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();

      for (const route of publicRoutes) {
        results.push(await auditRoute(page, route, vp.label));
      }

      // Volunteer dashboard check
      await login(page, 'aigerim.demo@volungo.kg', 'VolunteerDemo2026!');
      results.push(await auditRoute(page, '/dashboard/volunteer', vp.label));
      results.push(await auditRoute(page, '/dashboard/volunteer?tab=hours', vp.label));

      // Organization dashboard check
      await ctx.clearCookies();
      await login(page, 'ecobishkek.demo@volungo.kg', 'OrgDemo2026!');
      results.push(await auditRoute(page, '/dashboard/organization', vp.label));

      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n[ui-audit] Итого: ${results.length - failed.length}/${results.length} проверок пройдено.`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[ui-audit] Критическая ошибка:', err);
  process.exit(1);
});
