// Builds public/data/puzzles.txt and worlds.txt from CC0 Lichess puzzles plus the easy set made by easy.ts.
// Line format: fen(4 fields)|moves|rating|theme codes. The first move is the opponent's; the solver plays the rest.
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../src/core/chess';
import { THEMES } from '../src/content/themes';
const dir = process.argv[2];
interface P { fen: string; mv: string; r: number; th: string[]; q: number }
const code = new Map(Object.entries(THEMES).map(([c, t]) => [t.tag, c]));
let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const all: P[] = [];
const seen = new Set<string>();
const push = (fen: string, mv: string, r: number, tags: string, q: number) => {
  const g = new Chess(fen); const ms = mv.split(' ');
  if (ms.length % 2) return;
  for (const u of ms) if (!g.play(u)) return;
  const mate = tags.includes('mate'); if (mate && !(g.inCheck() && !g.legal().length)) return;
  const k = fen.split(' ')[0]; if (seen.has(k)) return; seen.add(k);
  const th = tags.split(' ').map((t) => code.get(t)!).filter(Boolean);
  if (!th.length) th.push(code.get('advantage')!);
  all.push({ fen: fen.split(' ').slice(0, 4).join(' '), mv, r, th, q });
};
for (let i = 0; i < 4; i++) for (const l of readFileSync(`${dir}/easy${i}.tsv`, 'utf8').trim().split('\n')) { const [f, m, r, t] = l.split('\t'); push(f, m, +r, t, 60 + rnd() * 20); }
const easyN = all.length;
for (const l of readFileSync(`${dir}/puz.tsv`, 'utf8').trim().split('\n')) {
  const [, f, m, r, rd, pop, nb, t] = l.split('\t');
  if (+rd > 110 || +pop < 75 || +nb < 40 || m.split(' ').length > 8 || +r > 2350) continue;
  push(f, m, +r, t, +pop + Math.min(20, Math.log2(+nb)));
}
// keep a balanced number per 50-point band, best liked first
const band = new Map<number, P[]>();
for (const p of all) { const b = Math.floor(p.r / 50); if (!band.has(b)) band.set(b, []); band.get(b)!.push(p); }
let keep: P[] = [];
for (const [b, L] of band) { L.sort((x, y) => y.q - x.q); keep.push(...L.slice(0, b * 50 < 1800 ? 520 : 260)); }
keep.sort((a, b) => a.r - b.r || (a.fen < b.fen ? -1 : 1));

// ---- worlds: 8 worlds x 6 landmarks x 5 puzzles ----
const W: { tags: string[][]; lo: number; hi: number; max: number }[] = [
  { tags: [['hangingPiece'], ['mateIn1']], lo: 300, hi: 480, max: 2 },
  { tags: [['mateIn1'], ['hangingPiece', 'mateIn1']], lo: 470, hi: 720, max: 4 },
  { tags: [['fork']], lo: 620, hi: 1000, max: 4 },
  { tags: [['pin'], ['skewer']], lo: 700, hi: 1150, max: 4 },
  { tags: [['backRankMate'], ['mateIn2']], lo: 750, hi: 1200, max: 4 },
  { tags: [['discoveredAttack'], ['deflection', 'capturingDefender']], lo: 900, hi: 1350, max: 6 },
  { tags: [['sacrifice', 'attraction'], ['kingsideAttack', 'mateIn2']], lo: 1050, hi: 1500, max: 6 },
  { tags: [['mateIn3'], ['promotion', 'zugzwang', 'quietMove'], ['fork', 'pin', 'skewer']], lo: 1200, hi: 1700, max: 8 },
];
const used = new Set<P>(); const wl: string[] = [];
const has = (p: P, tags: string[]) => tags.some((t) => p.th.includes(code.get(t)!));
const line = (p: P) => `${p.fen}|${p.mv}|${p.r}|${p.th.join('')}`;
W.forEach((w, wi) => {
  for (let i = 0; i < 30; i++) {
    const aim = w.lo + ((w.hi - w.lo) * i) / 29, tg = w.tags[i % w.tags.length];
    const best = keep.filter((p) => !used.has(p) && has(p, tg) && p.mv.split(' ').length <= w.max).sort((a, b) => Math.abs(a.r - aim) - Math.abs(b.r - aim) || b.q - a.q)[0];
    if (!best) throw new Error('world ' + wi); used.add(best); wl.push(line(best));
  }
});
keep = keep.filter((p) => !used.has(p));
writeFileSync('public/data/worlds.txt', wl.join('\n'));
writeFileSync('public/data/puzzles.txt', keep.map(line).join('\n'));
console.log('easy', easyN, 'kept', keep.length);
for (const [c, t] of Object.entries(THEMES)) console.log(c, t.tag, keep.filter((p) => p.th.includes(c)).length, 'min', keep.find((p) => p.th.includes(c))?.r);
