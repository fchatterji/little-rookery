import { Chess, mTo, mFrom, sqName, sqOf, type Color } from './chess';
import type { Step } from '../content/lesson-types';
/** The right squares for a "tap" step. */
export function tapAnswer(s: Extract<Step, { t: 'tap' }>): string[] {
  const g = new Chess(s.fen), a = s.ask;
  if (a.squares) return a.squares;
  if (a.moves) { const f = sqOf(a.moves); g.turn = (g.b[f] >> 3) as Color; return g.legal(f).map((m) => sqName(mTo(m))); }
  if (a.attackers) return g.attackers(sqOf(a.attackers), 0).map(sqName);
  const c = (a.hanging === 'b' ? 1 : 0) as Color, out: string[] = [];
  for (let q = 0; q < 64; q++) if (g.b[q] && g.b[q] >> 3 === c && (g.b[q] & 7) !== 6 && g.attackers(q, (1 - c) as Color).length && !g.attackers(q, c).length) out.push(sqName(q));
  return out;
}
/** Fewest moves for a star-collecting or piece-taking task (breadth-first search). Returns 99 if impossible. */
export function fewest(fen: string, stars: string[] | null, rocks: string[] = []): number {
  const base = new Chess(fen); const targets = stars ? stars.map(sqOf) : [...base.b].map((p, i) => (p > 8 ? i : -1)).filter((i) => i >= 0);
  const full = (1 << targets.length) - 1; const seen = new Set<string>(); let Q: { fen: string; mask: number }[] = [{ fen, mask: 0 }];
  for (let d = 0; d < 14; d++) {
    const N: typeof Q = [];
    for (const q of Q) {
      if (q.mask === full) return d;
      const g = new Chess(q.fen); for (const r of rocks) g.b[sqOf(r)] = 1;
      for (const m of g.legal()) {
        if (rocks.includes(sqName(mFrom(m)))) continue;
        const h = new Chess(q.fen); for (const r of rocks) h.b[sqOf(r)] = 1;
        h.make(m); h.turn = 0; for (const r of rocks) h.b[sqOf(r)] = 0;
        const i = targets.indexOf(mTo(m)), mask = i >= 0 ? q.mask | (1 << i) : q.mask, f = h.fen().split(' ').slice(0, 2).join(' ') + ' - - 0 1', k = f + mask;
        if (!seen.has(k)) { seen.add(k); N.push({ fen: f, mask }); }
      }
    }
    Q = N;
  }
  return 99;
}
