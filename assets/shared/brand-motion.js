import { gsap } from 'gsap';

if (!window.__portfolioBrandMotionInstalled) {
window.__portfolioBrandMotionInstalled = true;
let flip = null, rotate = null, pictureStream = null, projectDetail = null;
let streamHandler = null, detailHandler = null;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function bindRouteTargets() {
  const nextFlip = document.querySelector('.chrome .brand-flip');
  if (nextFlip !== flip) {
    flip = nextFlip;
    rotate = flip && !reducedMotion.matches ? gsap.quickTo(flip, 'rotationY', {
      duration: 0.28, ease: 'power2.out', overwrite: 'auto'
    }) : null;
  }
  const nextStream = document.querySelector('.play-grid');
  if (pictureStream && streamHandler) pictureStream.removeEventListener('scroll', streamHandler);
  pictureStream = nextStream;
  streamHandler = pictureStream ? () => {
    if (!rotate || !pictureStream || pictureStream.scrollHeight <= pictureStream.clientHeight + 1) return;
    rotate(-pictureStream.scrollTop * 90 / Math.max(1, Math.min(420, pictureStream.scrollHeight - pictureStream.clientHeight)));
  } : null;
  if (pictureStream && streamHandler) {
    pictureStream.addEventListener('scroll', streamHandler, { passive: true });
    streamHandler();
  }
  const nextDetail = document.getElementById('work-detail');
  if (projectDetail && detailHandler) projectDetail.removeEventListener('scroll', detailHandler);
  projectDetail = nextDetail;
  detailHandler = projectDetail ? () => {
    if (!rotate || !projectDetail || projectDetail.hidden) return;
    const available = projectDetail.scrollHeight - projectDetail.clientHeight;
    rotate(-projectDetail.scrollTop * 90 / Math.max(1, Math.min(420, available)));
  } : null;
  if (projectDetail && detailHandler) projectDetail.addEventListener('scroll', detailHandler, { passive: true });
  update();
}

function update() {
  if (!rotate) return;
  const available = document.scrollingElement.scrollHeight - window.innerHeight;
  const distance = Math.max(1, Math.min(420, available));
  rotate(-window.scrollY * 90 / distance);
}
window.addEventListener('scroll', update, { passive: true });
window.addEventListener('work:position', event => {
  if (window.innerWidth > 850 && (!projectDetail || projectDetail.hidden) && rotate) rotate(-event.detail.position * 90);
});
window.addEventListener('portfolio:routechange', bindRouteTargets);
reducedMotion.addEventListener?.('change', bindRouteTargets);
bindRouteTargets();

/*
 * Single horizontal sound wave, following the 2026-10-23 reference recording.
 * GSAP animates only the sine phase; the SVG path remains one continuous stroke.
 * The existing #audioToggle listener/Web Audio engine in site-header.js owns
 * playback and aria-pressed. A MutationObserver reflects that state here so the
 * animation never conflicts with its capture-phase event listener.
 */
const audioToggle = document.querySelector('.chrome #audioToggle');
const audioWave = audioToggle?.querySelector('.audio-wave');

if (audioToggle && audioWave) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 14 10.5');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '10.5');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  // Remove the previous five vertical bars rather than moving them with GSAP.
  audioWave.replaceChildren(svg);

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = { phase: 0 };
  // Half the previous 28px width; 75% of the previous 14px vertical extent.
  const centerY = 5.25, amplitude = 2.85;
  const samples = Array.from({length:29}, (_,i) => ({ x:i/2, angle:i/28*Math.PI*2, envelope:Math.pow(Math.sin(i/28*Math.PI),.35) }));
  function drawWave() {
    const coordinates = [];
    for (const {x, angle, envelope} of samples) {
      const y = centerY - amplitude * envelope * Math.sin(angle + state.phase);
      coordinates.push((x ? 'L' : 'M') + x + ' ' + y.toFixed(2));
    }
    path.setAttribute('d', coordinates.join(' '));
  }
  drawWave();

  const waveTween = gsap.to(state, {
    phase: Math.PI * 2,
    duration: 1.75,
    repeat: -1,
    ease: 'none',
    paused: true,
    onUpdate: drawWave
  });

  const syncWave = () => {
    const active = audioToggle.getAttribute('aria-pressed') === 'true';
    const animate = active && !motionPreference.matches && !document.hidden;
    if (animate) {
      if (waveTween.paused()) waveTween.play();
    } else {
      waveTween.pause();
      // Keep a calm, static waveform when reduced motion is enabled.
      if (!active || motionPreference.matches) {
        state.phase = 0;
        drawWave();
      }
    }
  };

  const observer = new MutationObserver(syncWave);
  observer.observe(audioToggle, { attributes: true, attributeFilter: ['aria-pressed'] });
  motionPreference.addEventListener?.('change', syncWave);
  document.addEventListener('visibilitychange', syncWave);
  window.addEventListener('pagehide', () => {
    waveTween.kill();
    observer.disconnect();
  }, { once: true });
  syncWave();
}

}
