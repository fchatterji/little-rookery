import { Chess, START, gameEnd, pieceFromChar, mTo, mFrom, sqName, sqOf, type Color } from './chess';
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
/** One half move of a told game: what to say after it, and the question if the child has to find it. */
export interface Ply { u: string; san: string; note?: string; ask?: string }
/** Reads the text of a "game" step (see lesson-types.ts). */
export function readGame(text: string, fen = START): Ply[] {
  const g = new Chess(fen), out: Ply[] = []; let ask: string | undefined;
  for (const [tok, q, note] of text.matchAll(/\?\{([^}]*)\}|\{([^}]*)\}|[^\s{}]+/g)) {
    if (q !== undefined) { ask = q; continue; }
    if (note !== undefined) { if (!out.length) throw new Error('a note before the first move'); out[out.length - 1].note = note; continue; }
    const san = tok.replace(/^\d+\.+/, ''); if (!san) continue;
    const m = g.findSan(san); if (m === undefined) throw new Error(`cannot play ${san} after ${out.map((x) => x.san).join(' ')}`);
    out.push({ u: g.uci(m), san: g.san(m), ask }); ask = undefined; g.make(m);
  }
  if (ask !== undefined) throw new Error('a question without a move'); return out;
}
/** The position after a piece is put on a square, with the other side to move. Null when that cannot be. */
export function placed(s: Extract<Step, { t: 'place' }>, sq: string): Chess | null {
  const g = new Chess(s.fen), p = pieceFromChar(s.piece), q = sqOf(sq), c = (p >> 3) as Color;
  if (g.b[q] || ((p & 7) === 1 && (q >> 3 === 0 || q >> 3 === 7))) return null;
  g.b[q] = p; g.turn = (1 - c) as Color; g.ep = -1; const h = new Chess(g.fen()); return h.king[c] >= 0 && h.inCheck(c) ? null : h;
}
/** The right squares for a "place" step. */
export function placeAnswer(s: Extract<Step, { t: 'place' }>): string[] {
  if (s.squares) return s.squares;
  const c = (pieceFromChar(s.piece) >> 3) as Color, out: string[] = [];
  for (let q = 0; q < 64; q++) {
    const h = placed(s, sqName(q)); if (!h) continue; const end = h.king[1 - c] >= 0 ? gameEnd(h)?.reason : undefined, free = !h.legal().some((m) => mTo(m) === q);
    const hits = () => { let n = 0; for (let t = 0; t < 64; t++) if (h.b[t] && h.b[t] >> 3 !== c && (h.b[t] & 7) !== 1 && h.attackers(t, c).includes(q)) n++; return n; };
    if (s.aim === 'mate' ? end === 'checkmate' : s.aim === 'stalemate' ? end === 'stalemate' : s.aim === 'check' ? h.king[1 - c] >= 0 && h.attackers(h.king[1 - c], c).includes(q) && free : s.aim === 'fork' ? free && hits() > 1 : free) out.push(sqName(q));
  }
  return out;
}
