// What a move does on the board, found with the rules alone. The coach, the characters and the story of a game all look through these eyes.
import { Chess, mFlags, mFrom, mTo, mPromo, sqName, RAYS, F_CAP, F_CASTLE, type Color } from './chess';

export const WORTH = [0, 1, 3, 3, 5, 9, 100], NAME = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
export const nameAt = (g: Chess, s: number) => NAME[g.b[s] & 7];

/** Points the side to move wins by taking on this square, when both sides take back only as long as it pays. */
export function takes(g: Chess, s: number): number {
  if (!g.b[s] || g.b[s] >> 3 === g.turn) return 0;
  const m = g.legal().filter((x) => mTo(x) === s && mFlags(x) & F_CAP).sort((a, b) => WORTH[g.b[mFrom(a)] & 7] - WORTH[g.b[mFrom(b)] & 7])[0];
  if (m === undefined) return 0; const v = WORTH[g.b[s] & 7] + (mPromo(m) ? 8 : 0);
  g.make(m); const back = takes(g, s); g.undo(); return Math.max(0, v - back);
}
/** The same position with the other side to move. */
export function asOther(g: Chess): Chess { const f = g.fen().split(' '); f[1] = g.turn ? 'w' : 'b'; f[3] = '-'; return new Chess(f.join(' ')); }
export interface Loose { s: number; gain: number; by: number }
/** Pieces of one side that the other side could win now, the biggest loss first. */
export function loose(g: Chess, c: Color): Loose[] {
  const h = g.turn === c ? asOther(g) : g, out: Loose[] = [], L = h.legal();
  for (let s = 0; s < 64; s++) if (h.b[s] && h.b[s] >> 3 === c && (h.b[s] & 7) !== 6) {
    const m = L.filter((x) => mTo(x) === s).sort((a, b) => WORTH[h.b[mFrom(a)] & 7] - WORTH[h.b[mFrom(b)] & 7])[0]; if (m === undefined) continue;
    const gain = takes(h, s); if (gain > 0) out.push({ s, gain, by: mFrom(m) });
  }
  return out.sort((a, b) => b.gain - a.gain || WORTH[h.b[b.s] & 7] - WORTH[h.b[a.s] & 7]);
}
export const points = (g: Chess, c: Color) => g.b.reduce((n, x) => n + (x && (x & 7) !== 6 ? (x >> 3 === c ? 1 : -1) * WORTH[x & 7] : 0), 0);

export interface Deed {
  by: Color; piece: number; from: number; to: number; took: number;
  /** Points won at once, after the other side has taken back. */ gain: number;
  free: boolean; castle: boolean; check: boolean; mate: boolean; promo: number;
  /** Two or more things that the moved piece attacks for real. */ fork: number[];
  /** The stuck piece, and what stands behind it. */ pin: [number, number] | null; skewer: [number, number] | null;
  /** A piece behind that attacks something now: from, to. */ open: [number, number] | null;
  /** Where a piece stands now that could have been lost before. */ saved: number | null; ran: boolean;
  /** A knight or bishop leaves home for the first time. */ wakes: boolean; back: boolean;
}
/** Describes a legal move. `g` is the position before it and is left as it was. */
export function deed(g: Chess, u: string): Deed {
  const m = g.find(u)!, f = mFrom(m), t = mTo(m), c = g.turn, o = (1 - c) as Color, fl = mFlags(m), piece = g.b[f] & 7, last = g.stack[g.stack.length - 1];
  const took = fl & F_CAP ? g.b[t] & 7 || 1 : 0, free = !!took && !guarded(g, t, o), was = loose(g, c).filter((x) => x.gain > 1), before = attacks(g, c);
  const back = !!took && !!last?.cap && mTo(last.m) === t;
  g.make(m); const h = new Chess(g.fen()); g.undo();
  const check = h.inCheck(), mate = check && !h.legal().length, risk = takes(h, t), now = loose(h, c), me = h.b[t] & 7;
  const hits: number[] = []; for (let s = 0; s < 64; s++) if (h.b[s] && h.b[s] >> 3 === o && h.attackers(s, c).includes(t)) { const k = h.b[s] & 7; if (k === 6 || WORTH[k] > WORTH[me] || (k > 1 && !guarded(h, s, o))) hits.push(s); }
  let pin: Deed['pin'] = null, skewer: Deed['skewer'] = null;
  if (me >= 3 && me <= 5) RAYS[t].forEach((r, d) => {
    if (me === 3 ? d < 4 : me === 4 ? d > 3 : false) return; const two = r.filter((s) => h.b[s]).slice(0, 2); if (two.length < 2 || two.some((s) => h.b[s] >> 3 === c)) return;
    const [a, b] = two.map((s) => h.b[s] & 7); if (a !== 6 && a > 1 && (b === 6 || (WORTH[b] > WORTH[a] && WORTH[b] > WORTH[me]))) pin ??= [two[0], two[1]]; else if ((a === 6 || WORTH[a] > WORTH[me]) && b > 1 && b !== 6 && (WORTH[b] > WORTH[me] || !guarded(h, two[1], o))) skewer ??= [two[0], two[1]];
  });
  const after = attacks(h, c), open = after.find(([a, s]) => a !== t && !before.some(([x, y]) => x === a && y === s) && (h.b[s] & 7) !== 1 && ((h.b[s] & 7) === 6 || WORTH[h.b[s] & 7] > WORTH[h.b[a] & 7] || !guarded(h, s, o))) ?? null;
  const safe = was.find((x) => !now.some((y) => y.gain > 1 && y.s === (x.s === f ? t : x.s)));
  return { by: c, piece, from: f, to: t, took, gain: (took ? WORTH[took] : 0) + (mPromo(m) ? WORTH[mPromo(m)] - 1 : 0) - risk, free, castle: !!(fl & F_CASTLE), check, mate, promo: mPromo(m), fork: hits.length > 1 && !risk ? hits.sort((a, b) => WORTH[h.b[b] & 7] - WORTH[h.b[a] & 7]) : [], pin: risk ? null : pin, skewer: risk ? null : skewer, open, saved: safe && !mate ? (safe.s === f ? t : safe.s) : null, ran: !!safe && safe.s === f, wakes: (piece === 2 || piece === 3) && f >> 3 === c * 7 && t >> 3 !== c * 7 && g.full < 16, back };
}
/** Could this side take back on the square, if one of its pieces were taken there? */
function guarded(g: Chess, s: number, c: Color) { return g.attackers(s, c).some((q) => (g.b[q] & 7) !== 6 || !g.attacked(s, (1 - c) as Color) || g.attackers(s, (1 - c) as Color).length < 2); }
function attacks(g: Chess, c: Color): [number, number][] {
  const out: [number, number][] = []; for (let s = 0; s < 64; s++) if (g.b[s] && g.b[s] >> 3 !== c) for (const a of g.attackers(s, c)) if ((g.b[a] & 7) > 2 && (g.b[a] & 7) < 6) out.push([a, s]); return out;
}
/** Plays the best line on, up to the point where nobody takes any more, and tells what it wins for the side that starts, and the first piece it takes. */
export function lineWins(g: Chess, pv: string[]): { won: number; first: { s: number; k: number; at: number } | null } {
  const h = new Chess(g.fen()), c = h.turn, start = points(h, c); let first: { s: number; k: number; at: number } | null = null, won = 0;
  for (let i = 0; i < pv.length && i < 7; i++) {
    const m = h.find(pv[i]); if (m === undefined) break; const k = mFlags(m) & F_CAP ? h.b[mTo(m)] & 7 || 1 : 0; if (k > 1 && h.turn === c && !first) first = { s: mTo(m), k, at: i };
    h.make(m); if (h.turn === c) won = points(h, c) - start; else if (i === pv.length - 1 || i === 6) won = points(h, c) - start - takes(h, mTo(m));
  }
  return { won, first };
}
export const both = (a: string[]) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
/** "your king and your rook" */
export const list = (g: Chess, sq: number[], whose: string) => { const n = sq.slice(0, 3).map((s) => nameAt(g, s)); return n.length === 2 && n[0] === n[1] ? `two ${n[0]}s` : both(n.map((x) => `${whose} ${x}`)); };
export const at = sqName;
