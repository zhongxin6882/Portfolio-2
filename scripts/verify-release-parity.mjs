import assert from 'node:assert/strict';

const expected = process.argv[2] || process.env.GITHUB_SHA;
assert.match(expected || '', /^[a-f0-9]{40}$/, 'Provide the expected source commit SHA');
const sites = ['Portfolio-2', 'Portfolio-2-Preview'];
const routes = ['index.html', 'about/', 'playground.html', 'contact.html', 'fromanother.html', 'particle-showcase/', 'assets/center-v6b/globe.html'];

async function get(site, path) {
  const url = new URL(path, 'https://zhongxin6882.github.io/' + site + '/');
  url.searchParams.set('release', expected);
  const response = await fetch(url, {cache:'no-store', signal:AbortSignal.timeout(15000)});
  assert(response.ok, url + ' returned ' + response.status);
  return response;
}

for (const site of sites) {
  const release = await (await get(site, 'release.json')).json();
  assert.equal(release.commit, expected, site + ' is serving a different source commit');
  for (const route of routes) {
    const html = await (await get(site, route)).text();
    assert.match(html, /<html[\s>]/i, site + '/' + route + ' did not return a page');
    for (const [, href] of html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)) {
      if (/^https?:/.test(href)) continue;
      const url = new URL(href, 'https://zhongxin6882.github.io/' + site + '/' + route);
      assert(url.pathname.startsWith('/' + site + '/'), 'Cross-environment stylesheet: ' + url);
      await get(site, url.href);
    }
  }
  console.log(site + ': ' + expected + ', routes and stylesheets verified');
}
