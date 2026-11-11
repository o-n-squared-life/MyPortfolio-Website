// Phase 9, Plan 01 — Parity error sweep harness (PAR-03).
// Drives headless Chromium over the routes in routes.json against the
// static production build served by python3 http.server (RESEARCH §1).
// Emits one JSON array of per-route findings to stdout.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';

const ROOT = new URL('../../', import.meta.url).pathname;
const manifest = JSON.parse(
  readFileSync(new URL('routes.json', import.meta.url), 'utf8')
);

// --- Drift guard: slugs in routes.json must match src/content/projects.json ---
const projects = JSON.parse(
  readFileSync(new URL('../../src/content/projects.json', import.meta.url), 'utf8')
);
const contentSlugs = [...projects].sort((a, b) => a.slug.localeCompare(b.slug));
const manifestSlugs = manifest.routes
  .filter((r) => typeof r === 'string' && r.startsWith('/projects/'))
  .map((r) => r.slice('/projects/'.length))
  .sort();
const expectedSlugs = contentSlugs.map((p) => p.slug);
if (JSON.stringify(manifestSlugs) !== JSON.stringify(expectedSlugs)) {
  console.error(
    'routes.json project slugs do not match src/content/projects.json.\n' +
      `  routes.json: ${manifestSlugs.join(', ')}\n` +
      `  projects.json: ${expectedSlugs.join(', ')}`
  );
  process.exit(1);
}

const BASE = process.env.SWEEP_BASE ?? manifest.base ?? 'http://localhost:4321';

// Expected benign noise (RESEARCH §5). Anything else failing = failure.
const isExpectedNoise = (entry) => {
  // 1. /api/now-playing 404 under static serving (serverless function artifact
  //    is not in the static dir; the NowPlaying island handles it gracefully).
  if (entry.type === 'response' && entry.url.includes('/api/now-playing') && entry.status === 404) {
    return true;
  }
  // 2. Nuxt-side /_vercel/insights/* 404s (informational only).
  if (entry.type === 'response' && entry.url.includes('/_vercel/insights/')) {
    return true;
  }
  // 3. Fetch failures that are just the now-playing request aborting/erroring
  //    client-side after the 404 response body fails to parse.
  if (entry.type === 'console' && /api\/now-playing|Failed to load resource/i.test(entry.text)) {
    return true;
  }
  // 4. The NowPlaying island catches the 404 and logs its own error
  //    ("Error fetching Spotify data: ...") before rendering the
  //    not-playing fallback — same root cause as item 1.
  if (entry.type === 'console' && /Error fetching Spotify data/i.test(entry.text)) {
    return true;
  }
  return false;
};

const isConsoleError = (msg) => msg.type() === 'error';

const run = async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });
  const context = await browser.newContext();
  const results = [];

  try {
    for (const entry of manifest.routes) {
      const is404File = typeof entry !== 'string';
      const route = is404File ? entry.path : entry;
      const url = BASE + route;

      const page = await context.newPage();
      const consoleErrors = [];
      const uncaught = [];
      const badResponses = [];

      const onConsole = (msg) => {
        if (isConsoleError(msg)) consoleErrors.push({ type: 'console', text: msg.text(), location: msg.location() });
      };
      const onPageError = (err) => uncaught.push({ type: 'pageerror', text: String(err) });
      const onResponse = (resp) => {
        if (resp.status() >= 400) {
          badResponses.push({ type: 'response', url: resp.url(), status: resp.status() });
        }
      };
      page.on('console', onConsole);
      page.on('pageerror', onPageError);
      page.on('response', onResponse);

      let response = null;
      try {
        response = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(2000); // settle: NowPlaying island polling must fire
      } catch (err) {
        results.push({
          route,
          status: response ? response.status() : null,
          navigationError: String(err),
          consoleErrors,
          uncaughtExceptions: uncaught,
          badResponses,
        });
        await page.close();
        continue;
      }

      let markerOk = null;
      if (is404File) {
        markerOk = (await page.locator('text=' + entry.marker).count()) > 0;
      }

      results.push({
        route,
        status: response ? response.status() : null,
        markerOk,
        consoleErrors,
        uncaughtExceptions: uncaught,
        badResponses,
      });
      await page.close();
    }
  } finally {
    await browser.close();
  }

  // Classify and emit. Every entry gets a classification: failure | benign.
  const classified = results.map((r) => {
    const benign = [];
    const failure = [];
    for (const e of [...r.consoleErrors, ...r.uncaughtExceptions, ...r.badResponses]) {
      (isExpectedNoise(e) ? benign : failure).push(e);
    }
    return { ...r, benignNoise: benign, failures: failure };
  });
  console.log(JSON.stringify(classified, null, 2));
  const hasFailure = classified.some((r) => r.failures.length > 0 || r.navigationError || r.markerOk === false);
  process.exitCode = hasFailure ? 1 : 0;
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
