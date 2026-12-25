/**
 * page-transition.js — 同文档站内路由
 * 主页面之间通过 fetch + DOM 缓存切换，不销毁当前 document。
 * 全站 Audio 实例因此保持同一对象、同一播放头，导航期间不会暂停或重载。
 */
(() => {
  const scriptUrl = document.currentScript?.src || location.href;
  const siteRoot = new URL('../../', scriptUrl);
  const routeLabels = {
    'index.html': 'Work',
    about: 'About',
    'about.html': 'About',
    'playground.html': 'Playground',
    'contact.html': 'Contact'
  };
  const routePaths = {
    'index.html': 'index.html',
    about: 'about/',
    'playground.html': 'playground.html',
    'contact.html': 'contact.html'
  };
  const sharedStyleNames = new Set(['mobile-responsive.css', 'scroll-cue.css', 'brand.css']);
  const routeCache = new Map();
  const prefetchedDocuments = new Map();
  let activeKey = pageName(location.pathname);
  let activeState;
  let navigating = false;

  if (!routeLabels[activeKey]) return;
  history.scrollRestoration = 'manual';

  function pageName(pathname) {
    const normalized = pathname.replace(/\/+$/, '');
    if (!normalized || normalized === siteRoot.pathname.replace(/\/+$/, '')) return 'index.html';
    const last = normalized.split('/').pop();
    if (!normalized.startsWith(siteRoot.pathname)) return '';
    const relative = normalized.slice(siteRoot.pathname.length);
    if (relative === 'index.html') return 'index.html';
    if (relative === 'about/index.html') return 'about';
    if (relative.includes('/')) return '';
    if (last === 'about' || last === 'about.html') return 'about';
    return last;
  }

  function bodySnapshot(body) {
    return [...body.attributes].map(attribute => [attribute.name, attribute.value]);
  }

  function readScroll() {
    return {
      x: window.scrollX,
      y: window.scrollY,
      playGrid: document.querySelector('.play-grid')?.scrollTop || 0,
      workDetail: document.getElementById('work-detail')?.scrollTop || 0
    };
  }

  function routeSnapshot(key) {
    return {
      key,
      url: location.href,
      fragment: null,
      bodyAttributes: bodySnapshot(document.body),
      lang: document.documentElement.lang || 'en',
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.content || '',
      scripts: [],
      scriptsInitialized: true,
      scroll: readScroll()
    };
  }

  function normalizeElementUrls(root, baseUrl) {
    const elements = [];
    if (root.nodeType === Node.ELEMENT_NODE) elements.push(root);
    root.querySelectorAll?.('*').forEach(element => elements.push(element));
    const attributes = ['href', 'src', 'poster', 'action', 'formaction', 'data-src', 'data-lazy-src'];
    for (const element of elements) {
      for (const name of attributes) {
        const value = element.getAttribute(name);
        if (!value || /^(?:#|[a-z][a-z\d+.-]*:|\/\/)/i.test(value)) continue;
        try { element.setAttribute(name, new URL(value, baseUrl).href); } catch {}
      }
      const srcset = element.getAttribute('srcset');
      if (srcset && !/^data:/i.test(srcset.trim())) {
        const normalized = srcset.split(',').map(candidate => {
          const parts = candidate.trim().split(/\s+/);
          try { parts[0] = new URL(parts[0], baseUrl).href; } catch {}
          return parts.join(' ');
        }).join(', ');
        element.setAttribute('srcset', normalized);
      }
      const inlineStyle = element.getAttribute('style');
      if (inlineStyle && /url\(/i.test(inlineStyle)) {
        element.setAttribute('style', inlineStyle.replace(/url\((['"]?)([^'")]+)\1\)/gi, (match, quote, value) => {
          if (/^(?:data:|https?:|\/\/|\/)/i.test(value)) return match;
          try { return 'url(' + quote + new URL(value, baseUrl).href + quote + ')'; } catch { return match; }
        }));
      }
    }
  }

  function captureCurrent(state, scroll = readScroll()) {
    const baseUrl = state.url || location.href;
    document.getElementById('intro-loader')?.remove();
    const fragment = document.createDocumentFragment();
    const header = document.querySelector('.chrome');
    for (const node of [...document.body.childNodes]) {
      if (node === header) continue;
      if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('page-transition')) continue;
      normalizeElementUrls(node, baseUrl);
      fragment.appendChild(node);
    }
    state.fragment = fragment;
    state.url = baseUrl;
    state.bodyAttributes = bodySnapshot(document.body);
    state.lang = document.documentElement.lang || 'en';
    state.title = document.title;
    state.description = document.querySelector('meta[name="description"]')?.content || '';
    state.scroll = scroll;
  }

  function applyBodyAttributes(attributes) {
    for (const attribute of [...document.body.attributes]) document.body.removeAttribute(attribute.name);
    for (const [name, value] of attributes || []) document.body.setAttribute(name, value);
  }

  function applyMetadata(state) {
    document.documentElement.lang = state.lang || 'en';
    document.documentElement.dataset.enTitle = state.title || document.title;
    document.title = state.title || document.title;
    let description = document.querySelector('meta[name="description"]');
    if (!description && state.description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.appendChild(description);
    }
    if (description && state.description) description.content = state.description;
  }

  function stylePriority(pathname, inline = false) {
    if (inline) return 15;
    const name = pathname.split('/').pop();
    if (name === 'style.css') return 10;
    if (name === 'mobile-responsive.css') return 30;
    if (name === 'scroll-cue.css') return 40;
    if (name === 'brand.css') return 50;
    return 20;
  }

  function isSharedStyle(url) {
    return url.origin !== location.origin || sharedStyleNames.has(url.pathname.split('/').pop());
  }

  function insertStyleInOrder(element, priority) {
    element.dataset.portfolioStylePriority = String(priority);
    const later = [...document.head.children].find(node => {
      const value = Number(node.dataset.portfolioStylePriority);
      return Number.isFinite(value) && value > priority;
    });
    if (later) document.head.insertBefore(element, later);
    else document.head.appendChild(element);
  }

  function markInitialStyles(key) {
    let inlineIndex = 0;
    for (const element of [...document.head.querySelectorAll('link[rel="stylesheet"],style')]) {
      if (element.tagName === 'LINK') {
        const url = new URL(element.href, location.href);
        element.href = url.href;
        const shared = isSharedStyle(url);
        const styleKey = shared
          ? (url.origin === location.origin ? 'shared:' + url.pathname : 'shared:' + url.href)
          : 'route:' + key + ':' + url.pathname;
        element.dataset.portfolioStyleKey = styleKey;
        element.dataset.portfolioOriginalMedia = element.getAttribute('media') || 'all';
        element.dataset.portfolioStylePriority = String(stylePriority(url.pathname));
        if (!shared) element.dataset.portfolioRouteStyle = key;
      } else {
        element.dataset.portfolioStyleKey = 'route:' + key + ':inline:' + inlineIndex++;
        element.dataset.portfolioRouteStyle = key;
        element.dataset.portfolioOriginalMedia = element.getAttribute('media') || 'all';
        element.dataset.portfolioStylePriority = '15';
      }
    }
  }

  function waitForStylesheet(link) {
    return new Promise(resolve => {
      if (link.sheet) return resolve();
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(finish, 4500);
      link.addEventListener('load', finish, { once: true });
      link.addEventListener('error', finish, { once: true });
    });
  }

  async function registerStyles(parsedDocument, key, baseUrl) {
    const pending = [];
    let inlineIndex = 0;
    for (const child of [...parsedDocument.head.children]) {
      if (child.tagName === 'LINK' && child.rel.toLowerCase() === 'stylesheet' && child.getAttribute('href')) {
        const url = new URL(child.getAttribute('href'), baseUrl);
        const shared = isSharedStyle(url);
        const styleKey = shared
          ? (url.origin === location.origin ? 'shared:' + url.pathname : 'shared:' + url.href)
          : 'route:' + key + ':' + url.pathname;
        const selector = '[data-portfolio-style-key="' + CSS.escape(styleKey) + '"]';
        if (document.head.querySelector(selector)) continue;

        const link = document.createElement('link');
        for (const attribute of [...child.attributes]) {
          if (attribute.name === 'href' || attribute.name === 'media') continue;
          link.setAttribute(attribute.name, attribute.value);
        }
        link.rel = 'stylesheet';
        link.href = url.href;
        link.dataset.portfolioStyleKey = styleKey;
        link.dataset.portfolioOriginalMedia = child.getAttribute('media') || 'all';
        if (!shared) link.dataset.portfolioRouteStyle = key;
        link.media = shared ? link.dataset.portfolioOriginalMedia : 'not all';
        insertStyleInOrder(link, stylePriority(url.pathname));
        if (url.origin === location.origin) pending.push(waitForStylesheet(link));
      } else if (child.tagName === 'STYLE') {
        const styleKey = 'route:' + key + ':inline:' + inlineIndex++;
        const selector = '[data-portfolio-style-key="' + CSS.escape(styleKey) + '"]';
        if (document.head.querySelector(selector)) continue;
        const style = document.createElement('style');
        for (const attribute of [...child.attributes]) {
          if (attribute.name === 'media') continue;
          style.setAttribute(attribute.name, attribute.value);
        }
        style.textContent = child.textContent;
        style.dataset.portfolioStyleKey = styleKey;
        style.dataset.portfolioRouteStyle = key;
        style.dataset.portfolioOriginalMedia = child.getAttribute('media') || 'all';
        style.media = 'not all';
        insertStyleInOrder(style, stylePriority('', true));
      }
    }
    await Promise.all(pending);
  }

  function setRouteStyles(key) {
    for (const element of document.head.querySelectorAll('[data-portfolio-route-style]')) {
      const active = element.dataset.portfolioRouteStyle === key;
      element.media = active ? (element.dataset.portfolioOriginalMedia || 'all') : 'not all';
    }
  }

  function isSharedScript(script, baseUrl) {
    const source = script.getAttribute('src');
    if (!source) return false;
    const url = new URL(source, baseUrl);
    return /\/(?:site-header|page-transition|locale)\.js$/i.test(url.pathname);
  }

  function buildRouteState(parsedDocument, key, baseUrl) {
    const fragment = document.createDocumentFragment();
    for (const node of [...parsedDocument.body.childNodes]) {
      if (node.nodeType === Node.ELEMENT_NODE && node.matches('.chrome,script,.page-transition,#intro-loader')) continue;
      const clone = document.importNode(node, true);
      if (clone.nodeType === Node.ELEMENT_NODE) {
        clone.querySelectorAll('.chrome,script,.page-transition,#intro-loader').forEach(element => element.remove());
        normalizeElementUrls(clone, baseUrl);
      }
      fragment.appendChild(clone);
    }
    // Vite emits the page entry module in head. Execute classic body scripts
    // before deferred modules, as a normal document load would.
    const scripts = [...parsedDocument.body.querySelectorAll('script:not([type="module"])'),
      ...parsedDocument.head.querySelectorAll('script[type="module"][src]'),
      ...parsedDocument.body.querySelectorAll('script[type="module"]')]
      .filter(script => !isSharedScript(script, baseUrl))
      .map(script => ({
        src: script.getAttribute('src') ? new URL(script.getAttribute('src'), baseUrl).href : '',
        type: script.getAttribute('type') || '',
        text: script.textContent || '',
        async: script.hasAttribute('async'),
        defer: script.hasAttribute('defer'),
        integrity: script.getAttribute('integrity') || '',
        crossOrigin: script.getAttribute('crossorigin') || ''
      }));
    return {
      key,
      url: baseUrl,
      fragment,
      bodyAttributes: bodySnapshot(parsedDocument.body),
      lang: parsedDocument.documentElement.lang || 'en',
      title: parsedDocument.title,
      description: parsedDocument.querySelector('meta[name="description"]')?.content || '',
      scripts,
      scriptsInitialized: false,
      scroll: { x: 0, y: 0, playGrid: 0, workDetail: 0 }
    };
  }

  async function executePageScripts(state) {
    for (const descriptor of state.scripts) {
      try {
        if (descriptor.src && descriptor.type === 'module') {
          await import(descriptor.src);
          continue;
        }
        if (descriptor.src) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = descriptor.src;
            script.async = descriptor.async;
            script.defer = descriptor.defer;
            if (descriptor.integrity) script.integrity = descriptor.integrity;
            if (descriptor.crossOrigin) script.crossOrigin = descriptor.crossOrigin;
            script.addEventListener('load', resolve, { once: true });
            script.addEventListener('error', () => reject(new Error('Unable to load ' + descriptor.src)), { once: true });
            document.body.appendChild(script);
          });
          continue;
        }
        if (descriptor.text.trim()) {
          const script = document.createElement('script');
          if (descriptor.type) script.type = descriptor.type;
          script.textContent = descriptor.text;
          document.body.appendChild(script);
          if (descriptor.type === 'module') {
            await new Promise(resolve => {
              script.addEventListener('load', resolve, { once: true });
              script.addEventListener('error', resolve, { once: true });
              setTimeout(resolve, 1500);
            });
          }
        }
      } catch (error) {
        console.error('Portfolio route script failed:', descriptor.src || 'inline script', error);
        throw error;
      }
    }
  }

  function updateNavigation(activeRoute) {
    const brand = document.querySelector('.chrome a.brand');
    if (brand) brand.href = new URL(routePaths['index.html'], siteRoot).href;
    const menu = document.querySelector('.chrome #menu');
    if (!menu) return;
    const identify = link => {
      const label = (link.textContent || '').trim().toLowerCase();
      if (label.includes('work') || label.includes('作品')) return 'index.html';
      if (label.includes('about') || label.includes('关于')) return 'about';
      if (label.includes('playground') || label.includes('灵感实验室')) return 'playground.html';
      if (label.includes('contact') || label.includes('联系')) return 'contact.html';
      return '';
    };
    for (const link of menu.querySelectorAll('a')) {
      const key = identify(link);
      if (!key || !routePaths[key]) continue;
      link.href = new URL(routePaths[key], siteRoot).href;
      if (key === activeRoute) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }

  function makeOverlay(label) {
    const overlay = document.createElement('div');
    overlay.className = 'page-transition';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    const title = document.createElement('span');
    title.className = 'page-transition__title';
    title.textContent = label;
    overlay.append(title);
    document.body.append(overlay);
    return overlay;
  }

  function closeMobileMenu() {
    const header = document.querySelector('.chrome');
    const menu = header?.querySelector('#menu');
    const button = header?.querySelector('#menuToggle');
    if (!window.matchMedia('(max-width: 760px)').matches) return;
    if (header?.classList.contains('mobile-menu-open')) button?.click();
    else {
      menu?.classList.add('closed');
      if (menu) menu.inert = true;
      button?.setAttribute('aria-expanded', 'false');
    }
  }

  function restoreScroll(scroll, destination) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (scroll) {
        window.scrollTo({ left: scroll.x || 0, top: scroll.y || 0, behavior: 'instant' });
        const grid = document.querySelector('.play-grid');
        if (grid) grid.scrollTop = scroll.playGrid || 0;
        const detail = document.getElementById('work-detail');
        if (detail) detail.scrollTop = scroll.workDetail || 0;
      } else {
        window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
      }
      if (destination.hash) {
        let target = null;
        try { target = document.querySelector(decodeURIComponent(destination.hash)); } catch {}
        target?.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      window.dispatchEvent(new Event('scroll'));
    }));
  }

  function documentUrl(url) {
    const requestUrl = new URL(url.href);
    requestUrl.hash = '';
    return requestUrl.href;
  }

  async function fetchRouteDocument(href, priority) {
    const response = await fetch(href, { credentials: 'same-origin', cache: 'no-cache', priority });
    if (!response.ok) throw new Error('Unable to load ' + href + ' (' + response.status + ')');
    return { html: await response.text(), baseUrl: response.url || href };
  }

  function prefetchNavigationLink(event) {
    if (navigating || document.hidden || event.pointerType === 'touch') return;
    const connection = navigator.connection;
    if (connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType || '')) return;
    const link = event.target.closest?.('.chrome #menu a[href]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const url = new URL(link.href);
    const key = pageName(url.pathname);
    if (url.origin !== location.origin || url.search || !routeLabels[key] ||
        key === activeKey || routeCache.get(key)?.fragment) return;
    const href = documentUrl(url);
    if (prefetchedDocuments.get(href)?.expiresAt > Date.now()) return;
    // Fetch only the small HTML response on intent. No detached media or scripts
    // are started before the visitor actually navigates.
    prefetchedDocuments.set(href, {
      expiresAt: Date.now() + 30000,
      response: fetchRouteDocument(href, 'low').catch(() => null)
    });
  }

  function preloadRouteModules(parsed, baseUrl) {
    if (!document.createElement('link').relList.supports?.('modulepreload')) return;
    const existing = new Set([...document.querySelectorAll('link[rel="modulepreload"]')].map(link => link.href));
    const sources = parsed.head.querySelectorAll('link[rel="modulepreload"][href], script[type="module"][src]');
    for (const source of sources) {
      const url = new URL(source.getAttribute('href') || source.getAttribute('src'), baseUrl);
      if (url.origin !== location.origin || existing.has(url.href)) continue;
      const preload = document.createElement('link');
      preload.rel = 'modulepreload';
      preload.href = url.href;
      for (const name of ['crossorigin', 'integrity']) {
        if (source.hasAttribute(name)) preload.setAttribute(name, source.getAttribute(name));
      }
      document.head.append(preload);
      existing.add(url.href);
    }
  }

  async function navigate(destination, options = {}) {
    const push = options.push !== false;
    if (navigating) return;
    const url = new URL(destination, location.href);
    const key = pageName(url.pathname);
    if (url.origin !== location.origin || !routeLabels[key]) {
      if (push) location.assign(url.href);
      else location.reload();
      return;
    }
    if (key === activeKey) {
      if (push && url.href !== location.href) {
        const scroll = readScroll();
        history.replaceState({ ...(history.state || {}), __portfolioScroll: scroll, __portfolioKey: activeKey }, '', location.href);
        history.pushState({ __portfolioScroll: scroll, __portfolioKey: activeKey }, '', url.href);
      }
      activeState.url = url.href;
      if (url.hash) {
        let target = null;
        try { target = document.querySelector(decodeURIComponent(url.hash)); } catch {}
        target?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else if (url.pathname !== location.pathname) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    navigating = true;
    const overlay = makeOverlay(routeLabels[key]);
    const minimumCover = new Promise(resolve => setTimeout(resolve, 600));
    document.documentElement.classList.add('has-route-transition', 'route-ready');

    try {
      let targetState = routeCache.get(key);
      // A cached route must always have a detached DOM fragment ready to mount.
      // If a previous interrupted transition consumed it, rebuild from the source HTML.
      if (targetState && !targetState.fragment) {
        routeCache.delete(key);
        targetState = null;
      }
      if (!targetState) {
        const href = documentUrl(url);
        const prefetched = prefetchedDocuments.get(href);
        prefetchedDocuments.delete(href);
        const prepared = prefetched?.expiresAt > Date.now() ? await prefetched.response : null;
        const { html, baseUrl } = prepared || await fetchRouteDocument(href, 'high');
        const parsed = new DOMParser().parseFromString(html, 'text/html');
        if (!parsed.querySelector('.chrome')) throw new Error('The requested page does not contain the shared site header.');
        preloadRouteModules(parsed, baseUrl);
        await registerStyles(parsed, key, baseUrl);
        targetState = buildRouteState(parsed, key, baseUrl);
        routeCache.set(key, targetState);
      }

      await minimumCover;
      const scrollBefore = readScroll();
      window.dispatchEvent(new Event('portfolio:pagehide'));
      document.documentElement.classList.remove('intro-sprite-pending', 'restoring-project');
      document.documentElement.style.removeProperty('overflow');
      closeMobileMenu();
      captureCurrent(activeState, scrollBefore);
      if (push) {
        history.replaceState({ ...(history.state || {}), __portfolioScroll: scrollBefore, __portfolioKey: activeKey }, '', location.href);
        history.pushState({ __portfolioScroll: { x: 0, y: 0, playGrid: 0, workDetail: 0 }, __portfolioKey: key }, '', url.href);
      }

      targetState.url = url.href;
      applyBodyAttributes(targetState.bodyAttributes);
      applyMetadata(targetState);
      setRouteStyles(key);
      if (targetState.fragment) {
        document.body.appendChild(targetState.fragment);
        targetState.fragment = null;
      }
      activeKey = key;
      activeState = targetState;
      updateNavigation(activeKey);
      window.dispatchEvent(new Event('portfolio:routechange'));

      if (!targetState.scriptsInitialized) {
        await executePageScripts(targetState);
        targetState.scriptsInitialized = true;
      }

      window.dispatchEvent(new Event('portfolio:pageenter'));
      window.dispatchEvent(new Event('resize'));
      restoreScroll(options.scroll || (!push ? targetState.scroll : null), url);

      requestAnimationFrame(() => setTimeout(() => overlay.classList.add('is-leaving'), 520));
      setTimeout(() => {
        overlay.remove();
        document.documentElement.classList.remove('has-route-transition', 'route-ready');
        navigating = false;
      }, 1450);
    } catch (error) {
      console.error('Portfolio route transition failed:', error);
      overlay.remove();
      document.documentElement.classList.remove('has-route-transition', 'route-ready');
      navigating = false;
      if (push && location.href !== url.href) location.assign(url.href);
      else location.reload();
    }
  }

  // Stale flags from a previous navigation must never hide a fresh document.
  try { sessionStorage.removeItem('portfolio-route-transition'); } catch {}
  document.documentElement.classList.remove('has-route-transition', 'route-ready');
  const initialHeader = document.querySelector('.chrome');
  if (initialHeader) normalizeElementUrls(initialHeader, location.href);
  activeState = routeSnapshot(activeKey);
  routeCache.set(activeKey, activeState);
  markInitialStyles(activeKey);
  updateNavigation(activeKey);

  document.addEventListener('pointerover', prefetchNavigationLink, { passive: true });
  document.addEventListener('focusin', prefetchNavigationLink);

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin) return;
    const key = pageName(destination.pathname);
    if (!routeLabels[key]) return;
    event.preventDefault();
    navigate(destination, { push: true });
  });

  window.addEventListener('popstate', event => {
    const destination = new URL(location.href);
    const key = pageName(destination.pathname);
    if (!routeLabels[key]) { location.reload(); return; }
    navigate(destination, { push: false, scroll: event.state?.__portfolioScroll || null });
  });
})();