// Lays out the 8 worlds again from the puzzles we already have, without the source database.
// Reads public/data/worlds.txt and puzzles.txt, and writes both. No puzzle is lost: one that leaves a world goes back to the library.
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess, mFrom } from '../src/core/chess';
import { THEMES } from '../src/content/themes';
const code = (t: string) => Object.entries(THEMES).find(([, x]) => x.tag === t)![0];
const file = (n: string) => `public/data/${n}.txt`;
interface P { line: string; r: number; th: string; moves: number; n: number; by: number }
const all: P[] = [...readFileSync(file('worlds'), 'utf8').trim().split('\n'), ...readFileSync(file('puzzles'), 'utf8').trim().split('\n')].map((line) => {
  const [f, m, r, th] = line.split('|'), g = new Chess(f + ' 0 1'), ms = m.split(' '); g.play(ms[0]); return { line, r: +r, th, moves: ms.length / 2, n: f.split(' ')[0].replace(/[^a-z]/gi, '').length, by: g.b[mFrom(g.find(ms[1])!)] & 7 };
}).sort((a, b) => a.r - b.r || (a.line < b.line ? -1 : 1));

/** Easiest and hardest rating, the tricks (one letter per puzzle of a landmark, or the same for all), and the longest answer in each landmark. */
interface W { lo: number; hi: number; tags: Record<string, string[]>; plan: string[]; max: number[] }
const same = (s: string) => Array<string>(6).fill(s), WORLDS: W[] = [
  { lo: 330, hi: 408, tags: { f: ['hangingPiece'], m: ['mateIn1'] }, plan: ['fffff', 'fffff', 'fffff', 'ffmff', 'fmfmf', 'mfmfm'], max: same('1').map(Number) },
  { lo: 442, hi: 640, tags: { m: ['mateIn1'] }, plan: same('mmmmm'), max: same('1').map(Number) },
  { lo: 600, hi: 820, tags: { f: ['fork'] }, plan: same('fffff'), max: same('2').map(Number) },
  { lo: 690, hi: 930, tags: { p: ['pin'], s: ['skewer'] }, plan: ['spsps', 'pspsp', 'spsps', 'pspsp', 'spsps', 'pspsp'], max: same('2').map(Number) },
  { lo: 760, hi: 1000, tags: { b: ['backRankMate'], m: ['mateIn2'] }, plan: ['bbbmb', 'mbmbm', 'bmbmb', 'mbmbm', 'bmbmb', 'mbmbm'], max: same('2').map(Number) },
  { lo: 860, hi: 1130, tags: { d: ['discoveredAttack'], g: ['deflection', 'capturingDefender'] }, plan: ['dgdgd', 'gdgdg', 'dgdgd', 'gdgdg', 'dgdgd', 'gdgdg'], max: [2, 2, 2, 3, 3, 3] },
  { lo: 960, hi: 1290, tags: { s: ['sacrifice', 'attraction'], k: ['kingsideAttack', 'mateIn2'] }, plan: ['ksksk', 'sksks', 'ksksk', 'sksks', 'ksksk', 'sksks'], max: [2, 2, 3, 3, 3, 3] },
  { lo: 1110, hi: 1520, tags: { m: ['mateIn3'], q: ['promotion', 'zugzwang', 'quietMove'], t: ['fork', 'pin', 'skewer'] }, plan: ['tqmtq', 'mtqmt', 'qmtqm', 'tqmtq', 'mtqmt', 'qmtqm'], max: [3, 3, 3, 3, 4, 4] },
];
const used = new Set<P>(), out: P[] = [];
WORLDS.forEach((w, wi) => {
  const row: P[] = [];
  for (let i = 0; i < 30; i++) {
    const k = w.plan[i / 5 | 0][i % 5], tags = w.tags[k].map(code), cap = w.max[i / 5 | 0]; let aim = w.lo + ((w.hi - w.lo) * i) / 29;
    if (!wi && k === 'm') aim = 413 + (i - 17) * 3; // The first mates have few pieces, so the way out is easy to see.
    const b = row[i - 1], a = row[i - 2], alike = row.filter((p) => p.th.includes('a')).slice(-2);
    const cost = (p: P) => Math.abs(p.r - aim) + (b ? Math.max(0, Math.abs(p.n - b.n) - 11) * 4 : 0) + (a && a.by === p.by && b.by === p.by ? 25 : 0) + (!wi && k === 'm' && alike.some((x) => x.by === p.by) ? 12 : 0) + (p.moves > 2 && row.slice(-2).some((x) => x.moves > 2) ? 30 : 0) + (wi && b && p.r < b.r - 4 ? 40 : 0);
    const best = all.filter((p) => !used.has(p) && p.moves <= cap && Math.abs(p.r - aim) < 90 && tags.some((t) => p.th.includes(t))).map((p) => ({ p, c: cost(p) })).sort((x, y) => x.c - y.c)[0]?.p;
    if (!best) throw new Error(`world ${wi} puzzle ${i}`);
    used.add(best); row.push(best);
  }
  out.push(...row);
});
writeFileSync(file('worlds'), out.map((p) => p.line).join('\n'));
writeFileSync(file('puzzles'), all.filter((p) => !used.has(p)).map((p) => p.line).join('\n'));
console.log('worlds', out.length, 'library', all.length - out.length);
