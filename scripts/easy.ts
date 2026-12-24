// Makes very easy one-move puzzles (free captures, simple mates) from public-domain game moves, checked by Stockfish.
// usage: tsx easy.ts games.txt out.tsv part parts
import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess, mTo, mFrom, mFlags, F_CAP } from '../src/core/chess';
const [, , inp, out, part, parts] = process.argv;
const sf = spawn('/usr/games/stockfish'); const rl = createInterface({ input: sf.stdout });
let on: (l: string) => void = () => {}; rl.on('line', (l) => on(l));
sf.stdin.write('setoption name MultiPV value 2\n');
const ev = (fen: string) => new Promise<{ m: string; s: number }[]>((res) => {
  const L: { m: string; s: number }[] = [];
  on = (l) => {
    const k = /multipv (\d) score (cp|mate) (-?\d+).* pv (\S+)/.exec(l);
    if (k) L[+k[1] - 1] = { m: k[4], s: k[2] === 'mate' ? Math.sign(+k[3]) * 9999 : +k[3] };
    if (l.startsWith('bestmove')) res(L);
  };
  sf.stdin.write(`position fen ${fen}\ngo depth 10\n`);
});
const V = [0, 1, 3, 3, 5, 9, 0];
const rows: string[] = []; let caps = 0, mates = 0; const seen = new Set<string>();
const games = readFileSync(inp, 'utf8').trim().split('\n').filter((_, i) => i % +parts === +part);
const t0 = Date.now();
for (const gm of games) {
  if (Date.now() - t0 > 85000) break;
  const g = new Chess(); const mv = gm.split(' ');
  let taken = false;
  for (let i = 0; i < mv.length; i++) {
    const m = g.findSan(mv[i]); if (m === undefined) break;
    const n = [...g.b].filter(Boolean).length;
    const prev = i ? g.uci(g.stack[g.stack.length - 1].m) : '';
    const emit = (r: number, th: string) => {
      const last = g.undo(); const f = g.fen(); g.make(last);
      const key = g.fen().split(' ')[0]; if (seen.has(key)) return; seen.add(key);
      rows.push([f, `${prev} ${g.uci(m)}`, r, th].join('\t'));
    };
    if (mv[i].endsWith('#') && n <= 16 && i > 4) { emit(380 + n * 11 + (mv[i][0] === 'Q' ? 0 : mv[i][0] === 'R' ? 15 : 60), 'mateIn1 mate oneMove'); mates++; }
    else if (!taken && caps < 330 && i > 8 && mFlags(m) & F_CAP && !g.inCheck() && !g.b.every((_, s) => s !== mTo(m))) {
      const v = V[g.b[mTo(m)] & 7];
      const lastTo = mTo(g.stack[g.stack.length - 1].m), wasCap = g.stack[g.stack.length - 1].cap;
      if (v >= 3 && !wasCap && lastTo === mTo(m) && !g.attackers(mTo(m), (1 - g.turn) as 0).length) {
        const L = await ev(g.fen());
        if (L[0].m === g.uci(m) && L[0].s > 250 && L[0].s < 9000 && L[1] && L[0].s - L[1].s > 250) { emit(300 + n * 6 + (V[g.b[mFrom(m)] & 7] === 9 ? 20 : 0), 'hangingPiece oneMove'); caps++; taken = true; }
      }
    }
    g.make(m);
  }
}
writeFileSync(out, rows.join('\n') + '\n'); console.log(part, 'captures', caps, 'mates', mates); sf.kill();
