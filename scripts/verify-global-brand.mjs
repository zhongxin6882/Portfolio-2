import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const read = name => readFileSync(resolve(process.cwd(), name), 'utf8');
const base = process.env.PORTFOLIO_BASE || '/Portfolio-2/';
const routes = ['index.html', 'about/index.html', 'playground.html', 'contact.html'];
const template = read('assets/shared/brand-template.html').trim();
const placeholder = '<a class="brand" data-global-brand></a>';
const faces = ['front', 'right', 'back', 'left'];
const assets = ['assets/shared/copyright.svg', 'assets/shared/brand-person-normal.svg', 'assets/shared/brand-person-hover.svg'];
const brandCss = read('assets/shared/brand.css');
assert(!read('assets/pages/contact/contact-redesign.css').includes('.contact-redesign .chrome .brand'),
  'Do not override the global brand from Contact CSS');
for (const face of faces) {
  assert(template.includes('brand-face-' + face), 'Missing template face ' + face);
  assert(brandCss.includes('.chrome .brand-face-' + face), 'Missing CSS face ' + face);
}
for (const asset of assets) {
  assert(template.includes('{{ROOT}}' + asset), 'Missing asset in brand template: ' + asset);
  assert(existsSync(resolve(asset)), 'SVG missing: ' + asset);
}
for (const page of routes) {
  const source = read(page);
  const dist = read('dist/' + page);
  const prefix = page.startsWith('about/') ? '../' : '';
  const markup = template.replaceAll('{{ROOT}}', prefix);
  assert.equal(source.split(placeholder).length - 1, 1, page + ': missing/duplicate placeholder');
  assert(!source.includes('brand-face-front'), page + ': hard-coded logo returned');
  assert(!dist.includes(placeholder), page + ': unexpanded placeholder');
  assert(dist.includes(markup), page + ': generated logo differs from global source');
  const styles = [...dist.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].map(x => x[0]);
  assert(styles.at(-1)?.includes('href="' + prefix + 'assets/shared/brand.css?'),
    page + ': shared assets/shared/brand.css must load last');
  // Vite may merge brand-motion into the Playground entry chunk.
  assert(source.includes('src="' + prefix + 'assets/shared/brand-motion.js"'), page + ': source GSAP flip script missing');
  assert([...dist.matchAll(/<script[^>]*src="([^"]+\.js)"/g)]
    .some(match => match[1].startsWith(base + 'assets/')), page + ': compiled module script missing');
  assert(dist.includes('src="' + prefix + 'assets/shared/site-header.js'), page + ': missing global header');
  for (const face of faces) {
    const count = (dist.match(new RegExp('class="brand-face brand-face-' + face + '"', 'g')) || []).length;
    assert.equal(count, 1, page + ': ' + face + ' face must appear exactly once');
  }
  console.log('OK: ' + page);
}
