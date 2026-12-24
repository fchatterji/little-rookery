// Chess rules. Squares: a1 = 0, b1 = 1 ... h8 = 63.
// Pieces: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king; black adds 8.
// Positions without kings are allowed so lessons and mini-games can use them.

export type Color = 0 | 1; // 0 white, 1 black
export type Variant = 'chess' | 'hill' | 'threecheck' | 'pawnrace';

export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// Move packing: from | to << 6 | promotion << 12 | flags << 15
export const F_CAP = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8;
export const mFrom = (m: number) => m & 63;
export const mTo = (m: number) => (m >> 6) & 63;
export const mPromo = (m: number) => (m >> 12) & 7;
export const mFlags = (m: number) => m >> 15;
const pack = (f: number, t: number, p = 0, fl = 0) => f | (t << 6) | (p << 12) | (fl << 15);

const CH = '.PNBRQK..pnbrqk';
export const sqName = (s: number) => 'abcdefgh'[s & 7] + ((s >> 3) + 1);
export const sqOf = (n: string) => n.charCodeAt(0) - 97 + (n.charCodeAt(1) - 49) * 8;
export const pieceChar = (p: number) => CH[p];
export const pieceFromChar = (c: string) => CH.indexOf(c);
export const isLight = (s: number) => ((s & 7) + (s >> 3)) % 2 === 1;

// ---- attack tables ----
export const KN: number[][] = [], KG: number[][] = [];
export const RAYS: number[][][] = []; // 0-3 straight, 4-7 diagonal
export const PAWN_ATT: number[][][] = [[], []];
const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
for (let s = 0; s < 64; s++) {
  const x = s & 7, y = s >> 3;
  const at = (dx: number, dy: number) => (x + dx >= 0 && x + dx < 8 && y + dy >= 0 && y + dy < 8 ? s + dx + dy * 8 : -1);
  KN[s] = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]].map(([a, b]) => at(a, b)).filter((v) => v >= 0);
  KG[s] = D.map(([a, b]) => at(a, b)).filter((v) => v >= 0);
  RAYS[s] = D.map(([a, b]) => {
    const r: number[] = [];
    for (let i = 1; i < 8; i++) { const t = at(a * i, b * i); if (t < 0) break; r.push(t); }
    return r;
  });
  PAWN_ATT[0][s] = [at(-1, 1), at(1, 1)].filter((v) => v >= 0);
  PAWN_ATT[1][s] = [at(-1, -1), at(1, -1)].filter((v) => v >= 0);
}

// ---- zobrist (two 32-bit halves) ----
let seed = 0x2f6e2b1;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
const ZL = new Int32Array(16 * 64), ZH = new Int32Array(16 * 64);
for (let i = 0; i < ZL.length; i++) { ZL[i] = rnd(); ZH[i] = rnd(); }
const ZC = Array.from({ length: 16 }, () => [rnd(), rnd()]);
const ZE = Array.from({ length: 9 }, () => [rnd(), rnd()]);
const ZS = [rnd(), rnd()];

const CASTLE_MASK = new Uint8Array(64).fill(15);
CASTLE_MASK[4] = 12; CASTLE_MASK[0] = 13; CASTLE_MASK[7] = 14;
CASTLE_MASK[60] = 3; CASTLE_MASK[56] = 7; CASTLE_MASK[63] = 11;

interface Undo { m: number; cap: number; castle: number; ep: number; half: number; lo: number; hi: number }

export class Chess {
  b = new Uint8Array(64);
  turn: Color = 0;
  castle = 0; // 1 K, 2 Q, 4 k, 8 q
  ep = -1;
  half = 0;
  full = 1;
  king = [-1, -1];
  lo = 0;
  hi = 0;
  stack: Undo[] = [];

  constructor(fen: string = START) { this.load(fen); }

  load(fen: string) {
    const [pl, t = 'w', c = '-', e = '-', h = '0', f = '1'] = fen.trim().split(/\s+/);
    this.b.fill(0); this.king = [-1, -1]; this.stack = []; this.castle = 0;
    let x = 0, y = 7;
    for (const ch of pl) {
      if (ch === '/') { y--; x = 0; }
      else if (ch >= '1' && ch <= '8') x += +ch;
      else {
        const p = CH.indexOf(ch);
        if (p < 1 || x > 7 || y < 0) throw new Error('bad FEN');
        this.b[y * 8 + x] = p;
        if ((p & 7) === KING) this.king[p >> 3] = y * 8 + x;
        x++;
      }
    }
    this.turn = t === 'b' ? 1 : 0;
    const b = this.b;
    if (c.includes('K') && b[4] === 6 && b[7] === 4) this.castle |= 1;
    if (c.includes('Q') && b[4] === 6 && b[0] === 4) this.castle |= 2;
    if (c.includes('k') && b[60] === 14 && b[63] === 12) this.castle |= 4;
    if (c.includes('q') && b[60] === 14 && b[56] === 12) this.castle |= 8;
    this.ep = -1;
    if (/^[a-h][36]$/.test(e)) this.setEp(sqOf(e));
    this.half = +h || 0; this.full = +f || 1;
    this.hash();
  }

  /** Only keep an en passant square when a pawn could really use it, so repetition works. */
  private setEp(s: number) {
    const mine = this.turn === 0 ? 1 : 9;
    this.ep = PAWN_ATT[1 - this.turn][s].some((q) => this.b[q] === mine) ? s : -1;
  }

  private hash() {
    let l = 0, h = 0;
    for (let s = 0; s < 64; s++) if (this.b[s]) { l ^= ZL[this.b[s] * 64 + s]; h ^= ZH[this.b[s] * 64 + s]; }
    l ^= ZC[this.castle][0]; h ^= ZC[this.castle][1];
    const e = this.ep < 0 ? 8 : this.ep & 7;
    l ^= ZE[e][0]; h ^= ZE[e][1];
    if (this.turn) { l ^= ZS[0]; h ^= ZS[1]; }
    this.lo = l; this.hi = h;
  }

  fen(): string {
    let s = '';
    for (let y = 7; y >= 0; y--) {
      let n = 0;
      for (let x = 0; x < 8; x++) {
        const p = this.b[y * 8 + x];
        if (!p) n++; else { if (n) s += n; n = 0; s += CH[p]; }
      }
      if (n) s += n;
      if (y) s += '/';
    }
    const c = (this.castle & 1 ? 'K' : '') + (this.castle & 2 ? 'Q' : '') + (this.castle & 4 ? 'k' : '') + (this.castle & 8 ? 'q' : '') || '-';
    return `${s} ${this.turn ? 'b' : 'w'} ${c} ${this.ep < 0 ? '-' : sqName(this.ep)} ${this.half} ${this.full}`;
  }

  attacked(s: number, by: Color): boolean {
    const b = this.b, o = by << 3;
    for (const q of PAWN_ATT[1 - by][s]) if (b[q] === o + 1) return true;
    for (const q of KN[s]) if (b[q] === o + 2) return true;
    for (const q of KG[s]) if (b[q] === o + 6) return true;
    const R = RAYS[s];
    for (let d = 0; d < 8; d++) {
      const r = R[d];
      for (let i = 0; i < r.length; i++) {
        const p = b[r[i]];
        if (p) { if (p === o + 5 || p === o + (d < 4 ? 4 : 3)) return true; break; }
      }
    }
    return false;
  }

  /** Squares of `by` pieces that attack square s. */
  attackers(s: number, by: Color): number[] {
    const b = this.b, o = by << 3, out: number[] = [];
    for (const q of PAWN_ATT[1 - by][s]) if (b[q] === o + 1) out.push(q);
    for (const q of KN[s]) if (b[q] === o + 2) out.push(q);
    for (const q of KG[s]) if (b[q] === o + 6) out.push(q);
    RAYS[s].forEach((r, d) => {
      for (const q of r) { const p = b[q]; if (p) { if (p === o + 5 || p === o + (d < 4 ? 4 : 3)) out.push(q); break; } }
    });
    return out;
  }

  inCheck(c: Color = this.turn): boolean { return this.king[c] >= 0 && this.attacked(this.king[c], (1 - c) as Color); }

  /** Pseudo-legal moves. */
  gen(capsOnly = false, out: number[] = []): number[] {
    const b = this.b, us = this.turn, o = us << 3;
    for (let s = 0; s < 64; s++) {
      const p = b[s];
      if (!p || p >> 3 !== us) continue;
      const k = p & 7;
      if (k === PAWN) {
        const up = us ? -8 : 8, y = s >> 3, last = us ? 1 : 6, t = s + up;
        if (t >= 0 && t < 64 && !b[t]) {
          if (y === last) { out.push(pack(s, t, 5), pack(s, t, 2)); if (!capsOnly) out.push(pack(s, t, 4), pack(s, t, 3)); }
          else if (!capsOnly) {
            out.push(pack(s, t));
            if (y === (us ? 6 : 1) && !b[t + up]) out.push(pack(s, t + up, 0, F_DOUBLE));
          }
        }
        for (const q of PAWN_ATT[us][s]) {
          if (b[q] && b[q] >> 3 !== us) {
            if (y === last) { out.push(pack(s, q, 5, F_CAP), pack(s, q, 2, F_CAP), pack(s, q, 4, F_CAP), pack(s, q, 3, F_CAP)); }
            else out.push(pack(s, q, 0, F_CAP));
          } else if (q === this.ep) out.push(pack(s, q, 0, F_CAP | F_EP));
        }
      } else if (k === KNIGHT || k === KING) {
        const T = k === KNIGHT ? KN[s] : KG[s];
        for (let i = 0; i < T.length; i++) {
          const q = T[i];
          if (!b[q]) { if (!capsOnly) out.push(pack(s, q)); } else if (b[q] >> 3 !== us) out.push(pack(s, q, 0, F_CAP));
        }
        if (k === KING && !capsOnly && this.castle) {
          const base = us * 56, r = us ? this.castle >> 2 : this.castle, them = (1 - us) as Color;
          if (s === base + 4 && r & 3 && !this.attacked(s, them)) {
            if (r & 1 && !b[base + 5] && !b[base + 6] && b[base + 7] === o + 4 && !this.attacked(base + 5, them)) out.push(pack(s, base + 6, 0, F_CASTLE));
            if (r & 2 && !b[base + 3] && !b[base + 2] && !b[base + 1] && b[base] === o + 4 && !this.attacked(base + 3, them)) out.push(pack(s, base + 2, 0, F_CASTLE));
          }
        }
      } else {
        const R = RAYS[s], a = k === BISHOP ? 4 : 0, z = k === ROOK ? 4 : 8;
        for (let d = a; d < z; d++) {
          const r = R[d];
          for (let i = 0; i < r.length; i++) {
            const q = r[i];
            if (!b[q]) { if (!capsOnly) out.push(pack(s, q)); }
            else { if (b[q] >> 3 !== us) out.push(pack(s, q, 0, F_CAP)); break; }
          }
        }
      }
    }
    return out;
  }

  private put(s: number, p: number) { this.b[s] = p; this.lo ^= ZL[p * 64 + s]; this.hi ^= ZH[p * 64 + s]; }
  private take(s: number) { const p = this.b[s]; this.b[s] = 0; this.lo ^= ZL[p * 64 + s]; this.hi ^= ZH[p * 64 + s]; return p; }
  private flipState() {
    const c = ZC[this.castle], e = ZE[this.ep < 0 ? 8 : this.ep & 7];
    this.lo ^= c[0] ^ e[0]; this.hi ^= c[1] ^ e[1];
  }

  /** Plays a move without checking it. Returns false (and undoes it) if it leaves the king in check. */
  make(m: number): boolean {
    const f = mFrom(m), t = mTo(m), fl = mFlags(m), us = this.turn, pr = mPromo(m);
    const u: Undo = { m, cap: 0, castle: this.castle, ep: this.ep, half: this.half, lo: this.lo, hi: this.hi };
    this.flipState();
    if (fl & F_EP) u.cap = this.take(t + (us ? 8 : -8));
    else if (this.b[t]) { u.cap = this.take(t); if ((u.cap & 7) === KING) this.king[u.cap >> 3] = -1; }
    const p = this.take(f);
    this.put(t, pr ? pr + (us << 3) : p);
    if ((p & 7) === KING) {
      this.king[us] = t;
      if (fl & F_CASTLE) { if (t > f) this.put(f + 1, this.take(f + 3)); else this.put(f - 1, this.take(f - 4)); }
    }
    this.castle &= CASTLE_MASK[f] & CASTLE_MASK[t];
    this.half = u.cap || (p & 7) === PAWN ? 0 : this.half + 1;
    if (us) this.full++;
    this.turn = (1 - us) as Color;
    this.ep = -1;
    if (fl & F_DOUBLE) this.setEp((f + t) >> 1);
    this.flipState();
    this.lo ^= ZS[0]; this.hi ^= ZS[1];
    this.stack.push(u);
    if (this.king[us] >= 0 && this.attacked(this.king[us], this.turn)) { this.undo(); return false; }
    return true;
  }

  undo(): number {
    const u = this.stack.pop()!;
    const m = u.m, f = mFrom(m), t = mTo(m), fl = mFlags(m), us = (1 - this.turn) as Color;
    this.turn = us;
    if (us) this.full--;
    let p = this.b[t];
    if (mPromo(m)) p = 1 + (us << 3);
    this.b[t] = 0; this.b[f] = p;
    if (fl & F_EP) this.b[t + (us ? 8 : -8)] = u.cap;
    else if (u.cap) { this.b[t] = u.cap; if ((u.cap & 7) === KING) this.king[u.cap >> 3] = t; }
    if ((p & 7) === KING) {
      this.king[us] = f;
      if (fl & F_CASTLE) { if (t > f) { this.b[f + 3] = this.b[f + 1]; this.b[f + 1] = 0; } else { this.b[f - 4] = this.b[f - 1]; this.b[f - 1] = 0; } }
    }
    this.castle = u.castle; this.ep = u.ep; this.half = u.half; this.lo = u.lo; this.hi = u.hi;
    return m;
  }

  makeNull() {
    this.stack.push({ m: 0, cap: 0, castle: this.castle, ep: this.ep, half: this.half, lo: this.lo, hi: this.hi });
    this.flipState(); this.ep = -1; this.flipState();
    this.lo ^= ZS[0]; this.hi ^= ZS[1];
    this.turn = (1 - this.turn) as Color;
  }
  undoNull() {
    const u = this.stack.pop()!;
    this.turn = (1 - this.turn) as Color;
    this.ep = u.ep; this.half = u.half; this.lo = u.lo; this.hi = u.hi;
  }

  legal(from?: number): number[] {
    return this.gen().filter((m) => {
      if (from !== undefined && mFrom(m) !== from) return false;
      if (!this.make(m)) return false;
      this.undo();
      return true;
    });
  }

  /** How many times the current position has appeared, including now. */
  repetitions(): number {
    let n = 1;
    for (let i = this.stack.length - 1, k = this.half; i >= 0 && k > 0; i--, k--) if (this.stack[i].lo === this.lo && this.stack[i].hi === this.hi) n++;
    return n;
  }

  insufficient(): boolean {
    if (this.king[0] < 0 || this.king[1] < 0) return false;
    let minor = 0; const bc: number[] = [];
    for (let s = 0; s < 64; s++) {
      const k = this.b[s] & 7;
      if (k === PAWN || k === ROOK || k === QUEEN) return false;
      if (k === KNIGHT) minor++;
      if (k === BISHOP) { minor++; bc.push(+isLight(s)); }
    }
    return minor <= 1 || (bc.length === minor && bc.every((x) => x === bc[0]));
  }

  uci(m: number): string { return sqName(mFrom(m)) + sqName(mTo(m)) + (mPromo(m) ? 'nbrq'[mPromo(m) - 2] : ''); }

  find(uci: string): number | undefined {
    const list = this.legal(sqOf(uci));
    return list.find((m) => this.uci(m) === uci) ?? (uci.length === 4 ? list.find((m) => this.uci(m) === uci + 'q') : undefined);
  }

  /** Play a move given as "e2e4" / "e7e8q". Returns false when it is not legal. */
  play(uci: string): boolean { const m = this.find(uci); if (m === undefined) return false; this.make(m); return true; }

  san(m: number): string {
    const f = mFrom(m), t = mTo(m), fl = mFlags(m), p = this.b[f] & 7;
    let s = '';
    if (fl & F_CASTLE) s = t > f ? 'O-O' : 'O-O-O';
    else if (p === PAWN) {
      s = (fl & F_CAP ? 'abcdefgh'[f & 7] + 'x' : '') + sqName(t) + (mPromo(m) ? '=' + CH[mPromo(m)] : '');
    } else {
      const same = this.legal().filter((x) => mTo(x) === t && mFrom(x) !== f && (this.b[mFrom(x)] & 7) === p).map(mFrom);
      let d = '';
      if (same.length) d = same.every((q) => (q & 7) !== (f & 7)) ? sqName(f)[0] : same.every((q) => q >> 3 !== f >> 3) ? sqName(f)[1] : sqName(f);
      s = CH[p] + d + (fl & F_CAP ? 'x' : '') + sqName(t);
    }
    this.make(m);
    if (this.inCheck()) s += this.legal().length ? '+' : '#';
    this.undo();
    return s;
  }

  findSan(san: string): number | undefined {
    const n = (x: string) => x.replace(/[+#!?=]/g, '').replace(/0/g, 'O');
    return this.legal().find((m) => n(this.san(m)) === n(san));
  }
}

export type EndReason = 'checkmate' | 'stalemate' | 'repetition' | 'fifty' | 'material' | 'hill' | 'threecheck' | 'promotion' | 'captured' | 'blocked' | 'resign' | 'agreed';
export interface GameEnd { winner: Color | null; reason: EndReason }

const HILL = [27, 28, 35, 36];

/** Has the game finished? `checks` counts checks given by white and black (three-check only). */
export function gameEnd(g: Chess, variant: Variant = 'chess', checks: [number, number] = [0, 0]): GameEnd | null {
  const last = g.stack[g.stack.length - 1];
  const mover = (1 - g.turn) as Color;
  if (variant === 'pawnrace') {
    if (last && mPromo(last.m)) return { winner: mover, reason: 'promotion' };
    if (![...g.b].some((p) => p && p >> 3 === g.turn)) return { winner: mover, reason: 'captured' };
    if (!g.legal().length) return { winner: null, reason: 'blocked' };
    return null;
  }
  if (variant === 'hill' && HILL.includes(g.king[mover])) return { winner: mover, reason: 'hill' };
  if (variant === 'threecheck' && checks[mover] >= 3) return { winner: mover, reason: 'threecheck' };
  if (!g.legal().length) return g.inCheck() ? { winner: mover, reason: 'checkmate' } : { winner: null, reason: 'stalemate' };
  if (variant === 'chess' && g.insufficient()) return { winner: null, reason: 'material' };
  if (g.repetitions() >= 3) return { winner: null, reason: 'repetition' };
  if (g.half >= 100) return { winner: null, reason: 'fifty' };
  return null;
}

export function toPgn(startFen: string, moves: string[], tags: Record<string, string> = {}): string {
  const g = new Chess(startFen);
  const t = { ...tags };
  if (startFen !== START) { t.SetUp = '1'; t.FEN = startFen; }
  let s = Object.entries(t).map(([k, v]) => `[${k} "${v.replace(/"/g, "'")}"]`).join('\n') + '\n\n';
  moves.forEach((u, i) => {
    const m = g.find(u); if (m === undefined) return;
    if (!g.turn) s += `${g.full}. `; else if (!i) s += `${g.full}... `;
    s += g.san(m) + ' ';
    g.make(m);
  });
  return s + (tags.Result ?? '*');
}

/** Reads one PGN game. Comments, variations and move numbers are skipped. Throws on a move it cannot read. */
export function fromPgn(pgn: string): { fen: string; moves: string[] } {
  const fen = /\[FEN\s+"([^"]+)"\]/i.exec(pgn)?.[1] ?? START;
  let body = pgn.replace(/^\s*\[[^\]]*\]\s*$/gm, '').replace(/\{[^}]*\}/g, ' ').replace(/;.*$/gm, ' ');
  for (let prev = ''; prev !== body;) { prev = body; body = body.replace(/\([^()]*\)/g, ' '); }
  const g = new Chess(fen), moves: string[] = [];
  for (const tok of body.replace(/\$\d+/g, ' ').split(/\s+/)) {
    const w = tok.replace(/^\d+\.+/, '');
    if (!w || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(w)) continue;
    const m = g.findSan(w);
    if (m === undefined) throw new Error(`I can't read the move "${w.slice(0, 12)}"`);
    moves.push(g.uci(m)); g.make(m);
  }
  return { fen, moves };
}

/** Friendly sanity check for a set-up position. Returns a message, or null if it is playable. */
export function positionProblem(fen: string): string | null {
  let g: Chess;
  try { g = new Chess(fen); } catch { return "That position code isn't right."; }
  const n = (p: number) => [...g.b].filter((x) => x === p).length;
  if (n(6) !== 1 || n(14) !== 1) return 'Each side needs exactly one king.';
  for (let s = 0; s < 64; s++) if ((g.b[s] & 7) === PAWN && (s < 8 || s > 55)) return "Pawns can't stand on the first or last row.";
  if (g.inCheck((1 - g.turn) as Color)) return `It's ${g.turn ? 'black' : 'white'}'s turn, but the other king is already in check.`;
  return null;
}
