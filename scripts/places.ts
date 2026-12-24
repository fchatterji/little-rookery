// Works out where each step of older lessons went, so that a half-finished lesson goes on at the right step. Run it after steps were added, moved or removed.
import { readFileSync, writeFileSync } from 'node:fs';
import { LESSONS } from '../src/content/lessons';
const name = (s: { t: string; text: string }) => [s.t, s.text.slice(0, 24)].join('|');
const shapes = ['old-lessons', 'old-lessons-2'].map((f) => JSON.parse(readFileSync(`tests/${f}.json`, 'utf8')) as Record<string, string[]>);
const maps = shapes.map((old) => Object.fromEntries(Object.entries(old).flatMap(([id, was]) => {
  const now = LESSONS.find((l) => l.id === id)?.steps; if (!now) return [];
  // Known steps first. Never backwards, so nobody repeats what is behind them.
  const at = was.map((w) => now.findIndex((s) => name(s) === w || s.text.slice(0, 24) === w.split('|').slice(1).join('|')));
  let top = -1; const known = at.map((x) => (x > top ? (top = x) : -1));
  const out: number[] = []; for (let i = 0; i < was.length; i++) { if (known[i] >= 0) { out.push(known[i]); continue; } const before = i ? out[i - 1] : -1, next = known.slice(i).find((x) => x >= 0) ?? now.length - 1; out.push(Math.max(before, Math.min(before + 1, next))); }
  return out.every((x, i) => x === i) ? [] : [[id, out]];
})));
writeFileSync('src/content/moved.ts', `// Made by scripts/places.ts. For each older shape of the lessons: where the steps of a lesson went, if they moved.\nexport const MOVED: Record<string, number[]>[] = [\n${maps.map((m) => '  { ' + Object.entries(m).map(([k, v]) => `${k}: [${v.join(', ')}]`).join(', ') + ' },').join('\n')}\n];\n`);
