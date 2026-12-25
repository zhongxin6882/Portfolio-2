import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = process.env.WORK_TEST_URL || 'http://127.0.0.1:4173/Portfolio-2/';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {})
});
const errors = [];

async function open(viewport, noWebGL = false) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1,
    hasTouch: viewport.width <= 760, isMobile: viewport.width <= 760 });
  page.on('pageerror', error => errors.push(error.message));
  if (noWebGL) {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (kind === 'webgl' || kind === 'experimental-webgl') return null;
        return getContext.call(this, kind, ...args);
      };
    });
  }
  await page.goto(new URL('index.html', origin).href, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.addStyleTag({ content: '#intro-loader,.page-transition{display:none!important}' });
  await page.waitForFunction(() => document.querySelectorAll('.work-card').length === 11);
  return page;
}

async function assertDetailInfo(page) {
  const rows=await page.locator('.reference-info-row').evaluateAll(items=>items.map(row=>{
    const label=row.querySelector('span').getBoundingClientRect(), value=row.querySelector('p').getBoundingClientRect();
    return {x:label.x, vx:value.x, w:value.width, top:label.top, bottom:row.getBoundingClientRect().bottom};
  }));
  assert.equal(rows.length,3);
  assert(rows.every(row=>row.w>45),'Case metadata value column collapsed');
  assert(Math.abs(rows[0].x-rows[1].x)<1&&Math.abs(rows[0].vx-rows[1].vx)<1,'Project Type does not align with About');
  assert(rows[2].top>=rows[1].bottom,'Year must wrap beneath Project Type on narrow sidebars');
  assert(Math.abs(rows[0].x-rows[2].x)<1&&Math.abs(rows[0].vx-rows[2].vx)<1,'Year does not align with About');
}

async function selectProject(page, path) {
  const index = await page.locator('.work-card img').evaluateAll((images, path) =>
    images.findIndex(image => image.src.includes(path)), path);
  assert(index >= 0, 'Project not found: ' + path);
  await page.evaluate(index => window.dispatchEvent(new CustomEvent('work:quick-switch', { detail: { index } })), index);
  await page.waitForFunction(index => document.querySelector('#work-number')?.textContent === String(index + 1).padStart(2, '0'), index);
  await page.waitForFunction(index => {
    const count = document.querySelectorAll('.work-card').length;
    const p = window.__portfolioWorkPaper21.state().position;
    // The gallery is circular; positions differing by one whole loop represent the same card.
    return Math.abs(p - index - Math.round((p - index) / count) * count) < .03;
  }, index);
}

async function ready(page, engine) {
  await page.waitForFunction(() => document.body.classList.contains('work-paper-ready') &&
    window.__portfolioWorkPaper21?.state().loaded >= 3, null, { timeout: 30000 });
  const state = await page.evaluate(() => window.__portfolioWorkPaper21.state());
  if (engine) assert.equal(state.engine, engine, `Expected ${engine}, got ${state.engine}`);
  else assert(['WebGL', 'Canvas2D Mesh'].includes(state.engine), `Demo 21 did not activate: ${state.engine}`);
  assert(state.topVisible >= .65 && state.topVisible <= .75,
    `Upper card must be about 70% visible; got ${state.topVisible.toFixed(3)}`);
  assert(state.bottomVisible >= .40 && state.bottomVisible <= .50,
    `Lower card must be about 45% visible; got ${state.bottomVisible.toFixed(3)}`);
  assert(Math.abs(state.center.fold) < .001 && Math.abs(state.center.bend) < .05,
    'Center card is not flat at rest');
  assert(await page.locator('.work-paper-stage').isVisible(), 'Demo 21 canvas is hidden');
  assert.equal(await page.locator('.work-card').first().evaluate(el => getComputedStyle(el).visibility),
    'hidden', 'Original desktop card is covering Demo 21');
  return state;
}

try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 851, height: 720 }]) {
    const page = await open(viewport);
    const state = await ready(page);
    if (viewport.width === 1440) {
      const next = page.locator('.work-paper-hotspot-neighbor').nth(1);
      await next.waitFor({ state: 'visible' });
      await next.click();
      await page.waitForFunction(() => document.querySelector('#work-number')?.textContent === '02');
      await page.waitForFunction(() => Math.abs(window.__portfolioWorkPaper21.state().position - 1) < .05,
        null, { timeout: 1200 });
      assert(await page.locator('#work-focus').isHidden(), 'Adjacent photo click opened preview instead of switching');
      await page.waitForFunction(() => window.__portfolioWorkSfxState().clicks >= 1 &&
        window.__portfolioWorkSfxState().turns >= 1);
      await page.locator('.work-paper-hotspot-neighbor').first().click();
      await page.waitForFunction(() => document.querySelector('#work-number')?.textContent === '01');
      await page.keyboard.press('ArrowDown');
      await page.waitForFunction(() => document.querySelector('#work-number')?.textContent === '02');
      assert.equal(await page.locator('.work-index-item[aria-current="true"]').count(), 1,
        'Right-hand metadata did not follow the Work counter');
      for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowDown');
      await page.waitForFunction(() => document.querySelector('#work-number')?.textContent === '01', null,
        { timeout: 10000 });
      await page.keyboard.press('ArrowUp');
      await page.waitForFunction(() => document.querySelector('#work-number')?.textContent === '11');
      for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowUp');
      await page.waitForFunction(() => document.querySelector('#work-number')?.textContent === '06');
      await selectProject(page, '/neon-hound/');
      const cover = page.locator('.work-card img[src*="/neon-hound/"]');
      const coverInfo = await cover.evaluate(async img => {
        await img.decode();
        return {src: img.currentSrc, width: img.naturalWidth, height: img.naturalHeight};
      });
      assert(coverInfo.src.includes('/neon-hound/cover-white.webp'), 'NEON HOUND cover is not the updated artwork');
      assert(Math.abs(coverInfo.height / coverInfo.width - .775) < .002,
        'NEON HOUND cover does not match the desktop card ratio');
      await page.locator('.work-paper-hotspot').hover();
      await page.waitForFunction(() => document.querySelector('.work-paper-cursor')?.classList.contains('show'));
      await page.locator('.work-paper-hotspot').click();
      await page.locator('#work-detail').waitFor({ state: 'visible' });
      await page.locator('#work-detail .reference-gallery').waitFor({ state: 'visible' });
      const images = page.locator('#work-detail .reference-gallery img');
      assert.equal(await images.count(), 16, 'NEON HOUND should show all 16 images');
      assert.deepEqual(await images.evaluateAll(els => els.map(el => new URL(el.src).pathname.split('/').pop())),
        Array.from({length:16}, (_, i) => `${String(i + 1).padStart(2, '0')}.webp`),
        'NEON HOUND images are out of order');
      assert.equal(await page.locator('#work-detail .reference-rail button').count() > 0, true, 'Project gallery navigation missing');
      await page.waitForFunction(() => document.querySelector('#work-detail')?.classList.contains('reference-ready'));
      await images.nth(0).evaluate(img => img.decode());
      await images.nth(1).evaluate(img => img.decode());
      await assertDetailInfo(page);
      const galleryBox = await page.locator('#work-detail .reference-gallery').boundingBox();
      assert(Math.abs(galleryBox.width - 800) < 1, `Desktop gallery width is ${galleryBox.width}, expected 800px`);
      assert(Math.abs(galleryBox.x + galleryBox.width / 2 - viewport.width / 2) < 1, 'Desktop gallery is not centered');
      const indicator = page.locator('#work-detail .reference-rail-indicator');
      await page.waitForFunction(() => document.querySelector('.reference-rail-indicator')?.dataset.progress !== undefined);
      await page.locator('#work-detail').evaluate(el => el.scrollTo({top: 350, behavior: 'instant'}));
      await page.waitForFunction(() => {
        const p = Number(document.querySelector('.reference-rail-indicator')?.dataset.progress);
        return p > .05 && p < .95;
      });
      assert(await indicator.isVisible(), 'Continuous thumbnail indicator is hidden');
      const frame = images.nth(0).locator('..');
      const frameBefore = await frame.boundingBox();
      assert.equal(await frame.evaluate(el => getComputedStyle(el).overflow), 'hidden', 'Artwork frame must clip the zoom');
      await images.nth(0).hover({position:{x:420,y:380}});
      await page.waitForFunction(() => new DOMMatrix(getComputedStyle(document.querySelector('#reference-media-0')).transform).a > 1.01);
      const frameAfter = await frame.boundingBox();
      assert(Math.abs(frameBefore.width - frameAfter.width) < 0.1 && Math.abs(frameBefore.height - frameAfter.height) < 0.1, 'Artwork frame changed size on hover');
      await page.keyboard.press('Escape');
      assert(await page.locator('#work-detail').isHidden(), 'Project detail did not close');

      await selectProject(page, '/smart-city-vision/');
      for (const project of ['xiaolu-tennis', 'kunlun', 'smart-city-vision', 'isle', 'young-reading', 'pop-visual', 'etern-ai']) {
        const coverPath = `assets/work/${project}/${project === 'young-reading' ? 'revised/' : ''}cover.webp`;
        const cover = await page.locator(`.work-card img[src="${coverPath}"], .work-card img[src^="${coverPath}?"]`).evaluate(async img => {
          await img.decode();
          return [img.naturalWidth, img.naturalHeight];
        });
        assert.deepEqual(cover, project === 'etern-ai' ? [3840, 2160] : project === 'kunlun' ? [1494, 1052] : [1420, 1000], `Unexpected cover dimensions for ${project}`);
      }
      await page.locator('.work-paper-hotspot').click();
      await page.locator('#work-detail').waitFor({ state: 'visible' });
      const cityImages = page.locator('#work-detail .reference-gallery img');
      assert.deepEqual(await cityImages.evaluateAll(els => els.map(el => new URL(el.src).pathname.split('/').pop())),
        ['intro.webp', ...Array.from({length:11}, (_, i) => `${String(i + 1).padStart(2, '0')}.webp`)],
        'Smart City Vision images are out of order');
      await cityImages.first().evaluate(img => img.decode());
      await page.keyboard.press('Escape');
      assert(await page.locator('#work-detail').isHidden(), 'Smart City Vision detail did not close');
      await selectProject(page, '/pop-visual/');
      await page.locator('.work-paper-hotspot').click();
      const popImages = page.locator('#work-detail .reference-gallery img');
      assert.deepEqual(await popImages.evaluateAll(els => els.map(el => new URL(el.src).pathname.split('/').pop())),
        Array.from({length:9}, (_, i) => `${String(i + 1).padStart(2, '0')}${[0, 2, 4, 6].includes(i) ? '-fixed' : ''}.webp`), 'Pop visual images are out of order');
      await popImages.evaluateAll(els => Promise.all(els.map(img => img.decode())));
      await page.keyboard.press('Escape');

      await selectProject(page, '/etern-ai/');
      await page.locator('.work-paper-hotspot').click();
      const aiImages = page.locator('#work-detail .reference-gallery img');
      await aiImages.first().waitFor({state:'visible'});
      assert.deepEqual(await aiImages.evaluateAll(els => els.map(el => new URL(el.src).pathname.split('/').pop())),
        Array.from({length:32}, (_, i) => `${String(i + 1).padStart(2, '0')}.webp`), 'Etern AI images are out of order');
      assert.equal(await page.locator('#work-detail .reference-gallery video').count(), 1, 'Etern AI opening video missing');
      for (const img of [aiImages.first(), aiImages.last()]) {
        await img.scrollIntoViewIfNeeded();
        const size = await img.evaluate(async el => {await el.decode(); return [el.naturalWidth, el.naturalHeight];});
        assert.deepEqual(size, [3840, 2160]);
      }
      await page.keyboard.press('Escape');

      await selectProject(page, '/etern-network-communications/');
      const networkCover = await page.locator('.work-card img[src*="/etern-network-communications/cover.webp"]').evaluate(async img => {
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      });
      assert.deepEqual(networkCover, [1672, 941], 'Etern Communications cover dimensions changed');
      await page.mouse.move(0, 0);
      await page.waitForFunction(() => {
        const p = window.__portfolioWorkPaper21.state().position;
        return Math.abs(p-Math.round(p)) < .001;
      });
      const artworkBox = await page.locator('.work-paper-hotspot').boundingBox();
      const a = 1.05 * Math.PI / 180, r = 1672 / 941;
      const projectedRatio = (r*Math.cos(a)+Math.sin(a))/(Math.cos(a)+r*Math.sin(a));
      assert(Math.abs(artworkBox.width/artworkBox.height-projectedRatio)<.03,
        'Desktop product mesh must preserve the supplied artwork aspect ratio');
      await page.locator('.work-paper-hotspot').click();
      const networkImages = page.locator('#work-detail .reference-gallery img');
      assert.deepEqual(await networkImages.evaluateAll(els => els.map(el => new URL(el.src).pathname.split('/').pop())),
        Array.from({length:12}, (_, i) => `${String(i + 1).padStart(2, '0')}.webp`),
        'Etern Communications images are out of order');
      // Exercise lazy images in viewing order instead of decoding the full tall gallery in parallel.
      for (const image of await networkImages.all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate(async img => {
          await img.decode();
          if (!img.naturalWidth) throw new Error(`Empty gallery image: ${img.src}`);
        });
      }
      await page.keyboard.press('Escape');
    }
    if (viewport.width === 1280) {
      await page.mouse.wheel(0, 520);
      await page.waitForFunction(() => document.querySelector('#work-number')?.textContent === '02');
      await page.waitForFunction(() => window.__portfolioWorkSfxState().turns >= 1);
    }
    console.log(`Desktop ${viewport.width}x${viewport.height}: ${state.engine}, upper ${state.topVisible.toFixed(2)}, lower ${state.bottomVisible.toFixed(2)} OK`);
    await page.close();
  }

  const fallback = await open({ width: 1280, height: 720 }, true);
  await ready(fallback, 'Canvas2D Mesh');
  await fallback.locator('.work-paper-hotspot-neighbor').nth(1).click();
  await fallback.waitForFunction(() => document.querySelector('#work-number')?.textContent === '02');
  await fallback.close();
  console.log('No-WebGL paper mesh fallback OK');

  async function assertPhoneCaption(page, index, width, aspect = 1.5) {
    await page.waitForFunction(({index, aspect}) => {
      const caption = document.querySelectorAll('.work-mobile-caption')[index];
      // Caption opacity is updated immediately by the loop, but the existing
      // card transform has an 800ms CSS transition. Measure after both settle.
      const cover = caption?.parentElement.querySelector('button');
      if (!cover || Number(getComputedStyle(caption).opacity) <= .995) return false;
      const r = cover.getBoundingClientRect();
      return Math.abs((r.left+r.right)/2 - document.documentElement.clientWidth/2) <= .75 &&
        Math.abs(r.width/r.height-aspect) < .01 &&
        Math.abs(caption.getBoundingClientRect().top-r.bottom-40) < 1.5;
    }, {index, aspect}, {timeout:5000});
    const result = await page.locator('.work-card').nth(index).evaluate(card => {
      const rect = el => { const r = el.getBoundingClientRect(); return { left:r.left, right:r.right, center:(r.left+r.right)/2 }; };
      const caption = card.querySelector('.work-mobile-caption');
      return {
        viewport: document.documentElement.clientWidth,
        cover: rect(card.querySelector('button')),
        caption: rect(caption),
        children: [...caption.children].map(rect),
        transform: getComputedStyle(caption).transform
      };
    });
    assert.equal(result.transform, 'none', width+'px: caption has a horizontal transform');
    for (const item of [result.caption, ...result.children]) {
      assert(Math.abs(item.center - result.viewport/2) <= 1.5, width+'px: caption item is not viewport-centered');
      assert(Math.abs(item.center - result.cover.center) <= 2, width+'px: caption item is not cover-centered');
      assert(item.left >= 0 && item.right <= result.viewport+1, width+'px: caption item is clipped');
    }
  }

  for (const viewport of [{ width: 850, height: 720 }, ...[320,375,390,430].map(width => ({width,height:844}))]) {
    const phone = await open(viewport);
    assert.equal(await phone.locator('.work-card').count(), 11);
    assert(await phone.locator('.work-card').first().isVisible(), `${viewport.width}px card is hidden`);
    if (viewport.width <= 760) {
      assert(await phone.locator('.work-mobile-caption').first().isVisible(), 'Phone caption missing');
      await assertPhoneCaption(phone, 0, viewport.width, 3840 / 2160);
      const point = await phone.evaluate(() => {
        const button = document.querySelectorAll('.work-card button')[1], r = button.getBoundingClientRect();
        for (const yPart of [.4, .5, .3, .6, .7]) {
          const y = r.top + r.height * yPart;
          if (y < 10 || y >= innerHeight - 10) continue;
          for (const xPart of [.4, .5, .3, .6, .7]) {
            const x = r.left + r.width * xPart;
            if (x < 10 || x >= innerWidth - 10) continue;
            if (button.contains(document.elementFromPoint(x, y))) return { x, y };
          }
        }
        return null;
      });
      assert(point, 'Adjacent phone photo has no tappable exposed area');
      await phone.touchscreen.tap(point.x, point.y);
      await phone.waitForFunction(() => document.querySelector('#work-number')?.textContent === '02');
      assert(await phone.locator('#work-focus').isHidden(), 'Phone photo tap opened preview instead of switching');
      await assertPhoneCaption(phone, 1, viewport.width);
      const communicationIndex = await phone.locator('.work-card img').evaluateAll(images =>
        images.findIndex(image => image.src.includes('/etern-network-communications/cover.webp')));
      assert(communicationIndex >= 0, 'Communications replacement cover missing');
      await phone.evaluate(index => window.dispatchEvent(new CustomEvent('work:quick-switch', {detail:{index}})), communicationIndex);
      await phone.waitForFunction(index => document.querySelector('#work-number')?.textContent === String(index+1).padStart(2,'0'), communicationIndex);
      await assertPhoneCaption(phone, communicationIndex, viewport.width, 1672 / 941);
      const cover = await phone.locator('.work-card img').nth(communicationIndex).evaluate(async img => {
        await img.decode();
        const r = img.getBoundingClientRect();
        return {width:img.naturalWidth,height:img.naturalHeight,frameRatio:r.width/r.height, fit:getComputedStyle(img).objectFit};
      });
      assert.deepEqual([cover.width,cover.height],[1672,941],'Communications must use the supplied original artwork');
      assert(Math.abs(cover.frameRatio-1672/941)<.02,'Communications phone frame must preserve the original aspect ratio');
      assert.equal(cover.fit,'contain','Communications product must not be cropped');
      const gap = await phone.locator('.work-card').nth(communicationIndex).evaluate(card => card.querySelector('.work-mobile-caption').getBoundingClientRect().top - card.querySelector('button').getBoundingClientRect().bottom);
      assert(Math.abs(gap-40)<1.5,'Original artwork must retain the 40px caption gap');
      await phone.locator('#work-visit').evaluate(button=>button.click());
      await phone.locator('.reference-info').waitFor({state:'visible'});
      await assertDetailInfo(phone);
      await phone.keyboard.press('Escape');
    }
    if (viewport.width === 850) {
      const original = phone.locator('.work-card img[src*="/etern-network-communications/cover.webp"]');
      await original.scrollIntoViewIfNeeded();
      const tablet = await original.evaluate(async img => {
        await img.decode();
        return {ratio:img.clientWidth/img.clientHeight,fit:getComputedStyle(img).objectFit};
      });
      assert(Math.abs(tablet.ratio-1672/941)<.02,'Tablet must preserve the product artwork aspect ratio');
      assert.equal(tablet.fit,'contain','Tablet must show the complete product');
    }
    assert.equal(await phone.locator('.work-paper-stage').evaluate(el => getComputedStyle(el).display),
      'none', 'Desktop paper stage leaked onto mobile');
    await phone.close();
    console.log(`${viewport.width}px mobile Work fallback OK`);
  }
  // Exercise real built-page navigation without refreshing; module entries
  // in production HTML live in the head rather than the body.
  const routes = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  routes.on('pageerror', error => errors.push(error.message));
  await routes.goto(new URL('index.html', origin).href, {waitUntil:'domcontentloaded'});
  await routes.waitForFunction(() => document.querySelectorAll('.work-card').length === 11 &&
    (!document.getElementById('intro-loader') || document.getElementById('intro-loader').classList.contains('is-done')));
  await routes.evaluate(() => { window.__workRouteTest = true; });
  async function nav(path, check) {
    const target = new URL(path, origin);
    await routes.locator('.chrome #menu a').evaluateAll((links, pathname) => {
      const link = links.find(a => new URL(a.href).pathname === pathname);
      if (!link) throw new Error('Missing route link: ' + pathname);
      link.click();
    }, target.pathname);
    await routes.waitForURL(target.href);
    await routes.waitForFunction(() => !document.querySelector('.page-transition'));
    assert(await routes.evaluate(() => window.__workRouteTest), 'Unexpected document reload');
    await check();
  }
  const aboutPath = new URL('about/', origin).pathname;
  let aboutRequests = 0;
  routes.on('request', req => { if (new URL(req.url()).pathname === aboutPath) aboutRequests++; });
  const coverReady = routes.waitForResponse(res => new URL(res.url()).pathname === aboutPath && res.ok());
  await routes.locator('.chrome #menu a').evaluateAll((links, pathname) => {
    links.find(link => new URL(link.href).pathname === pathname)
      .dispatchEvent(new PointerEvent('pointerover', {bubbles:true, pointerType:'mouse'}));
  }, aboutPath);
  await coverReady;
  assert.equal(routes.url(), new URL('index.html', origin).href, 'Prefetch should leave Work mounted');
  await nav('about/', async () => {
    assert.equal(aboutRequests, 1, 'Navigation should use the prefetched About document');
    await routes.locator('main.about-page').waitFor({state:'visible'});
    await routes.mouse.move(700, 500);
    await routes.mouse.wheel(0, 900);
    await routes.waitForFunction(() => window.scrollY > 10);
    assert.equal(await routes.evaluate(() => document.body.classList.contains('work-paper-ready')), false);
    await routes.locator('#art-trigger').evaluate(button => button.click());
    await routes.locator('.art-orbit[data-sprite="tablet"]').evaluate(button => button.click());
    const card = routes.locator('#idea-preview');
    await card.waitFor({state:'visible'});
    assert.equal(await card.locator('#idea-description').evaluate(el => getComputedStyle(el).fontSize), '14px');
    assert(Math.abs(await card.evaluate(el => parseFloat(getComputedStyle(el).width)) - 341.25) < 1);
    await card.locator('#idea-image-trigger').evaluate(button => button.click());
    const viewer = routes.locator('#idea-image-viewer');
    await viewer.waitFor({state:'visible'});
    assert(await viewer.locator('img').getAttribute('src').then(src => src.includes('04-workspace.webp')));
    assert.equal(await viewer.evaluate(el => getComputedStyle(el,'::backdrop').backgroundColor), 'rgba(0, 0, 0, 0.9)');
    await routes.keyboard.press('Escape');
    await viewer.waitFor({state:'hidden'});
    assert(await card.isVisible(), 'Closing the photo should leave the About card open');
    await card.locator('#idea-close').evaluate(button => button.click());
  });
  await nav('playground.html', async () => {
    await routes.locator('.play-card').first().waitFor({state:'visible'});
  });
  await nav('index.html', async () => {
    await routes.waitForFunction(() => document.querySelectorAll('.work-card').length === 11);
    await routes.locator('.work-paper-stage').waitFor({state:'visible'});
  });
  const expectedHome = new URL('index.html', origin).href;
  assert.equal(await routes.locator('.chrome .brand').evaluate(a => a.href), expectedHome);
  await routes.locator('.chrome .brand').evaluate(a => a.click());
  assert.equal(routes.url(), expectedHome);
  await routes.close();
  console.log('Work → About → Playground → Work and brand navigation OK');
  // Use the installed Chrome's proprietary MP4/H.264 decoder, not headless shell.
  const mediaBrowser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {channel:'chrome'}),
    args:['--autoplay-policy=no-user-gesture-required']
  });
  try {
  // Check real media handoff, with both PC and mobile viewport settings.
  for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
    const page = await mediaBrowser.newPage({viewport, hasTouch:viewport.width<600, isMobile:viewport.width<600, reducedMotion:'no-preference'});
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(new URL('contact.html', origin).href, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => {
      const first = document.querySelector('.contact-motion:not(.contact-motion-second)');
      return first && first.currentTime > .1 && Number.isFinite(first.duration);
    }, null, {timeout:20000}).catch(async error => {
      console.error('Contact video state:', await page.locator('video').evaluateAll(videos => videos.map(v=>({src:v.currentSrc,ready:v.readyState,network:v.networkState,error:v.error?.message,paused:v.paused,time:v.currentTime,duration:v.duration,codec:v.canPlayType('video/mp4; codecs="avc1.42E01E"')}))));
      console.error('Page errors:', errors);
      throw error;
    });
    if (viewport.width < 600) {
      await page.locator('.contact-mobile-surface.has-frame').waitFor({state:'visible'});
      assert.equal(await page.locator('.contact-mobile-surface')
        .evaluate(surface => getComputedStyle(surface).mixBlendMode), 'multiply');
      assert.equal(await page.locator('.contact-motion-fallback').isVisible(), false);
    } else {
      assert.equal(await page.locator('.contact-mobile-surface').count(), 0);
    }
    await page.evaluate(() => {
      const first = document.querySelector('.contact-motion:not(.contact-motion-second)');
      window.__contactEnded = false;
      first.addEventListener('ended', () => window.__contactEnded = true, {once:true});
      first.currentTime = Math.max(0,first.duration - 0.5);
    });
    await page.waitForFunction(() => document.querySelector('.contact-motion-transition').classList.contains('is-visible'), {timeout:30000});
    assert(await page.evaluate(() => window.__contactEnded && getComputedStyle(document.querySelector('.contact-motion:not(.contact-motion-second)')).visibility === 'hidden' && getComputedStyle(document.querySelector('.contact-motion-second')).opacity === '0'), 'Only transition canvas should be visible after intro ends');
    await page.waitForFunction(() => {
      const first = document.querySelector('.contact-motion:not(.contact-motion-second)');
      const second = document.querySelector('.contact-motion-second');
      return !first.loop && first.paused && second.loop && !second.paused && second.currentTime > .1 && second.classList.contains('is-playing') && !document.querySelector('.contact-motion-transition').classList.contains('is-visible');
    }, {timeout:30000});
    if (viewport.width < 600) {
      await page.locator('.contact-mobile-surface.has-frame:not(.is-intro)').waitFor({state:'visible'});
    }
    assert(await page.locator('body').innerText().then(t => t.includes('hello@center.co') && t.includes('+86 173 1060 6882')));
    await page.close();
  }
  } finally { await mediaBrowser.close(); }
  console.log('Contact intro → canvas transition → looping second video OK');
  assert.deepEqual(errors, [], 'Browser script errors occurred');
} finally {
  await browser.close();
}

