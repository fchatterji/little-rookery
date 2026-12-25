// Rounds for the board games of the training page. Nothing here knows about the screen, so tests can play thousands of rounds.
import { Chess, sqName, isLight, gameEnd, type Color } from './chess';
import { takes, NAME } from './spot';

export type Rnd = () => number;
const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';
const int = (r: Rnd, n: number) => Math.floor(r() * n), pick = <T>(r: Rnd, L: readonly T[]) => L[int(r, L.length)];
const at = (f: number, k: number) => (f >= 0 && f < 8 && k >= 0 && k < 8 ? k * 8 + f : -1);
const LINE = [[0, 1], [1, 0], [0, -1], [-1, 0]], SLANT = [[1, 1], [1, -1], [-1, -1], [-1, 1]], HOP = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const WAYS: Record<number, number[][]> = { 2: HOP, 3: SLANT, 4: LINE, 5: [...LINE, ...SLANT], 6: [...LINE, ...SLANT] };
/** Squares a lonely piece can go to in one move. `shut` squares are walls. */
export function goes(k: number, s: number, shut: Set<number>): number[] {
  const out: number[] = []; for (const [df, dr] of WAYS[k]) { let f = s & 7, r = s >> 3; for (;;) { f += df; r += dr; const q = at(f, r); if (q < 0 || shut.has(q)) break; out.push(q); if (k === 2 || k === 6) break; } } return out;
}
/** The shortest way as a list of squares with both ends, or null when there is none. */
export function way(k: number, a: number, b: number, shut: Set<number>): number[] | null {
  const from = new Map<number, number>([[a, -1]]); let Q = [a]; while (Q.length && !from.has(b)) { const N: number[] = []; for (const s of Q) for (const q of goes(k, s, shut)) if (!from.has(q)) { from.set(q, s); N.push(q); } Q = N; }
  if (!from.has(b)) return null; const P = [b]; while (P[0] !== a) P.unshift(from.get(P[0])!); return P;
}
const legs = (P: number[]) => P.slice(1).map((s, i) => sqName(P[i]) + sqName(s));
const board = (L: [number, number][], turn: Color = 0) => { const g = new Chess(EMPTY); for (const [p, s] of L) g.b[s] = p; const f = g.fen().split(' '); f[1] = turn ? 'b' : 'w'; return f.join(' '); };
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six'];

/** Choose the right answer. */
export interface Choice { t: 'choice'; fen: string; ask: string; options: string[]; answer: number; why: string; arrows: string[]; stars?: string[]; marks?: Record<string, 'good' | 'bad' | 'look'> }
/** Tap one square after another. `show` is the picture to remember first. */
export interface Taps { t: 'tap'; fen: string; show?: string; asks: { text: string; piece?: number; answer: string }[]; hide?: boolean; why: string; path?: string[] }
/** Move a piece: walk to the star without being seen, or eat everything. */
export interface Walk { t: 'walk'; kind: 'sneak' | 'snack'; fen: string; to?: string; min: number; ask: string; best: string[] }
export type Round = Choice | Taps | Walk;

// ---- how many moves to get there? ----
function steps(lv: number, r: Rnd): Choice {
  for (;;) {
    const k = lv === 1 ? pick(r, [4, 6]) : lv === 2 ? pick(r, [3, 5, 3]) : lv === 3 ? 2 : pick(r, [2, 3, 4, 5]), a = int(r, 64), b = int(r, 64); if (a === b) continue;
    const walls = new Set<number>(); if (lv === 4) while (walls.size < 7) { const s = int(r, 64); if (s !== a && s !== b) walls.add(s); }
    const never = k === 3 && isLight(a) !== isLight(b), P = never ? null : way(k, a, b, walls); if (!P && !never) continue; const n = P ? P.length - 1 : 0;
    if (n > (k === 3 ? 3 : 4) || (never && r() < (lv === 4 ? 0.85 : 0.5)) || (lv === 4 && !never && (n < 2 || n === way(k, a, b, new Set())!.length - 1)) || (lv === 1 && k === 6 && n < 2)) continue;
    const L = never || k === 3 ? ['1', '2', '3', 'Never'] : ['1', '2', '3', '4'], N = NAME[k];
    return { t: 'choice', fen: board([[k, a], ...[...walls].map((s): [number, number] => [1, s])]), stars: [sqName(b)], ask: `How many moves does the ${N} need to reach the star?`, options: L, answer: never ? 3 : n - 1, arrows: P ? legs(P) : [], why: never ? `This bishop lives on ${isLight(a) ? 'light' : 'dark'} squares. The star is on a ${isLight(b) ? 'light' : 'dark'} one!` : n === 1 ? `The ${N} gets there in one move.` : `The ${N} needs ${words[n]} moves. Follow the arrows.` };
  }
}
// ---- how many guards? ----
function guards(lv: number, r: Rnd): Choice {
  const want = int(r, 4);
  for (let t = 0; ; t++) {
    const k = pick(r, [2, 3, 4, 1]), s = 16 + int(r, 32), L: [number, number][] = [[k, s]], used = new Set([s]), put = (p: number) => { let q = int(r, 64); while (used.has(q) || ((p & 7) === 1 && (q < 8 || q > 55))) q = int(r, 64); used.add(q); L.push([p, q]); };
    for (const p of [1, 1, 2, 3, 4, 5, 6].slice(0, 3 + int(r, 4)).concat(pick(r, [2, 3, 4]))) put(p); if (lv > 1) for (const p of [2, 3, 4, 5, 1].slice(0, 2 + int(r, 3)).concat(pick(r, [2, 3, 4]))) put(p + 8);
    const g = new Chess(board(L, 1)), W = g.attackers(s, 0), B = g.attackers(s, 1), hid = [...W, ...B].some((q) => { const h = new Chess(g.fen()); h.b[q] = 0; return h.attackers(s, 0).length + h.attackers(s, 1).length !== W.length + B.length - 1; }); if (hid) continue;
    const N = `${NAME[k]} on ${sqName(s)}`, say = (S: number[]) => S.map((q) => sqName(q) + sqName(s)), mark = { [sqName(s)]: 'look' as const };
    if (lv < 3) { const S = lv === 1 ? W : B, n = S.length; if (n > 3 || (n !== want && t < 400)) continue; return { t: 'choice', fen: g.fen(), marks: mark, ask: lv === 1 ? `How many white pieces guard the ${N}?` : `How many black pieces attack the ${N}?`, options: ['0', '1', '2', '3'], answer: n, arrows: say(S).map((x) => x + (lv === 1 ? ':good' : ':bad')), why: lv === 1 ? (n ? `${words[n][0].toUpperCase() + words[n].slice(1)}! ${n === 1 ? 'This friend looks' : 'These friends look'} at the square.` : 'Nobody guards it. A lonely piece can be taken for free.') : n ? `${words[n][0].toUpperCase() + words[n].slice(1)}! Follow the ${n === 1 ? 'arrow' : 'arrows'}.` : 'Nobody attacks it. It can stay there.' }; }
    if (!B.length || !W.length) { if (t % 3) continue; } if (!B.length) continue; const lose = takes(g, s) > 0, need = want % 2 === 0; if (lose !== need && t < 400) continue;
    return { t: 'choice', fen: g.fen(), marks: mark, ask: `Black moves. Is the ${N} safe?`, options: ['Yes, it is safe', 'No, Black wins something'], answer: lose ? 1 : 0, arrows: [...say(B).map((x) => x + ':bad'), ...say(W).map((x) => x + ':good')], why: lose ? (!W.length ? 'It has no guard, so Black takes it for free.' : W.length < B.length ? `${B.length} attackers, but only ${W.length === 1 ? 'one guard' : W.length + ' guards'}.` : 'A small piece takes a big one. That is good for Black, even if you take back.') : W.length >= B.length ? 'Enough friends stand by. Black would lose more than he wins.' : 'The attackers are worth more than your piece. Taking would cost Black too much.' };
  }
}
// ---- check, checkmate or stalemate? ----
const VERDICT = ['Check', 'Checkmate', 'Stalemate', 'None of these'];
function verdict(lv: number, r: Rnd): Choice {
  let want = lv === 1 ? pick(r, [0, 0, 1, 1, 3]) : int(r, 4);
  for (let t = 1; ; t++) {
    if (t % 6000 === 0) want = (want + 1) % 4;
    const edge = want === 1 || want === 2 ? pick(r, [int(r, 8), 56 + int(r, 8), int(r, 8) * 8, int(r, 8) * 8 + 7]) : int(r, 64), used = new Set([edge]), L: [number, number][] = [[14, edge]], put = (p: number, near = false) => { let q = -1; for (let i = 0; i < 40 && (q < 0 || used.has(q) || ((p & 7) === 1 && (q < 8 || q > 55))); i++) q = near ? at((edge & 7) + int(r, 5) - 2, (edge >> 3) + int(r, 5) - 2) : int(r, 64); if (q < 0 || used.has(q)) return; used.add(q); L.push([p, q]); };
    put(6, r() < 0.6); put(pick(r, [5, 5, 4]), want === 1 && r() < 0.5); if (lv > 1 || r() < 0.5) put(pick(r, [4, 3, 2])); if (lv > 2) { put(pick(r, [1, 2, 3])); put(9, true); if (r() < 0.6) put(9, true); if (r() < 0.4) put(pick(r, [10, 11, 12])); } else if (r() < 0.3) put(9, true);
    if (L.filter((x) => x[0] === 6).length !== 1) continue; const g = new Chess(board(L, 1)); if (g.inCheck(0)) continue; const chk = g.inCheck(1), n = g.legal().length, a = chk ? (n ? 0 : 1) : n ? 3 : 2; if (a !== want) continue;
    const from = g.attackers(edge, 0).map((q) => `${sqName(q)}${sqName(edge)}:bad`), out = g.legal().slice(0, 1).map((m) => g.uci(m).slice(0, 4) + ':good');
    return { t: 'choice', fen: g.fen(), ask: 'Black moves. What is going on here?', options: lv === 1 ? [VERDICT[0], VERDICT[1], VERDICT[3]] : VERDICT, answer: lv === 1 && a === 3 ? 2 : a, arrows: a === 0 ? [...from, ...out] : a === 1 ? from : a === 3 ? out : [], marks: a === 2 ? { [sqName(edge)]: 'look' } : undefined, why: a === 0 ? 'The king is attacked, but there is a way out. Look at the green arrow.' : a === 1 ? 'The king is attacked, and nothing helps. The game is over.' : a === 2 ? 'No check, but Black has no move at all. That is a draw.' : 'No check, and Black can still move. The game goes on.' };
  }
}
// ---- remember the board ----
function memory(lv: number, r: Rnd): Taps {
  const kinds = [[6, 14, 5], [6, 14, 5, 12], [6, 14, 4, 13, 2], [6, 14, 5, 12, 3, 10]][lv - 1];
  for (;;) {
    const used = new Set<number>(), L = kinds.map((p): [number, number] => { let s = int(r, 64); while (used.has(s) || (p === 14 && beside([...used][0], s))) s = int(r, 64); used.add(s); return [p, s]; }), g = new Chess(board(L)); if (g.inCheck(0) || g.inCheck(1)) continue; // a red king would give his place away
    const order = [...L].sort(() => r() - 0.5).slice(0, lv + 1); return { t: 'tap', fen: board([]), show: board(L), hide: true, asks: order.map(([p, s]) => ({ text: `Where was the ${p > 8 ? 'black' : 'white'} ${NAME[p & 7]}?`, piece: p, answer: sqName(s) })), why: 'What a memory!' };
  }
}
const beside = (a: number, b: number) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3))) < 2;
// ---- walk in your head ----
const WORD: Record<string, string> = { '0,1': 'up', '0,-1': 'down', '1,0': 'right', '-1,0': 'left' };
function blind(lv: number, r: Rnd): Taps {
  for (;;) {
    const a = int(r, 64), P = [a], T: string[] = [], n = lv === 1 ? 2 : lv === 4 ? 3 : lv === 3 ? 2 : 3, knight = lv > 2;
    let was = -1; while (T.length < n) { let d: number[], c: number; if (knight) { d = pick(r, HOP); c = 1; } else { let i = int(r, 4); while (was >= 0 && i % 2 === was % 2) i = int(r, 4); was = i; d = LINE[i]; c = 1 + int(r, 3); } const s = P[P.length - 1], q = at((s & 7) + d[0] * c, (s >> 3) + d[1] * c); if (q < 0) break; P.push(q); if (knight) { const [f, k] = d, u = `${Math.abs(k)} ${k > 0 ? 'up' : 'down'}`, w = `${Math.abs(f)} ${f > 0 ? 'right' : 'left'}`; T.push(Math.abs(k) > 1 ? `${u} and ${w}` : `${w} and ${u}`); } else T.push(`${c} ${WORD[d.join()]}`); }
    if (T.length < n || new Set(P).size < P.length) continue; const who = knight ? 'knight' : 'rook', text = lv === 1 ? `The rook goes ${T.join(', then ')}. Where does it stop?` : `A ${who} stands on ${sqName(a)}. It goes ${T.join(', then ')}. Where is it now?`;
    return { t: 'tap', fen: lv === 1 ? board([[4, a]]) : board([]), asks: [{ text, answer: sqName(P[P.length - 1]) }], why: `Yes, ${sqName(P[P.length - 1])}! You saw it in your head.`, path: legs(P) };
  }
}
// ---- walk past the guards ----
export const seen = (fen: string, s: number) => new Chess(fen).attackers(s, 1);
function sneak(lv: number, r: Rnd): Walk {
  for (;;) {
    const k = [6, 4, pick(r, [3, 5]), 2][lv - 1], used = new Set<number>(), spot = () => { let s = int(r, 64); while (used.has(s)) s = int(r, 64); used.add(s); return s; }, a = spot(), b = spot(), G: [number, number][] = [2, 3, 4, 5].sort(() => r() - 0.5).slice(0, lv === 1 ? 2 : 3).map((p) => [p + 8, spot()]);
    const shut = new Set(G.map((x) => x[1])), bare = way(k, a, b, shut); if (!bare) continue; const danger = new Set<number>(shut); for (let s = 0; s < 64; s++) if (!shut.has(s) && seen(board([...G, [k, s]]), s).length) danger.add(s); if (danger.has(a) || danger.has(b)) continue;
    // Long pieces may cross a guarded square, they just must not stop there.
    const from = new Map<number, number>([[a, -1]]); let Q = [a]; while (Q.length && !from.has(b)) { const N: number[] = []; for (const s of Q) for (const q of goes(k, s, shut)) if (!danger.has(q) && !from.has(q)) { from.set(q, s); N.push(q); } Q = N; } if (!from.has(b)) continue; const P = [b]; while (P[0] !== a) P.unshift(from.get(P[0])!);
    const n = P.length - 1; if (n > 7 || n < (k === 6 ? 3 : k === 2 ? 3 : 2) || n <= bare.length - 1) continue;
    return { t: 'walk', kind: 'sneak', fen: board([[k, a], ...G]), to: sqName(b), min: n, ask: `Bring the ${NAME[k]} to the star. Do not stop where a black piece can take you!`, best: legs(P) };
  }
}
// ---- eat them all ----
/** Every order that eats everything, up to `cap`. */
export function feasts(k: number, a: number, food: number[], cap = 3): number[][] {
  const out: number[][] = [], F = new Set(food), P: number[] = [], bite = (s: number) => { const L: number[] = []; for (const [df, dr] of WAYS[k]) { let f = s & 7, r = s >> 3; for (;;) { f += df; r += dr; const q = at(f, r); if (q < 0) break; if (F.has(q)) { L.push(q); break; } if (k === 2 || k === 6) break; } } return L; };
  const run = (s: number) => { if (!F.size) { out.push([...P]); return; } for (const q of bite(s)) { if (out.length >= cap) return; F.delete(q); P.push(q); run(q); P.pop(); F.add(q); } }; run(a); return out;
}
function snack(lv: number, r: Rnd): Walk {
  for (;;) {
    const k = lv === 1 ? 4 : lv === 2 ? pick(r, [3, 4]) : lv === 3 ? 2 : pick(r, [5, 4, 2]), n = [3, 4, 4, 6][lv - 1], a = int(r, 64), P = [a]; while (P.length <= n) { const L = goes(k, P[P.length - 1], new Set()).filter((q) => !P.includes(q)); if (!L.length) break; P.push(pick(r, L)); } if (P.length <= n) continue;
    const food = P.slice(1), F = feasts(k, a, food, 4); if (!F.length || F.length > (lv === 1 ? 3 : 2)) continue; const first = new Set(food.filter((q) => { const rest = food.filter((x) => x !== q); return goes(k, a, new Set(rest)).includes(q); })); if (first.size < 2) continue;
    return { t: 'walk', kind: 'snack', fen: board([[k, a], ...food.map((s): [number, number] => [pick(r, s > 7 && s < 56 ? [9, 10, 11, 9] : [10, 11, 12]), s])]), min: n, ask: `Take all ${words[n]} pieces. Every move must take one!`, best: legs([a, ...F[0]]) };
  }
}
export const MAKE: Record<string, (lv: number, r: Rnd) => Round> = { steps, guards, verdict, memory, blind, sneak, snack };
export const LEVELS: Record<string, number> = { steps: 4, guards: 3, verdict: 3, memory: 4, blind: 4, sneak: 4, snack: 4, tour: 6 };
export const ROUNDS = 6;

// ---- the knight's tour ----
export const TOURS: { w: number; h: number; from: number }[] = [{ w: 3, h: 4, from: 0 }, { w: 4, h: 5, from: 0 }, { w: 5, h: 5, from: 0 }, { w: 5, h: 6, from: 0 }, { w: 6, h: 6, from: 0 }, { w: 8, h: 8, from: 0 }];
export const hopsOn = (w: number, h: number, s: number) => HOP.map(([a, b]) => [s % w + a, Math.floor(s / w) + b]).filter(([f, r]) => f >= 0 && f < w && r >= 0 && r < h).map(([f, r]) => r * w + f);
/** The rest of a tour from here, always trying the loneliest square first. Null when there is none, or none was found in time. */
export function finish(w: number, h: number, path: number[], budget = 60000): number[] | null {
  const been = new Set(path), P = [...path]; let left = budget; const free = (s: number) => hopsOn(w, h, s).filter((q) => !been.has(q));
  const run = (s: number): boolean => { if (P.length === w * h) return true; if (--left < 0) return false; for (const q of free(s).map((q) => [q, free(q).length]).sort((a, b) => a[1] - b[1])) { been.add(q[0]); P.push(q[0]); if (run(q[0])) return true; been.delete(q[0]); P.pop(); } return false; };
  return run(P[P.length - 1]) ? P.slice(path.length) : null;
}
