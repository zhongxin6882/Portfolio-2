const controls = document.querySelector('.contact-preview-controls');
if (new URLSearchParams(location.search).get('motion') === '1') controls.hidden = false;
const video = document.querySelector('.contact-motion');
const second = document.querySelector('.contact-motion-second');
const canvas = document.querySelector('.contact-motion-transition');
const slider = document.getElementById('contact-transition-duration');
const effect = document.getElementById('contact-transition-effect');
const label = document.getElementById('contact-transition-value');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let routeActive = true;
const playButton = document.querySelector('.contact-play');
const mobile = matchMedia('(max-width: 760px)');
let mobileFrame;

function setupMobileSurface() {
  if (!mobile.matches || mobileFrame) return;
  const surface = document.createElement('canvas');
  const context = surface.getContext('2d');
  if (!context) return;
  const intro = canvas.parentElement;
  surface.className = 'contact-hero-illustration contact-mobile-surface';
  surface.setAttribute('aria-hidden', 'true');
  canvas.after(surface);
  intro.classList.add('has-mobile-surface');

  let scheduled = 0;
  let lastMedia;
  let lastTime = -1;
  mobileFrame = () => {
    if (scheduled) return;
    scheduled = requestAnimationFrame(draw);
  };
  function draw() {
    scheduled = 0;
    if (!mobile.matches || !routeActive || !video.isConnected || reduced.matches || switching) return;
    const source = switched ? second : video;
    if (source.readyState < 2 || !source.videoWidth) return;

    if (source !== lastMedia || source.currentTime !== lastTime) {
      const width = Math.min(source.videoWidth, 960);
      const height = Math.round(width * source.videoHeight / source.videoWidth);
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
      }
      try {
        context.drawImage(source, 0, 0, width, height);
      } catch {
        return;
      }
      lastMedia = source;
      lastTime = source.currentTime;
      surface.classList.add('has-frame');
      surface.classList.toggle('is-intro', source === video);
    }
    if (!source.paused && !source.ended) mobileFrame();
  }

  for (const source of [video, second]) {
    source.addEventListener('playing', mobileFrame);
    source.addEventListener('seeked', mobileFrame);
  }
  mobileFrame();
}
async function requestPlayback(media) {
  if (!routeActive || !media.isConnected) return false;
  media.muted = true;
  media.defaultMuted = true;
  media.playsInline = true;
  media.setAttribute('muted', '');
  media.setAttribute('playsinline', '');
  const pending = setTimeout(() => { if (media.paused && !reduced.matches) playButton.hidden = false; }, 2500);
  let playing = false;
  try {
    await media.play();
    if (!routeActive || !media.isConnected) { media.pause(); return false; }
    playing = true;
    playButton.hidden = true;
  } catch {
    playButton.hidden = reduced.matches;
  } finally { clearTimeout(pending); }
  return playing;
}
playButton.addEventListener('click', () => {
  if (video.ended && !switched && second.readyState < 2 && !switching) {
    requestPlayback(second).then(playing => {
      if (!playing || !routeActive || switched) return;
      second.pause(); second.currentTime = 0;
      switchToSecond();
    });
  } else resumePlayback();
});
document.addEventListener('touchend', event => {
  if (mobile.matches && playButton.contains(event.target)) return;
  if (!reduced.matches && (switched ? second : video).paused) resumePlayback();
}, {passive:true});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !reduced.matches) resumePlayback();
});
window.addEventListener('pageshow', () => {
  if (!reduced.matches) resumePlayback();
});
const ctx = canvas.getContext('2d');
let animation, switched = false, switching = false, transitionToken = 0;
function resumePlayback() {
  if (!routeActive || reduced.matches || switching) return;
  if (switched) return requestPlayback(second);
  if (video.ended) return switchToSecond();
  return requestPlayback(video);
}
function showVideo(useSecond) {
  canvas.classList.remove('is-visible');
  canvas.style.transition = 'none';
  video.style.visibility = useSecond ? 'hidden' : '';
  second.classList.toggle('is-playing', useSecond);
  second.style.visibility = ''; // Keep the decoder eligible for playback.
  mobileFrame?.();
}
window.addEventListener('portfolio:pagehide', () => {
  if (!video.isConnected) return;
  routeActive = false;
  transitionToken++;
  switching = false;
  cancelAnimationFrame(animation);
  showVideo(switched);
  video.pause();
  second.pause();
});
window.addEventListener('portfolio:pageenter', () => {
  if (!video.isConnected) return;
  routeActive = true;
  showVideo(switched);
  if (!reduced.matches) resumePlayback();
});
slider.addEventListener('input', () => label.textContent = `${Number(slider.value).toFixed(1)} 秒`);
function frame(source = video) {
  const image = document.createElement('canvas');
  image.width = canvas.width; image.height = canvas.height;
  const context = image.getContext('2d');
  context.fillStyle="#fff"; context.fillRect(0, 0, image.width, image.height);
  const area = canvas.getBoundingClientRect();
  const bounds = source.getBoundingClientRect();
  const ratio = source.videoWidth / source.videoHeight;
  const drawWidth = Math.min(bounds.width, bounds.height * ratio);
  const drawHeight = drawWidth / ratio;
  const scaleX = image.width / area.width, scaleY = image.height / area.height;
  const x = (bounds.left + (bounds.width - drawWidth) / 2 - area.left) * scaleX;
  const y = (bounds.bottom - drawHeight - area.top) * scaleY;
  context.drawImage(source, x, y, drawWidth * scaleX, drawHeight * scaleY);
  // Reproduce the video's side-edge mask against the white multiply matte.
  const edgeX = (bounds.left - area.left) * scaleX;
  const edgeW = bounds.width * scaleX;
  const fade = context.createLinearGradient(edgeX, 0, edgeX + edgeW, 0);
  fade.addColorStop(0, '#fff'); fade.addColorStop(.04, '#fff0');
  fade.addColorStop(.96, '#fff0'); fade.addColorStop(1, '#fff');
  context.fillStyle = fade; context.fillRect(edgeX, 0, edgeW, image.height);
  return image;
}
// Two transitions based on the reference: a curling page and horizontal blinds.
function render(oldFrame, newFrame, progress) {
  const p=progress*progress*(3-2*progress), w=canvas.width, h=canvas.height;
  ctx.clearRect(0,0,w,h);
  if(effect.value==='blinds') {
    const rows=7, columns=40, strip=h/rows, cell=w/columns;
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
    for(let column=0;column<columns;column++) {
      const delay=(column/(columns-1))*.56;
      const q=Math.max(0,Math.min(1,(p-delay)/.44));
      const angle=q*Math.PI, scale=Math.abs(Math.cos(angle));
      const x=column*cell, width=Math.min(w-x,cell+.6);
      if(q===0 || q===1){
        ctx.drawImage(q===0?oldFrame:newFrame,x,0,width,h,x,0,width,h);
        continue;
      }
      for(let row=0;row<rows;row++) {
        const y0=row*strip, height=strip*scale;
        if(height<.2) continue;
        const y=y0+(strip-height)/2;
        ctx.drawImage(q<.5?oldFrame:newFrame,x,y0,width,strip,x,y,width,height+.35);
        const shade=Math.sin(angle)*.10;
        if(shade>.001){ctx.fillStyle=`rgba(40,40,40,${shade})`;ctx.fillRect(x,y,width,height);}
      }
    }
  } else {
    ctx.drawImage(newFrame,0,0);
    const edge=w*(1.3-1.6*p), slope=w*.26, fold=Math.min(w*.09,w*p*(1-p)*.5);
    ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(edge+slope,0);ctx.lineTo(edge-slope,h);ctx.lineTo(0,h);ctx.closePath();ctx.clip();ctx.drawImage(oldFrame,0,0);ctx.restore();
    if(fold>1) {ctx.save();ctx.beginPath();ctx.moveTo(edge+slope,0);ctx.lineTo(edge+slope+fold,0);ctx.lineTo(edge-slope+fold,h);ctx.lineTo(edge-slope,h);ctx.closePath();let g=ctx.createLinearGradient(edge-fold,0,edge+fold*2,0);g.addColorStop(0,'#b8b8b8');g.addColorStop(.5,'#f1f1ef');g.addColorStop(1,'#d0d0cd');ctx.fillStyle=g;ctx.fill();ctx.restore();}
  }
}
function waitForPresentedFrame(media) {
  return new Promise(resolve => {
    const timeout = setTimeout(resolve, 700);
    const finish = () => { clearTimeout(timeout); resolve(); };
    if (typeof media.requestVideoFrameCallback === 'function') media.requestVideoFrameCallback(finish);
    else requestAnimationFrame(() => requestAnimationFrame(finish));
  });
}
async function switchToSecond() {
  if(switched || switching || !routeActive || !video.isConnected || reduced.matches || !video.videoWidth) return;
  switching=true;const token=++transitionToken;video.pause();
  const area=canvas.getBoundingClientRect();
  const scale=Math.min(window.devicePixelRatio || 1, 2);
  canvas.width=Math.max(1,Math.round(area.width*scale));canvas.height=Math.max(1,Math.round(area.height*scale));
  const oldFrame=frame(video);
  ctx.drawImage(oldFrame,0,0);canvas.style.transform='none';canvas.style.transition='none';canvas.classList.add('is-visible');
  video.style.visibility='hidden';second.classList.remove('is-playing');
  if (second.readyState < 2) {
    const ready = await new Promise(resolve => {
      const listeners = new AbortController();
      const finish = result => {
        clearTimeout(timeout);
        listeners.abort();
        resolve(result);
      };
      const timeout = setTimeout(() => finish(false), 8000);
      second.addEventListener('loadeddata', () => finish(true), {signal:listeners.signal});
      second.addEventListener('canplay', () => finish(true), {signal:listeners.signal});
      if (second.readyState >= 2) finish(true);
      second.addEventListener('error', () => finish(false), {signal:listeners.signal});
    });
    if (token !== transitionToken || !routeActive) return;
    if (!ready || reduced.matches) {
      switching = false;
      // Preserve the ending frame instead of replaying the intro.
      showVideo(false);
      if (!reduced.matches) playButton.hidden = false;
      return;
    }
  }
  playButton.hidden = true;
  const newFrame=frame(second), duration=Number(slider.value)*1000;
  const start=performance.now();
  function tick(now){
    if (token !== transitionToken || !routeActive) return;
    const progress=Math.min(1,(now-start)/duration);
    render(oldFrame,newFrame,progress);
    if(progress<1) animation=requestAnimationFrame(tick);
    else {
      requestPlayback(second).then(async playing => {
        if (playing) await waitForPresentedFrame(second);
        if (token !== transitionToken || !routeActive) return;
        switched = true;switching = false;
        // Commit the layer change atomically; never fade the frozen canvas over
        // a moving video, which produces double silhouettes with multiply blend.
        showVideo(true);
      });
    }
  }
  animation=requestAnimationFrame(tick);
}
// Preload from page entry, without resetting a partially downloaded video.
video.loop = false;
second.loop = true;
second.preload = 'auto';
second.addEventListener('canplay', () => {
  if (video.ended && !switched && !switching) switchToSecond();
});
video.addEventListener('ended',switchToSecond);
reduced.addEventListener('change', () => {
  transitionToken++;switching=false;cancelAnimationFrame(animation);showVideo(switched);
  if(reduced.matches){video.pause();second.pause();playButton.hidden=true}else resumePlayback();
});
mobile.addEventListener('change', setupMobileSurface);
setupMobileSurface();
showVideo(false);
if (reduced.matches) {
  video.pause();
  second.pause();
} else {
  requestPlayback(video);
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !reduced.matches && !switched && video.paused) resumePlayback();
  }).observe(video);
}
