import { gsap } from 'gsap';
import { categories, projects } from './projects.js';

const grid = document.querySelector('.play-grid');
const tabs = document.querySelector('.play-tabs');
const count = document.querySelector('[data-count]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isChinese = () => document.documentElement.lang.toLowerCase().startsWith('zh');
const url = path => new URL(path, document.baseURI).href;
let selected = 'ALL', activeProject = null, slide = 0, lastTrigger = null;
let wheelTotal = 0, wheelTime = 0, touchStart = null;
const tabButtons = [];
function titleOf(p) { return isChinese() ? p.title : p.english; }
const motionObserver = !reduced && 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const entry of entries) {if (!entry.isIntersecting) continue; const im=entry.target;motionObserver.unobserve(im);const animated=new Image();animated.src=im.dataset.motion;animated.decode().then(()=>{if(im.isConnected)im.src=animated.src;}).catch(()=>{});}
}, {root:grid,rootMargin:'100px'}) : null;

const viewer = document.createElement('dialog');
viewer.className = 'play-viewer';
viewer.innerHTML = '<div class="play-viewer-inner"><header><span class="play-viewer-label"></span><button type="button" class="play-viewer-close"><span class="play-viewer-close-label"></span><span class="play-viewer-close-icon" aria-hidden="true">×</span></button></header><figure><img class="play-viewer-image" alt=""><figcaption><h1></h1><span class="play-viewer-count" aria-live="polite"></span></figcaption></figure><nav aria-label="Project pages"><button type="button" class="play-viewer-prev">↑</button><button type="button" class="play-viewer-next">↓</button></nav></div>';
document.body.append(viewer);
const image = viewer.querySelector('img'), prev = viewer.querySelector('.play-viewer-prev'), next = viewer.querySelector('.play-viewer-next');
const pageTitle = viewer.querySelector('h1');

function renderSlide(direction = 0) {
  if (!activeProject) return;
  const p = activeProject, name = titleOf(p), zh = isChinese();
  image.onerror = () => {if(image.src!==url(p.slides[slide]))image.src=url(p.slides[slide]);};
  image.src = url(slide===0&&!reduced&&p.motion?p.motion:p.slides[slide]);
  image.alt = name + ' ' + (slide + 1);
  pageTitle.textContent = name;
  viewer.querySelector('.play-viewer-count').textContent = String(slide + 1).padStart(2, '0') + ' / ' + String(p.slides.length).padStart(2, '0');
  viewer.querySelector('.play-viewer-label').textContent = 'PLAYGROUND / ' + p.category;
  viewer.querySelector('.play-viewer-close-label').textContent = zh ? '关闭' : 'CLOSE';
  viewer.setAttribute('aria-label', name);
  prev.disabled = slide === 0; next.disabled = slide === p.slides.length - 1;
  prev.setAttribute('aria-label', zh ? '上一页' : 'Previous page');
  next.setAttribute('aria-label', zh ? '下一页' : 'Next page');
  if (direction && !reduced) {
    gsap.fromTo(image, {y:direction * 22, opacity:.4}, {y:0, opacity:1,duration:.28,ease:'power2.out',overwrite:true});
  }
  for (const offset of [-1, 1]) {
    if (p.slides[slide + offset]) { const pre = new Image(); pre.src = url(p.slides[slide + offset]); }
  }
}
function openProject(p, trigger) {
  activeProject = p; slide = 0; wheelTotal = 0; wheelTime = 0;
  lastTrigger = trigger; renderSlide(); viewer.showModal();
}
function step(delta) {
  if (!activeProject || !viewer.open) return;
  const n = Math.max(0, Math.min(activeProject.slides.length - 1, slide + delta));
  if (n !== slide) { slide = n; renderSlide(delta); }
}
viewer.querySelector('.play-viewer-close').addEventListener('click', () => viewer.close());
prev.addEventListener('click', () => step(-1));
next.addEventListener('click', () => step(1));
viewer.addEventListener('close', () => { activeProject = null; if (lastTrigger?.isConnected) lastTrigger.focus(); });
viewer.addEventListener('click', e => { if (e.target === viewer || e.target.classList.contains('play-viewer-inner') || e.target.tagName === 'FIGURE') viewer.close(); });
viewer.addEventListener('keydown', e => {
  if (['ArrowUp','ArrowLeft','PageUp'].includes(e.key)) {e.preventDefault(); step(-1);}
  if (['ArrowDown','ArrowRight','PageDown'].includes(e.key)) {e.preventDefault(); step(1);}
});
viewer.addEventListener('wheel', e => {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault();
  const now = performance.now();
  if (now - wheelTime > 240) wheelTotal = 0;
  wheelTime = now;
  wheelTotal += e.deltaY * (e.deltaMode === 1 ? 18 : 1);
  if (Math.abs(wheelTotal) >= 60 && now - (viewer._lastStep || 0) > 420) {
    step(Math.sign(wheelTotal)); wheelTotal = 0; viewer._lastStep = now;
  }
}, {passive:false});
viewer.addEventListener('touchstart', e => {touchStart=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;}, {passive:true});
viewer.addEventListener('touchend', e => {
  if (!touchStart) return;
  const t=e.changedTouches[0]; const dy=touchStart.y-t.clientY, dx=touchStart.x-t.clientX;
  if (Math.abs(dy)>45 && Math.abs(dy)>Math.abs(dx)) step(Math.sign(dy));
  touchStart=null;
}, {passive:true});

function updateLanguage() {
  grid.querySelectorAll('.play-card').forEach(card => {
    const p = projects.find(p => p.id === card.dataset.project);
    if (p) {card.querySelector('button').setAttribute('aria-label', titleOf(p));card.querySelector('img').alt=titleOf(p);}
  });
  const empty = grid.querySelector('.play-empty');
  if (empty) empty.textContent = isChinese() ? '暂未添加作品' : 'No projects yet';
  if (viewer.open) renderSlide();
}
function renderCategory(category, animate = true) {
  selected = category;
  const filtered = projects.filter(p => category === 'ALL' || p.category === category);
  tabButtons.forEach(btn => { const on=btn.dataset.category===category;btn.setAttribute('aria-selected', String(on));btn.tabIndex=on?0:-1; });
  grid.setAttribute('aria-labelledby','play-tab-'+categories.indexOf(category));
  motionObserver?.disconnect();
  grid.replaceChildren();
  grid.scrollTop=0;
  count.textContent=filtered.length;
  const eager = matchMedia('(max-width:760px)').matches ? 4 : filtered.length;
  filtered.forEach((p,i) => {
    const card=document.createElement('article');card.className='play-card';card.dataset.project=p.id;
    const button=document.createElement('button');button.type='button';button.className='play-open';button.setAttribute('aria-label',titleOf(p));
    const wrap=document.createElement('span');wrap.className='play-image-wrap';
    const img=document.createElement('img');img.src=url(p.image);img.alt=titleOf(p);img.decoding=i<eager?'sync':'async';img.loading=i<eager?'eager':'lazy';
    img.width=1416;img.height=1200;wrap.append(img);button.append(wrap);card.append(button);grid.append(card);
    if (p.motion && !reduced) {img.dataset.motion=url(p.motion);if(motionObserver)motionObserver.observe(img);else img.src=img.dataset.motion;}
    button.addEventListener('click',()=>openProject(p,button));
  });
  if (!filtered.length) {const empty=document.createElement('p');empty.className='play-empty';empty.textContent=isChinese()?'暂未添加作品':'No projects yet';grid.append(empty);}
  else if (animate && !reduced) gsap.from(grid.querySelectorAll('.play-card'), {y:12,opacity:0,duration:.42,stagger:.035,ease:'power2.out',clearProps:'opacity,transform'});
}
categories.forEach(c => {
  const button=document.createElement('button');button.type='button';button.role='tab';button.dataset.category=c;button.textContent=c;button.id='play-tab-'+categories.indexOf(c);button.setAttribute('aria-controls','play-projects');button.addEventListener('click',()=>renderCategory(c));tabs.append(button);tabButtons.push(button);
});
tabs.addEventListener('keydown', e => {
  let i=categories.indexOf(selected);
  if(e.key==='ArrowRight')i=(i+1)%categories.length;else if(e.key==='ArrowLeft')i=(i+categories.length-1)%categories.length;else if(e.key==='Home')i=0;else if(e.key==='End')i=categories.length-1;else return;
  e.preventDefault(); renderCategory(categories[i]);tabButtons[i].focus();
});
renderCategory('ALL');
new MutationObserver(updateLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
window.addEventListener('portfolio:routechange',()=>{if(viewer.open) viewer.close();});
const tagline=document.querySelector('.play-tagline');
if(!reduced && tagline){
  gsap.from(tagline,{y:16,opacity:0,duration:.6,ease:'power3.out',clearProps:'opacity,transform'});
  tagline.addEventListener('pointerenter',()=>gsap.to(tagline,{backgroundPosition:'100% 50%',duration:.7,ease:'power2.out'}));
  tagline.addEventListener('pointerleave',()=>gsap.to(tagline,{backgroundPosition:'0% 50%',duration:.7,ease:'power2.out'}));
}
