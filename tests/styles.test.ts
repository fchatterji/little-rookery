/** Every page brings the styles it uses. The game loads in parts, so a page that borrows a rule from another part looks broken until that part happens to arrive. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
const SRC = resolve('src'), short = (f: string) => f.slice(SRC.length + 1);
const all = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? all(p) : [p]; });
const files = all(SRC), text = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]));
const find = (from: string, to: string) => ['', '.ts', '.tsx'].map((x) => resolve(dirname(from), to) + x).find((x) => existsSync(x) && statSync(x).isFile());
const known = (from: string, to: RegExpMatchArray[]) => to.map((m) => find(from, m[1])).filter((x): x is string => !!x && text.has(x));
/** Everything that comes along with a file, without what it only loads later. */
function along(f: string, seen = new Set<string>()): Set<string> {
  if (seen.has(f)) return seen; seen.add(f);
  if (!f.endsWith('.css')) known(f, [...text.get(f)!.replace(/^import type .*$/gm, '').matchAll(/(?:from|import) '(\.[^']+)'/g)]).forEach((x) => along(x, seen));
  return seen;
}

/** What a rule asks for: one class out of every list. */
interface Rule { need: string[][]; file: string; sel: string }
const rules: Rule[] = [], names = (s: string) => [...s.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]);
/** Cuts at the commas that are not inside brackets. */
function cut(s: string) { const out = ['']; let deep = 0; for (const c of s) { if (c === '(') deep++; if (c === ')') deep--; if (c === ',' && !deep) out.push(''); else out[out.length - 1] += c; } return out; }
const INNER = '((?:[^()]|\\([^()]*\\))*)';
for (const f of files.filter((x) => x.endsWith('.css'))) for (const m of text.get(f)!.replace(/\/\*[^]*?\*\//g, '').replace(/@media print \{(?:[^{}]|\{[^{}]*\})*\}/g, '').matchAll(/([^{}]+)\{/g)) for (const sel of m[1].includes('@') ? [] : cut(m[1])) {
  if (/(^|[\s>+~])[a-z]+\d?\./.test(sel)) continue; // `i.knot` is about one kind of element, and this test does not look at kinds
  const need: string[][] = [];
  const rest = sel.replace(new RegExp(`:not\\(${INNER}\\)`, 'g'), '').replace(new RegExp(`:(?:is|where|has)\\(${INNER}\\)`, 'g'), (_, x: string) => { const any = cut(x).map(names); if (any.every((a) => a.length)) need.push(any.map((a) => a[a.length - 1])); return ''; });
  need.push(...names(rest).map((x) => [x])); if (need.length) rules.push({ need, file: f, sel: sel.trim() });
}

/** The class names a file writes down, also those that it uses only sometimes. */
function classes(f: string) {
  const t = text.get(f)!, out: string[] = [];
  for (const m of t.matchAll(/class=(?:"([^"]*)"|\{`((?:[^`$]|\$\{[^}]*\})*)`\})|className\s*\+?=\s*'([^']*)'|classList\.(?:add|toggle)\('([^']*)'/g)) out.push((m[1] ?? m[2] ?? m[3] ?? m[4]).replace(/\$\{[^}]*\}/g, (x) => ' ' + [...x.replace(/[!=]== '[^']*'/g, '').matchAll(/'([^']*)'/g)].map((y) => y[1]).join(' ') + ' '));
  return new Set(out.join(' ').split(/\s+/).filter(Boolean));
}

const base = along(resolve('src/main.tsx')), code = files.filter((f) => /\.tsx?$/.test(f));
const parts = [...new Set(code.flatMap((f) => known(f, [...text.get(f)!.matchAll(/import\('(\.[^']+)'\)/g)])))];
let checks = 0; const bad = new Set<string>();
for (const [part, own] of [['the first part', [...base]], ...parts.map((p) => [short(p), [...along(p)].filter((f) => !base.has(f))])] as [string, string[]][]) {
  const has = new Set([...base, ...own]);
  for (const f of own) if (/\.tsx?$/.test(f)) {
    const uses = classes(f); if (!uses.size) continue;
    for (const r of rules) if (r.need.every((any) => any.some((c) => uses.has(c)))) { checks++; if (!has.has(r.file)) bad.add(`${part}: ${short(f)} uses "${r.sel}", and ${short(r.file)} does not come with it`); }
  }
}
for (const b of bad) console.log(b);
console.log(`styles: ${parts.length} parts, ${checks} checks, problems ${bad.size}`);
if (bad.size || checks < 1000) process.exit(1);
