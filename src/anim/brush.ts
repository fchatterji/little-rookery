// Paints a character on a canvas, from a list that says what its drawing is made of (anim/ink.ts writes it). Works in a worker as well as on the page.
type M = [number, number, number, number, number, number];
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** A part that moves: how it stands by itself, the point it turns around, how much of it can be seen, and how it stands now ('' is not at all). */
export type Knot = [0, own: string, ox: number, oy: number, opacity: number, now: string];
/** One shape: a path, or numbers for an ellipse. */
export type Shape = [1, d: string | number[], fill: string, stroke: string, width: number, cap: CanvasLineCap, join: CanvasLineJoin, dash: number[], fillAlpha: number, strokeAlpha: number, rule: CanvasFillRule];
/** A knot holds everything until its 0. */
export type List = (Knot | Shape | 0)[];
/** What the page tells the painter. */
export interface Ink { id: number; cv?: HTMLCanvasElement | OffscreenCanvas; /** Pixels for each unit of the drawing, and the piece of it that is on the canvas. */ size?: [k: number, x: number, y: number, w: number, h: number]; list?: List; /** The same list as the one with this number had when it was new. */ like?: number; /** This list will be needed again. */ keep?: boolean; /** Number and value, in turns: a transform, or the way of a line. */ set?: (number | string)[]; end?: boolean }

const RAD = Math.PI / 180, mul = (p: M, q: M): M => [p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1], p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3], p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5]];
/** Reads a transform as it is written in CSS or in SVG. */
function read(s: string): M | null {
  let m: M | null = null; const all = /(\w+)\(([^)]*)\)/g; let x: RegExpExecArray | null;
  while ((x = all.exec(s))) {
    const v = x[2].split(/[\s,]+/).map(parseFloat), a = v[0] || 0; let n: M; const turn = (r: number): M => { const c = Math.cos(r), i = Math.sin(r); return [c, i, -i, c, 0, 0]; };
    if (x[1] === 'translate') n = [1, 0, 0, 1, a, v[1] || 0]; else if (x[1] === 'scale') n = [a, 0, 0, v[1] ?? a, 0, 0]; else if (x[1] === 'rotate') { n = turn(a * RAD); if (v.length > 2) n = mul(mul([1, 0, 0, 1, v[1], v[2]], n), [1, 0, 0, 1, -v[1], -v[2]]); }
    else if (x[1] === 'skewX') n = [1, 0, Math.tan(a * RAD), 1, 0, 0]; else if (x[1] === 'skewY') n = [1, Math.tan(a * RAD), 0, 1, 0, 0]; else if (x[1] === 'matrix') n = v as M; else continue;
    m = m ? mul(m, n) : n;
  }
  return m;
}
interface Node { knot: boolean; m: M | null; own: M | null; ox: number; oy: number; o: number; now: number; end: number; path: Path2D | null; s: Shape | null }
/** The same shapes come again and again: every fox has the same ears. */
const paths = new Map<string, Path2D>();
const pathOf = (d: string | number[]) => { const key = typeof d === 'string' ? d : d.join(); let p = paths.get(key); if (!p) { if (paths.size > 1500) paths.clear(); if (typeof d === 'string') p = new Path2D(d); else { p = new Path2D(); p.ellipse(d[0], d[1], d[2], d[3], 0, 0, Math.PI * 2); } paths.set(key, p); } return p; };

export class Brush {
  private c: Ctx; private all: Node[] = []; private k = 1; private x = 0; private y = 0;
  constructor(readonly cv: HTMLCanvasElement | OffscreenCanvas) { this.c = cv.getContext('2d') as Ctx; }
  /** Takes what is new. The picture is not painted yet. */
  take(o: Ink) {
    if (o.size) { const [k, x, y, w, h] = o.size, W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); this.k = k; this.x = x; this.y = y; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } }
    if (o.list) this.make(o.list); if (o.set) for (let i = 0; i < o.set.length; i += 2) this.put(o.set[i] as number, o.set[i + 1] as string);
  }
  private make(list: List) {
    const open: number[] = []; this.all = list.map((x, i) => {
      if (!x) { this.at.push(open.pop()!, i); return { knot: false, m: null, own: null, ox: 0, oy: 0, o: 1, now: 1, end: -1, path: null, s: null }; } if (x[0] === 1) return { knot: false, m: null, own: null, ox: 0, oy: 0, o: 1, now: 1, end: i, path: x[1] ? pathOf(x[1]) : null, s: x };
      open.push(i); return { knot: true, m: null, own: x[1] ? read(x[1]) : null, ox: x[2], oy: x[3], o: x[4], now: 1, end: i, path: null, s: null };
    }); for (let i = 0; i < this.at.length; i += 2) this.all[this.at[i]].end = this.at[i + 1]; this.at = []; list.forEach((x, i) => { if (x && !x[0]) this.put(i, x[5]); });
  }
  private at: number[] = [];
  private put(i: number, v: string) { const n = this.all[i]; if (!n) return; if (!n.knot) { n.o = v[0] === '!' ? 0 : 1; n.path = v ? new Path2D(n.o ? v : v.slice(1)) : null; return; } if (!v) { n.now = 0; return; } const cut = v.indexOf('|'), t = cut < 0 ? v : v.slice(0, cut); n.now = cut < 0 ? 1 : +v.slice(cut + 1); n.m = t ? read(t) : n.own; }
  paint() {
    const c = this.c, k = this.k, all = this.all, ms: M[] = [], os: number[] = []; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, this.cv.width, this.cv.height);
    let m: M = [k, 0, 0, k, -this.x * k, -this.y * k], o = 1, fill = '', stroke = '', width = -1, cap = '', join = '', dash = false; c.setTransform(...m); c.miterLimit = 4;
    for (let i = 0; i < all.length; i++) {
      const n = all[i];
      if (n.knot) { if (!n.now || !n.o) { i = n.end; continue; } ms.push(m); os.push(o); o *= n.now * n.o; const t = n.m; if (t) { const [a, b, d, e] = t, x = t[4] + n.ox - a * n.ox - d * n.oy, y = t[5] + n.oy - b * n.ox - e * n.oy; m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * d + m[2] * e, m[1] * d + m[3] * e, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; c.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); } continue; }
      if (!n.s) { m = ms.pop()!; o = os.pop()!; c.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); continue; }
      const s = n.s, p = n.path; if (!p) continue;
      if (s[2] && n.o) { if (s[2] !== fill) c.fillStyle = fill = s[2]; c.globalAlpha = o * s[8]; c.fill(p, s[10]); }
      if (s[3] && s[4]) { if (s[3] !== stroke) c.strokeStyle = stroke = s[3]; if (s[4] !== width) c.lineWidth = width = s[4]; if (s[5] !== cap) c.lineCap = cap = s[5]; if (s[6] !== join) c.lineJoin = join = s[6]; if (s[7].length || dash) { c.setLineDash(s[7]); dash = s[7].length > 0; } c.globalAlpha = o * s[9]; c.stroke(p); }
    }
  }
  free() { this.all = []; this.cv.width = this.cv.height = 1; }
}
/** All the characters of a page. What comes in one go is painted in one go. */
export class Painters {
  private all = new Map<number, Brush>(); private due = new Set<Brush>(); private lists = new Map<number, List>(); private last: { id: number; list: List } | null = null;
  take(o: Ink) {
    if (o.keep && this.last?.id === o.id) this.lists.set(o.id, this.last.list); if (o.like) o.list = this.lists.get(o.like); if (o.list) this.last = { id: o.id, list: o.list };
    let b = this.all.get(o.id); if (o.end) { b?.free(); if (b) this.due.delete(b); this.all.delete(o.id); return; } if (!b) { if (!o.cv) return; this.all.set(o.id, (b = new Brush(o.cv))); } b.take(o); this.due.add(b); }
  paint() { for (const b of this.due) b.paint(); this.due.clear(); }
}
