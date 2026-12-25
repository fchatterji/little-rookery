// Says in a child's words why a move is good or bad. Every sentence is built from what stands on the board, and nothing is
// said that a small search does not agree with. tests/explain.test.ts checks thousands of them with another rules library.
import { Chess, RAYS, gameEnd, mFrom, mTo, mPromo, mFlags, F_CAP, F_CASTLE, F_EP, sqName, type Color } from './chess';
import type { Mark } from '../content/lesson-types';

export interface Slip { say: string; reply: string }
export interface Why { say: string; arrows?: string[]; marks?: Record<string, Mark> }

const V = [0, 1, 3, 3, 5, 9, 0], MATE = 500;
export const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const kind = (g: Chess, s: number) => g.b[s] & 7, name = (g: Chess, s: number) => NAMES[kind(g, s)], side = (g: Chess, s: number) => (g.b[s] >> 3) as Color;
const who = (c: Color) => (c ? 'black' : 'white'), other = (c: Color) => (1 - c) as Color;
const him = (k: number) => (k === 6 ? 'him' : k === 5 ? 'her' : 'it'), he = (k: number) => (k === 6 ? 'he' : k === 5 ? 'she' : 'it');
/** What the pieces of the side to move are worth, less those of the other side. */
function worth(g: Chess, c = g.turn) { let n = 0; for (let s = 0; s < 64; s++) if (g.b[s]) n += side(g, s) === c ? V[kind(g, s)] : -V[kind(g, s)]; return n; }

// ---- a small search that only counts pieces ----
const sorted = (g: Chess, ms: number[]) => { const w = (m: number) => (mFlags(m) & F_CAP ? 10 * (V[kind(g, mTo(m))] || 1) - V[kind(g, mFrom(m))] + 20 : 0) + mPromo(m) * 9; return ms.map((m) => [m, w(m)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]); };
let nodes = 0;
class Enough extends Error {}
function calm(g: Chess, a: number, b: number, ply: number): number {
  if (!--nodes) throw new Enough();
  const chk = g.inCheck(); let best = -MATE + ply, any = false;
  if (!chk || ply > 14) { best = worth(g); if (best >= b || ply > 14) return best; a = Math.max(a, best); }
  for (const m of sorted(g, g.gen(!chk))) { if (!g.make(m)) continue; any = true; const v = -calm(g, -b, -a, ply + 1); g.undo(); if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
  return chk && !any ? -MATE + ply : best;
}
/** Every move for `d` half moves, then only captures. A check is always looked at one step further. */
function look(g: Chess, d: number, a: number, b: number, ply: number): number {
  if (d <= 0) return calm(g, a, b, ply); if (!--nodes) throw new Enough();
  let best = -9999; const e = ply < 7 && g.inCheck() ? 0 : 1;
  for (const m of sorted(g, g.gen())) { if (!g.make(m)) continue; const v = -look(g, d - e, -b, -a, ply + 1); g.undo(); if (v > best) best = v; if (v > a) a = v; if (a >= b) break; }
  return best > -9999 ? best : g.inCheck() ? -MATE + ply : g.king[g.turn] < 0 ? worth(g) : 0;
}
/** The best answers for the side to move, all worth the same, and what they are worth to that side. Looks deeper while it stays quick. */
function answers(g: Chess): { best: number; list: number[] } {
  let best = 0, list = sorted(g, g.legal()); const at = g.stack.length; nodes = list.length < 9 ? 60000 : 24000;
  for (let d = 2; d < 6; d++) try {
    let top = -9999, L: number[] = [];
    for (const m of d < 4 ? [...list, ...sorted(g, g.legal()).filter((x) => !list.includes(x))] : list) { g.make(m); const v = -look(g, d, -9999, 1 - top, 1); g.undo(); if (v > top) { top = v; L = [m]; } else if (v === top) L.push(m); }
    best = top; list = L;
  } catch (e) { if (!(e instanceof Enough)) throw e; while (g.stack.length > at) g.undo(); break; }
  return { best, list };
}
const mates = (g: Chess, m: number) => { g.make(m); const e = g.king[g.turn] >= 0 && g.inCheck() && !g.legal().length; g.undo(); return e; };

// ---- what a piece does on the board ----
/** Squares of enemy pieces that the piece on `s` attacks and that are worth attacking: the king, something bigger, or something nobody guards. */
function hits(g: Chess, s: number): number[] {
  const c = side(g, s), k = kind(g, s), out: number[] = [];
  for (let q = 0; q < 64; q++) { const v = kind(g, q); if (!g.b[q] || side(g, q) === c || !g.attackers(q, c).includes(s)) continue; if (v === 6 || V[v] > V[k] || (V[v] >= 3 && !g.attackers(q, other(c)).length)) out.push(q); }
  return out.sort((a, b) => (kind(g, b) === 6 ? 99 : V[kind(g, b)]) - (kind(g, a) === 6 ? 99 : V[kind(g, a)]));
}
const line = (a: number, b: number) => RAYS[a].find((r) => r.includes(b));
const between = (a: number, b: number) => { const r = line(a, b); return r ? r.slice(0, r.indexOf(b)) : []; };
/** The enemy piece right behind square `q`, as seen by a rook, bishop or queen on `s`. */
function behind(g: Chess, s: number, q: number): number | null { const r = line(s, q); if (!r) return null; for (const x of r.slice(r.indexOf(q) + 1)) if (g.b[x]) return side(g, x) === side(g, q) ? x : null; return null; }
const arrow = (a: number, b: number, c = '') => sqName(a) + sqName(b) + c;
const retakes = (g: Chess, t: number) => g.legal().filter((m) => mTo(m) === t);
/** What the side to move wins at most by taking on square `t` again and again, the smallest piece first. */
function swaps(g: Chess, t: number): number { const m = retakes(g, t).sort((a, b) => V[kind(g, mFrom(a))] - V[kind(g, mFrom(b))])[0]; if (m === undefined || !g.b[t]) return 0; const v = V[kind(g, t)]; g.make(m); const n = v - swaps(g, t); g.undo(); return Math.max(0, n); }

// ---- wrong moves ----
/**
 * What goes wrong after a move, with the answer that shows it. Null when there is nothing clear to say.
 * `aim` is the right move, when it is known, and whether it leads to checkmate.
 */
export function whyNot(g0: Chess, u: string, aim?: { want: string; mate?: boolean }): Slip | null {
  const g = new Chess(g0.fen()), m = g.find(u); if (m === undefined) return null;
  const me = g.turn, them = other(me), f = mFrom(m), t = mTo(m), mover = kind(g, f), cap = mFlags(m) & F_CAP ? (mFlags(m) & F_EP ? 1 : kind(g, t)) : 0, before = worth(g);
  const early = new Set<string>(), held: number[] = []; for (let s = 0; s < 64; s++) if (s !== f && g.b[s] && side(g, s) === me && kind(g, s) !== 6 && g.attackers(s, me).includes(f)) held.push(s);
  if (!g.inCheck()) { g.makeNull(); for (const x of g.legal()) if (mFlags(x) & F_CAP) early.add(g.uci(x)); g.undoNull(); }
  const want = aim && g.find(aim.want), prize = want !== undefined && mFlags(want) & F_CAP && !(mFlags(want) & F_EP) ? mTo(want) : -1, was = g.b[prize];
  g.make(m); if (!g.legal().length) return null;
  const chk = g.inCheck(), slip = (x: number, say: string): Slip => ({ say, reply: g.uci(x) }), at = (x: number) => name(g, mFrom(x));

  const end = g.legal().filter((x) => mates(g, x)).sort((a, b) => V[kind(g, mFrom(a))] - V[kind(g, mFrom(b))])[0];
  if (end !== undefined) return slip(end, `Then the ${at(end)} ${mFlags(end) & F_CAP ? `takes on ${sqName(mTo(end))}` : `goes to ${sqName(mTo(end))}`}, and your king is checkmated.`);
  const { best, list } = answers(g), loss = before + best;
  if (best > MATE - 40) { const x = list.find((y) => { g.make(y); const e = g.inCheck(); g.undo(); return e; }); return x === undefined ? null : slip(x, `Then the ${at(x)} gives check, and your king cannot escape for long.`); }

  // Something gets taken.
  const takes = list.filter((x) => mFlags(x) & F_CAP && !(mFlags(x) & F_EP)).sort((a, b) => V[kind(g, mTo(b))] - V[kind(g, mTo(a))] || V[kind(g, mFrom(a))] - V[kind(g, mFrom(b))]);
  // An even swap is not what went wrong, so what is taken has to be worth more than what comes back for it.
  const x = loss < 1 ? undefined : takes.find((y) => { const v = V[kind(g, mTo(y))]; g.make(y); const n = v - swaps(g, mTo(y)); g.undo(); return n >= Math.min(loss, 3); });
  if (x !== undefined) {
    const s = mTo(x), it = name(g, s), k = kind(g, s), its = at(x), v = V[kind(g, mFrom(x))]; g.make(x); const R = retakes(g, s);
    // Who takes again, whichever way the child takes back?
    const again = R.map((y) => { g.make(y); const z = retakes(g, s).map((q) => at(q)); g.undo(); return z; }).reduce<string[] | null>((a, z) => (a ? a.filter((q) => z.includes(q)) : z), null)?.[0]; g.undo();
    const tail = !R.length ? (k === 1 ? '' : ', and you cannot take back') : V[k] > v ? `. A ${it} is worth more than a ${its}` : again ? `. If you take back, the ${again} takes again` : '';
    const start = s === t ? (cap && cap !== k ? `You take the ${NAMES[cap]}, but then the` : chk ? 'That is check, but the' : 'Then the') : held.includes(s) && !g.attackers(s, me).length ? `Your ${NAMES[mover]} was guarding the ${it}. Now the` : early.has(g.uci(x)) ? `Your ${it} was in danger. Now the` : between(mFrom(x), s).includes(f) ? `Your ${NAMES[mover]} was standing in the way. Now the` : 'Then the';
    const by = its === it ? `other ${its}` : start.includes(`Your ${its} was`) ? `other side's ${its}` : its;
    return slip(x, `${start} ${by} takes ${start.includes(`the ${it}.`) || start.startsWith(`Your ${it} was in`) ? him(k) : `your ${it}`}${tail}.`);
  }
  if (loss >= 2) {
    for (const y of list.filter((z) => !(mFlags(z) & (F_CAP | F_CASTLE)) && !mPromo(z))) {
      g.make(y); const s = mTo(y), H = hits(g, s), safe = !retakes(g, s).length, two = H.length > 1 && safe ? `Now the ${name(g, s)} attacks your ${name(g, H[0])} and your ${name(g, H[1])} at the same time.` : ''; g.undo();
      if (two && !/(\w+) and your \1 /.test(two)) return slip(y, two);
    }
    const q = list.find((z) => mPromo(z) === 5); if (q !== undefined) return slip(q, 'Then the pawn becomes a new queen.');
    return null;
  }

  // Nothing is lost, but nothing is won either.
  const back = list.find((y) => mTo(y) === t && mFlags(y) & F_CAP);
  if (cap && back !== undefined && Math.abs(V[cap] - V[mover]) < 1 && loss === 0) return slip(back, `Then the ${at(back)} takes back. That is only a fair swap.`);
  if (cap && back !== undefined && loss < 0 && aim) return slip(back, `Then the ${at(back)} takes back. You win a little, but there is something better.`);
  if (chk) {
    const free = (y: number) => { g.make(y); const n = g.legal().some((z) => mates(g, z)); g.undo(); return !n; };
    const y = list.find((z) => kind(g, mFrom(z)) === 6 && free(z)) ?? list.find((z) => kind(g, mFrom(z)) !== 6 && !(mFlags(z) & F_CAP) && free(z)) ?? list.find(free); if (y === undefined) return null;
    const k = kind(g, mFrom(y)), c = mFlags(y) & F_CAP;
    if (k === 6) return slip(y, c ? `That is check, but the king takes your ${name(g, mTo(y))} and gets away.` : `That is check, but the king gets away to ${sqName(mTo(y))}.`);
    return c ? null : slip(y, `That is check, but the ${NAMES[k]} steps in between.`);
  }
  if (prize >= 0 && g.b[prize] === was && !cap) {
    const y = list.find((z) => { if (mFrom(z) !== prize || mFlags(z) & F_CAP) return false; g.make(z); const n = retakes(g, mTo(z)).length; g.undo(); return !n; }); if (y !== undefined) return slip(y, `Now the ${name(g, prize)} gets away to ${sqName(mTo(y))}.`);
    const z = list.find((a) => { if (mFrom(a) === prize || g.attackers(prize, them).length) return false; g.make(a); const n = g.attackers(prize, them).includes(mTo(a)); g.undo(); return n; }); if (z !== undefined) return slip(z, at(z) === name(g, prize) ? `Now one ${at(z)} guards the other.` : `Now the ${at(z)} guards the ${name(g, prize)}.`);
  }
  if (aim?.mate && !mFlags(m)) {
    const y = list.find((z) => { g.make(z); const n = g.legal().some((a) => mates(g, a)); g.undo(); return !n; });
    if (y !== undefined) return slip(y, `That is not check, so ${who(them)} has time to help the king.`);
  }
  return null;
}

// ---- right moves ----
/** One thing that made a move strong. `rank` says how much it tells: the highest is shown first. */
interface Idea { rank: number; code: string; say: string; arrows?: string[]; marks?: Record<string, Mark> }
const cap1 = (t: string) => t[0].toUpperCase() + t.slice(1);
/** A second piece of the same kind is the other one. */
const pal = (a: string, first: string) => (a === first ? 'other ' : '') + a;
const list2 = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

/** Why a checkmate is a checkmate. The side to move is mated. */
function mateIdea(g: Chess, last: number): Idea {
  const him_ = g.turn, me = other(him_), K = g.king[him_], by = g.attackers(K, me), s = by.includes(last) ? last : by[0], k = kind(g, s), it = name(g, s);
  const round = [...new Set(RAYS[K].map((r) => r[0]).filter((q) => q !== undefined))], own = round.filter((q) => g.b[q] && side(g, q) === him_), home = him_ ? 7 : 0, ahead = round.filter((q) => (him_ ? q >> 3 < K >> 3 : q >> 3 > K >> 3));
  const arrows = by.map((q) => arrow(q, K, ':good')), base = { rank: 100, code: 'mate', arrows };
  if (by.length > 1) return { ...base, say: `Checkmate! ${name(g, by[0]) === name(g, by[1]) ? `Both ${name(g, by[0])}s` : `The ${name(g, by[0])} and the ${name(g, by[1])}`} give check together, and the king has nowhere to go.` };
  if (k === 2 && own.length === round.length) return { ...base, say: 'Checkmate! The king is shut in by his own pieces, and a knight can jump right over them.', marks: Object.fromEntries(own.map((q) => [sqName(q), 'look'])) };
  if (K >> 3 === home && s >> 3 === home && k > 3 && ahead.every((q) => own.includes(q))) return { ...base, say: `Checkmate on the back row! ${ahead.every((q) => kind(g, q) === 1) ? 'His own pawns' : 'His own pieces'} stand in the king's way, so he cannot step out.`, marks: Object.fromEntries(ahead.map((q) => [sqName(q), 'look'])) };
  const near = round.includes(s), guard = near ? g.attackers(s, me)[0] : undefined;
  if (guard !== undefined) return { ...base, say: `Checkmate! Your ${it} stands right next to the king. He cannot take ${him(k)}, because your ${pal(name(g, guard), it)} is guarding ${him(k)}.`, arrows: [...arrows, arrow(guard, s)] };
  // Which friend shuts the way out? Only named when nobody else does it.
  const out = round.filter((q) => !own.includes(q)), helper = new Map<number, number[]>();
  for (const q of out) { const a = through(g, q, K, me).filter((x) => x !== s); if (a.length === 1 && !through(g, q, K, me).includes(s)) helper.set(a[0], [...(helper.get(a[0]) ?? []), q]); }
  const best = [...helper].sort((a, b) => b[1].length - a[1].length)[0];
  if (best) return { ...base, say: `Checkmate! Your ${it} attacks the king, and your ${pal(name(g, best[0]), it)} ${best[1].length > 1 ? 'shuts the way out' : `guards ${sqName(best[1][0])}`}.`, arrows: [...arrows, ...best[1].slice(0, 2).map((q) => arrow(best[0], q))], marks: Object.fromEntries(best[1].map((q) => [sqName(q), 'look'])) };
  return { ...base, say: `Checkmate! Your ${it} attacks the king, and every square around him is blocked or guarded.`, marks: Object.fromEntries(out.map((q) => [sqName(q), 'look'])) };
}
/** Who attacks a square once the king has stepped off his own. */
function through(g: Chess, q: number, K: number, by: Color) { const p = g.b[K]; g.b[K] = 0; const a = g.attackers(q, by); g.b[K] = p; return a; }

/** What the first move of `line` does. `line` goes on with the answer and the next moves. The position is before the move. */
function ideas(g0: Chess, moves: string[]): Idea[] {
  const g = new Chess(g0.fen()), m = g.find(moves[0]); if (m === undefined) return [];
  const me = g.turn, them = other(me), f = mFrom(m), t = mTo(m), k = kind(g, f), mine = NAMES[k], ep = mFlags(m) & F_EP, cap = mFlags(m) & F_CAP ? (ep ? 1 : kind(g, t)) : 0, out: Idea[] = [], hot = g.inCheck();
  const b0 = Uint8Array.from(g.b), was = new Chess(g.fen()), guards0 = cap ? g.attackers(t, them) : [];
  const threat = (() => { if (hot) return null; g.makeNull(); const e = g.legal().filter((x) => mates(g, x)); const r = e.length ? { mate: true, sq: mTo(e[0]), from: mFrom(e[0]) } : null; g.undoNull(); return r; })();
  g.make(m); const chk = g.inCheck(), h = new Chess(g.fen()), left = g.legal();
  if (chk && !left.length) return [mateIdea(g, t)];
  const r = moves[1] ? g.find(moves[1]) : undefined, rf = r !== undefined ? mFrom(r) : -1, rt = r !== undefined ? mTo(r) : -1; let m2: number | undefined, prize = 0, g2: Chess | null = null, mate2 = false;
  if (r !== undefined) { g.make(r); g2 = new Chess(g.fen()); m2 = moves[2] ? g.find(moves[2]) : undefined; if (m2 !== undefined) { prize = mFlags(m2) & F_CAP ? (mFlags(m2) & F_EP ? 1 : kind(g, mTo(m2))) : 0; g.make(m2); mate2 = g.inCheck() && !g.legal().length; g.undo(); } g.undo(); }
  const to2 = m2 !== undefined ? mTo(m2) : -1, from2 = m2 !== undefined ? mFrom(m2) : -1, add = (rank: number, code: string, say: string, arrows: string[] = [], marks: Record<string, Mark> = {}) => out.push({ rank, code, say, arrows, marks });
  const gain = profit(g0, moves), given = r !== undefined && rt === t && (mFlags(r) & F_CAP) !== 0 && V[k] > V[cap], one = left.length === 1, Them = cap1(who(them));

  // What was won by the very last move is won by taking it, whatever else that move attacks.
  const sum = r === undefined && V[cap] >= 3 ? 15 : 0;
  // A capture that costs nothing, or little.
  if (cap && !mPromo(m)) {
    const back = left.filter((x) => mTo(x) === t), looks = h.attackers(t, them);
    if (!back.length && V[cap] >= 1) {
      const king = looks.find((q) => kind(h, q) === 6), other_ = looks.find((q) => kind(h, q) !== 6), mateSoon = mate2;
      if (!looks.length) add(cap === 1 ? 24 : mateSoon ? 40 : 70 + sum, 'free', guards0.length ? `Your ${mine} took the ${NAMES[cap]}, and nobody can take back.` : `Nobody was guarding the ${NAMES[cap]}, so your ${mine} could take ${him(cap)} for free.`, [arrow(f, t, ':good')]);
      else if (other_ !== undefined && king === undefined) { const x = pinner(h, other_); if (x !== null) add(72 + sum, 'pinned', `The ${NAMES[cap]} looked safe, but it was not. The ${name(h, other_)} cannot take back, because then ${kind(h, other_) === 5 ? 'her' : 'its'} king would be in check from your ${name(h, x)}.`, [arrow(f, t, ':good'), arrow(x, h.king[them])], { [sqName(other_)]: 'look' }); else if (chk) add(50, 'free', `Your ${mine} took the ${NAMES[cap]} with check, and nobody can take back.`, [arrow(f, t, ':good')]); }
      else if (king !== undefined && other_ === undefined) { const gd = through(h, t, king, me).filter((q) => q !== t)[0]; if (gd !== undefined) add(66 + sum, 'kingcannot', `Only the king was guarding the ${NAMES[cap]}. He cannot take back, because your ${pal(name(h, gd), mine)} is guarding your ${mine}.`, [arrow(f, t, ':good'), arrow(gd, t)]); }
    }
    // Who takes back walks into a checkmate.
    const ends = back.map((x) => { h.make(x); const z = h.legal().find((y) => mates(h, y)); const e = z === undefined ? null : ([mFrom(z), mTo(z), pal(name(h, mFrom(z)), mine)] as const); h.undo(); return e; }), e0 = ends[0];
    if (e0 && ends.every((e) => e && e[2] === e0[2] && e[1] === e0[1]) && rt !== t) add(76, 'bait', `You took the ${NAMES[cap]}. If ${who(them)} takes back, your ${e0[2]} gives checkmate on ${sqName(e0[1])}.`, [arrow(f, t, ':good'), arrow(e0[0], e0[1])]);
    else if (back.length && V[cap] > V[k]) add(68, 'trade', `A ${NAMES[cap]} is worth more than a ${mine}. Even if ${who(them)} takes back, you win.`, [arrow(f, t, ':good')]);
    else if (back.length && !swaps(h, t)) {
      const again = back.map((x) => { h.make(x); const z = retakes(h, t).map((q) => name(h, mFrom(q))); h.undo(); return z; }).reduce((a, z) => a.filter((q) => z.includes(q)))[0];
      if (again) add(67, 'count', `You took the ${NAMES[cap]}. If ${who(them)} takes back, your ${pal(again, mine)} takes again.`, [arrow(f, t, ':good')]);
    }
  }
  if (mPromo(m)) { const safe = !left.some((x) => mTo(x) === t), q = NAMES[mPromo(m)]; add(chk && mPromo(m) !== 5 ? 74 : safe ? 64 : 30, 'promo', `Your pawn reached the last row and became a ${q}${safe ? ', and nobody can take ' + him(mPromo(m)) : ''}.`, [arrow(f, t, ':good')]); }

  // Two things at once.
  const good_ = r === undefined || gain >= 1, H = hits(h, t).filter((q) => !(mPromo(m) && kind(h, q) === 1)), won = r !== undefined && prize && from2 === t && H.includes(to2) && rt !== to2;
  if (H.length > 1 && good_ && (won || r === undefined)) {
    const a = won && kind(h, H[0]) !== 6 && H[0] !== to2 ? to2 : H[0], b = won && a !== to2 ? to2 : H.find((q) => q !== a)!, [A, B] = [NAMES[kind(h, a)], NAMES[kind(h, b)]];
    add(80, 'fork', A === B ? `Your ${mine} attacks two ${A}s at the same time. Only one can be saved.` : `Your ${mine} attacks the ${pal(A, mine)} and the ${pal(B, mine)} at the same time. ${A === 'king' && (won || sure(h, t, b)) ? `The king must be saved first, so you win the ${pal(B, mine)}.` : 'Only one can be saved.'}`, [arrow(t, a, ':good'), arrow(t, b, ':good')], { [sqName(a)]: 'look', [sqName(b)]: 'look' });
  }
  // A line that opens.
  for (let s = 0; s < 64; s++) if (s !== t && h.b[s] && side(h, s) === me && kind(h, s) > 2 && kind(h, s) < 6 && !(mFlags(m) & F_CASTLE)) {
    const S = name(h, s), new_ = [...Array(64).keys()].filter((q) => h.b[q] && side(h, q) === them && h.attackers(q, me).includes(s) && between(s, q).includes(f) && !was.attackers(q, me).includes(s)); if (!new_.length) continue;
    const K = new_.find((q) => kind(h, q) === 6), T = new_.find((q) => q === to2 && from2 === s && prize && rt !== q);
    if (K !== undefined) { const two = h.attackers(K, me).length > 1; add(two ? 90 : 82, two ? 'double' : 'disco', two ? `Your ${mine} and your ${pal(S, mine)} both give check. The king cannot stop two checks at once, so he has to move.` : `Your ${mine} stepped aside, and the ${S} behind ${him(k)} gives check.${prize && from2 === t ? ` That gave your ${mine} time to take the ${NAMES[prize]}.` : ''}`, [arrow(s, K, ':good'), ...(two ? [arrow(t, K, ':good')] : prize && from2 === t && rt !== to2 ? [arrow(t, to2)] : [])]); }
    else if (T !== undefined && kind(h, T) !== 1) add(81, 'disco', `Your ${mine} moved out of the way${chk ? ' with check' : ''}, and suddenly your ${S} attacks the ${pal(name(h, T), S)}.`, [arrow(s, T, ':good')], { [sqName(T)]: 'look' });
  }
  // Two pieces on one line.
  if (k > 2 && k < 6 && r !== undefined) {
    const a = rf, b = h.b[a] && h.attackers(a, me).includes(t) ? behind(h, t, a) : null;
    if (b !== null && from2 === t && to2 === b && prize > 1 && rt !== b && !between(t, b).includes(rt)) { const A = name(h, a), B = name(h, b), C = A === B ? B : pal(B, mine); add(84, 'skewer', `Your ${mine} attacks the ${pal(A, mine)}, and the ${C} is standing behind ${A === B ? 'it' : him(kind(h, a))}. When the ${A} ${A === B ? 'in front ' : ''}moves away, you take the ${A === B ? 'one behind' : C}.`, [arrow(t, b, ':good')], { [sqName(a)]: 'look', [sqName(b)]: 'look' }); }
  }
  if (prize > 1 && m2 !== undefined && h.b[to2] && rf !== to2 && rt !== to2) {
    const x = pinner(h, to2); if (x !== null && h.attackers(to2, me).length) add(83, 'pin', `The ${NAMES[prize]} was stuck. If ${he(prize)} moved, ${prize === 5 ? 'her' : 'its'} king would be in check from your ${name(h, x)}. So you could win ${him(prize)}.`, [arrow(x, h.king[them], ':good')], { [sqName(to2)]: 'look' });
    else if (k > 2 && k < 6 && from2 === t) { const q = behind(h, t, to2); if (q !== null && V[kind(h, q)] > prize && h.attackers(to2, me).includes(t)) add(78, 'pin', `The ${NAMES[prize]} cannot run away. If ${he(prize)} moves, your ${mine} takes the ${name(h, q)} behind ${him(prize)}.`, [arrow(t, q, ':good')], { [sqName(to2)]: 'look' }); }
  }
  // The last move of a line shows what comes next: somebody who cannot leave, somebody behind the king, somebody with nowhere to go.
  if (r === undefined && !(cap && V[cap] >= 3)) {
    const K = h.king[them], back = K >= 0 && chk && k > 2 && k < 6 ? behind(h, t, K) : null;
    if (back !== null && V[kind(h, back)] > 1 && sure(h, t, back)) add(82, 'skewer', `Your ${mine} gives check. ${h.legal().every((m) => mFrom(m) === K) ? 'The king has to step aside, and then' : 'If the king steps aside,'} you take the ${pal(name(h, back), mine)} behind him.`, [arrow(t, back, ':good')], { [sqName(back)]: 'look' });
    else for (let q = 0; q < 64; q++) if (h.b[q] && side(h, q) === them && V[kind(h, q)] >= 3) {
      const x = kind(h, q), Q = pal(NAMES[x], mine);
      if (k > 2 && pinner(h, q) === t && left.every((y) => { h.make(y); const can = h.legal(t).some((z) => mTo(z) === q && mFlags(z) & F_CAP); h.undo(); return can; }) && sure(h, t, q)) add(82, 'pin', `The ${Q} is stuck. If ${he(x)} moves, ${x === 5 ? 'her' : 'its'} king is in check from your ${mine}. So you can win ${him(x)}.`, [arrow(t, K, ':good')], { [sqName(q)]: 'look' });
      else if (!chk && h.attackers(q, me).includes(t) && !was.attackers(q, me).length && caught(h, q) && sure(h, t, q)) add(76, 'trapped', `The ${NAMES[x]} is attacked, and ${he(x)} has no safe square to run to.`, [arrow(t, q, ':good')], { [sqName(q)]: 'look' });
    }
  }
  // The guard goes first.
  if (m2 !== undefined && prize && h.b[to2] && b0[to2] === h.b[to2] && rt !== to2) {
    const X = NAMES[prize], free = !g2!.attackers(to2, them).length;
    if (cap && guards(was, t, to2) && free && to2 !== t) add(79, 'guard', `The ${NAMES[cap]} was guarding the ${cap === prize ? 'other ' : ''}${X}. You took the guard first, and then nobody protected the ${cap === prize ? 'other one' : X}.`, [arrow(f, t, ':good'), arrow(from2, to2)], { [sqName(to2)]: 'look' });
    if (r !== undefined && rf !== to2 && guards(h, rf, to2) && !g2!.attackers(to2, them).includes(rt) && kind(h, rf) !== 6 && (given || chk)) add(77, 'lure', `The ${name(h, rf)} had to guard the ${X}. Your ${mine} pulled ${him(kind(h, rf))} away, and then you took the ${X}.`, [arrow(from2, to2, ':good')], { [sqName(to2)]: 'look' });
  }
  if (given && g2 && m2 !== undefined) {
    const R = NAMES[kind(h, rf)], must = one ? 'had to take' : 'took', end = mate2 ? `your ${name(g2, from2)} gave checkmate` : prize ? `your ${name(g2, from2)} took the ${prize === kind(h, rf) && to2 === rt ? `${R}` : NAMES[prize]}${mPromo(m2) ? ` and became a ${NAMES[mPromo(m2)]}` : ''}` : mPromo(m2) ? `your pawn became a ${NAMES[mPromo(m2)]}` : '';
    if (cap && !mate2 && to2 === t && prize === k && gain >= V[cap] && moves[3]?.slice(2, 4) !== sqName(t)) add(73, 'swap', `You took the ${NAMES[cap]}. Then the ${mine}s were swapped, so the ${NAMES[cap]} was free.`, [arrow(f, t, ':good')]);
    else if (end && (mate2 || V[prize] + (mPromo(m2) ? 8 : 0) >= 3)) add(mate2 ? 88 : 73, 'gift', `${cap ? `You took the ${NAMES[cap]} and gave up your ${mine} for it.` : `You gave up your ${mine} on purpose.`} The ${R} ${must} ${him(k)}, and then ${end}.`, [arrow(from2, to2, ':good')]);
  }
  // Caught, chased or stopped.
  if (prize > 1 && from2 >= 0 && h.b[to2] && !chk && V[prize] >= 3 && h.attackers(to2, me).length && !was.attackers(to2, me).length && kind(h, to2) !== 6 && caught(h, to2)) add(71, 'trapped', `The ${NAMES[prize]} is attacked, and ${he(prize)} has no safe square to run to.`, [arrow(h.attackers(to2, me)[0], to2, ':good')], { [sqName(to2)]: 'look' });
  if (mate2 && !given) add(60, 'net', chk ? (one ? `Your check left ${who(them)} only one move. Then your ${name(g2!, from2)} gave checkmate.` : `First a check with the ${mine}, then checkmate with the ${name(g2!, from2)}.`) : cap ? `You took the ${NAMES[cap]}, and ${who(them)} could not stop the checkmate that came next.` : `No check, but a strong quiet move. ${Them} could not stop the checkmate that came next.`, [arrow(from2, to2, ':good')]);
  if (chk && prize > 1 && !mate2 && gain >= Math.min(V[prize], 3)) add(54, 'chase', `First a check, so ${who(them)} had to save the king. That gave your ${name(g2!, from2)} time to take the ${NAMES[prize]}.`, [arrow(from2, to2, ':good')]);
  if (threat && !chk) { const now = left.length && !left.some((x) => mates(h, x)); if (now) add(m2 === undefined || !prize ? 65 : 35, 'stop', `${Them} wanted to give checkmate on ${sqName(threat.sq)}. ${k === 6 ? 'Your king got away in time.' : `Your ${mine} stopped it.`}`, [arrow(threat.from, threat.sq, ':bad')]); }
  return out.sort((a, b) => b.rank - a.rank);
}
/** What the whole line brings, in pawns. */
function profit(g0: Chess, moves: string[]) { const g = new Chess(g0.fen()), me = g.turn, a = worth(g, me); for (const u of moves) if (!g.play(u)) break; return worth(g, me) - a; }
/** Our rook, bishop or queen that nails the piece on `q` to its own king, if there is one. */
function pinner(g: Chess, q: number): number | null { const c = side(g, q), K = g.king[c]; if (K < 0 || !g.b[q]) return null; const r = line(K, q); if (!r || between(K, q).some((x) => g.b[x])) return null; for (const x of r.slice(r.indexOf(q) + 1)) if (g.b[x]) return side(g, x) !== c && kind(g, x) < 6 && g.attackers(q, other(c)).includes(x) ? x : null; return null; }
/** Whatever the other side does best, the piece on `t` can take the one on `q` next, and gains by it. */
function sure(g: Chess, t: number, q: number) { const was = worth(g, other(g.turn)); return answers(g).list.every((m) => { g.make(m); const y = g.legal(t).find((x) => mTo(x) === q && mFlags(x) & F_CAP); let up = false; if (y !== undefined) { g.make(y); const at = g.stack.length; nodes = 5000; try { up = -calm(g, -9999, 9999, 0) > was; } catch (e) { if (!(e instanceof Enough)) throw e; while (g.stack.length > at) g.undo(); } g.undo(); } g.undo(); return up; }); }
const guards = (g: Chess, s: number, q: number) => !!g.b[s] && g.attackers(q, side(g, s)).includes(s);
/** Every step of the piece on `q` loses it. The other side is to move. */
function caught(g: Chess, q: number) { const L = g.legal(q); return L.every((m) => { if (V[kind(g, mTo(m))] >= V[kind(g, q)]) return false; const v = V[kind(g, q)], got = mFlags(m) & F_CAP ? V[kind(g, mTo(m))] : 0; g.make(m); const lost = g.legal().some((x) => { if (mTo(x) !== mTo(m)) return false; const pay = V[kind(g, mFrom(x))]; g.make(x); const re = g.legal().some((y) => mTo(y) === mTo(x)); g.undo(); return v - got - (re ? pay : 0) > 0; }); g.undo(); return lost; }); }
/** What changes hands over the whole line, in words. */
function harvest(g0: Chess, moves: string[]): Idea | null {
  const g = new Chess(g0.fen()), me = g.turn, got: number[] = [], lost: number[] = []; let queen = false;
  for (const u of moves) { const m = g.find(u); if (m === undefined) return null; if (mFlags(m) & F_CAP) (g.turn === me ? got : lost).push(mFlags(m) & F_EP ? 1 : kind(g, mTo(m))); if (mPromo(m) && g.turn === me) queen = true; g.make(m); }
  const sum = (a: number[]) => a.reduce((n, x) => n + V[x], 0); for (const x of [...lost]) { const i = got.indexOf(x); if (i >= 0) { got.splice(i, 1); lost.splice(lost.indexOf(x), 1); } }
  const big = (a: number[]) => (a.length === 2 && a[0] === a[1] ? `two ${NAMES[a[0]]}s` : list2([...a].sort((x, y) => V[y] - V[x]).map((x) => `a ${NAMES[x]}`)));
  if (queen) return { rank: 20, code: 'sum', say: 'In the end your pawn becomes a queen.' };
  if (sum(got) - sum(lost) >= 1 && got.length && got.length < 3) return { rank: 20, code: 'sum', say: lost.length ? (lost.length < 3 ? `In the end you win ${big(got)} and give only ${big(lost)}.` : '') : got.length === 1 && got[0] === 1 ? 'In the end you win a pawn.' : `In the end you win ${big(got)}.` };
  return null;
}
/** Only kings and pawns are left. */
const bare = (g: Chess) => g.b.every((x) => !x || (x & 7) === 1 || (x & 7) === 6);
const steps = (a: number, b: number) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));
/** With kings and pawns alone, the king himself has to do the work. Where does he go, and why there? */
function kingWalk(g0: Chess, moves: string[]): Idea | null {
  const g = new Chess(g0.fen()), me = g.turn, them = other(me), K0 = g.king[me], prey = (q: number) => g.b[q] === 1 + them * 8, near = (a: number) => Math.min(9, ...[...Array(64).keys()].filter(prey).map((q) => steps(a, q)));
  if (!bare(g) || mFrom(g.find(moves[0]) ?? 0) !== K0) return null; const far = near(K0); let ate = -1;
  for (const [i, u] of moves.entries()) { const m = g.find(u); if (m === undefined || (i % 2 === 0 && mFrom(m) !== g.king[me])) return null; if (i % 2 === 0) ate = mFlags(m) & F_CAP ? mTo(m) : -1; g.make(m); }
  if (g.turn !== them) return null; const K = g.king[me], E = g.king[them], idea = (rank: number, say: string, q = -1): Idea => ({ rank, code: 'walk', say, arrows: q >= 0 ? [arrow(K, q, ':good')] : [], marks: { [sqName(q >= 0 ? q : K)]: 'look' } });
  if (ate >= 0) return moves.length > 2 ? idea(32, `Your king walked to the pawn on ${sqName(ate)} and took it. The other king could not guard it.`) : null;
  const alone = [...Array(64).keys()].find((q) => prey(q) && steps(K, q) === 1 && !g.attackers(q, them).length && sure(g, K, q));
  if (alone !== undefined) return idea(32, `Your king walks to the pawn on ${sqName(alone)}. The other king is too far away to guard it.`, alone);
  const face = ((K & 7) === (E & 7) || K >> 3 === E >> 3) && steps(K, E) === 2;
  if (face && g.legal().every((m) => mFrom(m) === E)) return idea(31, `The kings stand face to face, and it is ${who(them)}'s turn. So the other king has to step aside.`);
  return near(K) < far || near(K) === 1 ? idea(18, 'With only kings and pawns left, a king is a strong helper. Your king walks up to the pawns.') : null;
}
/**
 * Why the right moves work: the best reason in the whole answer, and the half move (0, 2, 4 ...) it belongs to.
 * `moves` starts with the child's first move. Null when there is nothing clear to say.
 */
export function whyRight(g0: Chess, moves: string[]): (Why & { at: number; code: string }) | null {
  const g = new Chess(g0.fen()); let best: (Idea & { at: number }) | null = null;
  for (let i = 0; i < moves.length; i += 2) {
    const x = ideas(g, moves.slice(i))[0]; if (x && (!best || x.rank > best.rank + (best.code === 'gift' || best.rank > 60 ? 15 : 0))) best = { ...x, at: i };
    if (!g.play(moves[i]) || (moves[i + 1] && !g.play(moves[i + 1]))) break;
  }
  if (!best || best.rank < 30) { const w = kingWalk(g0, moves), h = harvest(g0, moves), x = w && w.rank > 30 ? w : h?.say ? h : w; if (x && (!best || x.rank > best.rank - 5)) best = { ...x, at: moves.length - 1 }; }
  return best && best.say ? { say: best.say, arrows: best.arrows, marks: best.marks, at: best.at, code: best.code } : null;
}
/** The first hint: what to look for in this position, without naming the piece. `moves` is what is left of the answer. */
export function clue(g0: Chess, moves: string[]): string | null {
  const g = new Chess(g0.fen()), m = g.find(moves[0]); if (m === undefined) return null;
  const x = ideas(g, moves)[0], them = other(g.turn), cap = mFlags(m) & F_CAP ? (mFlags(m) & F_EP ? 1 : kind(g, mTo(m))) : 0, hot = g.inCheck(); g.make(m); const chk = g.inCheck(), k = kind(g, mTo(m)); g.undo();
  const at = chk && cap ? 'Look at the moves that take something and give check.' : chk ? 'Look at every check.' : cap ? 'Look at everything you can take.' : null, They = cap1(who(them));
  switch (x?.code) {
    case 'mate': {
      const checks = g.legal().filter((y) => { g.make(y); const c = g.inCheck(); g.undo(); return c; }), n = checks.length, only = checks.filter((y) => mates(g, y)).length === 1;
      return n === 1 ? 'There is only one check. Can you see it?' : !only ? 'Look at every check. After which one can the king not run any more?' : n < 6 ? `You can give check in ${['two', 'three', 'four', 'five'][n - 2]} ways. Only one is checkmate. Where can the king run?` : 'You can give check in many ways, but only one is checkmate. Where can the king run?';
    }
    case 'free': case 'pinned': case 'kingcannot': case 'bait': return cap > 1 ? `One of ${who(them)}'s pieces is not safe. Which one can you take?` : at;
    case 'trade': return 'Can a small piece of yours take a bigger one?';
    case 'fork': return k === 6 ? 'Your king can attack two things at once.' : 'Can one piece attack two things at the same time?';
    case 'skewer': return 'Two pieces stand on one line. Can you attack the one in front?';
    case 'pin': return `One of ${who(them)}'s pieces is stuck, because something bigger stands behind it.`;
    case 'disco': case 'double': return 'One of your pieces is hiding behind another. Move the one in front, and see what happens!';
    case 'guard': return `Something is protected by only one guard. Can you take that guard?`;
    case 'lure': return `A guard is very busy. Can you make it leave its place?`;
    case 'gift': return `Be brave! Sometimes you give something up to get more. ${at ?? ''}`.trim();
    case 'promo': return 'One of your pawns is nearly home.';
    case 'trapped': return `One of ${who(them)}'s pieces has nowhere to run. Can you attack it?`;
    case 'net': case 'chase': return at ?? 'No check this time. Which quiet move shuts the king in?';
    case 'stop': return hot ? 'Your king is in check. Find the safest way out.' : `Careful! ${They} wants to give checkmate. How can you stop it?`;
    default: {
      if (hot) return 'Your king is in check. Which way out is best?'; if (at) return at;
      const u = moves[0], runs = k === 1 && moves.some((v, i) => i > 1 && i % 2 === 0 && v[4]);
      return runs ? 'One of your pawns wants to run. Which one can nobody stop?' : k === 6 && bare(g) ? (kingWalk(g, [u])?.rank === 31 ? 'Can your king stand face to face with the other king?' : 'Only kings and pawns are left. Where does your king want to go?') : null;
    }
  }
}

/** One half move of an answer that is shown again: the position after it, and what to say about it. */
export interface Scene { fen: string; last: string; say: string; arrows?: string[]; marks?: Record<string, Mark> }
/** The whole answer, step by step. `moves` starts with the child's first move. */
export function retell(g0: Chess, moves: string[]): Scene[] {
  const g = new Chess(g0.fen()), me = g.turn, out: Scene[] = [];
  for (const [i, u] of moves.entries()) {
    const m = g.find(u); if (m === undefined) break;
    const mine = g.turn === me, f = mFrom(m), t = mTo(m), it = name(g, f), cap = mFlags(m) & F_CAP ? NAMES[mFlags(m) & F_EP ? 1 : kind(g, t)] : '', only = g.legal().length === 1, was = g.stack[g.stack.length - 1], x = mine ? ideas(g, moves.slice(i)).find((y) => y.rank > 30) : undefined, back = cap && was && mTo(was.m) === t;
    const what = mFlags(m) & F_CASTLE ? 'castles' : cap ? (back ? `takes back on ${sqName(t)}` : `takes the ${cap}`) : `goes to ${sqName(t)}`; g.make(m); const chk = g.inCheck();
    const plain = `${mine ? `Your ${it}` : `${only ? `${cap1(who(other(me)))} has only one move. The` : 'The'} ${it}`} ${what}${mPromo(m) ? ` and becomes a ${NAMES[mPromo(m)]}` : ''}${chk ? (cap ? ', and that is check' : ' and gives check') : ''}.`;
    out.push({ fen: g.fen(), last: u, say: x?.say ?? plain, arrows: x?.arrows, marks: x?.marks });
  }
  return out;
}
