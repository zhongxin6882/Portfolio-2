import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { projects } from '../assets/pages/playground/projects.js';
const base=process.env.WORK_TEST_URL||'http://127.0.0.1:4173/Portfolio-2/';
const expected={ALL:98,'UI/UX':0,Illustration:35,Poster:32,Art:31};
assert.equal(projects.length,98);
assert.equal(new Set(projects.map(p=>p.id)).size,98);
assert.equal(projects.filter(p=>p.motion).length,0);
assert(projects.every(p=>p.category!=='UI/UX' && p.slides.length===1));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const mobile=viewport.width<=760;
  const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL('playground.html',base).href,{waitUntil:'domcontentloaded'});
  await page.addStyleTag({content:'#intro-loader,.page-transition{display:none!important} html.has-route-transition:not(.route-ready) body{visibility:visible!important}'});
  await page.waitForFunction(n=>document.querySelectorAll('.play-card').length===n,98);
  for(const [category,count] of Object.entries(expected)){
   await page.locator('.play-tabs button').filter({hasText:new RegExp('^'+category+'$')}).click();
   await page.waitForFunction(n=>document.querySelectorAll('.play-card').length===n,count);
   assert.equal(await page.locator('[data-count]').textContent(),String(count));
   assert.equal(await page.locator('.play-tabs button[aria-selected=true]').textContent(),category);
   if(count===0){assert(await page.locator('.play-empty').isVisible());continue;}
   const cards=page.locator('.play-card');
   await cards.first().locator('img').evaluate(img=>img.decode());
   assert.equal(await cards.first().locator('img').evaluate(img=>img.naturalWidth),1416);
   await cards.first().locator('button').click();
   const viewer=page.locator('dialog.work-image-viewer[open]');
   await viewer.waitFor({state:'visible'});
   const image=viewer.locator('img');
   await image.evaluate(img=>img.decode());
   assert.equal(await image.evaluate(img=>img.naturalHeight),1200);
   const expectedCount=String(count).padStart(2,'0');
   assert.equal(await viewer.locator('.work-viewer-count').textContent(),'01 / '+expectedCount);
   const first=await image.getAttribute('src');
   await viewer.locator('.work-viewer-next').click();
   assert.equal(await viewer.locator('.work-viewer-count').textContent(),'02 / '+expectedCount);
   assert.notEqual(first,await image.getAttribute('src'));
   await page.keyboard.press('ArrowLeft');
   assert.equal(await image.getAttribute('src'),first);
   await image.evaluate(img=>img.decode());
   await image.click();
   assert(await viewer.locator('.work-viewer-stage').evaluate(x=>x.classList.contains('is-zoomed')));
   await image.click();
   assert(!(await viewer.locator('.work-viewer-stage').evaluate(x=>x.classList.contains('is-zoomed'))));
   await viewer.locator('[data-close]').click();
   await viewer.waitFor({state:'hidden'});
  }
  // Validate all served asset paths, not merely the first visible lazy-loaded image.
  for(const p of projects){
    const paths=new Set([p.image,...p.slides,...(p.motion?[p.motion]:[])]);
    for(const path of paths){
      const response=await page.request.head(new URL(path,base).href);
      assert(response.ok(),'Missing asset: '+path);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS Playground '+viewport.width+'px: categories, 98 cards, viewer, image dimensions, all local image paths.');
  await page.close();
 }
} finally {await browser.close();}
