import { gsap } from 'gsap';

/**
 * playground.js — 灵感实验室：卡片墙渲染 + GSAP 入场动画 + 计数器
 * 由 Vite 作为模块加载，GSAP 从 npm 包导入。
 *
 * 动画有两个分支：正常模式走 GSAP 时间轴，用户开启减弱动效时走降级分支。
 *    **改动画效果时两个分支都要改**，否则降级路径会与主路径表现不一致。
 *
 * 依赖的 DOM 契约：.play-grid、[data-count]、.play-tagline、.play-topline
 * （后三者缺失时各自功能静默跳过，不报错。）
 */
// ── 数据源：24 个 {title, image}。图片全部热链 framerusercontent.com，仓库内无本地副本。
import { projects } from './projects.js';
// 渲染纯图片卡片墙，项目名仅保留为图片替代文本；前 8 张 eager 加载，其余 lazy。
const grid=document.querySelector('.play-grid');
const eagerCount = matchMedia('(max-width:760px)').matches ? 2 : 8;
projects.forEach((item,index)=>{
  const card=document.createElement('article');
  card.className='play-card';
  card.innerHTML=`<button class="play-open" type="button" aria-label="${item.title}"><span class="play-image-wrap"><img src="${item.image}" alt="${item.title}" decoding="async" loading="${index<eagerCount?'eager':'lazy'}"></span></button>`;
  card.querySelector("button").addEventListener("click",()=>openProject(index));
  grid.append(card);
});

// A full-size, keyboard-accessible view for each image in the wall.
const viewer=document.createElement('dialog');
viewer.className='play-viewer';
viewer.innerHTML=`<div class="play-viewer-inner"><header><span class="play-viewer-label"></span><button type="button" class="play-viewer-close"><span class="play-viewer-close-label"></span><span class="play-viewer-close-icon" aria-hidden="true">×</span></button></header><figure><img class="play-viewer-image" alt=""><figcaption><h1></h1><span class="play-viewer-count"></span></figcaption></figure><nav><button type="button" class="play-viewer-prev"></button><button type="button" class="play-viewer-next"><span class="play-viewer-next-label"></span><span class="play-viewer-next-arrow" aria-hidden="true">→</span></button></nav></div>`;
document.body.append(viewer);
let activeProject=0, lastTrigger=null;
const isChinese=()=>document.documentElement.lang.toLowerCase().startsWith('zh');
function renderProject(){
  const item=projects[activeProject], zh=isChinese();
  const img=viewer.querySelector('img'); img.src=item.image; img.alt=item.title;
  viewer.querySelector('h1').textContent=item.title;
  viewer.querySelector('.play-viewer-count').textContent=`${String(activeProject+1).padStart(2,'0')} / ${String(projects.length).padStart(2,'0')}`;
  viewer.querySelector('.play-viewer-label').textContent=zh?'灵感实验室 / 作品展示':'PLAYGROUND / PROJECT';
  viewer.querySelector('.play-viewer-close-label').textContent=zh?'关闭':'CLOSE';
  viewer.querySelector('.play-viewer-prev').textContent=zh?'← 上一张':'← PREVIOUS';
  viewer.querySelector('.play-viewer-next .play-viewer-next-label').textContent=zh?'下一张':'NEXT';
  viewer.setAttribute('aria-label',item.title);
}
function openProject(index){lastTrigger=document.activeElement;activeProject=index;renderProject();viewer.showModal();}
function stepProject(step){activeProject=(activeProject+step+projects.length)%projects.length;renderProject();}
viewer.querySelector('.play-viewer-close').addEventListener('click',()=>viewer.close());
viewer.querySelector('.play-viewer-prev').addEventListener('click',()=>stepProject(-1));
viewer.querySelector('.play-viewer-next').addEventListener('click',()=>stepProject(1));
viewer.addEventListener('click',e=>{if(e.target===viewer || e.target.classList.contains('play-viewer-inner') || e.target.tagName==='FIGURE')viewer.close()});
viewer.addEventListener('close',()=>lastTrigger?.focus());
viewer.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')stepProject(-1);if(e.key==='ArrowRight')stepProject(1)});
new MutationObserver(()=>{if(viewer.open)renderProject()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

// ── 动画前置状态：减弱动效偏好、计数目标值 83、首次访问标记的 localStorage 键。
const prefersReducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const count=document.querySelector('[data-count]');
const target=projects.length;
const key='september15-play-count-seen';
const cards=[...document.querySelectorAll('.play-card')];
const tagline=document.querySelector('.play-tagline');
const topLine=document.querySelector('.play-topline');

  // ── 主分支（GSAP 可用）：topline → tagline → 计数器 → 卡片的串行时间轴。
  // 计数器只在首次访问时播放（localStorage 标记），回访直接显示终值。
  // 前 4 张卡片进时间轴，其余交给 IntersectionObserver（threshold .12）滚动触发。
if(!prefersReducedMotion){
  const intro=gsap.timeline({defaults:{ease:'power3.out'}});
  if(topLine) intro.from(topLine,{y:12,opacity:0,duration:.55});
  if(tagline) intro.from(tagline,{y:18,opacity:0,duration:.65},'-=.24');
  if(count){
    const firstVisit=!localStorage.getItem(key);
    if(firstVisit){
      const counter={value:0};
      intro.to(counter,{value:target,duration:1.35,ease:'power2.out',onUpdate:()=>count.textContent=Math.floor(counter.value)},'-=.3');
      intro.call(()=>localStorage.setItem(key,'1'));
    }else count.textContent=target;
  }
  if(cards.length){
    gsap.set(cards,{opacity:0,y:18,scale:.985});
    const reveal=card=>gsap.to(card,{opacity:1,y:0,scale:1,duration:.72,ease:'back.out(1.45)',overwrite:true});
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){reveal(entry.target);observer.unobserve(entry.target)}
    }),{threshold:.12});
    cards.forEach((card,index)=>{
      if(index<4){intro.to(card,{opacity:1,y:0,scale:1,duration:.72,ease:'back.out(1.45)'},index===0?'-=.35':'-=.54')}
      else observer.observe(card);
    });
  }
  if(tagline){
    tagline.addEventListener('pointerenter',()=>gsap.to(tagline,{backgroundPosition:'100% 50%',duration:.7,ease:'power2.out'}));
    tagline.addEventListener('pointerleave',()=>gsap.to(tagline,{backgroundPosition:'0% 50%',duration:.7,ease:'power2.out'}));
  }
  // ── 降级分支（无 GSAP 或开启减弱动效）：直接用 CSS 类完成呈现，计数器写终值。
  // 这里加的 .is-visible / .type-in 需要 style.css 里有对应的静态样式兜底。
}else{
  if(count) count.textContent=target;
  cards.forEach(card=>card.classList.add('is-visible'));
  if(tagline) tagline.classList.add('type-in');
}
