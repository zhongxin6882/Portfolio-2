import { defineConfig } from 'vite';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const root = process.cwd();

// All primary pages use exactly one copyright/person markup source.
function sharedBrand() {
  const pages = new Set(['index.html', 'about/index.html', 'playground.html', 'contact.html']);
  return {
    name: 'global-brand',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const file = ctx.filename.replaceAll('\\', '/');
        const name = file.slice(root.replaceAll('\\', '/').length + 1);
        if (!pages.has(name)) return html;
        const placeholder = '<a class="brand" data-global-brand></a>';
        if (html.split(placeholder).length !== 2)
          throw new Error('Expected one global brand placeholder: ' + name);
        const prefix = name.startsWith('about/') ? '../' : '';
        const markup = readFileSync(resolve(root, 'assets/shared/brand-template.html'), 'utf8')
          .trim().replaceAll('{{ROOT}}', prefix);
        return html.replace(placeholder, markup);
      }
    }
  };
}


// The legacy cascade is intentionally kept in source order. Avoid asking Vite
// to bundle these same styles and their large sprite images a second time.
const pageEntries = ['index.html', 'about/index.html', 'playground.html', 'contact.html', 'fromanother.html'];
const localStyleLink = /<link\b(?=[^>]*\brel="stylesheet")(?=[^>]*\bhref="(?:\.\.\/)?assets\/[^"]+\.css(?:\?[^"]*)?")[^>]*>/g;
const classicScripts = new Set([
  'assets/shared/about.js', 'assets/shared/site-header.js',
  'assets/shared/page-transition.js', 'assets/shared/locale.js',
  'assets/pages/about/about-sprites.js'
]);

function copyClassicAssets() {
  return {
    name: 'copy-classic-assets',
    apply: 'build',
    transformIndexHtml: {
      order: 'pre',
      handler(html) { return html.replace(localStyleLink, ''); }
    },
    closeBundle() {
      const output = resolve(root, 'dist');
      mkdirSync(output, { recursive: true });
      let commit = process.env.PORTFOLIO_SOURCE_SHA || 'local';
      if (commit === 'local' && existsSync(resolve(root, '.git'))) {
        commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
      }
      writeFileSync(resolve(output, 'release.json'), JSON.stringify({ commit }) + '\n');
      for (const name of ['favicon.ico', 'favicon.png']) {
        copyFileSync(resolve(root, name), resolve(output, name));
      }
      // Copy runtime-addressed media and classic scripts, not source-only ES
      // modules or raw markup already included by Vite in its hashed chunks.
      cpSync(resolve(root, 'assets'), resolve(output, 'assets'), {
        recursive: true,
        filter(source) {
          const path = source.slice(root.length + 1).replaceAll('\\', '/');
          if (path.endsWith('.js')) return classicScripts.has(path);
          return !['assets/shared/brand-template.html', 'assets/center-v6b/sections.html',
            'assets/center-v6b/extension.css'].includes(path);
        }
      });
      const versioned = (page, path) => {
        const file = resolve(root, dirname(page), path);
        const version = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 12);
        return path + '?v=' + version;
      };
      for (const page of pageEntries) {
        const source = readFileSync(resolve(root, page), 'utf8');
        const styles = [...source.matchAll(localStyleLink)].map(([tag]) =>
          tag.replace(/href="([^"?]+)(?:\?[^"]*)?"/, (_, path) => 'href="' + versioned(page, path) + '"'));
        const destination = resolve(output, page);
        let built = readFileSync(destination, 'utf8');
        built = built.replace('</head>', styles.join('') + '</head>');
        built = built.replace(/(<script\b[^>]*\bsrc=")((?:\.\.\/)?assets\/[^"?]+\.js)(?:\?[^"]*)?"/g,
          (tag, start, path) => {
            const file = resolve(root, dirname(page), path);
            if (!existsSync(file)) return tag;
            return start + versioned(page, path) + '"';
          });
        writeFileSync(destination, built);
      }
      writeFileSync(resolve(output, '.nojekyll'), '');
    }
  };
}

export default defineConfig({
  base: process.env.PORTFOLIO_BASE || '/Portfolio-2/',
  plugins: [sharedBrand(), copyClassicAssets()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        work: resolve(root, 'index.html'),
        about: resolve(root, 'about/index.html'),
        playground: resolve(root, 'playground.html'),
        contact: resolve(root, 'contact.html'),
        fromanother: resolve(root, 'fromanother.html'),
        particleShowcase: resolve(root, 'particle-showcase/index.html')
      }
    }
  }
});
