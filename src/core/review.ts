import { Chess, gameEnd, mFlags, mFrom, mTo, F_CAP, type Color, type Variant } from './chess';
import { think } from './brain';
import type { Line } from './engine';
export type Grade = 'wow' | 'best' | 'good' | 'ok' | 'oops' | 'uhoh' | 'forced';
export const GRADES: Record<Grade, { name: string; color: string; mark: string }> = {
  wow: { name: 'Wow', color: '#12a5a0', mark: '!!' }, best: { name: 'Best', color: '#3f9a46', mark: '★' }, good: { name: 'Good', color: '#7db64f', mark: '✓' }, ok: { name: 'Okay', color: '#c9a227', mark: '~' }, oops: { name: 'Oops', color: '#ef8b2c', mark: '?' }, uhoh: { name: 'Uh-oh', color: '#e5484d', mark: '??' }, forced: { name: 'Only move', color: '#8793a8', mark: '=' },
};
export interface Ply { uci: string; san: string; fen: string; by: Color; cp: number; mate?: number; best: string; bestSan: string; loss: number; grade: Grade; note: string }
export const winPct = (cp: number) => 100 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp))));
const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], V = [0, 1, 3, 3, 5, 9, 0];

/** Explains one move in simple words. `reply` is the opponent's strongest answer. */
export function explain(before: Chess, u: string, best: Line, after: Line | null, grade: Grade): string {
  const g = new Chess(before.fen()); const m = g.find(u)!; const same = best.move === u; const bm = g.find(best.move);
  const mover = NAMES[g.b[mFrom(m)] & 7]; const bestSan = bm !== undefined ? g.san(bm) : ''; const bestTake = bm !== undefined && mFlags(bm) & F_CAP ? NAMES[g.b[mTo(bm)] & 7] || 'pawn' : '';
  const took = mFlags(m) & F_CAP ? NAMES[g.b[mTo(m)] & 7] || 'pawn' : '';
  g.make(m); if (gameEnd(g)?.reason === 'checkmate') return 'Checkmate! What a finish.';
  const check = g.inCheck(); let threat = '';
  if (after && after.pv[0]) { const r = g.find(after.pv[0]); if (r !== undefined && mFlags(r) & F_CAP) { const v = NAMES[g.b[mTo(r)] & 7]; if (v && v !== 'pawn') threat = v; } }
  if (grade === 'wow') return `Wow! You offered your ${mover}, and it works.`;
  if (grade === 'forced') return 'This was the only move you could make.';
  if (best.mate === 1) return `You missed checkmate! ${bestSan} ends the game.`;
  if (same || grade === 'best') return took ? `Best move! You took the ${took}.` : check ? 'Best move! A strong check.' : 'Best move! Nothing was stronger.';
  if (grade === 'good') return took ? `Good. You took the ${took}.` : `A good move. ${bestSan} was a tiny bit better.`;
  if (best.mate && best.mate > 0) return `There was a way to checkmate, starting with ${bestSan}.`;
  if (after?.mate && after.mate > 0 && grade !== 'ok') return `This lets the other side checkmate you. ${bestSan} was safer.`;
  if (threat && grade !== 'ok') return `Careful! Now your ${threat} can be taken. ${bestSan} was better.`;
  if (bestTake) return `You could take a ${bestTake} with ${bestSan}.`;
  return grade === 'ok' ? `Not bad, but ${bestSan} was better.` : `This makes your position harder. Try ${bestSan}.`;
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
  const out: Ply[] = [];
  for (let i = 0; i + 1 < pos.length; i++) {
    const c = new Chess(pos[i].fen), by = c.turn, A = pos[i].line!, B = pos[i + 1].line!; const m = c.find(moves[i])!; const san = c.san(m), bm = c.find(A.move);
    const mine = A.score, got = -B.score; const same = A.move === moves[i]; const loss = same ? 0 : Math.max(0, winPct(mine) - winPct(got));
    const only = c.legal().length === 1; let grade: Grade = only ? 'forced' : same || loss < 1 ? 'best' : loss < 5 ? 'good' : loss < 11 ? 'ok' : loss < 22 ? 'oops' : 'uhoh';
    if (grade === 'best' && !(mFlags(m) & F_CAP)) { const p = c.b[mFrom(m)] & 7, t = mTo(m); if (V[p] >= 3 && got > -60 && mine < 900) { c.make(m); const at = c.attackers(t, c.turn).map((s) => V[c.b[s] & 7] || 99); if (at.some((v) => v < V[p] - 1) && c.legal().some((x) => mTo(x) === t) && got > 80) grade = 'wow'; c.undo(); } }
    // A missed mate in one is worth showing, even when the game is still easily won.
    if (A.mate === 1 && !same && !(B.score <= -30000) && ['best', 'good', 'wow'].includes(grade)) grade = 'ok';
    out.push({ uci: moves[i], san, fen: pos[i + 1].fen, by, cp: by ? -got : got, mate: undefined, best: A.move, bestSan: bm !== undefined ? c.san(bm) : '', loss, grade, note: explain(c, moves[i], A, B.move ? B : null, grade) });
  }
  return out;
}
export function accuracy(ps: Ply[], side: Color): number { const L = ps.filter((p) => p.by === side && p.grade !== 'forced'); if (!L.length) return 100; return Math.round(L.reduce((s, p) => s + Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * p.loss) - 3.1669)), 0) / L.length); }
