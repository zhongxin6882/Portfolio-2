/** CENTER About / V6B — scoped append-only integration for Portfolio-2. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import bodyMarkup from '../../center-v6b/sections.html?raw';
import cssText from '../../center-v6b/extension.css?raw';
import { installChapterLocalization } from '../../center-v6b/localization.js';

async function mountCenterV6B(){
  // The existing showcase embeds About as its first panel; do not nest the new chapters inside it.
  try { if (window.parent !== window && /\/particle-showcase\/?$/.test(window.parent.location.pathname)) return; } catch {}
  const about = document.querySelector('main.about-page#top');
  if (!about || document.getElementById('center-v6b')) return;
  const sheet = document.createElement('style');
  sheet.id='center-v6b-styles';
  sheet.dataset.portfolioRouteStyle='about';
  sheet.dataset.portfolioOriginalMedia='all';
  sheet.textContent=cssText;
  document.head.appendChild(sheet);
  const extension = document.createElement('div');
  extension.id='center-v6b';
  extension.innerHTML=bodyMarkup;
  about.insertAdjacentElement('afterend',extension);
  installChapterLocalization(extension);
  document.body.classList.add('has-about-chapters');
  const chrome = document.querySelector('.chrome');
  const controls = chrome ? [...chrome.children].filter(node => !node.matches('.brand')) : [];
  const updateHeader = () => {
    if (!about.isConnected) return;
    const hidden = about.getBoundingClientRect().bottom <= innerHeight * .98;
    chrome?.classList.toggle('chapters-active', hidden);
    if (hidden && chrome?.classList.contains('mobile-menu-open')) document.getElementById('menuToggle')?.click();
    for (const node of controls) node.inert = hidden;
  };
  addEventListener('scroll', updateHeader, {passive:true});
  addEventListener('resize', updateHeader, {passive:true});
  updateHeader();
  if (new URLSearchParams(location.search).get('motionTools') === '1') extension.classList.add('show-motion-tools');
  window.gsap=gsap;
  window.ScrollTrigger=ScrollTrigger;
  window.Flip=Flip;
  gsap.registerPlugin(ScrollTrigger,Flip);
  ScrollTrigger.config({ignoreMobileResize:true});
  // Execute after append: these modules locate their DOM nodes at evaluation.
  await import('../../center-v6b/effect-config.js');
  await import('../../center-v6b/main.js');
  await import('../../center-v6b/tuner.js');
  await import('../../center-v6b/skater-sync.js');
  window.initGsapEnhancements?.();
  const gallery = extension.querySelector('#gallery');
  const footer = extension.querySelector('.contact-outro');
  const updateBrand = () => { if (!extension.isConnected || !gallery?.isConnected || !footer?.isConnected) return; document.body.classList.toggle('about-dark-section', gallery.getBoundingClientRect().top <= 60 && footer.getBoundingClientRect().bottom > 0); };
  addEventListener('scroll', updateBrand, {passive:true});
  addEventListener('resize', updateBrand, {passive:true});
  updateBrand();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !matchMedia('(max-width:760px)').matches) {
    ScrollTrigger.create({trigger:footer,start:'top bottom',onEnter:self=>{
      const amount=Math.max(20,Math.min(65,Math.abs(self.getVelocity())*.015));
      gsap.fromTo(footer,{y:amount},{y:0,duration:.9,ease:'bounce.out',overwrite:true});
    }});
  }
  window.addEventListener('portfolio:pagehide', () => {
    if (!about.isConnected) return;
    ScrollTrigger.getAll().forEach(trigger => trigger.disable(false, false));
    chrome?.classList.remove('chapters-active');
    for (const node of controls) node.inert = false;
    sheet.media = 'not all';
  });
  window.addEventListener('portfolio:pageenter', () => {
    if (!about.isConnected) return;
    sheet.media = 'all';
    ScrollTrigger.getAll().forEach(trigger => trigger.enable(false, false));
    ScrollTrigger.refresh();
    updateHeader();
    updateBrand();
  });
  window.dispatchEvent(new Event('resize'));
}
mountCenterV6B().catch(error=>{
  console.error('CENTER V6B extension mount failed:',error);
});
