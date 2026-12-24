/** Checks that each bot is stronger than the ones below it. Usage: tsx tests/ladder.ts <gap> <seconds> <part> <parts> */
import { Engine } from '../src/core/engine';
import { Chess, START, gameEnd } from '../src/core/chess';
import { pickMove } from '../src/core/brain';
import { BOTS } from '../src/content/bots';
const [gap, secs, part, parts] = process.argv.slice(2).map(Number), e = new Engine(), stop = Date.now() + secs * 1000;
const pairs = BOTS.slice(0, BOTS.length - gap).map((_, i) => i).filter((i) => i % parts === part), R = new Map(pairs.map((i) => [i, [0, 0]]));
for (let n = 0; Date.now() < stop; n++) for (const i of pairs) {
  if (Date.now() > stop) break;
  const g = new Chess(START), side = n % 2, h: string[] = []; let end = null as ReturnType<typeof gameEnd>;
  while (!(end = gameEnd(g)) && h.length < 160) { const b = BOTS[g.turn === side ? i : i + gap]; const u = pickMove(g, e.think(START, { history: h, depth: b.depth, ms: Math.min(b.ms, 60), multipv: b.noise > 0 ? 60 : 1 }), b); g.play(u); h.push(u); }
  let s = 0.5; if (end?.winner === side) s = 0; else if (end && end.winner !== null) s = 1;
  if (!end) { const v = e.think(g.fen(), { ms: 60 })[0].score * (g.turn === side ? -1 : 1); s = v > 250 ? 1 : v < -250 ? 0 : 0.5; }
  const r = R.get(i)!; r[0] += s; r[1]++;
}
for (const [i, r] of R) console.log(`${String(i + 1 + gap).padStart(2)} ${BOTS[i + gap].name} scores ${r[0]}/${r[1]} against ${i + 1} ${BOTS[i].name}`);
