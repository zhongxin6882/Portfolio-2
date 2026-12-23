import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const pages = ['index.html', 'about/index.html', 'playground.html', 'contact.html',
  'fromanother.html', 'particle-showcase/index.html'];
const base = process.env.PORTFOLIO_BASE || '/Portfolio-2/';
const root = 'https://portfolio.test' + base;
const missing = new Set();
function check(value, from) {
  if (!value || /^(#|data:|blob:|mailto:|tel:)/i.test(value)) return;
  const url = new URL(value, new URL(from, root));
  if (url.origin !== 'https://portfolio.test' || !url.pathname.startsWith(base)) return;
  let path = decodeURIComponent(url.pathname.slice(base.length));
  if (!path || path.endsWith('/')) path += 'index.html';
  if (!existsSync(join(dist, path))) missing.add(from + ': ' + path);
}
for (const page of pages) {
  const html = readFileSync(join(dist, page), 'utf8');
  for (const [tag] of html.matchAll(/<(?:script|link|img|source|video|iframe)\b[^>]*>/gi)) {
    for (const [, value] of tag.matchAll(/\b(?:src|href|poster)="([^"]+)"/gi)) check(value, page);
  }
}
function walk(dir) {
  for (const entry of readdirSync(join(dist, dir), { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (path.endsWith('.css')) {
      for (const [, value] of readFileSync(join(dist, path), 'utf8').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) check(value, path);
    }
  }
}
walk('assets');
assert.equal(missing.size, 0, [...missing].join('\n'));
for (const obsolete of ['versions', '.trae-html-share-packages', 'assets/work/urban-air/originals',
  'assets/work/young-reading/20261214', 'assets/pages/work/work.js',
  'assets/pages/playground/gallery.js', 'assets/center-v6b/sections.html']) {
  assert(!existsSync(join(dist, obsolete)), 'Unneeded source/archive in dist: ' + obsolete);
}
console.log('Build layout: six page resource paths, CSS media URLs and source/archive exclusions OK');
