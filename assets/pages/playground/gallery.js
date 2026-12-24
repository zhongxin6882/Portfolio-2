import { gsap } from 'gsap';
import { categories, projects, projectsForCategory } from './projects.js';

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
viewer.className = 'work-image-viewer';
viewer.setAttribute('aria-label', '作品图片查看器');
viewer.innerHTML = `<div class="work-viewer-top"><button type="button" class="work-viewer-close" data-close aria-label="关闭">×</button></div><div class="work-viewer-stage"><img alt=""></div><button type="button" class="work-viewer-prev" aria-label="上一张">PREVIOUS</button><button type="button" class="work-viewer-next" aria-label="下一张">NEXT</button><div class="work-viewer-bottom"><span class="work-viewer-title"></span><div class="work-viewer-tools"><span class="work-viewer-count" aria-live="polite"></span></div></div>`;
document.body.append(viewer);
const image = viewer.querySelector('img'), prev = viewer.querySelector('.work-viewer-prev'), next = viewer.querySelector('.work-viewer-next');
const stage = viewer.querySelector('.work-viewer-stage');
const pageTitle = viewer.querySelector('.work-viewer-title');
// UI/UX reference media is sourced separately from the original image archive.
const viewerVideo = document.createElement('video');
viewerVideo.className = 'play-reference-viewer-video';
viewerVideo.hidden = true; viewerVideo.muted = true; viewerVideo.defaultMuted = true;
viewerVideo.playsInline = true; viewerVideo.loop = true; viewerVideo.controls = true;
viewerVideo.preload = 'none';
stage.append(viewerVideo);
const sourceLink = document.createElement('a');
sourceLink.className = 'play-reference-source';
sourceLink.hidden = true; sourceLink.target = '_blank'; sourceLink.rel = 'noopener noreferrer';
viewer.querySelector('.work-viewer-top').prepend(sourceLink);
const visibleVideos = new Set();
let hoveredVideo = null;
const cardVideos = new Set();
function stopVideo(video) {
  video.pause();
  if (video.hasAttribute('src')) {video.removeAttribute('src'); video.load();}
}
function referenceVideoSource(p,video) {
  return url(p.videoWebm && video.canPlayType('video/webm; codecs="vp9"') ? p.videoWebm : p.video);
}
function playVideo(video) {
  if (!video.hasAttribute('src')) video.src = video.dataset.source;
  video.play().catch(()=>{});
}
function syncCardVideos() {
  const active = !reduced && !document.hidden && grid.isConnected && !viewer.open &&
    document.body.classList.contains('playground-body');
  const target = active && hoveredVideo?.isConnected && (!videoObserver || visibleVideos.has(hoveredVideo)) ? hoveredVideo : null;
  cardVideos.forEach(v=>v===target ? playVideo(v) : stopVideo(v));
}
const videoObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  for (const entry of entries) {
    const v=entry.target;
    if (entry.isIntersecting && v.isConnected) visibleVideos.add(v); else visibleVideos.delete(v);
  }
  syncCardVideos();
},{threshold:.45}) : null;
function resetCardVideos() {
  videoObserver?.disconnect(); hoveredVideo = null;
  cardVideos.forEach(stopVideo); visibleVideos.clear(); cardVideos.clear();
}
function suspendReferenceVideos() {
  hoveredVideo = null;
  cardVideos.forEach(stopVideo); stopVideo(viewerVideo);
}
document.addEventListener('visibilitychange',()=>{
  syncCardVideos();
  if(document.hidden) stopVideo(viewerVideo);
  else if(viewer.open && activeProject?.video) playVideo(viewerVideo);
});
window.addEventListener('portfolio:pagehide',suspendReferenceVideos);
window.addEventListener('pagehide',suspendReferenceVideos);
window.addEventListener('portfolio:pageenter',syncCardVideos);
window.addEventListener('pageshow',syncCardVideos);

let scale = 1, lastStepTime = 0;
let standaloneGroup = [], standaloneIndex = 0;
function browseLength() {return standaloneGroup.length || activeProject.slides.length;}
function browseIndex() {return standaloneGroup.length ? standaloneIndex : slide;}


function setScale(value) {
  if (scale === 1 && value > 1) {
    const fitWidth = image.getBoundingClientRect().width;
    if (!image.naturalWidth || !fitWidth) return;
    image.dataset.fitWidth = fitWidth;
  }
  scale = Math.max(1, Math.min(4, value));
  image.style.maxWidth = scale === 1 ? '100%' : 'none';
  image.style.maxHeight = scale === 1 ? '100%' : 'none';
  image.style.width = scale === 1 ? '' : `${image.dataset.fitWidth * scale}px`;
  stage.classList.toggle('is-zoomed', scale > 1);
  image.style.cursor = scale > 1 ? 'zoom-out' : 'zoom-in';
  image.setAttribute('aria-pressed', String(scale > 1));
}
image.tabIndex = 0;
image.setAttribute('role', 'button');
function renderSlide() {
  if (!activeProject) return;
  const p = activeProject, name = titleOf(p), zh = isChinese();
  setScale(1); stage.scrollTo(0,0);
  image.onerror = () => {if(image.src!==url(p.slides[slide]))image.src=url(p.slides[slide]);};
  image.src = url(slide===0&&!reduced&&p.motion?p.motion:p.slides[slide]);
  image.alt = name + ' ' + (slide + 1);
  image.setAttribute('aria-label', zh ? '放大或缩小图片：' + image.alt : 'Zoom image: ' + image.alt);
  if (p.video) {
    image.style.display = 'none';
    viewerVideo.hidden = false; viewerVideo.poster = url(p.image);
    const videoSource = referenceVideoSource(p,viewerVideo);
    if(viewerVideo.dataset.source !== videoSource) stopVideo(viewerVideo);
    viewerVideo.dataset.source = videoSource;
    playVideo(viewerVideo);
    sourceLink.hidden = false; sourceLink.href = p.source;
    sourceLink.textContent = zh ? '设计参考 · Milkinside ↗' : 'Design reference · Milkinside ↗';
  } else {
    stopVideo(viewerVideo); viewerVideo.hidden = true;
    sourceLink.hidden = true; image.style.display = '';
  }
  pageTitle.textContent = name;
  viewer.querySelector('.work-viewer-count').textContent = String(browseIndex() + 1).padStart(2, '0') + ' / ' + String(browseLength()).padStart(2, '0');
  viewer.querySelector('[data-close]').setAttribute('aria-label', zh ? '关闭' : 'Close');
  viewer.setAttribute('aria-label', name);
  prev.disabled = next.disabled = browseLength() < 2;
  prev.setAttribute('aria-label', zh ? '上一张' : 'Previous image');
  next.setAttribute('aria-label', zh ? '下一张' : 'Next image');
  for (const offset of [-1, 1]) {
    if (browseLength() > 1) {
      const index = (browseIndex() + offset + browseLength()) % browseLength();
      const pre = new Image();
      pre.src = url(standaloneGroup.length ? standaloneGroup[index].slides[0] : p.slides[index]);
    }
  }
}
function openProject(p, trigger) {
  activeProject = p; slide = 0; wheelTotal = 0; wheelTime = 0;
  // A series retains its own Work-style image sequence. Single-image
  // experiments form a sequence of standalone cards within the active filter.
  standaloneGroup = p.slides.length === 1 ? projectsForCategory(selected).filter(item => item.slides.length === 1) : [];
  standaloneIndex = standaloneGroup.indexOf(p);
  lastStepTime = -Infinity; lastTrigger = trigger; hoveredVideo = null; renderSlide(); viewer.showModal(); syncCardVideos();
}
function step(delta) {
  if (!activeProject || !viewer.open || browseLength() < 2) return;
  const index = (browseIndex() + delta + browseLength()) % browseLength();
  if (standaloneGroup.length) {standaloneIndex = index; activeProject = standaloneGroup[index];}
  else slide = index;
  renderSlide();
}
viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
prev.addEventListener('click', () => step(-1));
next.addEventListener('click', () => step(1));
image.addEventListener('click', () => setScale(scale === 1 ? 2 : 1));
viewer.addEventListener('close', () => {
  setScale(1); activeProject = null; standaloneGroup = [];
  stopVideo(viewerVideo); viewerVideo.hidden=true; syncCardVideos();
  if (lastTrigger?.isConnected) lastTrigger.focus({preventScroll:true});
});
viewer.addEventListener('click', e => {if (e.target === viewer) viewer.close();});
viewer.addEventListener('keydown', e => {
  if (e.key === 'Escape') {e.preventDefault(); e.stopPropagation(); viewer.close();}
  else if (e.target === image && ['Enter',' '].includes(e.key)) {e.preventDefault(); setScale(scale === 1 ? 2 : 1);}
  else if (['ArrowLeft','ArrowRight'].includes(e.key)) {e.preventDefault(); e.stopPropagation(); step(e.key==='ArrowLeft'?-1:1);}
  else if (scale === 1 && ['ArrowUp','ArrowDown','PageUp','PageDown'].includes(e.key)) {e.preventDefault(); step(['ArrowUp','PageUp'].includes(e.key)?-1:1);}
});
// Keep existing Playground vertical browsing, but give native scrolling
// priority when the shared image viewer is zoomed.
viewer.addEventListener('wheel', e => {
  if (e.target === viewerVideo || scale > 1 || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault();
  const now = performance.now();
  if (now - wheelTime > 240) wheelTotal = 0;
  wheelTime = now;
  wheelTotal += e.deltaY * (e.deltaMode === 1 ? 18 : 1);
  if (Math.abs(wheelTotal) >= 60 && now - lastStepTime > 420) {
    step(Math.sign(wheelTotal)); wheelTotal = 0; lastStepTime = now;
  }
}, {passive:false});
viewer.addEventListener('touchstart', e => {touchStart=scale===1&&e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;}, {passive:true});
viewer.addEventListener('touchend', e => {
  if (!touchStart || scale > 1 || e.target === viewerVideo) return;
  const t=e.changedTouches[0]; const dy=touchStart.y-t.clientY, dx=touchStart.x-t.clientX;
  if (Math.abs(dy)>45 && Math.abs(dy)>Math.abs(dx)) step(Math.sign(dy));
  touchStart=null;
}, {passive:true});
viewer.addEventListener('touchcancel', () => {touchStart=null;}, {passive:true});

function updateLanguage() {
  grid.querySelectorAll('.play-card').forEach(card => {
    const p = projects.find(p => p.id === card.dataset.project);
    if (p) {card.querySelector('img').alt=titleOf(p);setImageState(card,card.dataset.imageState);const credit=card.querySelector('.play-reference-credit');if(credit)credit.textContent=isChinese()?'Milkinside · 设计参考':'Milkinside · Reference';}
  });
  const empty = grid.querySelector('.play-empty');
  if (empty) empty.textContent = isChinese() ? '暂未添加作品' : 'No projects yet';
  if (viewer.open) renderSlide();
}
// Intrinsic-ratio masonry: each next work goes in the shortest column.
// Reserve correct dimensions before loading; the gallery never crops or stretches pixels.
let masonry = null, masonryWidth = -1, masonryColumns = -1;
const layoutMasonry = () => {
  if (!masonry || !masonry.isConnected) return;
  const width = masonry.clientWidth;
  const style = getComputedStyle(masonry);
  const columns = Number(style.getPropertyValue('--masonry-columns')) || 4;
  const gap = Number.parseFloat(style.getPropertyValue('--masonry-gap')) || 12;
  if (!width || (width === masonryWidth && columns === masonryColumns)) return;
  masonryWidth = width; masonryColumns = columns;
  const columnWidth = (width - gap * (columns - 1)) / columns;
  const heights = Array(columns).fill(0);
  for (const card of masonry.children) {
    const col = heights.indexOf(Math.min(...heights));
    const ratio = Number(card.dataset.ratio);
    const height = columnWidth / ratio;
    card.style.width = columnWidth + 'px';
    card.style.left = col * (columnWidth + gap) + 'px';
    card.style.top = heights[col] + 'px';
    card.style.height = height + 'px';
    heights[col] += height + gap;
  }
  masonry.style.height = Math.max(0, ...heights.map(h => h ? h - gap : 0)) + 'px';
};
const masonryResize = 'ResizeObserver' in window ? new ResizeObserver(layoutMasonry) : null;
window.addEventListener('resize', layoutMasonry, {passive:true});
// Observe the stationary masonry cards (only their inner buttons move).
// IntersectionObserver respects the desktop scroller's clipping as well as
// the mobile document viewport. Stagger by visual position, not array index.
let nextRevealAt = 0;
function revealCard(card, delay = 0) {
  if (card.classList.contains('is-revealed')) return;
  card.style.setProperty('--play-reveal-delay', delay + 'ms');
  card.classList.add('is-revealed');
  revealObserver?.unobserve(card);
}
const revealObserver = !reduced && 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  const entering = entries.filter(entry => entry.isIntersecting &&
    entry.target.isConnected && !entry.target.classList.contains('is-revealed'));
  entering.sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top ||
    a.boundingClientRect.left - b.boundingClientRect.left);
  const now = performance.now();
  const step = matchMedia('(max-width:760px)').matches ? 48 : 64;
  for (const entry of entering) {
    // Cap the pending wave so a fast scroll never queues a long blank screen.
    const delay = Math.min(256, Math.max(0, Math.round(nextRevealAt - now)));
    loadCardImage(entry.target);
    revealCard(entry.target, delay);
    nextRevealAt = now + delay + step;
  }
}, {threshold:.025}) : null;
let imageObserver = null;
function setImageState(card, state) {
  card.dataset.imageState = state;
  const button = card.querySelector('button'), img = card.querySelector('img');
  const busy = state === 'pending' || state === 'loading';
  button.setAttribute('aria-busy', String(busy));
  const retry = isChinese() ? '图片加载失败，点击重试' : 'Image failed to load — click to retry';
  const label=img.alt+(card.classList.contains('play-reference-card')?(isChinese()?' · Milkinside 设计参考':' · Milkinside design reference'):'');
  button.setAttribute('aria-label', state === 'error' ? label + ' · ' + retry : label);
  card.querySelector('.play-image-status').textContent = state === 'error' ? retry : '';
}
function loadCardImage(card, retry = false) {
  if (card.dataset.imageState !== 'pending' && !(retry && card.dataset.imageState === 'error')) return;
  const img = card.querySelector('img');
  setImageState(card, 'loading');
  imageObserver?.unobserve(card);
  img.loading = 'eager'; // IntersectionObserver alone schedules requests.
  const source = new URL(img.dataset.source);
  if (retry) source.searchParams.set('retry', Date.now());
  img.src = source.href;
  if (img.complete && img.naturalWidth) setImageState(card, 'ready');
}
function renderCategory(category) {
  selected = category;
  const filtered = projectsForCategory(category);
  tabButtons.forEach(btn => { const on=btn.dataset.category===category;btn.setAttribute('aria-selected', String(on));btn.tabIndex=on?0:-1; });
  grid.setAttribute('aria-labelledby','play-tab-'+categories.indexOf(category));
  motionObserver?.disconnect(); revealObserver?.disconnect(); masonryResize?.disconnect(); imageObserver?.disconnect();
  nextRevealAt=0;
  resetCardVideos();
  grid.replaceChildren();
  grid.scrollTop=0;
  count.textContent=filtered.length;
  masonry = document.createElement('div'); masonry.className='play-masonry';
  masonryWidth=-1; masonryColumns=-1;
  grid.append(masonry);
  const mobile = matchMedia('(max-width:760px)').matches;
  const eager = mobile ? 4 : 12;
  imageObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) loadCardImage(entry.target);
  }, {rootMargin:'360px 0px'}) : null;
  filtered.forEach((p,i) => {
    const card=document.createElement('article');card.className='play-card';card.dataset.project=p.id;card.dataset.ratio=p.width/p.height;
    const button=document.createElement('button');button.type='button';button.className='play-open';button.setAttribute('aria-label',titleOf(p));
    const wrap=document.createElement('span');wrap.className='play-image-wrap';
    const img=document.createElement('img');img.alt=titleOf(p);img.decoding='async';img.loading='eager';
    img.width=p.width;img.height=p.height;
    if(i<4) img.fetchPriority='high';
    img.dataset.source=url(p.image);
    const status=document.createElement('span');status.className='play-image-status';status.setAttribute('aria-hidden','true');
    wrap.append(img,status);button.append(wrap);card.append(button);masonry.append(card);
    if (p.video) {
      card.classList.add('play-reference-card');
      const video=document.createElement('video');
      video.className='play-reference-loop'; video.muted=true; video.defaultMuted=true;
      video.loop=true; video.playsInline=true; video.preload='none';
      video.dataset.source=referenceVideoSource(p,video);
      video.setAttribute('aria-hidden','true'); video.tabIndex=-1;
      // The poster remains visible until playback actually starts.
      video.addEventListener('playing',()=>video.classList.add('is-playing'));
      for(const event of ['pause','emptied','error'])video.addEventListener(event,()=>video.classList.remove('is-playing'));
      const credit=document.createElement('span');credit.className='play-reference-credit';
      credit.textContent=isChinese()?'Milkinside · 设计参考':'Milkinside · Reference';
      wrap.append(video,credit);
      cardVideos.add(video);
      if(!reduced)videoObserver?.observe(video);
      button.addEventListener('pointerenter',e=>{
        if(e.pointerType!=='mouse' || !matchMedia('(any-hover: hover)').matches || reduced) return;
        hoveredVideo = video; syncCardVideos();
      });
      const leave=()=>{if(hoveredVideo===video){hoveredVideo=null; syncCardVideos();}};
      button.addEventListener('pointerleave',leave);
      button.addEventListener('pointercancel',leave);
    }
    setImageState(card,'pending');
    img.addEventListener('load',()=>setImageState(card,'ready'));
    img.addEventListener('error',()=>setImageState(card,'error'));
    if(revealObserver){card.classList.add('reveal-on-scroll');revealObserver.observe(card);}
    if(i<eager || !imageObserver) loadCardImage(card);
    else imageObserver.observe(card);
    button.addEventListener('focus',()=>{loadCardImage(card);revealCard(card);});
    if (p.motion && !reduced) {img.dataset.motion=url(p.motion);if(motionObserver)motionObserver.observe(img);}
    button.addEventListener('click',()=>{
      if(card.dataset.imageState==='error'){loadCardImage(card,true);return;}
      loadCardImage(card);openProject(p,button);
    });
  });
  if (!filtered.length) {const empty=document.createElement('p');empty.className='play-empty';empty.textContent=isChinese()?'暂未添加作品':'No projects yet';grid.append(empty);}
  layoutMasonry(); masonryResize?.observe(masonry); masonryResize?.observe(grid);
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
window.addEventListener('portfolio:routechange',()=>{if(viewer.open) viewer.close(); syncCardVideos();});
const tagline=document.querySelector('.play-tagline');
if(!reduced && tagline){
  gsap.from(tagline,{y:16,opacity:0,duration:.6,ease:'power3.out',clearProps:'opacity,transform'});
  tagline.addEventListener('pointerenter',()=>gsap.to(tagline,{backgroundPosition:'100% 50%',duration:.7,ease:'power2.out'}));
  tagline.addEventListener('pointerleave',()=>gsap.to(tagline,{backgroundPosition:'0% 50%',duration:.7,ease:'power2.out'}));
}
