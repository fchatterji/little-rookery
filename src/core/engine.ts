// A small alpha-beta chess engine. It runs in a worker and drives bots, hints and game review.
import { Chess, mFrom, mTo, mPromo, mFlags, F_CAP, type Color, type Variant } from './chess';

const VAL_MG = [0, 82, 337, 365, 477, 1025, 0], VAL_EG = [0, 94, 281, 297, 512, 936, 0];
// Piece-square ideas are generated from simple rules: centre, advancement, development, king shelter.
const MG: number[][] = [], EG: number[][] = [];
{
  const c = (s: number) => { const x = s & 7, y = s >> 3; return 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)); }; // 0 edge .. 3 centre
  const cx = (s: number) => 3.5 - Math.abs((s & 7) - 3.5);
  for (let k = 0; k < 7; k++) { MG[k] = []; EG[k] = []; }
  for (let s = 0; s < 64; s++) {
    const y = s >> 3, x = s & 7;
    MG[0][s] = EG[0][s] = 0;
    let p = 0;
    if (x === 3 || x === 4) p = [0, -18, 4, 24, 30, 36, 50, 0][y];
    else if (x === 2 || x === 5) p = [0, 0, 2, x === 2 ? 12 : 4, 12, 26, 60, 0][y];
    else p = [0, 4, 2, -2, 2, 14, 55, 0][y] + (x === 0 || x === 7 ? -6 : 0);
    MG[1][s] = p;
    EG[1][s] = [0, 2, 4, 10, 28, 70, 130, 0][y];
    MG[2][s] = -34 + c(s) * 17 + (y === 0 ? -16 : 0) + (y >= 3 && y <= 5 ? 10 : 0);
    EG[2][s] = -34 + c(s) * 15;
    MG[3][s] = -12 + c(s) * 8 + (y === 0 ? -14 : 0) + ((x === 1 || x === 6) && y === 1 ? 14 : 0);
    EG[3][s] = -10 + c(s) * 6;
    MG[4][s] = (y === 6 ? 24 : 0) + (y === 0 ? cx(s) * 6 - 8 : -4) + cx(s) * 2;
    EG[4][s] = y === 6 ? 14 : 4;
    MG[5][s] = -8 + c(s) * 4 + (y === 0 ? 4 : 0) + (y > 1 && y < 4 ? -4 : 0);
    EG[5][s] = -22 + c(s) * 16;
    MG[6][s] = y === 0 ? [22, 38, 16, -14, -6, -10, 36, 24][x] : y === 1 ? -22 - cx(s) * 6 : -55 - y * 6;
    EG[6][s] = -46 + c(s) * 26 + (y > 1 && y < 6 ? 6 : 0);
  }
}
const MGT = new Int16Array(16 * 64), EGT = new Int16Array(16 * 64);
for (let k = 1; k < 7; k++) for (let s = 0; s < 64; s++) {
  MGT[k * 64 + s] = VAL_MG[k] + MG[k][s]; EGT[k * 64 + s] = VAL_EG[k] + EG[k][s];
  MGT[(k + 8) * 64 + s] = -(VAL_MG[k] + MG[k][s ^ 56]); EGT[(k + 8) * 64 + s] = -(VAL_EG[k] + EG[k][s ^ 56]);
}
const PHASE = [0, 0, 1, 1, 2, 4, 0];
export const MATE = 30000;
const INF = 32000;
const PASS = [0, 5, 10, 20, 40, 75, 120, 0];
const pawnFile = [new Int8Array(10), new Int8Array(10)];
const pawnMost = [new Int8Array(10), new Int8Array(10)];

export function evaluate(g: Chess, variant: Variant, checks: number[]): number {
  const b = g.b;
  let mg = 0, eg = 0, ph = 0, matW = 0, matB = 0, bw = 0, bb = 0;
  const wf = pawnFile[0], bf = pawnFile[1], wm = pawnMost[0], bm = pawnMost[1];
  wf.fill(0); bf.fill(0); wm.fill(9); bm.fill(-1);
  for (let s = 0; s < 64; s++) {
    const p = b[s];
    if (!p) continue;
    const i = p * 64 + s, k = p & 7;
    mg += MGT[i]; eg += EGT[i]; ph += PHASE[k];
    if (k === 1) {
      const f = (s & 7) + 1, y = s >> 3;
      if (p < 8) { wf[f]++; if (y < wm[f]) wm[f] = y; } else { bf[f]++; if (y > bm[f]) bm[f] = y; }
    } else if (k === 3) { if (p < 8) bw++; else bb++; }
    if (k !== 6) { if (p < 8) matW += VAL_EG[k]; else matB += VAL_EG[k]; }
  }
  if (bw > 1) { mg += 28; eg += 45; }
  if (bb > 1) { mg -= 28; eg -= 45; }
  for (let s = 0; s < 64; s++) {
    const p = b[s], k = p & 7;
    if (k === 1) {
      const f = (s & 7) + 1, y = s >> 3;
      if (p < 8) {
        if (wf[f] > 1) { mg -= 6; eg -= 12; }
        if (!wf[f - 1] && !wf[f + 1]) { mg -= 12; eg -= 14; }
        if (bm[f] <= y && bm[f - 1] <= y && bm[f + 1] <= y) { mg += PASS[y] >> 1; eg += PASS[y]; }
      } else {
        if (bf[f] > 1) { mg += 6; eg += 12; }
        if (!bf[f - 1] && !bf[f + 1]) { mg += 12; eg += 14; }
        if (wm[f] >= y && wm[f - 1] >= y && wm[f + 1] >= y) { mg -= PASS[7 - y] >> 1; eg -= PASS[7 - y]; }
      }
    } else if (k === 4) {
      const f = (s & 7) + 1;
      if (p < 8) { if (!wf[f]) mg += bf[f] ? 12 : 24; } else if (!bf[f]) mg -= wf[f] ? 12 : 24;
    } else if (k === 6 && ph > 10) {
      // missing pawn shelter
      const f = (s & 7) + 1;
      let miss = 0;
      if (p < 8) { for (let j = f - 1; j <= f + 1; j++) if (j > 0 && j < 9 && !wf[j]) miss++; mg -= miss * 16; }
      else { for (let j = f - 1; j <= f + 1; j++) if (j > 0 && j < 9 && !bf[j]) miss++; mg += miss * 16; }
    }
  }
  if (ph > 24) ph = 24;
  let v = (mg * ph + eg * (24 - ph)) / 24;
  if (variant === 'pawnrace') return g.turn ? -eg : eg;
  // Push a lonely king to the edge and walk our king closer, so basic mates get finished.
  const kw = g.king[0], kb = g.king[1];
  if (kw >= 0 && kb >= 0) {
    const adv = matW - matB;
    if (Math.abs(adv) > 400 && Math.min(matW, matB) < 350) {
      const loser = adv > 0 ? kb : kw;
      const lx = loser & 7, ly = loser >> 3;
      const edge = Math.max(3 - lx, lx - 4) + Math.max(3 - ly, ly - 4);
      const near = 14 - (Math.abs((kw & 7) - (kb & 7)) + Math.abs((kw >> 3) - (kb >> 3)));
      let bonus = edge * 14 + near * 6;
      // bishop and knight: drive to the corner the bishop controls
      v += adv > 0 ? bonus : -bonus;
    }
    if (variant === 'hill') {
      const d = (k: number) => Math.max(Math.abs((k & 7) - 3.5), Math.abs((k >> 3) - 3.5));
      v += (d(kb) - d(kw)) * 60;
    }
  }
  if (variant === 'threecheck') { const w = [0, 90, 260, 900]; v += w[checks[0]] - w[checks[1]]; }
  if (!matW && !wf.some(Boolean) && v > 0) v = 0;
  return Math.round(g.turn ? -v : v);
}

const TT = 1 << 19;
const ttLo = new Int32Array(TT), ttHi = new Int32Array(TT), ttMove = new Int32Array(TT), ttScore = new Int16Array(TT), ttMeta = new Uint8Array(TT * 2);
const HILLSQ = new Set([27, 28, 35, 36]);

class Stop extends Error {}

export interface Line { move: string; score: number; mate?: number; pv: string[] }
export interface SearchOpts { depth?: number; ms?: number; multipv?: number; variant?: Variant; checks?: [number, number]; history?: string[] }

export class Engine {
  g = new Chess();
  nodes = 0;
  private end = 0;
  private hist = new Int32Array(16 * 64);
  private killers: number[][] = [];
  private variant: Variant = 'chess';
  private checks = [0, 0];

  clear() { ttLo.fill(0); ttHi.fill(0); ttMove.fill(0); }

  private order(ms: number[], tt: number, ply: number) {
    const b = this.g.b, k = this.killers[ply] || (this.killers[ply] = [0, 0]);
    const sc = new Array(ms.length);
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i];
      if (m === tt) sc[i] = 1e9;
      else if (mFlags(m) & F_CAP) sc[i] = 1e7 + (VAL_EG[b[mTo(m)] & 7] || 94) * 16 - VAL_EG[b[mFrom(m)] & 7];
      else if (mPromo(m)) sc[i] = 9e6 + mPromo(m);
      else if (m === k[0]) sc[i] = 8e6;
      else if (m === k[1]) sc[i] = 7e6;
      else sc[i] = this.hist[b[mFrom(m)] * 64 + mTo(m)];
    }
    return sc;
  }
  private next(ms: number[], sc: number[], i: number) {
    let j = i;
    for (let k = i + 1; k < ms.length; k++) if (sc[k] > sc[j]) j = k;
    if (j !== i) { const a = ms[i], c = sc[i]; ms[i] = ms[j]; sc[i] = sc[j]; ms[j] = a; sc[j] = c; }
    return ms[i];
  }

  private tick() { if ((++this.nodes & 2047) === 0 && Date.now() > this.end) throw new Stop(); }

  /** Variant wins for the side that just moved. */
  private variantLoss(ply: number): number | null {
    const g = this.g;
    if (this.variant === 'chess') return null;
    const mover = (1 - g.turn) as Color, last = g.stack[g.stack.length - 1];
    if (this.variant === 'hill') return HILLSQ.has(g.king[mover]) ? -MATE + ply : null;
    if (this.variant === 'pawnrace') return last && mPromo(last.m) ? -MATE + ply : null;
    return this.checks[mover] >= 3 ? -MATE + ply : null;
  }

  private quiesce(a: number, b: number, ply: number): number {
    this.tick();
    const g = this.g;
    const vl = this.variantLoss(ply);
    if (vl !== null) return vl;
    const chk = g.inCheck();
    let best = -INF;
    if (!chk) {
      best = evaluate(g, this.variant, this.checks);
      if (best >= b || ply > 60) return best;
      if (best > a) a = best;
    } else if (ply > 60) return evaluate(g, this.variant, this.checks);
    const ms = g.gen(!chk), sc = this.order(ms, 0, ply);
    let any = false;
    for (let i = 0; i < ms.length; i++) {
      const m = this.next(ms, sc, i);
      if (!chk && !mPromo(m)) {
        const gain = VAL_EG[g.b[mTo(m)] & 7] || 94;
        if (best + gain + 180 < a) continue;
        if (VAL_EG[g.b[mFrom(m)] & 7] > gain + 60 && this.badCapture(m)) continue;
      }
      if (!g.make(m)) continue;
      any = true;
      const v = -this.quiesce(-b, -a, ply + 1);
      g.undo();
      if (v > best) { best = v; if (v > a) a = v; if (a >= b) break; }
    }
    if (chk && !any) return -MATE + ply;
    return best;
  }

  /** Cheap test: capturing with a bigger piece on a square a pawn defends. */
  private badCapture(m: number): boolean {
    const g = this.g, t = mTo(m), them = (1 - g.turn) as Color;
    const p = g.attackers(t, them);
    return p.some((s) => (g.b[s] & 7) === 1) || (p.length > 0 && g.attackers(t, g.turn).length < 2);
  }

  private search(d: number, a: number, b: number, ply: number, nullOk: boolean): number {
    const g = this.g;
    if (ply > 0) {
      const vl = this.variantLoss(ply);
      if (vl !== null) return vl;
      if (g.half >= 100 || g.repetitions() > 1 || (this.variant === 'chess' && g.insufficient())) return 0;
    }
    const chk = g.inCheck();
    if (chk) d++;
    if (d <= 0) return this.quiesce(a, b, ply);
    this.tick();
    const i = g.lo & (TT - 1), a0 = a, pvNode = b - a > 1;
    let tt = 0;
    const key = this.variant === 'threecheck' ? g.hi ^ (this.checks[0] * 7919 + this.checks[1] * 104729) : g.hi;
    if (ttLo[i] === g.lo && ttHi[i] === key) {
      tt = ttMove[i];
      if (ply && !pvNode && ttMeta[i * 2] >= d) {
        let s = ttScore[i]; const f = ttMeta[i * 2 + 1];
        if (s > MATE - 200) s -= ply; else if (s < -MATE + 200) s += ply;
        if (f === 1 || (f === 2 && s >= b) || (f === 3 && s <= a)) return s;
      }
    }
    const hasPieces = this.variant === 'chess' && this.hasPieces(g.turn);
    let stat = 0;
    if (!chk && !pvNode) {
      stat = evaluate(g, this.variant, this.checks);
      if (d <= 3 && stat - 110 * d >= b && Math.abs(b) < MATE - 200) return stat;
      if (nullOk && d >= 3 && hasPieces && stat >= b) {
        g.makeNull();
        const v = -this.search(d - 3 - (d > 6 ? 1 : 0), -b, -b + 1, ply + 1, false);
        g.undoNull();
        if (v >= b) return v > MATE - 200 ? b : v;
      }
    }
    const ms = g.gen(), sc = this.order(ms, tt, ply);
    let best = -INF, bm = 0, n = 0;
    for (let k = 0; k < ms.length; k++) {
      const m = this.next(ms, sc, k);
      const quiet = !(mFlags(m) & F_CAP) && !mPromo(m);
      if (!g.make(m)) continue;
      n++;
      const gives = g.inCheck();
      const mover = 1 - g.turn;
      if (gives) this.checks[mover]++;
      let v: number;
      try {
        if (n === 1) v = -this.search(d - 1, -b, -a, ply + 1, true);
        else {
          let r = 0;
          if (d >= 3 && quiet && !gives && !chk && n > 3) r = 1 + (n > 10 ? 1 : 0) + (d > 6 && n > 6 ? 1 : 0);
          else if (d <= 2 && quiet && !gives && !chk && !pvNode && n > 8 && stat + 150 * d < a) { continue; }
          v = -this.search(d - 1 - r, -a - 1, -a, ply + 1, true);
          if (v > a && (r || v < b)) v = -this.search(d - 1, -b, -a, ply + 1, true);
        }
      } finally { if (gives) this.checks[mover]--; g.undo(); }
      if (v > best) {
        best = v; bm = m;
        if (v > a) a = v;
        if (a >= b) {
          if (quiet) {
            const K = this.killers[ply];
            if (K[0] !== m) { K[1] = K[0]; K[0] = m; }
            const h = g.b[mFrom(m)] * 64 + mTo(m);
            this.hist[h] = Math.min(this.hist[h] + d * d, 1e6);
          }
          break;
        }
      }
    }
    if (!n) return chk ? -MATE + ply : 0;
    let s = best;
    if (s > MATE - 200) s += ply; else if (s < -MATE + 200) s -= ply;
    ttLo[i] = g.lo; ttHi[i] = key; ttMove[i] = bm; ttScore[i] = s;
    ttMeta[i * 2] = Math.max(0, d); ttMeta[i * 2 + 1] = best >= b ? 2 : best > a0 ? 1 : 3;
    return best;
  }

  private hasPieces(c: Color) { const b = this.g.b; for (let s = 0; s < 64; s++) { const k = b[s] & 7; if (k > 1 && k < 6 && b[s] >> 3 === c) return true; } return false; }

  private pvFrom(m: number, max = 8): string[] {
    const g = this.g, out = [g.uci(m)];
    let n = 0;
    if (!g.make(m)) return out;
    n++;
    while (n < max) {
      const i = g.lo & (TT - 1);
      if (ttLo[i] !== g.lo || ttHi[i] !== g.hi || !ttMove[i]) break;
      const mv = ttMove[i];
      if (!g.legal(mFrom(mv)).includes(mv) || g.repetitions() > 1) break;
      out.push(g.uci(mv)); g.make(mv); n++;
    }
    while (n--) g.undo();
    return out;
  }

  /** Scores are from the side to move. */
  think(fen: string, o: SearchOpts = {}): Line[] {
    const g = this.g;
    g.load(fen);
    if (o.history) for (const u of o.history) if (!g.play(u)) break;
    // Scores remembered from one kind of game are wrong for another.
    if (this.variant !== (o.variant ?? 'chess')) this.clear();
    this.variant = o.variant ?? 'chess';
    this.checks = [...(o.checks ?? [0, 0])];
    this.nodes = 0;
    this.killers = [];
    this.hist.fill(0);
    this.end = Date.now() + (o.ms ?? 500);
    const stackLen = g.stack.length, saved = [...this.checks];
    let ms = g.legal();
    if (!ms.length) return [];
    const want = Math.min(o.multipv ?? 1, ms.length);
    let lines: Line[] = ms.map((m) => ({ move: g.uci(m), score: 0, pv: [g.uci(m)] })).slice(0, want);
    const sc0 = this.order(ms, 0, 0);
    ms = ms.map((m, i) => [m, sc0[i]]).sort((x, y) => y[1] - x[1]).map((x) => x[0]);
    try {
      for (let d = 1; d <= (o.depth ?? 40); d++) {
        const res: { m: number; v: number; pv: string[] }[] = [];
        for (const m of ms) {
          const worst = res.length < want ? -INF : res[res.length - 1].v;
          g.make(m);
          const gives = g.inCheck(), mover = 1 - g.turn;
          if (gives) this.checks[mover]++;
          let v: number;
          if (worst === -INF) v = -this.search(d - 1, -INF, INF, 1, true);
          else { v = -this.search(d - 1, -worst - 1, -worst, 1, true); if (v > worst) v = -this.search(d - 1, -INF, -worst, 1, true); }
          if (gives) this.checks[mover]--;
          g.undo();
          if (v > worst || res.length < want) {
            res.push({ m, v, pv: this.pvFrom(m) });
            res.sort((x, y) => y.v - x.v);
            if (res.length > want) res.pop();
          }
        }
        lines = res.map((r) => ({ move: g.uci(r.m), score: r.v, mate: r.v > MATE - 200 ? Math.ceil((MATE - r.v) / 2) : r.v < -MATE + 200 ? -Math.ceil((MATE + r.v) / 2) : undefined, pv: r.pv }));
        const top = res.map((r) => r.m);
        ms = [...top, ...ms.filter((m) => !top.includes(m))];
        if (want === 1 && ms.length === 1 && d > 3) break;
        if (lines.every((l) => l.mate !== undefined && Math.abs(l.mate) * 2 <= d)) break;
      }
    } catch (e) {
      if (!(e instanceof Stop)) throw e;
      while (g.stack.length > stackLen) g.undo();
      this.checks = saved;
    }
    return lines;
  }
}
