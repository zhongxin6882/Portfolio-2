/**
 * site-header.js — 全站共享页头（.chrome）行为
 * 每个页面都加载。页头 markup 在各 HTML 里是复制粘贴的，本脚本是唯一的行为来源。
 *
 * 三块彼此独立的功能：菜单开关、时钟、音频开关。任一 DOM 元素缺失都只做局部降级，不影响其余两块。
 *
 * ⚠️ 菜单与音频的监听器都注册在**捕获阶段**并调用 stopImmediatePropagation()，
 *    目的是抢在其他旧脚本的同类监听器之前独占处理权。新增同元素监听器时注意这个优先级。
 */
(() => {
  const header = document.querySelector('.chrome');
  if (!header) return;
  // Shared email interaction: hover for a hint, click to copy.
  const inquiry = header.querySelector('.inquiry');
  const email = inquiry?.querySelector('a[href^="mailto:"]');
  if (email) {
    for (const node of Array.from(inquiry.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE && /(?:For inquiries|咨询|联系)/i.test(node.textContent)) node.remove();
    }
    const hint = document.createElement('span');
    hint.className = 'inquiry-copy-hint';
    hint.setAttribute('aria-live', 'polite');
    email.before(hint);
    let state = 'default', timer;
    const renderHint = () => {
      const zh = document.documentElement.lang.toLowerCase().startsWith('zh');
      hint.textContent = zh ? ({ default: '商务咨询', hover: '点击复制', copied: '已复制' })[state] : ({ default: 'For inquiries', hover: 'Click to copy', copied: 'Copied' })[state];
    };
    const setState = value => { state = value; renderHint(); };
    new MutationObserver(renderHint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    renderHint();
    email.addEventListener('mouseenter', () => { if (state !== 'copied') setState('hover'); });
    email.addEventListener('mouseleave', () => { if (state !== 'copied') setState('default'); });
    email.addEventListener('focus', () => { if (state !== 'copied') setState('hover'); });
    email.addEventListener('blur', () => { if (state !== 'copied') setState('default'); });
    email.addEventListener('click', async event => {
      if (!navigator.clipboard?.writeText) return; // Keep the email link usable when clipboard access is unavailable.
      event.preventDefault();
      try {
        await navigator.clipboard.writeText(email.getAttribute('href').slice(7));
        clearTimeout(timer); setState('copied');
        timer = setTimeout(() => setState(email.matches(':hover, :focus') ? 'hover' : 'default'), 2000);
      } catch { window.location.href = email.href; }
    });
  }
  // ── 1) 菜单开关：切换 #menu 的 .closed，同步 aria-expanded；
  // 重新展开时先移除再加回 .typing，以重放打字机动画。
  const menuButton = header.querySelector('#menuToggle');
  const menu = header.querySelector('#menu');
  // On phones the shared nav is a full-screen overlay, initially closed.
  // The same DOM controls Audio, language and contact details on all pages.
  const phone = window.matchMedia('(max-width: 760px)');
  const setPhoneMenu = open => {
    if (!menu || !menuButton) return;
    header.classList.toggle('mobile-menu-open', open);
    document.body.classList.toggle('mobile-menu-open', open);
    menu.classList.toggle('closed', !open);
    menu.inert = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menuButton.setAttribute('aria-controls', 'menu');
    if (open) {
      menu.classList.remove('typing');
      requestAnimationFrame(() => menu.classList.add('typing'));
    }
  };
  const resetForViewport = () => {
    if (!menu || !menuButton) return;
    if (phone.matches) setPhoneMenu(false);
    else {
      header.classList.remove('mobile-menu-open');
      document.body.classList.remove('mobile-menu-open');
      menu.classList.remove('closed');
      menu.inert = false;
      menuButton.setAttribute('aria-expanded', 'true');
      menuButton.setAttribute('aria-label', 'Toggle navigation');
    }
  };
  resetForViewport();
  if (phone.addEventListener) phone.addEventListener('change', resetForViewport);
  else phone.addListener(resetForViewport);
  // Capture clicks before legacy scripts to avoid a double-toggle / menu flash.
  menuButton?.addEventListener('click', event => {
    event.stopImmediatePropagation();
    if (phone.matches) {
      const opening = !header.classList.contains('mobile-menu-open');
      setPhoneMenu(opening);
      if (opening) requestAnimationFrame(() => menu.querySelector('a')?.focus());
      return;
    }
    const opening = menu.classList.contains('closed');
    menu.classList.toggle('closed', !opening);
    menu.inert = !opening;
    menuButton.setAttribute('aria-expanded', String(opening));
    menu.classList.remove('typing');
    if (opening) requestAnimationFrame(() => menu.classList.add('typing'));
  }, true);
  menu?.addEventListener('click', event => {
    if (phone.matches && event.target.closest('a')) setPhoneMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('mobile-menu-open')) {
      setPhoneMenu(false);
      menuButton?.focus();
    }
  });

  // ── 2) 时钟：Asia/Shanghai 时区、en-GB 24 小时制、每秒刷新。
  // ⚠️ 时区写死在此。页头静态文案已改为 “Working China beijing”，与时区一致；
  // 若日后改动时区，记得同步各页 .location 文案与 locale.js 里的对应词条。
  const clock = header.querySelector('#clock');
  if (clock) {
    const format = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
    const tick = () => { clock.textContent = format.format(new Date()); };
    tick();
    setInterval(tick, 1000);
  }

  // Shared music for all four primary pages: Work, About, Playground and Contact.
  // Load the supplied Summer piano recording only after the visitor enables Audio.
  const toggle = header.querySelector('#audioToggle');
  if (toggle) {
    const trackUrl = new URL('assets/audio/summer-piano.mp3', document.currentScript.src);
    const music = new Audio();
    window.__portfolioMusic = music;
    music.preload = 'none';
    music.loop = true;
    music.volume = .3;
    let enabled = false, request = 0;
    const show = value => {
      enabled = value;
      toggle.setAttribute('aria-pressed', String(value));
      const label = toggle.querySelector('.audio-label');
      if (label) label.textContent = value ? 'On' : 'Off —';
    };
    toggle.addEventListener('click', event => {
      event.stopImmediatePropagation();
      const token = ++request;
      if (enabled) { music.pause(); show(false); return; }
      if (!music.src) music.src = trackUrl.href;
      show(true);
      music.play().catch(() => { if (token === request) show(false); });
    }, true);
    music.addEventListener('error', () => { ++request; show(false); });
    window.addEventListener('pagehide', () => { ++request; music.pause(); show(false); });
  }
})();
