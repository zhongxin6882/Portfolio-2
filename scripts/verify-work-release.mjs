import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.PORTFOLIO_BASE || '/Portfolio-2/';
const root = process.cwd();
const dist = join(root, 'dist');
const routes = ['index.html', 'about/index.html', 'playground.html', 'contact.html', 'fromanother.html', 'particle-showcase/index.html'];
const png = readFileSync(join(root, 'favicon.png'));
const ico = readFileSync(join(root, 'favicon.ico'));
assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'favicon.png is not a PNG');
const dimensions = `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
assert.equal(ico.readUInt16LE(0), 0, 'favicon.ico has an invalid header');
assert.equal(ico.readUInt16LE(2), 1, 'favicon.ico is not an icon');
assert(ico.readUInt16LE(4) >= 1, 'favicon.ico contains no images');

for (const route of routes) {
  const html = readFileSync(join(dist, route), 'utf8');
  for (const type of ['image/x-icon', 'image/png']) {
    const tag = [...html.matchAll(/<link\b[^>]*rel="icon"[^>]*>/g)]
      .map(([value]) => value).find(value => value.includes(`type="${type}"`));
    assert(tag, `${route}: ${type} icon link missing`);
    const href = tag.match(/\bhref="([^"]+)"/)?.[1];
    assert(href, `${route}: icon href missing`);
    const path = new URL(href, `https://example.test${base}${route}`).pathname;
    assert(path.startsWith(base), `${route}: icon escapes Pages base`);
    assert(existsSync(join(dist, path.slice(base.length))), `${route}: ${path} was not built`);
    if (type === 'image/png') {
      assert.equal(tag.match(/\bsizes="([^"]+)"/)?.[1], dimensions,
        `${route}: PNG icon declares wrong dimensions (actual ${dimensions})`);
    }
  }
}

for (const name of ['favicon.ico', 'favicon.png']) {
  assert(existsSync(join(dist, name)), `${name} not copied to dist`);
}
const workHtml = readFileSync(join(dist, 'index.html'), 'utf8');
const workBundle = [...workHtml.matchAll(/src="([^"]+\/work-[^"]+\.js)"/g)]
  .map(match => match[1]).find(path => path.startsWith(base + 'assets/'));
assert(workBundle, 'Work JS bundle missing from built homepage');
const bundle = readFileSync(join(dist, workBundle.slice(base.length)), 'utf8');
for (const marker of ['work-paper-ready', 'Canvas2D Mesh', 'UNPACK_FLIP_Y_WEBGL']) {
  assert(bundle.includes(marker), `Demo 21 renderer missing from built Work bundle: ${marker}`);
}
assert.equal(readdirSync(join(dist, 'assets/work')).filter(name => /^\d{2}\.(?:jpe?g|png|webp)$/i.test(name)).length,
  19, 'Expected 19 built Work cover photos');
for (const name of ['cover-white.webp', ...Array.from({length:16}, (_, i) => `${String(i + 1).padStart(2, '0')}.${[3, 7, 15].includes(i + 1) ? 'png' : 'webp'}`)]) {
  assert(existsSync(join(dist, 'assets/work/neon-hound', name)), `NEON HOUND asset missing: ${name}`);
}
for (const name of ['cover.webp', 'intro.webp', ...Array.from({length:11}, (_, i) => `${String(i + 1).padStart(2, '0')}.webp`)]) {
  assert(existsSync(join(dist, 'assets/work/smart-city-vision', name)), `Smart City Vision asset missing: ${name}`);
}
for (const name of ['cover.webp', ...Array.from({length:22}, (_, i) => `${String(i + 1).padStart(2, '0')}.webp`)]) {
  assert(existsSync(join(dist, 'assets/work/kunlun', name)), `KUNLUN asset missing: ${name}`);
}
assert(existsSync(join(dist, 'assets/work/urban-air/cover-aerial-night.webp')), 'Drone cover missing');
console.log(`Work release assets: six icon routes, ${dimensions} PNG, valid ICO, Demo 21 bundle, 19 covers OK`);
