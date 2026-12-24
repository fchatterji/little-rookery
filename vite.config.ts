import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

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
export default defineConfig({ base: './', plugins: [preact(), offline()], worker: { format: 'es' }, build: { target: 'es2021', chunkSizeWarningLimit: 900 } });
