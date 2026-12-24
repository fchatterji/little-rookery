import { Chess, START, gameEnd, toPgn, fromPgn } from '../src/core/chess';
import { Chess as Ref } from 'chess.js';
import { Engine } from '../src/core/engine';
import assert from 'node:assert';
const perft = (g: Chess, d: number): number => { if (!d) return 1; let n = 0; for (const m of g.gen()) if (g.make(m)) { n += perft(g, d - 1); g.undo(); } return n; };
const T: [string, number, number][] = [
  [START, 4, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 5, 674624],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 4, 422333],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 4, 2103487],
];
for (const [f, d, n] of T) { const g = new Chess(f); assert.equal(perft(g, d), n, f); assert.equal(g.fen().split(' ')[0], f.split(' ')[0]); }
console.log('perft ok');
// random games against chess.js: SAN, FEN, result, hash integrity, PGN round trip
let r = 7; const rand = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let k = 0; k < 40; k++) {
  const g = new Chess(), h = new Ref(); const ms: string[] = [];
  for (let i = 0; i < 120; i++) {
    const L = g.legal(); const S = L.map((m) => g.san(m)).sort();
    assert.deepEqual(S, h.moves().sort());
    if (!L.length || h.isGameOver()) { assert.ok(gameEnd(g), 'end ' + g.fen()); break; }
    assert.equal(gameEnd(g), null);
    const m = L[Math.floor(rand() * L.length)]; ms.push(g.uci(m));
    h.move(g.san(m)); g.make(m);
    const c = new Chess(g.fen()); assert.equal(c.lo, g.lo); assert.equal(c.hi, g.hi);
    assert.equal(g.fen(), h.fen());
  }
  assert.deepEqual(fromPgn(toPgn(START, ms)).moves, ms);
}
console.log('random games ok');
const e = new Engine();
for (const [f, m] of [['6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8'], ['7k/8/5K2/6Q1/8/8/8/8 w - - 0 1', 'g5g7']] as const) assert.equal(e.think(f, { ms: 300 })[0].move, m);
let t = Date.now(); let l = e.think(START, { ms: 2000 }); console.log('nps', Math.round(e.nodes / (Date.now() - t)) + 'k', l[0]);
assert.equal(e.think('8/P7/8/8/8/8/7p/8 w - - 0 1', { ms: 200, variant: 'pawnrace' })[0].mate, 1);
assert.equal(e.think('7k/8/8/8/8/3K4/8/8 w - - 0 1', { ms: 200, variant: 'hill' })[0].mate, 1);
{ // What was learned in one kind of game must not leak into another.
  const f = '8/8/8/8/8/3K4/8/k6r w - - 0 1', x = new Engine(); x.think(f, { depth: 6, ms: 3000, variant: 'hill' }); const a = x.think(f, { depth: 6, ms: 3000 })[0], b = new Engine().think(f, { depth: 6, ms: 3000 })[0]; assert.equal(a.score, b.score);
}
console.log('engine ok');
