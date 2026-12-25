// Lays out the 12 worlds again from the puzzles and riddles we already have, without the source database.
// Reads public/data/worlds.txt, puzzles.txt and riddles.txt, and writes all three. Nothing is lost: what leaves a world goes back to where it came from.
import '../tests/browser';
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess, mFrom } from '../src/core/chess';
import { THEMES } from '../src/content/themes';
import { ORDER } from '../src/core/pace';
const code = (t: string) => Object.entries(THEMES).find(([, x]) => x.tag === t)![0];
const file = (n: string) => `public/data/${n}.txt`;
interface P { line: string; r: number; th: string; moves: number; n: number; by: number }
const lines = ['worlds', 'puzzles', 'riddles'].flatMap((n) => readFileSync(file(n), 'utf8').trim().split('\n')), riddles = lines.filter((l) => l[0] === '!').sort((a, b) => +a.split('|')[1] - +b.split('|')[1] || (a < b ? -1 : 1));
const all: P[] = lines.filter((l) => l[0] !== '!').map((line) => {
  const [f, m, r, th] = line.split('|'), g = new Chess(f + ' 0 1'), ms = m.split(' '); g.play(ms[0]); return { line, r: +r, th, moves: ms.length / 2, n: f.split(' ')[0].replace(/[^a-z]/gi, '').length, by: g.b[mFrom(g.find(ms[1])!)] & 7 };
}).sort((a, b) => a.r - b.r || (a.line < b.line ? -1 : 1));

/** Easiest and hardest rating, the tricks by letter, the five things of each landmark (a letter for a puzzle, a longer word for a kind of riddle), and the longest answer in each landmark. The last landmark is a challenge: five different kinds, and the last one is played to the end. */
interface W { lo: number; hi: number; tags: Record<string, string[]>; plan: string[]; max: number[] }
const same = (n: number) => Array<number>(6).fill(n), WORLDS: W[] = [
  { lo: 330, hi: 408, tags: { f: ['hangingPiece'], m: ['mateIn1'] }, max: same(1), plan: ['f f loose f f', 'f f run f f', 'f f guard f f', 'f f loose f m', 'f m guard m f', 'loose f run m few'] },
  { lo: 442, hi: 640, tags: { m: ['mateIn1'] }, max: same(1), plan: ['m m pic m m', 'm m last m m', 'm m run m m', 'm m want m m', 'm m checks m m', 'last m pic checks few'] },
  { lo: 600, hi: 820, tags: { e: ['fork'] }, max: same(2), plan: ['e e loose e e', 'e e guard e e', 'e e two e e', 'e e trap e e', 'e e want e e', 'trap e save two few'] },
  { lo: 690, hi: 930, tags: { p: ['pin'], s: ['skewer'] }, max: same(2), plan: ['s p army s p', 'p s trap p s', 's p save s p', 'p s want p s', 's p two s p', 'save s checks p few'] },
  { lo: 760, hi: 1000, tags: { b: ['backRankMate'], m: ['mateIn2'] }, max: same(2), plan: ['b b last b m', 'm b pic m b', 'b m two b m', 'm b want m b', 'b m checks b m', 'last m trap b few'] },
  { lo: 862, hi: 1130, tags: { d: ['discoveredAttack'], g: ['deflection', 'capturingDefender'] }, max: [2, 2, 2, 3, 3, 3], plan: ['d g two d g', 'g d trap g d', 'd g save d g', 'g d want g d', 'd g army d g', 'want d save g few'] },
  { lo: 966, hi: 1290, tags: { s: ['sacrifice', 'attraction'], k: ['kingsideAttack', 'mateIn2'] }, max: [2, 2, 3, 3, 3, 3], plan: ['k s last k s', 's k checks s k', 'k s two k s', 's k pic s k', 'k s want k s', 'checks s last k few'] },
  { lo: 1110, hi: 1520, tags: { m: ['mateIn3'], q: ['promotion', 'zugzwang', 'quietMove'], t: ['fork', 'pin', 'skewer'] }, max: [3, 3, 3, 3, 4, 4], plan: ['t q two t m', 'm t save q m', 'q m trap t q', 't q want m t', 'm t checks q m', 'trap m two q few'] },
  { lo: 811, hi: 1050, tags: { p: ['promotion'], s: ['pawnEndgame'] }, max: same(2), plan: ['p p army p s', 's p guard p s', 'p s two s p', 's p loose p s', 'p s trap p s', 'two p army s few'] },
  { lo: 914, hi: 1200, tags: { q: ['trappedPiece'], r: ['defensiveMove'] }, max: [2, 2, 2, 3, 3, 3], plan: ['r q save r q', 'r q trap r q', 'q r want q r', 'r q guard q r', 'q r two r q', 'save q want r few'] },
  { lo: 1330, hi: 1700, tags: { i: ['doubleCheck'], k: ['smotheredMate'], y: ['intermezzo'], a: ['attraction'] }, max: [3, 3, 3, 4, 4, 4], plan: ['i y checks k y', 'y k pic a y', 'i a two y i', 'a y want y i', 'y i last a y', 'checks i trap y few'] },
  { lo: 1545, hi: 1960, tags: { c: ['mateIn3'], v: ['quietMove', 'zugzwang'], t: ['rookEndgame'], x: ['enPassant'], o: ['sacrifice'] }, max: [4, 4, 4, 4, 4, 5], plan: ['c v two t o', 'o x save c v', 't c want v o', 'v o trap x c', 'c t army o v', 'want v save c few'] },
];
const used = new Set<P>(), gone = new Set<string>(), out: string[] = [];
/** Riddles get harder along the road: early worlds take the easiest of a kind. The quick chase fits the longest answer of the world. */
const riddle = (kind: string, how: number, long: number) => { const own = riddles.filter((l) => l.startsWith(`!${kind}|`) && !gone.has(l) && (kind !== 'few' || +l.split('|')[3] === Math.min(3, long))), l = own[Math.min(own.length - 1, Math.floor(how * own.length))]; if (!l) throw new Error(`no riddle ${kind}`); gone.add(l); return l; };
WORLDS.forEach((w, wi) => {
  const row: P[] = [];
  for (let i = 0; i < 30; i++) {
    const k = w.plan[i / 5 | 0].split(' ')[i % 5], cap = w.max[i / 5 | 0]; if (k.length > 1) { out.push(riddle(k, (ORDER.indexOf(wi) + i / 30) / 12, cap)); continue; }
    const tags = w.tags[k].map(code); let aim = w.lo + ((w.hi - w.lo) * i) / 29;
    if (!wi && k === 'm') aim = 413 + (i - 17) * 3; // The first mates have few pieces, so the way out is easy to see.
    const b = row[row.length - 1], a = row[row.length - 2], alike = row.filter((p) => p.th.includes('a')).slice(-2);
    const cost = (p: P) => Math.abs(p.r - aim) + (b ? Math.max(0, Math.abs(p.n - b.n) - 11) * 4 + (Math.abs(p.n - b.n) > 14 ? 60 : 0) + (p.r > b.r + 48 ? 50 : 0) : 0) + (a && a.by === p.by && b.by === p.by ? 25 : 0) + (!wi && k === 'm' && alike.some((x) => x.by === p.by) ? 12 : 0) + (p.moves > 2 && row.slice(-2).some((x) => x.moves > 2) ? 30 : 0) + (wi && b && p.r < b.r - 4 ? 40 : 0) + (wi === 9 && p.n < 14 ? 40 : 0);
    const best = all.filter((p) => !used.has(p) && p.moves <= cap && Math.abs(p.r - aim) < 90 && tags.some((t) => p.th.includes(t))).map((p) => ({ p, c: cost(p) })).sort((x, y) => x.c - y.c)[0]?.p;
    if (!best) throw new Error(`world ${wi} puzzle ${i}`);
    used.add(best); row.push(best); out.push(best.line);
  }
});
writeFileSync(file('worlds'), out.join('\n'));
writeFileSync(file('puzzles'), all.filter((p) => !used.has(p)).map((p) => p.line).join('\n'));
writeFileSync(file('riddles'), lines.filter((l) => l[0] === '!' && !gone.has(l)).sort((a, b) => (a.split('|')[0] < b.split('|')[0] ? -1 : a.split('|')[0] > b.split('|')[0] ? 1 : +a.split('|')[1] - +b.split('|')[1])).join('\n'));
console.log('worlds', out.length, 'library', all.length - used.size, 'riddles', riddles.length - gone.size);
