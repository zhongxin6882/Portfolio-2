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

  // Home music uses the supplied recording; load it only after Audio is enabled.
  if (document.body.classList.contains('work-home')) {
    const toggle = header.querySelector('#audioToggle');
    const trackUrl = new URL('assets/audio/summer-piano.mp3', document.currentScript.src);
    const music = new Audio();
    music.preload = 'none';
    music.loop = true;
    music.volume = .3;
    let enabled = false, request = 0;
    const show = value => {
      enabled = value;
      toggle?.setAttribute('aria-pressed', String(value));
      const label = toggle?.querySelector('.audio-label');
      if (label) label.textContent = value ? 'On' : 'Off —';
    };
    toggle?.addEventListener('click', event => {
      event.stopImmediatePropagation();
      const token = ++request;
      if (enabled) { music.pause(); show(false); return; }
      if (!music.src) music.src = trackUrl.href;
      show(true);
      music.play().catch(() => { if (token === request) show(false); });
    }, true);
    music.addEventListener('error', () => { ++request; show(false); });
    window.addEventListener('pagehide', () => { ++request; music.pause(); show(false); });
    return;
  }

  // ── 3) 音频开关：用 Web Audio API 实时合成，不加载任何音频文件。
  // 8 音符正弦波循环（C4 E4 G4 C5 A4 G4 E4 D4），间隔 420ms，主增益 .045，
  // 单音符包络 0 → .5（80ms 线性）→ .001（560ms 指数衰减），osc 总时长 .58s。
  // 依赖按钮内存在 .audio-label；pagehide 时统一停止并关闭 AudioContext。
  // ⚠️ README.md 说“音频开关只是视觉效果”是过时描述，实际有真实声音输出。
  const audio = header.querySelector('#audioToggle');
  let context, timer, voices = [];
  const stop = () => {
    clearInterval(timer);
    voices.forEach(voice => { try { voice.stop(); } catch {} });
    voices = [];
    context?.close();
    context = null;
  };
  const play = () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    context = new AudioContext();
    const master = context.createGain();
    master.gain.value = .045;
    master.connect(context.destination);
    const notes = [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 293.66];
    let step = 0;
    const note = () => {
      const now = context.currentTime;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sine';
      osc.frequency.value = notes[step++ % notes.length];
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(.5, now + .08);
      gain.gain.exponentialRampToValueAtTime(.001, now + .56);
      osc.connect(gain).connect(master);
      osc.start(now);
      osc.stop(now + .58);
      voices.push(osc);
      osc.onended = () => { voices = voices.filter(item => item !== osc); };
    };
    note();
    timer = setInterval(note, 420);
    return true;
  };
  audio?.addEventListener('click', event => {
    event.stopImmediatePropagation();
    const active = audio.getAttribute('aria-pressed') === 'true';
    if (active) stop();
    else if (!play()) return;
    audio.setAttribute('aria-pressed', String(!active));
    audio.querySelector('.audio-label').textContent = active ? 'Off —' : 'On';
  }, true);
  window.addEventListener('pagehide', stop);
})();
