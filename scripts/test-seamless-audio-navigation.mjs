import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.WORK_TEST_URL || 'http://127.0.0.1:4173/Portfolio-2/';
const browser = await chromium.launch({
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required']
});

try {
  const page = await browser.newPage();
  await page.goto(new URL('index.html', base).href, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#audioToggle');
  await page.waitForSelector('.work-shell .work-card', { state: 'attached', timeout: 20000 });

  await page.waitForFunction(() => { const loader = document.getElementById('intro-loader'); return !loader || loader.classList.contains('is-done'); }, null, { timeout: 15000 });
  await page.locator('#audioToggle').click();
  await page.waitForTimeout(1200);
  const audioStatus = await page.evaluate(() => ({ exists: !!window.__portfolioMusic, paused: window.__portfolioMusic?.paused, src: window.__portfolioMusic?.src, readyState: window.__portfolioMusic?.readyState, networkState: window.__portfolioMusic?.networkState, error: window.__portfolioMusic?.error?.code, pressed: document.querySelector('#audioToggle')?.getAttribute('aria-pressed') }));
  if (!audioStatus.exists || audioStatus.paused) throw new Error('Background audio did not start: ' + JSON.stringify(audioStatus));
  await page.evaluate(() => { window.__musicReferenceForTest = window.__portfolioMusic; });
  await page.waitForTimeout(700);
  let lastTime = await page.evaluate(() => window.__portfolioMusic.currentTime);

  async function visit(label, selector) {
    await page.locator('.chrome #menu a').filter({ hasText: label }).click();
    await page.waitForSelector(selector, { state: 'attached', timeout: 25000 });
    await page.waitForFunction(() => !document.querySelector('.page-transition'), null, { timeout: 20000 });
    await page.waitForTimeout(650);
    const state = await page.evaluate(() => ({
      sameInstance: window.__portfolioMusic === window.__musicReferenceForTest,
      paused: window.__portfolioMusic.paused,
      currentTime: window.__portfolioMusic.currentTime,
      navigationEntries: performance.getEntriesByType('navigation').length
    }));
    assert.equal(state.sameInstance, true, label + ': Audio instance was replaced');
    assert.equal(state.paused, false, label + ': music paused during route navigation');
    assert.ok(state.currentTime > lastTime, label + ': playback position did not continue');
    assert.equal(state.navigationEntries, 1, label + ': browser performed a full document navigation');
    lastTime = state.currentTime;
  }

  await visit('ABOUT', 'main.about-page');
  await visit('PLAYGROUND', '.play-grid');
  await visit('CONTACT', 'main.contact-screen');
  await visit('WORK', '.work-shell');

  await page.evaluate(() => history.back());
  await page.waitForFunction(() => location.pathname.endsWith('/contact.html'), null, { timeout: 20000 });
  await page.waitForFunction(() => !document.querySelector('.page-transition'), null, { timeout: 20000 });
  const backState = await page.evaluate(() => ({
    sameInstance: window.__portfolioMusic === window.__musicReferenceForTest,
    paused: window.__portfolioMusic.paused,
    currentTime: window.__portfolioMusic.currentTime,
    navigationEntries: performance.getEntriesByType('navigation').length
  }));
  assert.equal(backState.sameInstance, true, 'browser Back replaced the Audio instance');
  assert.equal(backState.paused, false, 'browser Back paused the music');
  assert.ok(backState.currentTime > lastTime, 'browser Back reset or stopped playback');
  assert.equal(backState.navigationEntries, 1, 'browser Back caused a full document navigation');

  console.log('PASS: background music remains continuous across Work, About, Playground, Contact and browser Back.');
} finally {
  await browser.close();
}
