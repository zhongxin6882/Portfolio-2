/*
  CENTER / V6B — third-page scroll integration, no library required.
  The uploaded Skater v14 remains isolated in an iframe so its hundreds of
  particle sprites, canvas ID names, CSS and scroll effects cannot conflict
  with the main portfolio. Instead of allowing an independent inner scroller,
  map the parent's third-section progress to the child's original scrollY.
  Wheel/touch gestures inside the iframe are forwarded to the main document.
*/
(() => {
  'use strict';
  const viewportProbe = document.createElement('div');
  viewportProbe.style.cssText = 'position:fixed;height:100svh;visibility:hidden;pointer-events:none';
  document.body.append(viewportProbe);
  let stableWidth = innerWidth;
  let stableHeight = viewportProbe.offsetHeight || innerHeight;
  const viewportHeight = () => {
    if (innerWidth !== stableWidth) {
      stableWidth = innerWidth;
      stableHeight = viewportProbe.offsetHeight || innerHeight;
    }
    if (innerWidth <= 760) document.documentElement.style.setProperty('--about-vh', (stableHeight / 100) + 'px');
    if (innerWidth > 760) document.documentElement.style.removeProperty('--about-vh');
    return innerWidth <= 760 ? stableHeight : innerHeight;
  };
  viewportHeight();

  const chapter=document.getElementById('make-it-matter');
  const frame=document.getElementById('skater-frame');
  const gallery=document.getElementById('gallery');
  if (!chapter || !frame || !gallery) return;
  const surface=frame.parentElement;
  surface.addEventListener('click',event=>{
    // A native swipe cancels click. A completed tap can still activate the visible controls.
    if(event.target!==surface || getComputedStyle(frame).pointerEvents!=='none') return;
    const rect=frame.getBoundingClientRect();
    if(!rect.width || !rect.height) return;
    const x=(event.clientX-rect.left)*frame.clientWidth/rect.width;
    const y=(event.clientY-rect.top)*frame.clientHeight/rect.height;
    const control=frame.contentDocument?.elementFromPoint(x,y)?.closest('button');
    if(control && !control.disabled) control.click();
  });
  let ready=false, pending=false;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  function sync(){
    pending=false;
    if(!ready || !frame.contentWindow) return;
    const w=frame.contentWindow;
    const height=viewportHeight();
    const styles=getComputedStyle(document.documentElement);
    const overlap=height*(Number(styles.getPropertyValue('--panel-overscroll-screens'))||.8);
    const hold=height*(Number(styles.getPropertyValue('--skater-intro-hold-screens'))||1.1);
    const top=chapter.getBoundingClientRect().top;
    // Complete the brush before the wall enters and leave it pinned during the cover.
    const coverStart=gallery.getBoundingClientRect().top-top-height;
    const length=Math.max(1,coverStart-overlap-hold-height*.28);
    const progress=clamp((-top-overlap-hold)/length,0,1);
    try {
      const childStage=w.document.getElementById('experience');
      if(!childStage)return;
      const innerLength=Math.max(1,childStage.offsetHeight-w.innerHeight);
      const desired=Math.round(progress*innerLength);
      if(Math.abs(w.scrollY-desired)>.2) w.scrollTo(0,desired);
      // Some browsers do not dispatch scroll for tiny fractional movement.
      // The original child listens for scroll and applies the animation.
      w.dispatchEvent(new w.Event('scroll'));
    }catch(err){ console.warn('Skater chapter sync:',err); }
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(sync);}}
  function passScroll(delta){if(Number.isFinite(delta)&&delta)window.scrollBy({top:delta,behavior:'instant'});}
  function setupFrame(){
    if(ready) return;
    const w=frame.contentWindow;
    const d=w?.document;
    if(!d || !d.getElementById('experience')) return;
    ready=true;
    d.documentElement.style.scrollbarWidth='none';
    d.documentElement.style.overscrollBehavior='none';
    const style=d.createElement('style');style.textContent='::-webkit-scrollbar{display:none!important}';d.head.append(style);
    // Capture wheel before the nested document can scroll itself.
    w.addEventListener('wheel',event=>{
      if(event.cancelable)event.preventDefault();
      event.stopPropagation();
      passScroll(event.deltaY);
    },{passive:false,capture:true});
    let prevY=null;
    w.addEventListener('touchstart',event=>{prevY=event.touches[0]?.clientY??null},{passive:true,capture:true});
    w.addEventListener('touchmove',event=>{
      const y=event.touches[0]?.clientY;
      if(y==null || prevY==null)return;
      const delta=prevY-y;prevY=y;
      if(Math.abs(delta)<.1)return;
      if(event.cancelable)event.preventDefault();
      passScroll(delta);
    },{passive:false,capture:true});
    w.addEventListener('touchend',()=>{prevY=null},{passive:true});
    w.addEventListener('keydown',event=>{
      const delta={ArrowDown:80,ArrowUp:-80,PageDown:viewportHeight()*.8,PageUp:-viewportHeight()*.8,' ':viewportHeight()*.8}[event.key];
      if(delta===undefined)return;
      event.preventDefault();passScroll(event.shiftKey?-delta:delta);
    },{capture:true});
    schedule();
    // Sprite image dimensions are decoded asynchronously. Reapply mapping
    // when they become available; the child retains all original logic.
    w.addEventListener('load',schedule,{once:true});
  }
  frame.addEventListener('load',setupFrame);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  if('ResizeObserver' in window)new ResizeObserver(schedule).observe(chapter);
  if(frame.contentDocument?.readyState==='complete')setupFrame();
})();
