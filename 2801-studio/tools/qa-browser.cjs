// Browser QA for the built site. Needs Playwright with Chromium and the local
// preview running (npm run preview). Run: node tools/qa-browser.cjs [quick]
// Checks every page on many screen sizes for script errors, failed requests,
// sideways overflow, overflowing headings, unloaded images and sections that
// overlap while pinned, plus the interactive parts and the fragile scenarios.
const {chromium, devices} = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.QA_BASE || 'http://127.0.0.1:4173/';
const dist = path.join(__dirname, '..', 'dist');
const quick = process.argv.includes('quick');

const allPages = [];
(function walk(d, rel = '') {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f), r = rel + f;
    if (fs.statSync(p).isDirectory()) { if (f !== 'assets' && f !== 'sq') walk(p, r + '/'); }
    else if (f.endsWith('.html')) allPages.push(r);
  }
})(dist);
const core = ['index.html', 'projects/index.html', 'studio/index.html', 'contact/index.html', '404.html',
  'projects/shtepi-banimi-rr/index.html', 'projects/objekt-rezidencial-kline/index.html', 'projects/vila-druri/index.html',
  'en/index.html', 'en/projects/kisha-dugajeve/index.html', 'en/contact/index.html'];

const screens = [
  ['desktop 1920', {viewport: {width: 1920, height: 1080}}, true],
  ['laptop 1440', {viewport: {width: 1440, height: 900}}, false],
  ['laptop 1280', {viewport: {width: 1280, height: 720}}, true],
  ['tablet 1024', {viewport: {width: 1024, height: 768}, hasTouch: true}, false],
  ['iPad 820', {...devices['iPad Mini'], viewport: {width: 820, height: 1180}}, false],
  ['iPhone 14', {...devices['iPhone 14']}, true],
  ['Android 360', {viewport: {width: 360, height: 740}, isMobile: true, hasTouch: true, deviceScaleFactor: 3}, false],
  ['phone landscape', {...devices['iPhone 14 landscape']}, false],
];

const failures = [];
const fail = (where, what) => { failures.push(`${where}: ${what}`); console.log('  FAIL', where, '—', what); };
const ignoreConsole = t => /GL Driver|GPU stall|WebGL|swiftshader|ReadPixels|Automatic fallback/i.test(t);

async function newPage(browser, opts, {skipPreloader = true, scheme} = {}) {
  const ctx = await browser.newContext({...opts, colorScheme: scheme || 'dark'});
  if (skipPreloader) await ctx.addInitScript(() => { try { sessionStorage.setItem('2801-seen', '1'); } catch (e) {} });
  const page = await ctx.newPage();
  page._errors = [];
  page.on('pageerror', e => page._errors.push('JS error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !ignoreConsole(m.text())) page._errors.push('console: ' + m.text().slice(0, 160)); });
  page.on('requestfailed', r => { const u = r.url(); if (!/prefetch/.test(r.resourceType()) && !u.startsWith('data:')) page._errors.push('request failed: ' + u.replace(BASE, '') + ' ' + (r.failure()?.errorText || '')); });
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) page._errors.push(`HTTP ${r.status()}: ${r.url().replace(BASE, '')}`); });
  return {ctx, page};
}

// Scroll like a person, in small steps, and verify at each step that no two
// pinned/sticky stages are on screen at once.
async function scrollThrough(page, where) {
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = await page.evaluate(() => innerHeight);
  const step = Math.max(200, Math.round(vh * 0.45));
  for (let y = 0; y <= H; y += step) {
    await page.evaluate(y => { window.__lenis ? window.__lenis.scrollTo(y, {immediate: true}) : scrollTo(0, y); }, y);
    await page.waitForTimeout(90);
    const clash = await page.evaluate(() => {
      const els = ['.hero-cine .hero', '.mark-sticky', '.pr-pin', '.project-hero-pin'].map(s => document.querySelector(s)).filter(Boolean);
      const on = els.map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.bottom > 4 && r.top < innerHeight - 4 && r.height > 0);
      for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
        const a = on[i][1], b = on[j][1];
        if (a.top < b.bottom - 4 && b.top < a.bottom - 4) return `${on[i][0].className} overlaps ${on[j][0].className} at scrollY ${Math.round(scrollY)}`;
      }
      return null;
    });
    if (clash) { fail(where, clash); break; }
  }
  await page.waitForTimeout(700);
}

async function checkLayout(page, where) {
  const r = await page.evaluate(() => {
    const out = [];
    const vw = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > vw + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth} > ${vw})`);
    if (innerWidth >= 700) document.querySelectorAll('[data-fit]').forEach(e => { if (e.scrollWidth > e.clientWidth + 2) out.push(`heading overflows: "${e.textContent.trim().slice(0, 40)}" by ${e.scrollWidth - e.clientWidth}px`); });
    document.querySelectorAll('header a, header button, .footer a, .footer p, main h1, main h2').forEach(e => {
      const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
      if (b.width && cs.display !== 'none' && cs.visibility !== 'hidden' && (b.right > vw + 2 || b.left < -2)) out.push(`off-screen: ${e.tagName} "${e.textContent.trim().slice(0, 30)}" (${Math.round(b.left)}–${Math.round(b.right)})`);
    });
    return out;
  });
  r.forEach(x => fail(where, x));
}

async function checkImages(page, where) {
  // Give images that started loading up to 4s (the test machine renders 3D in software).
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every(im => im.dataset.src || im.loading === 'lazy' || im.complete), null, {timeout: 4000}).catch(() => {});
  const bad = await page.evaluate(() => [...document.querySelectorAll('img')].filter(im => {
    if (im.dataset.src) return false;                       // hero slide not yet due
    if (im.closest('.pi-preview')) return false;            // filled on hover
    if (im.closest('.lightbox')) return false;
    if (im.closest('[hidden]')) return false;
    const cs = getComputedStyle(im);
    if (cs.display === 'none' || im.closest('.mk-poster') && document.querySelector('.mark-story.has-3d')) return false;
    return !(im.complete && im.naturalWidth > 0);
  }).map(im => { const r = im.getBoundingClientRect(); return `${(im.currentSrc || im.src).split('/').slice(-2).join('/')} [loading=${im.loading} complete=${im.complete} w=${im.naturalWidth} top=${Math.round(r.top)} y=${Math.round(scrollY)} parent=${im.closest('[class]').className.slice(0, 40)}]`; }));
  bad.slice(0, 5).forEach(b => fail(where, 'image not loaded: ' + b));
}

async function runPage(browser, name, opts, url, deep) {
  const where = `${name} · ${url}`;
  const {ctx, page} = await newPage(browser, opts);
  await page.goto(BASE + url, {waitUntil: 'load', timeout: 60000});
  await page.waitForTimeout(900);
  await checkLayout(page, where);
  if (deep) { await scrollThrough(page, where); await checkImages(page, where); await checkLayout(page, where + ' (after scroll)'); }
  page._errors.forEach(e => fail(where, e));
  await ctx.close();
}

async function interactions(browser, name, opts) {
  const mobile = (opts.viewport?.width || 1200) <= 800;
  // Projects: filters and list view
  {
    const {ctx, page} = await newPage(browser, opts);
    const where = `${name} · interactions/projects`;
    await page.goto(BASE + 'projects/index.html', {waitUntil: 'load'});
    const filters = await page.$$('[data-filter]');
    if (filters.length > 1) {
      await filters[1].click();
      const n = await page.$$eval('.archive .project-card:not([hidden])', x => x.length);
      const label = await page.textContent('.filter-count');
      if (!label.startsWith(String(n))) fail(where, `filter count "${label}" vs ${n} visible cards`);
      await filters[0].click();
    }
    await page.click('[data-view="index"]');
    if (await page.isHidden('.project-index')) fail(where, 'list view did not open');
    await page.click('[data-view="grid"]');
    if (await page.isHidden('.archive .project-grid')) fail(where, 'grid view did not return');
    page._errors.forEach(e => fail(where, e));
    await ctx.close();
  }
  // Project page: gallery lightbox
  {
    const {ctx, page} = await newPage(browser, opts);
    const where = `${name} · interactions/lightbox`;
    await page.goto(BASE + 'projects/shtepi-banimi-rr/index.html', {waitUntil: 'load'});
    const btn = await page.$('.gallery-button');
    await btn.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
    await btn.click();
    await page.waitForTimeout(400);
    if (!(await page.$eval('.lightbox', d => d.open))) fail(where, 'lightbox did not open');
    const first = await page.$eval('.lightbox img', i => i.src);
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300);
    const second = await page.$eval('.lightbox img', i => i.src);
    if (first === second) fail(where, 'arrow key did not change image');
    const loaded = await page.$eval('.lightbox img', i => new Promise(r => i.complete ? r(i.naturalWidth > 0) : (i.onload = () => r(true), i.onerror = () => r(false))));
    if (!loaded) fail(where, 'lightbox image failed to load');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    if (await page.$eval('.lightbox', d => d.open)) fail(where, 'lightbox did not close');
    page._errors.forEach(e => fail(where, e));
    await ctx.close();
  }
  // Mobile menu
  if (mobile) {
    const {ctx, page} = await newPage(browser, opts);
    const where = `${name} · interactions/menu`;
    await page.goto(BASE + 'index.html', {waitUntil: 'load'});
    await page.click('.menu-toggle'); await page.waitForTimeout(500);
    if (await page.isHidden('#mobile-menu')) fail(where, 'menu did not open');
    const y0 = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 800); await page.waitForTimeout(400);
    if (await page.evaluate(() => scrollY) !== y0) fail(where, 'page scrolled behind the open menu');
    await page.click('.menu-toggle'); await page.waitForTimeout(400);
    if (!(await page.isHidden('#mobile-menu'))) fail(where, 'menu did not close');
    page._errors.forEach(e => fail(where, e));
    await ctx.close();
  }
}

async function scenarios(browser, name, opts) {
  const where = `${name} · scenarios`;
  const pinOk = async (page, label) => {
    const r = await page.evaluate(() => {
      const st = window.ScrollTrigger?.getAll().find(s => s.pin);
      if (!st) return null;
      const top = st.pin.parentElement.getBoundingClientRect().top + scrollY;
      return Math.round(st.start - top);
    });
    if (r !== null && Math.abs(r) > 3) fail(where, `${label}: pinned section misplaced by ${r}px`);
  };
  // First visit with the preloader, then scroll right away
  {
    const {ctx, page} = await newPage(browser, opts, {skipPreloader: false});
    await page.goto(BASE + 'index.html');
    await page.waitForFunction(() => document.querySelector('.preloader')?.classList.contains('pl-out'), null, {timeout: 9000})
      .catch(() => fail(where, 'preloader never lifted'));
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(50); }
    await page.waitForTimeout(800);
    await pinOk(page, 'first visit');
    // reload in the middle of the page
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight * 0.6)); await page.waitForTimeout(600);
    await page.reload({waitUntil: 'load'}); await page.waitForTimeout(1500);
    await pinOk(page, 'reload mid-page');
    if (await page.evaluate(() => getComputedStyle(document.querySelector('.preloader')).display !== 'none')) fail(where, 'preloader showed again on reload');
    await scrollThrough(page, where + ' after reload');
    // resize
    const vp = opts.viewport || {width: 1280, height: 800};
    await page.setViewportSize({width: Math.round(vp.width * 0.8), height: vp.height}); await page.waitForTimeout(1200);
    await pinOk(page, 'after resize');
    await page.setViewportSize(vp); await page.waitForTimeout(1200);
    await pinOk(page, 'after resize back');
    await scrollThrough(page, where + ' after resize');
    // back navigation
    await page.goto(BASE + 'studio/index.html', {waitUntil: 'load'});
    await page.goBack({waitUntil: 'load'}); await page.waitForTimeout(1500);
    await pinOk(page, 'back navigation');
    page._errors.forEach(e => fail(where, e));
    await ctx.close();
  }
}

async function special(browser) {
  const desktop = {viewport: {width: 1440, height: 900}};
  // Light theme
  for (const [label, opts] of [['light desktop', desktop], ['light iPhone', devices['iPhone 14']]]) {
    const {ctx, page} = await newPage(browser, opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('2801-theme', 'light'); } catch (e) {} });
    for (const u of ['index.html', 'projects/gh-villa/index.html', 'contact/index.html']) {
      await page.goto(BASE + u, {waitUntil: 'load'}); await page.waitForTimeout(700);
      if ((await page.getAttribute('html', 'data-theme')) !== 'light') fail(`${label} · ${u}`, 'light theme not applied');
      await checkLayout(page, `${label} · ${u}`);
    }
    page._errors.forEach(e => fail(label, e));
    await ctx.close();
  }
  // Reduced motion: everything visible, nothing stuck hidden
  {
    const {ctx, page} = await newPage(browser, desktop);
    await page.emulateMedia({reducedMotion: 'reduce'});
    for (const u of ['index.html', 'projects/kisha-dugajeve/index.html', 'studio/index.html']) {
      await page.goto(BASE + u, {waitUntil: 'load'}); await page.waitForTimeout(800);
      const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-split], .reveal, .project-title .word > span')].filter(e => {
        const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
        return r.width && (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.5);
      }).map(e => e.className || e.tagName).slice(0, 3));
      hidden.forEach(h => fail(`reduced motion · ${u}`, 'still hidden: ' + h));
      await scrollThrough(page, `reduced motion · ${u}`);
    }
    page._errors.forEach(e => fail('reduced motion', e));
    await ctx.close();
  }
}

async function noWebGL() {
  const browser = await chromium.launch({args: ['--disable-gpu', '--disable-software-rasterizer']});
  const {ctx, page} = await newPage(browser, {viewport: {width: 1440, height: 900}});
  await page.goto(BASE + 'index.html', {waitUntil: 'load'}); await page.waitForTimeout(3500);
  const state = await page.evaluate(() => {
    const s = document.querySelector('.mark-story');
    const still = s.querySelector('.mk-still-solid');
    return {cls: s.className, still: still && still.complete && still.naturalWidth > 0, posterVisible: getComputedStyle(s.querySelector('.mk-poster')).opacity};
  });
  if (/has-3d/.test(state.cls)) fail('no WebGL', 'claims 3D without WebGL');
  if (!state.still) fail('no WebGL', 'helmet still image missing');
  await scrollThrough(page, 'no WebGL');
  page._errors.filter(e => !/WebGL/.test(e)).forEach(e => fail('no WebGL', e));
  await ctx.close(); await browser.close();
}

(async () => {
  const t0 = Date.now();
  const browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  let list = quick ? screens.filter(s => s[2]) : screens;
  if (process.env.QA_SCREEN) list = list.filter(s => s[0].includes(process.env.QA_SCREEN));
  for (const [name, opts, full] of list) {
    const pages = full && !quick ? allPages : core;
    console.log(`\n== ${name}: ${pages.length} pages`);
    for (const url of pages) await runPage(browser, name, opts, url, url === 'index.html' || url === 'en/index.html' || core.includes(url));
    await interactions(browser, name, opts);
    await scenarios(browser, name, opts);
  }
  console.log('\n== special modes');
  await special(browser);
  await browser.close();
  await noWebGL();
  console.log(`\n${failures.length ? failures.length + ' FAILURES' : 'ALL CHECKS PASSED'} in ${Math.round((Date.now() - t0) / 1000)}s`);
  if (process.env.QA_REPORT) fs.writeFileSync(process.env.QA_REPORT, failures.join('\n') || 'ALL CHECKS PASSED\n');
  process.exit(failures.length ? 1 : 0);
})();
