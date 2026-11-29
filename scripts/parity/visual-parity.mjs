// Phase 9, Plan 02 — Side-by-side visual parity harness (PAR-01).
// Captures full-page screenshots + computed-style probes for every
// route x breakpoint x theme on both the Astro build (static server)
// and the Nuxt reference (production server), then emits an objective
// parity report to .planning/phases/09-parity-verification-build/VISUAL-PARITY-REPORT.json.
//
// Theme forcing: seeds localStorage `nuxt-color-mode` (the storage key used by
// @nuxtjs/color-mode on Nuxt and by the ported Astro bootstrap) via
// context.addInitScript, then asserts that light/dark body background-color
// differ for every (route, breakpoint, site) — guards against silent
// theme-force failure (56 duplicate screenshots).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const ASTRO_BASE = process.env.ASTRO_BASE ?? 'http://127.0.0.1:4323';
const NUXT_BASE = process.env.NUXT_BASE ?? 'http://127.0.0.1:3000';
const OUT_DIR = new URL('../../screenshots/', import.meta.url).pathname;
const REPORT_PATH = new URL(
  '../../.planning/phases/09-parity-verification-build/VISUAL-PARITY-REPORT.json',
  import.meta.url
).pathname;

const manifest = JSON.parse(
  readFileSync(new URL('routes.json', import.meta.url), 'utf8')
);

const BREAKPOINTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
];
const THEMES = ['light', 'dark'];

const THEME_STORAGE_KEY = 'nuxt-color-mode';

const slugFor = (route) =>
  route.replace(/^\//, '').replace(/[/\.]/g, '_') || 'home';

// Routes where the sites differ in addressability:
// - /404.html: Astro serves the file directly; on Nuxt an unknown path
//   triggers error.vue (404). Use a nonexistent path on both to compare
//   the 404 experience like a visitor would hit it.
function actualRoute(site, entry) {
  const route = typeof entry === 'string' ? entry : entry.path;
  if (route === '/404.html') {
    return site === 'astro' ? '/404.html' : '/__parity_nonexistent__';
  }
  return route;
}

const probePage = async (context, baseUrl, route, bp, theme, shotFile) => {
  const url = baseUrl + route;
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });

  let status = null;
  let navigationError = null;
  try {
    const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    status = resp ? resp.status() : null;
  } catch (err) {
    navigationError = String(err);
  }
  if (navigationError) {
    await page.close();
    return { status, navigationError, consoleErrors };
  }

  // Settle: NowPlaying island polling, fonts, images.
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.fonts.ready);

  const probes = await page.evaluate(() => {
    const getStyle = (el) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        backgroundColor: cs.backgroundColor,
        color: cs.color,
      };
    };
    const header = document.querySelector('header');
    const footer = document.querySelector('footer');
    const headerBox = header ? header.getBoundingClientRect() : null;
    const footerBox = footer ? footer.getBoundingClientRect() : null;
    return {
      body: getStyle(document.body),
      h1: getStyle(document.querySelector('h1')),
      documentHeight: document.documentElement.scrollHeight,
      scrollWidth: document.body.scrollWidth,
      viewportWidth: window.innerWidth,
      header: header
        ? {
            top: headerBox.top + window.scrollY,
            height: headerBox.height,
            width: headerBox.width,
          }
        : null,
      footer: footer
        ? {
            top: footerBox.top + window.scrollY,
            height: footerBox.height,
            width: footerBox.width,
          }
        : null,
    };
  });

  await page.screenshot({ path: shotFile, fullPage: true });
  await page.close();
  return { status, probes, consoleErrors };
};

const run = async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });

  const report = [];
  let shotIndex = 0;

  for (const entry of manifest.routes) {
    const route = typeof entry === 'string' ? entry : entry.path;
    for (const bp of BREAKPOINTS) {
      for (const theme of THEMES) {
        for (const site of ['astro', 'nuxt']) {
          const context = await browser.newContext({
            viewport: { width: bp.width, height: bp.height },
            deviceScaleFactor: 1,
          });
          // Force the persisted theme preference before any page script runs.
          await context.addInitScript(
            (pref) => {
              try {
                window.localStorage.setItem('nuxt-color-mode', pref);
              } catch {
                /* storage unavailable — recorded via probe mismatch */
              }
            },
            theme
          );

          const route2 = actualRoute(site, entry);
          const file = `${OUT_DIR}${site}/${slugFor(route)}-${bp.name}-${theme}.png`;
          const contextResult = await probePage(
            context,
            site === 'astro' ? ASTRO_BASE : NUXT_BASE,
            route2,
            bp,
            theme,
            file
          );
          shotIndex++;
          await context.close();

          report.push({
            route,
            breakpoint: bp.name,
            theme,
            site,
            requestPath: route2,
            screenshot: `screenshots/${site}/${slugFor(route)}-${bp.name}-${theme}.png`,
            ...contextResult,
          });
        }
      }
    }
  }

  await browser.close();

  // --- Objective comparisons across sites, per (route, breakpoint, theme) ---
  const comparisons = [];
  for (const entry of manifest.routes) {
    const route = typeof entry === 'string' ? entry : entry.path;
    for (const bp of BREAKPOINTS) {
      for (const theme of THEMES) {
        const key = (s) => report.find(
          (r) => r.route === route && r.breakpoint === bp.name && r.theme === theme && r.site === s
        );
        const a = key('astro');
        const n = key('nuxt');
        if (!a || !n) continue;
        const cmp = {
          route,
          breakpoint: bp.name,
          theme,
          astro: {
            body: a.probes?.body ?? null,
            h1: a.probes?.h1 ?? null,
            documentHeight: a.probes?.documentHeight ?? null,
            scrollWidth: a.probes?.scrollWidth ?? null,
            viewportWidth: a.probes?.viewportWidth ?? null,
            header: a.probes?.header ?? null,
            footer: a.probes?.footer ?? null,
            consoleErrors: a.consoleErrors ?? [],
            status: a.status,
          },
          nuxt: {
            body: n.probes?.body ?? null,
            h1: n.probes?.h1 ?? null,
            documentHeight: n.probes?.documentHeight ?? null,
            scrollWidth: n.probes?.scrollWidth ?? null,
            viewportWidth: n.probes?.viewportWidth ?? null,
            header: n.probes?.header ?? null,
            footer: n.probes?.footer ?? null,
            consoleErrors: n.consoleErrors ?? [],
            status: n.status,
          },
        };
        cmp.checks = {
          fontFamilyBodyMatch:
            !!a.probes?.body?.fontFamily &&
            a.probes.body.fontFamily === n.probes?.body?.fontFamily,
          fontFamilyH1Match:
            a.probes?.h1?.fontFamily === n.probes?.h1?.fontFamily,
          fontSizeBodyMatch:
            a.probes?.body?.fontSize === n.probes?.body?.fontSize,
          backgroundColorMatch:
            a.probes?.body?.backgroundColor === n.probes?.body?.backgroundColor,
          colorMatch: a.probes?.body?.color === n.probes?.body?.color,
          noHorizontalOverflowAstro:
            (a.probes?.scrollWidth ?? 0) <= (a.probes?.viewportWidth ?? 0) + 1,
          noHorizontalOverflowNuxt:
            (n.probes?.scrollWidth ?? 0) <= (n.probes?.viewportWidth ?? 0) + 1,
          heightDeltaPct:
            a.probes?.documentHeight && n.probes?.documentHeight
              ? Math.round(
                  ((a.probes.documentHeight - n.probes.documentHeight) /
                    n.probes.documentHeight) *
                    10000
                ) / 100
              : null,
          headerPresentBoth: !!a.probes?.header && !!n.probes?.header,
          footerPresentBoth: !!a.probes?.footer && !!n.probes?.footer,
        };
        comparisons.push(cmp);
      }
    }
  }

  // --- Theme-force verification: light vs dark body bg must differ per site ---
  const themeForce = [];
  for (const entry of manifest.routes) {
    const route = typeof entry === 'string' ? entry : entry.path;
    for (const bp of BREAKPOINTS) {
      for (const site of ['astro', 'nuxt']) {
        const light = report.find(
          (r) => r.route === route && r.breakpoint === bp.name && r.theme === 'light' && r.site === site
        );
        const dark = report.find(
          (r) => r.route === route && r.breakpoint === bp.name && r.theme === 'dark' && r.site === site
        );
        const lightBg = light?.probes?.body?.backgroundColor ?? null;
        const darkBg = dark?.probes?.body?.backgroundColor ?? null;
        themeForce.push({
          route,
          breakpoint: bp.name,
          site,
          lightBg,
          darkBg,
          themesDiffer: !!lightBg && !!darkBg && lightBg !== darkBg,
        });
      }
    }
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    astroBase: ASTRO_BASE,
    nuxtBase: NUXT_BASE,
    totalScreenshots: report.length,
    totalComparisons: comparisons.length,
    themeForceFailures: themeForce.filter((t) => !t.themesDiffer).length,
    fontBodyMismatches: comparisons.filter((c) => !c.checks.fontFamilyBodyMatch).length,
    fontH1Mismatches: comparisons.filter((c) => !c.checks.fontFamilyH1Match).length,
    colorMismatches: comparisons.filter(
      (c) => !c.checks.backgroundColorMatch || !c.checks.colorMatch
    ).length,
    horizontalOverflowFailures: comparisons.filter(
      (c) => !c.checks.noHorizontalOverflowAstro || !c.checks.noHorizontalOverflowNuxt
    ).length,
    heightDivergencesGt10pct: comparisons.filter(
      (c) => c.checks.heightDeltaPct !== null && Math.abs(c.checks.heightDeltaPct) > 10
    ).length,
  };

  writeFileSync(REPORT_PATH, JSON.stringify({ summary, captures: report, themeForce, comparisons }, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  console.log(`report -> ${REPORT_PATH}`);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
