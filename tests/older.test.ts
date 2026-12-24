// Safari 15 gets a second version of the rules it does not know. This checks that every such rule has one, and that nothing new is left in it.
import { readFileSync, readdirSync } from 'node:fs';
import { withOlder } from '../scripts/older-css';
let bad = 0, n = 0; const ok = (c: unknown, ...a: unknown[]) => { n++; if (!c) { bad++; console.log('✗', ...a); } };
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
for (const f of ['src/style.css', ...readdirSync('src/styles').map((x) => 'src/styles/' + x)]) {
  const css = readFileSync(f, 'utf8'), old = withOlder(css).slice(css.length), body = old.replace(/@supports not \([^{]*\)\{/g, '');
  ok(!/color-mix\(/.test(body), f, 'a mix of colours that older-css.ts cannot turn into something older', body.match(/.{0,60}color-mix\([^;}]*/)?.[0]); ok(!/[\d.]cq[a-z]+\b/.test(body), f, 'a container size is left', body.match(/.{0,60}[\d.]cq\w+/)?.[0]);
  ok(count(body, /\{/g) === count(body, /\}/g) - count(old, /@supports not/g), f, 'braces do not match');
}
// Inside drawings and styles in the code there is no second version, so these may not be used there at all (scenery.tsx may: src/older.ts hides those).
for (const d of ['src/ui', 'src/screens', 'src/core', 'src/content']) for (const x of readdirSync(d)) if (/\.tsx?$/.test(x) && x !== 'scenery.tsx') { const s = readFileSync(`${d}/${x}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''); ok(!/color-mix\(|[\d}]cq[wh]\b/.test(s), `${d}/${x}`, 'uses color-mix() or cqw outside the style sheets'); ok(!/\(\?<[=!]/.test(s), `${d}/${x}`, 'looks behind in a pattern, which Safari only knows since 16.4: the whole game would not start'); }
console.log(`older browsers: ${n} checks, problems ${bad}`); process.exit(bad ? 1 : 0);
