#!/usr/bin/env node
// qa-browser.mjs — Playwright verification of a built Contents Hub artifact.
// Desktop 1920×1080 / 1440×900 and mobile 390×844, light & dark, console errors,
// horizontal overflow, navigation, 3-panel reader, search/filter and the private/
// public boundary. Screenshots go to /workspace/downloads/contents-hub-phase02-04/ when that
// workspace exists and is writable, otherwise to a temp dir (CI runners have no /workspace).
import { spawn } from 'node:child_process';
import { accessSync, constants, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { LAUNCH_ARGS } from './lib/browser-env.mjs';
import { loadDocuments, publicationCheck } from './lib/content.mjs';

const args = process.argv.slice(2);
const argOf = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};
const AUDIENCE = argOf('--audience', 'public');
const DIST = argOf('--dist', AUDIENCE === 'internal' ? 'web/dist-internal' : 'web/dist');
const PORT = Number(argOf('--port', AUDIENCE === 'internal' ? '8082' : '8081'));
const BASE = `http://127.0.0.1:${PORT}/Contents-Hub/`;
const REPORT = argOf('--report', `docs/qa/e2e-${AUDIENCE}.json`);

// Screenshot destination. The author's local workspace keeps its downloads folder; a CI runner
// (no /workspace, or one that is not writable) and any sandbox fall back to the OS temp dir.
const WORKSPACE_OUT = '/workspace/downloads/contents-hub-phase02-04';
const FALLBACK_OUT = join(tmpdir(), 'contents-hub-phase02-04');

function defaultOutDir() {
  if (process.env.CI) return FALLBACK_OUT;
  try {
    accessSync('/workspace', constants.W_OK);
    return WORKSPACE_OUT;
  } catch {
    return FALLBACK_OUT;
  }
}

let OUT = argOf('--out', defaultOutDir());
try {
  mkdirSync(OUT, { recursive: true });
} catch (error) {
  if (OUT === FALLBACK_OUT) throw error;
  console.warn(`screenshots: cannot write ${OUT} (${error.code ?? error.message}); using ${FALLBACK_OUT}`);
  OUT = FALLBACK_OUT;
  mkdirSync(OUT, { recursive: true });
}

const server = spawn(process.execPath, ['scripts/serve-dist.mjs', '--dir', DIST, '--port', String(PORT)], {
  stdio: ['ignore', 'pipe', 'pipe'],
});
const serverLog = [];
server.stdout.on('data', (chunk) => serverLog.push(chunk.toString()));
server.stderr.on('data', (chunk) => serverLog.push(chunk.toString()));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(BASE);
      if (response.ok) return;
    } catch {
      /* not up yet */
    }
    await sleep(200);
  }
  throw new Error(`server did not start: ${serverLog.join('')}`);
}

const results = [];
const consoleErrors = [];
const notify = (name, ok, note = '') => {
  results.push({ name, ok, note });
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${note ? ` (${note})` : ''}`);
};

async function metrics(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const overflow = Math.max(doc.scrollWidth, document.body.scrollWidth) - doc.clientWidth;
    return { overflow, width: doc.clientWidth, tall: doc.scrollHeight };
  });
}

async function settle(page) {
  await page.waitForLoadState('load').catch(() => undefined);
  await page.waitForTimeout(400);
}

async function shot(page, name) {
  // wait for every <img> that is already in the DOM, so screenshots show real assets
  await page
    .waitForFunction(() => [...document.querySelectorAll('img')].every((img) => img.complete), { timeout: 8000 })
    .catch(() => undefined);
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: false });
}

async function newPage(browser, viewport, theme) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.isMobile ?? false,
    hasTouch: viewport.hasTouch ?? false,
    deviceScaleFactor: viewport.width <= 390 ? 2 : 1,
    colorScheme: theme,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    reducedMotion: 'reduce',
  });
  await context.addInitScript((value) => {
    try {
      localStorage.setItem('hd2-theme', value);
    } catch {
      /* ignore */
    }
  }, theme);
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push({ audience: AUDIENCE, text: message.text(), url: page.url() });
  });
  page.on('pageerror', (error) => consoleErrors.push({ audience: AUDIENCE, text: `pageerror: ${error.message}`, url: page.url() }));
  page.setDefaultTimeout(15000);
  return { context, page };
}

// The publication boundary is derived from content/, never hardcoded: publishing a record
// (e.g. chr-hyangdani · wld-entaverse on 2026-12-10) must not require editing this file.
const ROUTE_SEGMENT = {
  character: 'characters', world: 'worlds', story: 'stories',
  novel: 'novels', music: 'music', motion: 'motion',
};
const CATEGORY_ORDER = ['character', 'world', 'story', 'novel', 'music', 'motion'];
const allDocs = loadDocuments();
const isPublic = ({ doc }) => publicationCheck(doc, {}).ok;
const publicDocs = allDocs.filter(isPublic);
const PRIVATE_IDS = allDocs.filter((entry) => !isPublic(entry)).map(({ doc }) => doc.id);
const privateProbe = allDocs.find((entry) => !isPublic(entry) && ROUTE_SEGMENT[entry.doc.type]) ?? null;
const emptyType = CATEGORY_ORDER.find((type) => !publicDocs.some(({ doc }) => doc.type === type)) ?? null;
const publishedShowcase = publicDocs.filter(({ doc }) => doc.type === 'character' || doc.type === 'world');

async function run() {
  await waitForServer();
  const browser = await chromium.launch({ headless: true, args: LAUNCH_ARGS });

  // ---------- desktop 1440 light ----------
  {
    const { context, page } = await newPage(browser, { width: 1440, height: 900 }, 'light');
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="library-view"]');
    await settle(page);
    notify('overview renders cards', (await page.locator('[data-testid^="card-"]').count()) > 0, `${await page.locator('[data-testid^="card-"]').count()} cards`);
    const m = await metrics(page);
    notify('1440 overview: no horizontal overflow', m.overflow <= 1, `overflow ${m.overflow}px`);
    await shot(page, 'desktop-1440-overview-light');

    // nav across every category
    for (const [path, marker] of [
      ['/novels', 'library-view'],
      ['/characters', 'library-view'],
      ['/worlds', 'library-view'],
      ['/stories', 'library-view'],
      ['/music', 'library-view'],
      ['/motion', 'library-view'],
      ['/production', 'production'],
    ]) {
      await page.goto(`${BASE}#${path}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(450);
      const exists = await page.locator(`[data-testid^="${marker}"]`).count();
      const overflow = (await metrics(page)).overflow;
      notify(`nav ${path}`, exists > 0 && overflow <= 1, `marker ${exists}, overflow ${overflow}px`);
    }

    // novel 3-panel reader
    const novelHref = await page.evaluate(() => {
      const links = [...document.querySelectorAll('a[href*="#/novels/"]')];
      return links.length ? links[0].getAttribute('href') : null;
    });
    await page.goto(`${BASE}#/novels`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await page.locator('[data-testid^="card-"]').first().click();
    await page.waitForSelector('[data-testid="novel-view"]');
    await settle(page);
    const panels = await page.locator('.detail .pane').count();
    const prose = (await page.locator('[data-testid="reader-prose"]').innerText()).trim();
    notify('novel reader shows 3 panels', panels === 3, `${panels} panes`);
    notify('novel chapter text rendered', prose.length > 400, `${prose.length} chars`);
    await shot(page, 'desktop-1440-novel-3panel');

    // chapter next + font scale
    await page.locator('.chapter-nav a.next').first().click();
    await page.waitForTimeout(500);
    const chapterHeading = await page.locator('.reader h1').innerText();
    notify('chapter navigation moves to next chapter', chapterHeading.length > 0, chapterHeading);
    await page.locator('button[aria-label="글자 크게"]').click();
    const scale = await page.locator('[data-testid="reader-scale"]').innerText();
    notify('reader font scale control', scale !== '100%', scale);

    // search + filter
    await page.goto(`${BASE}#/library`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    const before = await page.locator('[data-testid^="card-"]').count();
    await page.fill('[data-testid="search-input"]', '공화국');
    await page.waitForTimeout(300);
    const after = await page.locator('[data-testid^="card-"]').count();
    notify('search filters the library', after > 0 && after < before, `${before} → ${after}`);
    await page.fill('[data-testid="search-input"]', 'zzzz-no-match');
    await page.waitForTimeout(300);
    notify('empty search result shows empty state', (await page.locator('[data-testid="empty-state"]').count()) > 0);
    await page.fill('[data-testid="search-input"]', '');

    // story + music workspaces
    await page.goto(`${BASE}#/stories`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await page.locator('[data-testid^="card-"]').first().click();
    await page.waitForSelector('[data-testid="story-view"]');
    await settle(page);
    const cuts = await page.locator('[data-testid="cut-gallery"] img').count();
    notify('story reader shows cuts', cuts > 0, `${cuts} cut images`);
    await shot(page, 'desktop-1440-story');

    await page.goto(`${BASE}#/music`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await page.locator('[data-testid^="card-"]').first().click();
    await page.waitForSelector('[data-testid="music-view"]');
    await settle(page);
    const lyrics = await page.locator('[data-testid="lyrics"] p').count();
    const audioSrc = await page.getAttribute('[data-testid="audio-player"]', 'src');
    notify('music player has SONA source', Boolean(audioSrc && audioSrc.includes('/sona/')), String(audioSrc).slice(0, 60));
    notify('lyrics rendered from LRC', lyrics > 0, `${lyrics} lines`);
    await shot(page, 'desktop-1440-music');

    // public boundary
    const bodyText = await page.evaluate(() => document.body.innerText);
    const leaked = PRIVATE_IDS.filter((id) => bodyText.includes(id));
    if (AUDIENCE === 'public') {
      notify('no private identifiers in the public DOM', leaked.length === 0, leaked.join(', ') || 'clean');
      const requests = [];
      page.on('request', (request) => requests.push(request.url()));
      await page.goto(`${BASE}#/`, { waitUntil: 'load' });
      await page.waitForTimeout(600);
      notify('public build never requests data/_private', requests.every((url) => !url.includes('_private')), `${requests.length} requests`);

      // a record outside the public build reached by its direct URL must not render
      if (privateProbe) {
        const probe = privateProbe.doc;
        await page.goto(`${BASE}#/${ROUTE_SEGMENT[probe.type]}/${probe.id}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(700);
        const privateBody = await page.evaluate(() => document.body.innerText);
        const rendersPrivate = privateBody.includes(probe.title) || privateBody.includes(probe.id);
        notify('direct URL of a private record does not render it', !rendersPrivate, probe.id);
      } else {
        notify('direct URL of a private record does not render it', true, 'no private routable record');
      }

      // a category with no published record shows the empty state
      if (emptyType) {
        await page.goto(`${BASE}#/${ROUTE_SEGMENT[emptyType]}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(500);
        notify('public empty category shows the empty state', (await page.locator('[data-testid="empty-state"]').count()) > 0, emptyType);
        await shot(page, `desktop-1440-empty-${emptyType}`);
      } else {
        notify('public empty category shows the empty state', true, 'every category has a published record');
      }

      // a published character / world must render at its direct URL (post-publish coverage)
      for (const { doc } of publishedShowcase) {
        await page.goto(`${BASE}#/${ROUTE_SEGMENT[doc.type]}/${doc.id}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(700);
        await settle(page);
        const showcaseBody = await page.evaluate(() => document.body.innerText);
        const contractError = await page.locator('[data-testid="contract-error"]').count();
        notify(`${doc.type} detail renders when published`, showcaseBody.includes(doc.title) && contractError === 0, doc.id);
        await shot(page, `desktop-1440-${ROUTE_SEGMENT[doc.type]}-${doc.slug}`);
      }

      await page.goto(`${BASE}#/production`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(500);
      notify('public production view exposes no records', (await page.locator('[data-testid="production-empty"]').count()) === 1);
      await shot(page, 'desktop-1440-empty-production');
    }

    const m2 = await metrics(page);
    notify('1440 final: no horizontal overflow', m2.overflow <= 1, `overflow ${m2.overflow}px`);
    await context.close();
  }

  // ---------- desktop 1440 dark ----------
  {
    const { context, page } = await newPage(browser, { width: 1440, height: 900 }, 'dark');
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="library-view"]');
    await settle(page);
    const theme = await page.getAttribute('html', 'data-theme');
    notify('dark theme applied from storage', theme === 'dark', String(theme));
    await shot(page, 'desktop-1440-overview-dark');
    await page.locator('[data-testid="theme-toggle"]').click();
    await page.waitForTimeout(250);
    notify('theme toggle flips to light', (await page.getAttribute('html', 'data-theme')) === 'light');
    await page.locator('[data-testid="theme-toggle"]').click();
    await page.waitForTimeout(250);
    await context.close();
  }

  // ---------- desktop 1920 ----------
  {
    const { context, page } = await newPage(browser, { width: 1920, height: 1080 }, 'light');
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="library-view"]');
    await settle(page);
    const m = await metrics(page);
    notify('1920 overview: no horizontal overflow', m.overflow <= 1, `overflow ${m.overflow}px`);
    await shot(page, 'desktop-1920-overview-light');
    await context.close();
  }

  // ---------- mobile 390 ----------
  {
    const { context, page } = await newPage(browser, { width: 390, height: 844, isMobile: true, hasTouch: true }, 'light');
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="library-view"]');
    await settle(page);
    const m = await metrics(page);
    notify('390 overview: no horizontal overflow', m.overflow <= 1, `overflow ${m.overflow}px`);
    const tabbar = await page.locator('.tabbar a').count();
    notify('mobile bottom bar present, desktop nav hidden', tabbar === 5 && !(await page.locator('.header-nav').isVisible()), `${tabbar} tabs`);
    await shot(page, 'mobile-390-overview-light');

    await page.locator('[data-testid="menu-open"]').click();
    await page.waitForTimeout(250);
    const drawer = await page.locator('[data-testid="drawer"]').count();
    notify('mobile drawer opens', drawer === 1);
    await shot(page, 'mobile-390-drawer');
    await page.keyboard.press('Escape');

    await page.goto(`${BASE}#/novels`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await page.locator('[data-testid^="card-"]').first().click();
    await page.waitForSelector('[data-testid="novel-view"]');
    await settle(page);
    const m3 = await metrics(page);
    const crumb = await page.locator('.mobile-crumbs').isVisible();
    const proseM = (await page.locator('[data-testid="reader-prose"]').innerText()).slice(0, 40);
    notify('mobile novel reader: single panel + back bar', crumb && m3.overflow <= 1, `overflow ${m3.overflow}px, "${proseM}"`);
    await shot(page, 'mobile-390-novel');

    await page.goto(`${BASE}#/music`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await page.locator('[data-testid^="card-"]').first().click();
    await page.waitForSelector('[data-testid="music-view"]');
    await settle(page);
    notify('mobile music view: no horizontal overflow', (await metrics(page)).overflow <= 1, `overflow ${(await metrics(page)).overflow}px`);
    await shot(page, 'mobile-390-music');
    await context.close();
  }

  // ---------- internal-only workspaces ----------
  if (AUDIENCE === 'internal') {
    const { context, page } = await newPage(browser, { width: 1440, height: 900 }, 'light');
    await page.goto(`${BASE}#/characters`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await page.locator('[data-testid^="card-"]').first().click();
    await page.waitForSelector('[data-testid="character-view"]');
    await settle(page);
    notify('character workspace renders approved art', (await page.locator('[data-testid="character-art"]').count()) === 1);
    await shot(page, 'desktop-1440-character');
    await page.locator('[data-testid="character-art"]').click();
    await page.waitForSelector('[data-testid="media-viewer"]');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    notify('image viewer opens and closes with keyboard', (await page.locator('[data-testid="media-viewer"]').count()) === 0);
    await page.waitForTimeout(300);
    await shot(page, 'desktop-1440-character-viewer');

    await page.goto(`${BASE}#/worlds`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await page.locator('[data-testid^="card-"]').first().click();
    await page.waitForSelector('[data-testid="world-view"]');
    await settle(page);
    notify('world workspace renders summary', (await page.locator('[data-testid="world-summary"]').innerText()).length > 100);
    await shot(page, 'desktop-1440-world');

    await page.goto(`${BASE}#/motion`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await page.locator('[data-testid^="card-"]').first().click();
    await page.waitForSelector('[data-testid="motion-view"]');
    await settle(page);
    notify('motion view explains the missing public URL', (await page.locator('[data-testid="video-unpublished"]').count()) === 1);
    await shot(page, 'desktop-1440-motion');

    await page.goto(`${BASE}#/production`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="production-view"]');
    await settle(page);
    await shot(page, 'desktop-1440-production');
    notify('production dashboard lists private records', (await page.locator('.prod-list a').count()) >= 3);
    await context.close();
  }

  await browser.close();

  const failed = results.filter((result) => !result.ok);
  notify('zero console errors', consoleErrors.length === 0, consoleErrors.slice(0, 3).map((e) => e.text).join(' | '));

  const report = {
    audience: AUDIENCE,
    dist: DIST,
    base: BASE,
    generated_at: new Date().toISOString(),
    results,
    console_errors: consoleErrors,
    pass: failed.length === 0 && consoleErrors.length === 0,
    screenshots: OUT,
  };
  mkdirSync('docs/qa', { recursive: true });
  writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(join(OUT, `e2e-${AUDIENCE}.json`), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`\n${report.pass ? 'PASS' : 'FAIL'} — ${results.filter((r) => r.ok).length}/${results.length} checks, ${consoleErrors.length} console error(s)`);
  if (!report.pass) process.exitCode = 1;
}

run()
  .catch((error) => {
    console.error('QA crashed:', error);
    process.exitCode = 1;
  })
  .finally(() => {
    server.kill('SIGTERM');
  });
