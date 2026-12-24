import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { projects, projectsForCategory } from '../assets/pages/playground/projects.js';
const base=process.env.WORK_TEST_URL||'http://127.0.0.1:4173/Portfolio-2/';
const expected={ALL:165,"UI/UX":15,Font:32,Illustration:35,Poster:32,Art:31,Graphic:20};
assert.equal(projects.length,165);
assert.equal(new Set(projects.map(p=>p.id)).size,165);
assert.equal(projects.filter(p=>p.motion).length,0);
assert(projects.every(p=>p.slides.length===1));
assert.equal(projects.filter(p=>p.category==='UI/UX' && p.video && p.reference==='Milkinside' && p.source.startsWith('https://www.milkinside.com/')).length,15);
const mixed=projectsForCategory("ALL");
assert.equal(new Set(mixed.map(p=>p.id)).size,165);
assert(mixed.slice(0,12).some(p=>p.video)&&new Set(mixed.slice(0,12).map(p=>p.category)).size>=3);
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const mobile=viewport.width<=760;
  const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL('playground.html',base).href,{waitUntil:'domcontentloaded'});
  await page.addStyleTag({content:'#intro-loader,.page-transition{display:none!important} html.has-route-transition:not(.route-ready) body{visibility:visible!important}'});
  await page.waitForFunction(n=>document.querySelectorAll('.play-card').length===n,165);
  for(const [category,count] of Object.entries(expected)){
   await page.locator('.play-tabs button').filter({hasText:new RegExp('^'+category+'$')}).click();
   await page.waitForFunction(n=>document.querySelectorAll('.play-card').length===n,count);
   assert.equal(await page.locator('[data-count]').textContent(),String(count));
   assert.equal(await page.locator('.play-tabs button[aria-selected=true]').textContent(),category);
   if(count===0){assert(await page.locator('.play-empty').isVisible());continue;}
   const cards=page.locator('.play-card');
   await cards.first().locator('img').evaluate(img=>img.decode());
   const firstProject=projectsForCategory(category)[0];
   const shown=await cards.evaluateAll(items=>items.map(card=>card.dataset.project));
   assert.deepEqual(shown,projectsForCategory(category).map(p=>p.id));
   assert.equal(await cards.first().locator('img').evaluate(img=>img.naturalWidth),firstProject.width);
   const geometry=await cards.evaluateAll(items=>items.map(card=>{
     const img=card.querySelector('img'), b=card.getBoundingClientRect(), ib=img.getBoundingClientRect();
     return {x:b.left,y:b.top,w:b.width,h:b.height,iw:ib.width,ih:ib.height,ratio:Number(card.dataset.ratio)};
   }));
   for(const item of geometry){
     assert(Math.abs(item.w-geometry[0].w)<1,'column widths differ');
     assert(Math.abs(item.w/item.h-item.ratio)<.015,'intrinsic ratio not preserved');
     assert(Math.abs(item.w-item.iw)<1&&Math.abs(item.h-item.ih)<1,'image does not fill card');
   }
   for(let i=0;i<geometry.length;i++)for(let j=i+1;j<geometry.length;j++){
     const a=geometry[i],b=geometry[j];
     assert(!(a.x<b.x+b.w-.5&&a.x+a.w>b.x+.5&&a.y<b.y+b.h-.5&&a.y+a.h>b.y+.5),'masonry overlap');
   }
   assert(new Set(geometry.map(x=>Math.round(x.x))).size===(mobile?2:4),'wrong number of columns');
   await cards.first().locator('button').click();
   const viewer=page.locator('dialog.work-image-viewer[open]');
   await viewer.waitFor({state:'visible'});
   const image=viewer.locator('img');
   await image.evaluate(img=>img.decode());
   assert.equal(await image.evaluate(img=>img.naturalHeight),firstProject.height);
   const expectedCount=String(count).padStart(2,'0');
   assert.equal(await viewer.locator('.work-viewer-count').textContent(),'01 / '+expectedCount);
   const first=await image.getAttribute('src');
   await viewer.locator('.work-viewer-next').click();
   assert.equal(await viewer.locator('.work-viewer-count').textContent(),'02 / '+expectedCount);
   assert.notEqual(first,await image.getAttribute('src'));
   await page.keyboard.press('ArrowLeft');
   assert.equal(await image.getAttribute('src'),first);
   await image.evaluate(img=>img.decode());
   if(firstProject.video){
     assert(await viewer.locator('.play-reference-viewer-video').isVisible());
     assert(await viewer.locator('.play-reference-viewer-video').evaluate(v=>v.loop&&v.muted&&v.playsInline));
     assert(await viewer.locator('.play-reference-source').isVisible());
   } else {
     await image.click();
     assert(await viewer.locator('.work-viewer-stage').evaluate(x=>x.classList.contains('is-zoomed')));
     await image.click();
     assert(!(await viewer.locator('.work-viewer-stage').evaluate(x=>x.classList.contains('is-zoomed'))));
   }
   await viewer.locator('[data-close]').click();
   await viewer.waitFor({state:'hidden'});
  }
  // Validate all served asset paths, not merely the first visible lazy-loaded image.
  for(const p of projects){
    const paths=new Set([p.image,...p.slides,...(p.motion?[p.motion]:[]),...(p.video?[p.video,p.videoWebm]:[])]);
    for(const path of paths){
      const response=await page.request.head(new URL(path,base).href);
      assert(response.ok(),'Missing asset: '+path);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS Playground '+viewport.width+'px: categories, 165 cards, viewer, image dimensions, all local image paths.');
  await page.close();
 }
 for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
  const mobile=viewport.width<=760;
  const animated=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,reducedMotion:'no-preference'});
  await animated.goto(new URL('playground.html',base).href,{waitUntil:'domcontentloaded'});
  await animated.addStyleTag({content:'#intro-loader,.page-transition{display:none!important} html.has-route-transition:not(.route-ready) body{visibility:visible!important}'});
  await animated.waitForFunction(()=>document.querySelectorAll('.play-card.is-revealed').length>=2);
  const batch=await animated.locator('.play-card.is-revealed').evaluateAll(cards=>cards.map(card=>({
   delay:Number.parseFloat(card.style.getPropertyValue('--play-reveal-delay')),
   top:card.offsetTop,left:card.offsetLeft
  })));
  assert(new Set(batch.map(card=>card.delay)).size>1,'visible cards must use distinct stagger delays');
  assert(batch.every(card=>card.delay>=0&&card.delay<=256),'stagger delay should be bounded');
  const first=animated.locator('.play-card').first(), firstDelay=await first.evaluate(card=>card.style.getPropertyValue('--play-reveal-delay'));
  const originalLast=projectsForCategory('ALL').filter(p=>!p.video).at(-1);
  const last=animated.locator('.play-card[data-project="'+originalLast.id+'"]');
  assert(!(await last.evaluate(el=>el.classList.contains('is-revealed'))),'offscreen card revealed too early');
  assert.equal(await last.locator('img').getAttribute('src'),null,'offscreen original requested too early');
  // Hold an offscreen image request, simulate a failed connection, then retry.
  let releaseRequest;
  const held = new Promise(resolve => { releaseRequest = resolve; });
  await animated.route('**/'+originalLast.image, async route => {await held;await route.abort('failed');});
  await last.scrollIntoViewIfNeeded();
  await animated.waitForFunction((projectId)=>document.querySelector('[data-project="'+projectId+'"]').dataset.imageState==='loading',originalLast.id);
  assert(await last.evaluate(card=>{
    const skeleton=getComputedStyle(card,'::before');
    return skeleton.content!=='none'&&skeleton.animationName==='play-image-skeleton'&&
      getComputedStyle(card.querySelector('img')).visibility==='hidden'&&
      card.clientWidth>0&&card.clientHeight>0;
  }), 'Slow image must keep a visible intrinsic-size skeleton');
  releaseRequest();
  await animated.waitForFunction((projectId)=>document.querySelector('[data-project="'+projectId+'"]').dataset.imageState==='error',originalLast.id);
  assert(await last.locator('.play-image-status').isVisible(),'Image failure must display retry guidance');
  await last.locator('button').click();
  await animated.waitForFunction((projectId)=>document.querySelector('[data-project="'+projectId+'"]').dataset.imageState==='ready',originalLast.id);
  assert.equal(await last.evaluate(card=>getComputedStyle(card,'::before').content),'none','Loaded image still has a skeleton');

  await animated.waitForFunction((projectId)=>document.querySelector('[data-project="'+projectId+'"]').classList.contains('is-revealed'),originalLast.id);
  await last.locator('img').evaluate(img=>img.decode());
  assert.equal(await last.locator('img').evaluate(img=>img.naturalWidth),originalLast.width);
  await animated.waitForFunction(id=>{const button=document.querySelector('[data-project="'+id+'"] .play-open');return getComputedStyle(button).opacity==='1'&&getComputedStyle(button).transform==='none'},originalLast.id);
  await first.scrollIntoViewIfNeeded();
  assert.equal(await first.evaluate(card=>card.style.getPropertyValue('--play-reveal-delay')),firstDelay,'return scroll should not replay reveal');
  await animated.locator('.play-tabs button[data-category="UI/UX"]').click();
  assert.equal(await animated.locator('.play-reference-loop').count(),15);
  assert.equal(await animated.locator('.play-reference-loop[src]').count(),0,'videos must not load before hover');
  assert(await animated.locator('.play-reference-loop').evaluateAll(vs=>vs.every(v=>v.loop&&v.muted&&v.playsInline)));
  const firstVideo=animated.locator('.play-reference-card').first();
  if(mobile){
    await firstVideo.locator('button').tap();
    await animated.waitForFunction(()=>{const v=document.querySelector('.play-reference-viewer-video');return v.currentTime>0&&!v.paused});
    assert.equal(await animated.locator('.play-reference-loop[src]').count(),0);
    await animated.locator('.work-viewer-close').click();
  } else {
    await firstVideo.locator('button').hover();
    await animated.waitForFunction(()=>{const v=document.querySelector('.play-reference-loop');return v.currentTime>0&&!v.paused});
    assert.equal(await animated.locator('.play-reference-loop[src]').count(),1,'only hovered video should load');
    await animated.mouse.move(0,0);
    await animated.waitForFunction(()=>document.querySelectorAll('.play-reference-loop[src]').length===0);
  }
  await animated.locator('.play-tabs button[data-category="Font"]').click();
  assert.equal(await animated.locator('.play-reference-loop').count(),0);
  await animated.close();
  console.log('PASS '+viewport.width+'px scroll-triggered stagger, bounded delay, original images, and no replay.');
 }
} finally {await browser.close();}
