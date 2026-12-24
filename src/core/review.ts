import { Chess, gameEnd, mFlags, mFrom, mTo, F_CAP, type Color, type Variant } from './chess';
import { think } from './brain';
import { NAME } from './spot';
import { why, danger, plain } from './coach';
import type { Line } from './engine';
export type Grade = 'wow' | 'best' | 'good' | 'ok' | 'oops' | 'uhoh' | 'forced';
export const GRADES: Record<Grade, { name: string; color: string; mark: string }> = {
  wow: { name: 'Wow', color: '#12a5a0', mark: '!!' }, best: { name: 'Best', color: '#3f9a46', mark: '★' }, good: { name: 'Good', color: '#7db64f', mark: '✓' }, ok: { name: 'Okay', color: '#c9a227', mark: '~' }, oops: { name: 'Oops', color: '#ef8b2c', mark: '?' }, uhoh: { name: 'Uh-oh', color: '#e5484d', mark: '??' }, forced: { name: 'Only move', color: '#8793a8', mark: '=' },
};
export interface Ply { uci: string; san: string; fen: string; by: Color; cp: number; mate?: number; best: string; bestSan: string; loss: number; grade: Grade; note: string; /** The best line before the move, and the best answer after it. */ line?: Line; reply?: Line | null }
export const winPct = (cp: number) => 100 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp))));
const V = [0, 1, 3, 3, 5, 9, 0];

/** Explains one move of the child in simple words. `after` is the strongest answer. */
export function explain(before: Chess, u: string, best: Line, after: Line | null, grade: Grade, who = 'The other side'): string {
  const g = new Chess(before.fen()), m = g.find(u)!, same = best.move === u, bm = g.find(best.move), bestSan = bm !== undefined ? g.san(bm) : '', mover = NAME[g.b[mFrom(m)] & 7], mine = why(before, u, same ? best : null), better = bm !== undefined && !same ? why(before, best.move, best) : null;
  g.make(m); if (gameEnd(g)?.reason === 'checkmate') return 'Checkmate! What a finish.';
  if (grade === 'wow') return `Wow! You offered your ${mover}, and it works.`;
  if (grade === 'forced') return 'This was the only move you could make.';
  if (best.mate === 1 && !same) return `You missed checkmate! ${bestSan} ends the game.`;
  if (same || grade === 'best') return mine ? `Best move! ${mine.text}` : 'Best move! Nothing was stronger.';
  if (grade === 'good') return mine ? `Good. ${mine.text}` : `A good move. ${bestSan} was a tiny bit better.`;
  const bad = grade !== 'ok' && after ? danger(g, after, who) : null, up = better ? `${bestSan} was better. ${better.text}` : `${bestSan} was better.`;
  if (best.mate && best.mate > 0) return `There was a way to checkmate, starting with ${bestSan}.`;
  if (bad) return `${bad.tell} ${bestSan} was better.`;
  return grade === 'ok' ? `Not bad, but ${up}` : `This makes your position harder. ${up}`;
}
export async function review(start: string, moves: string[], variant: Variant, onStep: (n: number) => void, alive: () => boolean, ms = 160): Promise<Ply[] | null> {
  const g = new Chess(start), pos: { fen: string; line: Line | null; checks: [number, number] }[] = []; const checks: [number, number] = [0, 0];
  for (let i = 0; i <= moves.length; i++) {
    const e = gameEnd(g, variant, checks); let line: Line | null = null;
    if (!e) line = (await think(g.fen(), { ms, variant, checks: [...checks] }))[0] ?? null;
    else line = { move: '', pv: [], score: e.winner === null ? 0 : e.winner === g.turn ? 30000 : -30000, mate: undefined };
    if (!alive()) return null; if (!line) throw new Error('no answer from the engine'); pos.push({ fen: g.fen(), line, checks: [...checks] }); onStep(i);
    if (i < moves.length) { if (!g.play(moves[i])) break; if (g.inCheck()) checks[1 - g.turn]++; }
  }
  const out: Ply[] = [], usual = (l: Line) => (variant === 'chess' ? l : plain(l));
  for (let i = 0; i + 1 < pos.length; i++) {
    const c = new Chess(pos[i].fen), by = c.turn, A = pos[i].line!, B = pos[i + 1].line!; const m = c.find(moves[i])!; const san = c.san(m), bm = c.find(A.move);
    const mine = A.score, got = -B.score; const same = A.move === moves[i]; const loss = same ? 0 : Math.max(0, winPct(mine) - winPct(got));
    const only = c.legal().length === 1; let grade: Grade = only ? 'forced' : same || loss < 1 ? 'best' : loss < 5 ? 'good' : loss < 11 ? 'ok' : loss < 22 ? 'oops' : 'uhoh';
    if (grade === 'best' && !(mFlags(m) & F_CAP)) { const p = c.b[mFrom(m)] & 7, t = mTo(m); if (V[p] >= 3 && got > -60 && mine < 900) { c.make(m); const at = c.attackers(t, c.turn).map((s) => V[c.b[s] & 7] || 99); if (at.some((v) => v < V[p] - 1) && c.legal().some((x) => mTo(x) === t) && got > 80) grade = 'wow'; c.undo(); } }
    // A missed mate in one is worth showing, even when the game is still easily won.
    if (A.mate === 1 && !same && !(B.score <= -30000) && ['best', 'good', 'wow'].includes(grade)) grade = 'ok';
    out.push({ uci: moves[i], san, fen: pos[i + 1].fen, by, cp: by ? -got : got, mate: undefined, best: A.move, bestSan: bm !== undefined ? c.san(bm) : '', loss, grade, note: variant !== 'chess' && A.mate === 1 && !same && B.score > -30000 ? `You could win at once here! ${bm !== undefined ? c.san(bm) : ''} does it.` : explain(c, moves[i], usual(A), B.move ? usual(B) : null, grade), line: A, reply: B.move ? B : null });
  }
  return out;
}
export function accuracy(ps: Ply[], side: Color): number { const L = ps.filter((p) => p.by === side && p.grade !== 'forced'); if (!L.length) return 100; return Math.round(L.reduce((s, p) => s + Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * p.loss) - 3.1669)), 0) / L.length); }
