import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { build } from 'esbuild';
import { withOlder } from './scripts/older-css.ts';

/** Writes sw.js with the full list of built files, so the whole app is available offline after the first visit. */
function offline(): Plugin {
  return {
    name: 'offline', apply: 'build',
    closeBundle() {
      const out = 'dist', files: string[] = [];
      const walk = (d: string) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.push(relative(out, p).replace(/\\/g, '/')); });
      walk(out);
      const list = files.filter((f) => f !== 'sw.js' && !f.endsWith('.map') && !f.endsWith('.txt') || f.startsWith('data/')).sort();
      const h = createHash('sha1'); list.forEach((f) => h.update(f).update(readFileSync(join(out, f))));
      writeFileSync(join(out, 'sw.js'), readFileSync('src/sw.js', 'utf8').replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(['./', ...list.filter((f) => f !== 'index.html')])));
    },
  };
}
/** The picture that is seen first brings its own styles. The big file of styles stands after it, so that it need not wait for that one. The game still does. */
const splash = (): Plugin => ({ name: 'splash-first', apply: 'build', transformIndexHtml: { order: 'post', handler: (html) => { const css = html.match(/\s*<link rel="stylesheet"[^>]*>/g) ?? []; return css.reduce((h, l) => h.replace(l, ''), html).replace('<noscript>', css.map((l) => l.trim()).join('') + '\n    <noscript>'); } } });
/** The styles of a page come with the page. They have to stand after the big file, or its general rules win over theirs. */
const order = (): Plugin => { let done = false; return { name: 'styles-in-order', apply: 'build', renderChunk: (code) => { const at = 'document.head.appendChild('; if (!code.includes(at)) return null; done = true; return { code: code.replaceAll(at, 'document.body.appendChild('), map: null }; }, generateBundle() { if (!done) this.error('The place where the styles of a page are added was not found.'); } }; };
/** Keeps the steps of the lessons out of the first file. In their place comes an outline, see src/content/lessons.ts. */
function apart(): Plugin {
  const file = resolve('src/content/lessons.ts'), all = resolve('src/content/lessons/all.ts');
  return {
    name: 'lessons-apart', apply: 'build', enforce: 'pre',
    async load(id) {
      if (id !== file) return;
      const js = (await build({ entryPoints: [all], bundle: true, format: 'esm', write: false })).outputFiles[0].text, { RANKS } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
      const outline = RANKS.map((r: any) => ({ ...r, lessons: r.lessons.map(({ steps, page, ...l }: any) => ({ ...l, steps: steps.length, page: !!page })) }));
      return { moduleType: 'js', code: `export const RANKS = JSON.parse(${JSON.stringify(JSON.stringify(outline))});
RANKS.forEach((r) => r.lessons.forEach((l) => { l.steps = Array(l.steps); l.page = l.page ? {} : undefined; }));
export const LESSONS = RANKS.flatMap((r, rank) => r.lessons.map((l) => ({ ...l, rank })));
export const lessonById = (id) => LESSONS.find((l) => l.id === id);
let run; export const loadSteps = () => (run ??= import('./lessons/all').then((full) => { const L = full.RANKS.flatMap((r) => r.lessons); RANKS.flatMap((r) => r.lessons).forEach((l, i) => Object.assign(l, L[i])); LESSONS.forEach((l, i) => Object.assign(l, L[i])); }, (e) => { run = undefined; throw e; }));` };
    },
  };
}
export default defineConfig({ base: './', plugins: [apart(), { name: 'older-browsers', apply: 'build', enforce: 'pre', transform: (code, id) => (id.endsWith('.css') ? { code: withOlder(code), map: null } : null) }, preact(), splash(), order(), offline()], worker: { format: 'es' }, build: { target: 'es2021', cssTarget: ['safari15.4', 'chrome100', 'firefox103'], chunkSizeWarningLimit: 420 } });
