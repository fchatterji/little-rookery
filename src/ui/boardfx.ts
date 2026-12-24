// Everything that moves on the board. Board.tsx draws the position as it is, at once. After that this file compares it with
// the position before and shows the difference: only transforms and opacity, nothing that the next touch has to wait for.
import { KG, sqName, sqOf, type Chess, type Color } from '../core/chess';
import { landing, sfx } from '../core/sound';

type XY = [number, number];
type Ref<T> = { current: T | null };
/** Somewhere on the screen. */
export interface Place { getBoundingClientRect(): DOMRect }
interface Seen { s: number; p: number; at: XY; el: HTMLElement; art: Element | null }
export interface View {
  list: { key: number; p: number; s: number }[]; xy: (s: number) => XY; flip: boolean; pos: Chess;
  /** A new position instead of a move. */ fresh: boolean;
  last?: string | null; marks: Record<string, string>; stars: string[]; quiet: boolean; live: boolean; busy: boolean; up: number | null; own: boolean;
  /** Where a new piece comes from, and where the stars go. */ hand?: Ref<Place>; jar?: Ref<Place>; /** The place of a taken piece in the row beside the board. */ tray?: (p: number) => Element | null;
}
const soft = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)');
/** The child or the device asked for less movement. */
export const still = () => !!soft?.matches || document.documentElement.classList.contains('calm');

const place = ([x, y]: XY) => `translate(${x * 100}%,${y * 100}%)`;
/** The body of a piece on its square, in parts of a square. Always the same functions, so any two poses blend. */
const pose = (y = 0, turn = 0, w = 1, h = w, x = 0) => ({ transform: `translate(${x}%,${y}%) rotate(${turn}deg) scale(${w},${h})` });
const OWN = 'cubic-bezier(.3,.7,.3,1)', OTHER = 'cubic-bezier(.45,.05,.3,1)', HIT = 'cubic-bezier(.4,.1,.7,.8)', FALL = 'cubic-bezier(.5,0,.9,.6)', RISE = 'cubic-bezier(.15,.6,.4,1)', SPRING = 'cubic-bezier(.3,1.7,.5,1)';

const acts = new WeakMap<Element, Animation[]>();
function run(el: Element, frames: Keyframe[], o: KeyframeAnimationOptions, end?: () => void) {
  const a = el.animate(frames, o), list = acts.get(el) ?? []; list.push(a); acts.set(el, list);
  a.onfinish = a.oncancel = () => { const i = list.indexOf(a); if (i >= 0 && o.fill !== 'forwards') list.splice(i, 1); end?.(); }; return a;
}
const halt = (el: Element) => { const l = acts.get(el); acts.delete(el); l?.forEach((a) => a.cancel()); };
const busy = (el: Element) => !!acts.get(el)?.some((a) => a.playState === 'running' || a.pending);
function make(cls: string, to: Element, html = '') { const e = document.createElement('i'); e.className = cls; if (html) e.innerHTML = html; to.append(e); return e; }
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.500l2.900 6 6.600.8-4.900 4.500 1.300 6.500L12 17.100 6.100 20.300l1.300-6.500L2.500 9.300l6.600-.8z" fill="#ffc93c" stroke="#b57a00" stroke-width="1.300" stroke-linejoin="round"/></svg>';
const COLORS = ['#ffd23f', '#fff6c9', '#ff9f5a', '#8fe3c0', '#ffc93c', '#ffffff'];

/** Little stars from a button or a picture that was the right answer. */
export function cheer(el: Element | null | undefined, n = 12) {
  if (!el || still()) return; const r = el.getBoundingClientRect(), box = make('cheer', document.body);
  for (let i = 0; i < n; i++) {
    const b = make('bit', box), a = (i / n) * Math.PI * 2 + 0.3, ex = Math.cos(a), ey = Math.sin(a), x = r.left + r.width / 2 + (ex * r.width) / 2, y = r.top + r.height / 2 + (ey * r.height) / 2, z = 26 + Math.random() * 26; b.style.background = COLORS[i % 6];
    run(b, [{ transform: `translate(${x}px,${y}px) scale(.2)`, opacity: 1 }, { transform: `translate(${x + ex * z}px,${y + ey * z - 10}px) scale(1.1) rotate(90deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${x + ex * z * 1.3}px,${y + ey * z + 16}px) scale(.3) rotate(160deg)`, opacity: 0 }], { duration: 560 + Math.random() * 180, delay: i * 9, fill: 'forwards', easing: 'ease-out' });
  }
  setTimeout(() => box.remove(), 950);
}

/** The board that is on the screen now. The next step of a lesson takes over its pieces, so only what differs moves. */
let stage: { fx: BoardFx; list: View['list']; flip: boolean } | null = null;
export function prior(flip: boolean) {
  const s = stage; if (!s || s.flip !== flip || !(s.fx.root.isConnected || performance.now() - s.fx.left < 120)) return null; return s;
}

export class BoardFx {
  left = 0; private seen = new Map<number, Seen>(); private v: View | null = null; private scene: Element[] = []; private kept: Element[] = []; private drop: { key: number; at: XY } | null = null; private life = 0; private touched = 0; private held: HTMLElement | null = null; private tilt = 0; private rest = 0;
  constructor(public root: HTMLElement, private low: HTMLElement, private high: HTMLElement, from: BoardFx | null) { if (from) this.seen = new Map(from.seen); }

  private el = (key: number) => this.root.querySelector<HTMLElement>(`[data-k="${key}"]`);
  private body = (el: Element) => el.children[1];
  private on(s: number) { for (const w of this.seen.values()) if (w.s === s) return w; return undefined; }
  /** Takes away what belongs to the position before. */
  private clear() { this.scene.forEach((e) => e.remove()); this.kept.forEach(halt); this.scene = []; this.kept = []; }
  /** Where a piece is at this moment, also in the middle of a move. */
  private where(el: HTMLElement): XY | null { if (!busy(el)) return null; const m = new DOMMatrix(getComputedStyle(el).transform), w = el.offsetWidth || 1; return [m.m41 / w, m.m42 / w]; }

  gone() { this.clear(); clearTimeout(this.life); this.left = performance.now(); this.low.replaceChildren(); this.high.replaceChildren(); }

  /** Tells whether the child has a piece in the hand. */
  settle(live: boolean, busy: boolean) { if (!this.v) return; const wake = live && !this.v.live; this.v = { ...this.v, live, busy }; if (wake) this.breathe(); }

  // ---- what the finger does ----
  touch() { this.touched = performance.now(); }
  hold(key: number) { const el = this.el(key); if (!el) return; this.held = el; this.tilt = 0; const p = this.where(el); halt(el); halt(this.body(el)); halt(el.children[0]); if (p) el.style.transform = place(p); this.drop = null; }
  drag(at: XY, tilt: number) {
    const el = this.held; if (!el) return; el.style.transform = place(at); this.lean(Math.round(tilt / 5) * 5); clearTimeout(this.rest); this.rest = window.setTimeout(() => this.lean(0), 90);
  }
  /** It swings a little behind the finger, in few steps, so that it need not be drawn at every one. */
  private lean(deg: number) { if (deg === this.tilt) return; this.tilt = deg; this.held?.style.setProperty('--tilt', `${deg}deg`); }
  /** The finger let go. The piece stays there until the new position comes, or goes home. */
  release(key: number, at: XY, home: XY, refused: boolean) {
    const el = this.el(key); clearTimeout(this.rest); this.held = null; if (!el) return; el.style.removeProperty('--tilt'); this.drop = { key, at };
    const back = () => { if (this.drop?.key !== key) return; this.drop = null; el.style.transform = place(home); const far = Math.hypot(at[0] - home[0], at[1] - home[1]); if (still()) { run(el, [{ transform: place(at) }, { transform: place(home) }], { duration: 120 }); return; }
      this.fly(el, run(el, [{ transform: place(at) }, { transform: place(home) }], { duration: 190 + far * 22, easing: 'cubic-bezier(.3,.9,.35,1.06)' })); if (refused) this.no(key, 150 + far * 18); };
    if (refused || !this.v) back(); else setTimeout(back, 60);
  }
  /** "I cannot go there." */
  no(key: number, delay = 0) { const el = this.el(key); if (!el || still()) return; run(this.body(el), [pose(), pose(0, -7, 1, 1, -5), pose(0, 6, 1, 1, 4), pose(0, -4, 1, 1, -2), pose(0, 2), pose()], { duration: 340, delay, easing: 'ease-in-out' }); }
  private fly(el: HTMLElement, a: Animation) { el.style.zIndex = '4'; const f = a.onfinish, c = a.oncancel, done = (e: AnimationPlaybackEvent, g: typeof f) => { g?.call(a, e); if (!busy(el)) setTimeout(() => { if (!busy(el)) el.style.zIndex = ''; }, 90); }; a.onfinish = (e) => done(e, f); a.oncancel = (e) => done(e, c); }

  /** Shows why a position is mate, on a board that nobody has moved on. */
  show() { const v = this.v; if (!v || this.scene.length || v.pos.king[v.pos.turn] < 0 || v.pos.legal().length) return; this.caught(v, v.pos.king[v.pos.turn], v.pos.inCheck(), 120, still()); }

  // ---- a new picture of the board ----
  commit(v: View) {
    const old = this.seen, was = this.v, first = !was, now = new Map<number, Seen>(), moved: { key: number; w: Seen; n: Seen }[] = [], born: Seen[] = [], grown: { w: Seen; n: Seen }[] = []; let gone: Seen[] = [];
    this.v = v;
    for (const o of v.list) {
      const w = old.get(o.key), el = first || !w ? this.el(o.key)! : w.el, n: Seen = { s: o.s, p: o.p, at: v.xy(o.s), el, art: this.body(el).firstElementChild }; now.set(o.key, n);
      if (!w) born.push(n); else { if (w.at[0] !== n.at[0] || w.at[1] !== n.at[1]) moved.push({ key: o.key, w, n }); if (w.p !== n.p) grown.push({ w, n }); }
    }
    for (const [k, w] of old) if (!now.has(k)) gone.push(w);
    this.seen = now; if (!v.quiet) stage = { fx: this, list: v.list, flip: v.flip };
    const calm = still(), turned = !!was && was.flip !== v.flip, any = moved.length + born.length + gone.length + grown.length > 0; let land = 0;
    if (any || turned) this.clear();
    if (v.quiet) { if (first) return; if (!any) { this.told(was!, v, 0); return; } }
    if (turned || (any && (v.fresh || (first && !old.size)))) {
      if (!v.fresh) for (const m of moved) run(m.n.el, [{ transform: place(m.w.at) }, { transform: place(m.n.at) }], { duration: calm ? 120 : 420, easing: 'cubic-bezier(.5,0,.2,1)' });
      gone.forEach((g) => this.fade(g)); this.setUp(v.fresh ? [...born, ...moved.map((m) => m.n)] : born, calm, first);
    } else if (any) land = this.play(v, was, moved, born, gone, grown, calm);
    if (first) { if (!calm && !v.quiet) this.arrive(v); } else this.told(was!, v, land);
    if (any) this.drop = null; if (!v.quiet) this.breathe();
  }

  /** Pieces walk onto an empty board, like a wave from the child's side. */
  private setUp(born: Seen[], calm: boolean, first: boolean) {
    if (calm) { born.forEach((n) => run(n.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 120 })); return; }
    for (const n of born) {
      const d = (first ? 60 : 30) + n.at[0] * 24 + (7 - n.at[1]) * 17;
      run(n.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 110, delay: d, fill: 'backwards' });
      run(this.body(n.el), [{ ...pose(-58, 0, 0.92), easing: FALL }, { ...pose(0, 0, 1), offset: 0.55 }, { ...pose(0, 0, 1.1, 0.88), offset: 0.7 }, { ...pose(0, 0, 0.98, 1.04), offset: 0.85 }, pose()], { duration: 330, delay: d, fill: 'backwards' });
    }
    if (first && born.length > 15) sfx('setup');
  }
  /** Stars come up one by one when a task starts. */
  private arrive(v: View) { v.stars.forEach((s, i) => { const e = this.root.querySelector(`[data-sq="${s}"] .star`); if (e) run(e, [{ transform: 'scale(0) rotate(-50deg)' }, { transform: 'scale(1.25) rotate(8deg)', offset: 0.7 }, { transform: 'none' }], { duration: 340, delay: 160 + i * 70, fill: 'backwards', easing: 'ease-out' }); }); }

  private ghost(w: Seen, to = this.low) { const c = w.el.cloneNode(true) as HTMLElement; c.className = 'pc ghost'; c.removeAttribute('data-k'); c.removeAttribute('style'); c.style.transform = place(w.at); to.append(c); return c; }
  private fade(w: Seen, delay = 0) { const c = this.ghost(w); run(c, [{ opacity: 1 }, { opacity: 0 }], { duration: still() ? 90 : 170, delay, fill: 'both' }, () => c.remove()); }

  /** A piece that did not belong there goes back to the hand it came from. */
  private home(w: Seen, hand: Place, calm: boolean) {
    const h = hand.getBoundingClientRect(), r = this.root.getBoundingClientRect(), q = r.width / 8; if (calm || !h.width) { this.fade(w); return; }
    const c = this.ghost(w, this.high), to: XY = [(h.left + h.width / 2 - r.left) / q - 0.5, (h.top + h.height / 2 - r.top) / q - 0.5], time = Math.min(480, 230 + Math.hypot(to[0] - w.at[0], to[1] - w.at[1]) * 30);
    run(c, [{ transform: place(w.at) }, { transform: place(to) }], { duration: time, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }, () => c.remove()); run(this.body(c), [pose(), { ...pose(-26, -6, 1.1), offset: 0.4 }, pose(0, 0, h.width / q)], { duration: time, fill: 'forwards' });
  }

  /** One move, forwards or taken back. Returns after how many ms the piece is down. */
  private play(v: View, was: View | null, moved: { key: number; w: Seen; n: Seen }[], born: Seen[], gone: Seen[], grown: { w: Seen; n: Seen }[], calm: boolean): number {
    // Between two steps of a lesson nobody has moved: pieces just go to their new places.
    const step = !was, real = !step && moved.length + grown.length > 0 && !born.length && gone.length < 2, castle = moved.length === 2 && moved.some((m) => (m.n.p & 7) === 6 && Math.abs(m.w.at[0] - m.n.at[0]) >= 1) && moved.some((m) => (m.n.p & 7) === 4) && moved[0].n.p >> 3 === moved[1].n.p >> 3;
    let land = 0, kind = 0, hop = false, slide = false; const left = new Set(gone);
    for (const m of moved) {
      const { el, p } = m.n, k = p & 7, dropped = this.drop?.key === m.key, from = dropped ? this.drop!.at : this.where(el) ?? m.w.at, d = Math.hypot(m.n.at[0] - from[0], m.n.at[1] - from[1]), back = !!was && was.marks[sqName(m.w.s)] === 'bad';
      const prey = [...left].find((g) => g.s === m.n.s) ?? (k === 1 ? [...left].find((g) => (g.p & 7) === 1 && (g.s & 7) === (m.n.s & 7) && g.s >> 3 === m.w.s >> 3) : undefined); if (prey) left.delete(prey);
      const other = v.own ? 0 : 1, jump = !dropped && !step && (k === 2 || (castle && k === 4)), hit = !!prey && real, wait = castle && k === 4 ? 70 : 0;
      const time = calm ? 130 : dropped ? 110 : back ? 230 + 26 * d : 165 + 60 * other + (22 + 8 * other) * d + (jump ? 50 : 0) + (hit ? 30 : 0);
      halt(el); halt(this.body(el)); halt(el.children[0]);
      this.fly(el, run(el, [{ transform: place(from) }, { transform: place(m.n.at) }], { duration: time, delay: wait, fill: 'backwards', easing: calm ? 'ease-out' : back ? 'cubic-bezier(.4,0,.25,1)' : dropped ? OWN : hit ? HIT : jump ? 'cubic-bezier(.4,.2,.5,.9)' : other ? OTHER : OWN }));
      const t = calm ? 90 : dropped ? 45 : wait + time * (hit || jump ? 0.96 : 0.84); if (!castle || k === 6) { land = t; kind = k; hop = jump && k === 2; slide = !dropped && !jump && d > 1.5; }
      if (!calm) {
        const all = time + 150, a = time / all, up = m.key === v.up ? pose(-9, 0, 1.1) : pose(), high = jump ? 46 : hit ? 26 : back ? 3 : 5;
        run(this.body(el), dropped ? [pose(-6, 0, 1.25), { ...pose(0, 0, 1.12, 0.88), offset: 0.45 }, { ...pose(0, 0, 0.97, 1.04), offset: 0.72 }, pose()] : [{ ...up, easing: RISE }, { ...pose(-high, back ? 0 : jump ? -5 * Math.sign(from[0] - m.n.at[0] || 1) : 0, 1 + high / 330), offset: a * 0.52, easing: FALL }, { ...pose(), offset: a * 0.97 }, { ...pose(0, 0, hit || jump ? 1.15 : 1.05, hit || jump ? 0.82 : 0.95), offset: a + (1 - a) * 0.3 }, { ...pose(0, 0, 0.98, 1.03), offset: a + (1 - a) * 0.65 }, pose()], { duration: dropped ? 230 : all, delay: wait });
        if (jump || hit) run(el.children[0], [{ transform: 'none', opacity: 0.16 }, { transform: 'scale(.72)', opacity: 0.09, offset: 0.5 }, { transform: 'none', opacity: 0.16 }], { duration: time, delay: wait });
      }
      if (prey) { const box = real && !calm ? v.tray?.(prey.p) : null; if (real && !calm) this.fling(prey, [m.n.at[0] - m.w.at[0], m.n.at[1] - m.w.at[1]], t, box); else this.fade(prey, calm ? 40 : t * 0.7); }
    }
    for (const g of grown) if (real && !calm) this.promote(g.w, g.n, land);
    const hand = v.hand?.current;
    for (const g of left) { if (hand && !step) this.home(g, hand, calm); else if (calm || step || !moved.length) this.fade(g, step ? 30 : 0); else this.fade(g, 40); }
    for (const n of born) {
      const h = hand && !step && born.length === 1 ? hand.getBoundingClientRect() : null, r = h?.width ? this.root.getBoundingClientRect() : null;
      if (r && !calm) {
        const q = r.width / 8, from: XY = [(h!.left + h!.width / 2 - r.left) / q - 0.5, (h!.top + h!.height / 2 - r.top) / q - 0.5], far = Math.hypot(n.at[0] - from[0], n.at[1] - from[1]), time = Math.min(420, 170 + far * 30); land = time * 0.95; kind = n.p & 7;
        this.fly(n.el, run(n.el, [{ transform: place(from) }, { transform: place(n.at) }], { duration: time, easing: 'cubic-bezier(.4,.1,.5,.95)' }));
        run(this.body(n.el), [{ ...pose(0, 0, h!.width / q), easing: RISE }, { ...pose(-30, 0, 1.25), offset: 0.45, easing: FALL }, { ...pose(), offset: 0.78 }, { ...pose(0, 0, 1.14, 0.84), offset: 0.86 }, pose()], { duration: time * 1.28 });
      } else if (calm) run(n.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
      else { const d = moved.length ? Math.max(60, land * 0.6) : 0; if (!moved.length) { land = 120; kind = n.p & 7; } run(n.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: d, fill: 'backwards' }); run(this.body(n.el), [{ ...pose(-34, 0, 0.9), easing: FALL }, { ...pose(), offset: 0.5 }, { ...pose(0, 0, 1.09, 0.9), offset: 0.68 }, pose()], { duration: 260, delay: d, fill: 'backwards' }); }
    }
    // What the move did. A position taken back, or one that a lesson starts with, tells nothing.
    const say = land + (grown.length && real && !calm ? 470 : 0), c = v.pos.turn, king = v.pos.king[c], done = !step && !(was && moved.some((m) => was.marks[sqName(m.w.s)] === 'bad')) && king >= 0 && (real ? (moved[0]?.n ?? grown[0].n).p >> 3 !== c : born.length === 1 && !moved.length && !gone.length), check = done && v.pos.inCheck(), stuck = done && !v.pos.legal().length;
    if (!step && (moved.length || born.length === 1 || grown.length)) landing({ ms: land, kind, hop, castle, slide, taken: real && gone[0] ? gone[0].p & 7 : 0, check, promo: grown.length > 0 && real, say, fall: check && stuck ? say + 760 : undefined });
    if (stuck) this.caught(v, king, check, say, calm); else if (check && !calm) this.shiver(v, king, say);
    return land;
  }

  /** The taken piece sees it coming, is squashed, and tumbles away the way it was hit. */
  private fling(w: Seen, [dx, dy]: XY, t: number, box?: Element | null) {
    if (box?.getBoundingClientRect().width) { this.carry(w, dx, t, box); return; }
    const c = this.ghost(w), b = this.body(c), L = Math.hypot(dx, dy) || 1, x = dx / L, y = dy / L, side = x < -0.1 ? -1 : 1, all = t + 480, a = t / all, hit = a + (1 - a) * 0.14;
    // From the hit on it flies like a thrown ball: straight ahead, up and down again.
    const throwAt = (k: number) => ({ ...pose(y * 105 * k - 250 * k * (1 - k), side * 210 * k, 1 - 0.55 * k * k, 1 - 0.55 * k * k, (x * 125 + side * 12) * k), offset: hit + (1 - hit) * k });
    run(b, [pose(), { ...pose(0, side * 7, 1, 1, x * 7), offset: a * 0.72 }, { ...pose(0, side * 5, 1, 1, x * 9), offset: a * 0.96 }, { ...pose(0, 0, 1.28, 0.55), offset: a + (hit - a) * 0.6 }, ...[0, 0.15, 0.3, 0.45, 0.6, 0.8, 1].map(throwAt)], { duration: all, fill: 'forwards' });
    run(b, [{ opacity: 1 }, { opacity: 1, offset: hit + (1 - hit) * 0.55 }, { opacity: 0 }], { duration: all, fill: 'forwards' }, () => c.remove());
    run(c.children[0], [{ opacity: 0.16 }, { opacity: 0 }], { duration: 90, delay: t, fill: 'forwards' });
    this.bits(w.at, 6, t, 'puff'); if ((w.p & 7) > 3) run(this.root, [{ transform: 'none' }, { transform: 'translateY(.55%)', offset: 0.3 }, { transform: 'translateY(-.2%)', offset: 0.7 }, { transform: 'none' }], { duration: 170, delay: t });
  }
  /** Beside a game there is a row for the taken pieces: it is squashed, jumps up and lands there. */
  private carry(w: Seen, dx: number, t: number, box: Element) {
    const h = box.getBoundingClientRect(), r = this.root.getBoundingClientRect(), q = r.width / 8, to: XY = [(h.left + h.width / 2 - r.left) / q - 0.5, (h.top + h.height / 2 - r.top) / q - 0.5], c = this.ghost(w, this.high), b = this.body(c), small = h.width / q, side = dx < 0 ? -1 : 1, all = t + 90 + Math.min(620, 380 + Math.hypot(to[0] - w.at[0], to[1] - w.at[1]) * 30), a = t / all, up = (t + 90) / all;
    run(c, [{ transform: place(w.at) }, { transform: place(w.at), offset: up, easing: 'cubic-bezier(.5,.05,.5,1)' }, { transform: place(to) }], { duration: all, fill: 'forwards' }, () => c.remove());
    run(b, [pose(), { ...pose(0, side * 7, 1, 1, side * 6), offset: a * 0.96 }, { ...pose(0, 0, 1.28, 0.55), offset: up, easing: RISE }, { ...pose(-70, side * 200, 1.15), offset: up + (1 - up) * 0.4, easing: 'ease-in-out' }, pose(-36 * (1 - small), side * 360, small)], { duration: all, fill: 'forwards' });
    run(c.children[0], [{ opacity: 0.16 }, { opacity: 0 }], { duration: 90, delay: t, fill: 'forwards' });
    halt(box); run(box, [{ opacity: 0 }, { opacity: 0 }], { duration: all }); run(box, [{ transform: 'scale(1.5)' }, { transform: 'scale(.85)', offset: 0.5 }, { transform: 'none' }], { duration: 260, delay: all, easing: 'ease-out' });
    this.bits(w.at, 6, t, 'puff'); if ((w.p & 7) > 3) run(this.root, [{ transform: 'none' }, { transform: 'translateY(.55%)', offset: 0.3 }, { transform: 'translateY(-.2%)', offset: 0.7 }, { transform: 'none' }], { duration: 170, delay: t });
  }
  /** Small things that burst out of a square: dust or sparks. */
  private bits([x, y]: XY, n: number, delay: number, kind: 'puff' | 'spark' | 'glint', far = 1) {
    for (let i = 0; i < n; i++) {
      const b = make('bit ' + kind, kind === 'puff' ? this.low : this.high), a = (i / n) * Math.PI * 2 + Math.random() * 0.5, r = (kind === 'puff' ? 42 : 58) * far * (0.8 + Math.random() * 0.5), cx = Math.cos(a) * r, cy = Math.sin(a) * r * (kind === 'puff' ? 0.6 : 1); b.style.cssText = `left:${(x + 0.5) * 12.5}%;top:${(y + (kind === 'puff' ? 0.72 : 0.5)) * 12.5}%;${kind === 'puff' ? '' : `background:${COLORS[i % 6]}`}`;
      const own = kind === 'glint' ? 28.8 : 40, to = (k: number, z: number, turn = 0, dy = 0) => `translate(${((cx * k) / own) * 100}%,${((cy * k + dy) / own) * 100}%) rotate(${turn}deg) scale(${z})`; // in parts of its own size, see .bit
      run(b, kind === 'puff' ? [{ transform: to(0.2, 0.3), opacity: 0.95 }, { transform: to(1, 1), opacity: 0 }] : [{ transform: to(0.3, 0.2), opacity: 1 }, { transform: to(0.9, 1.1, 70), opacity: 1, offset: 0.5 }, { transform: to(1.15, 0.2, 150, 14), opacity: 0 }], { duration: kind === 'puff' ? 380 : 520 + Math.random() * 220, delay, fill: 'forwards', easing: 'cubic-bezier(.15,.7,.4,1)' }, () => b.remove());
    }
  }
  /** The pawn is lifted into the light, and somebody else comes down. */
  private promote(w: Seen, n: Seen, t: number) {
    const old = document.createElement('div'); old.className = 'bd'; if (w.art) old.append(w.art.isConnected ? w.art.cloneNode(true) : w.art); n.el.append(old);
    run(old, [pose(), { ...pose(-6, 0, 1.05), offset: 0.35 }, { ...pose(-44, 0, 0.72, 1.15), offset: 0.75 }, pose(-70, 0, 0.1, 1.3)], { duration: 280, delay: t, fill: 'both', easing: 'ease-in' }); run(old, [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 280, delay: t, fill: 'both' }, () => old.remove());
    const b = this.body(n.el); run(b, [{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], { duration: t + 190, fill: 'backwards' });
    run(b, [{ ...pose(-90, 0, 0.3), easing: 'cubic-bezier(.3,.2,.6,1)' }, { ...pose(-12, 0, 1.3), offset: 0.42, easing: FALL }, { ...pose(0, 0, 1.16, 0.84), offset: 0.62 }, { ...pose(0, 0, 0.96, 1.07), offset: 0.8 }, pose()], { duration: 540, delay: t + 190 });
    const ray = make('rays', this.low); ray.style.transform = place(n.at); const inner = make('', ray); run(inner, [{ transform: 'scale(.2) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(35deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.15) rotate(95deg)', opacity: 0 }], { duration: 1150, delay: t + 60, fill: 'both', easing: 'ease-out' }, () => ray.remove());
    this.bits(n.at, 9, t + 380, 'spark', 1.5); this.scene.push(old, ray);
  }

  /** A line of light from one square to another. */
  private beam(v: View, a: number, b: number, cls: string, delay: number, stay: number) {
    const [x, y] = v.xy(a), [x2, y2] = v.xy(b), L = Math.hypot(x2 - x, y2 - y), e = make('beam ' + cls, this.low); e.style.cssText = `left:${(x + 0.5) * 12.5}%;top:${(y + 0.5) * 12.5}%;width:${L * 12.5}%;transform:rotate(${Math.atan2(y2 - y, x2 - x)}rad)`;
    const i = make('', e); this.scene.push(e); if (still()) { i.style.opacity = String(stay); return; } run(i, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 80 + L * 9, delay, fill: 'both', easing: 'ease-out' }); run(i, [{ opacity: 1 }, { opacity: stay }], { duration: 420, delay: delay + 260, fill: 'forwards' });
  }
  /** The king notices a check. */
  private shiver(v: View, king: number, t: number) {
    const foe = (1 - v.pos.turn) as Color, k = this.on(king); if (!k) return; let hit = 0; for (const a of v.pos.attackers(king, foe)) { const [x, y] = v.xy(a); hit = Math.max(hit, 60 + Math.hypot(x - k.at[0], y - k.at[1]) * 8); this.beam(v, a, king, 'alarm', t, 0); }
    run(this.body(k.el), [{ ...pose(), easing: RISE }, { ...pose(-20, 0, 1.06, 1.08), offset: 0.22, easing: FALL }, { ...pose(0, 0, 1.08, 0.9), offset: 0.4 }, { ...pose(0, -6, 1, 1, -5), offset: 0.52 }, { ...pose(0, 6, 1, 1, 5), offset: 0.64 }, { ...pose(0, -4, 1, 1, -3), offset: 0.76 }, { ...pose(0, 3, 1, 1, 2), offset: 0.88 }, pose()], { duration: 560, delay: t + hit });
  }
  /** Checkmate: who gives check, who guards each way out, and then the king falls. In a stalemate the ways out are shut too, but he stays on his feet. */
  private caught(v: View, king: number, mate: boolean, t: number, calm: boolean) {
    const g = v.pos, c = g.turn, foe = (1 - c) as Color, k = this.on(king); if (!k) return; const me = g.b[king];
    g.b[king] = 0; const shut = KG[king].filter((q) => !g.b[q] || g.b[q] >> 3 !== c).map((q) => [q, g.attackers(q, foe)[0]] as const).filter((x) => x[1] !== undefined); g.b[king] = me;
    if (mate) for (const a of g.attackers(king, foe)) this.beam(v, a, king, 'alarm', calm ? 0 : t, 0.75);
    const proud = new Set<number>(); let i = 0;
    for (const [q, a] of shut) {
      const guard = this.on(a), hail = (d: number) => { if (calm || !guard || proud.has(a)) return; proud.add(a); run(this.body(guard.el), [{ ...pose(), easing: RISE }, { ...pose(-16, 0, 1.08), offset: 0.4, easing: FALL }, { ...pose(0, 0, 1.06, 0.93), offset: 0.75 }, pose()], { duration: 300, delay: d }); };
      if (g.b[q]) { hail(t + 190 + i * 65); continue; } // a guarded piece stands there, that says enough
      const e = make('shut' + (mate ? '' : ' blue'), this.low, '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>'); e.style.transform = place(v.xy(q)); this.scene.push(e); if (calm) continue; const d = t + 190 + i++ * 65;
      run(e.firstElementChild!, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: d, fill: 'backwards', easing: 'ease-out' });
      hail(d);
    }
    // His own pieces stand in his way.
    if (!calm) KG[king].forEach((q) => { if (g.b[q] && g.b[q] >> 3 === c) this.no2(q, t + 240); });
    const b = this.body(k.el); if (!mate) { if (!calm) run(b, [pose(), pose(0, -9, 1, 1, -4), pose(0, -9, 1, 1, -4), pose(0, 9, 1, 1, 4), pose(0, 9, 1, 1, 4), pose()], { duration: 900, delay: t + 200, easing: 'ease-in-out' }); return; }
    const side = v.xy(king)[0] > 5.5 ? -1 : 1, down = pose(-14, side * 86, 0.94, 0.94, side * -32); this.kept.push(b, k.el.children[0]);
    if (calm) { run(b, [down, down], { duration: 1, fill: 'forwards' }); return; }
    run(b, [{ ...pose(), easing: RISE }, { ...pose(-22, 0, 1.06, 1.1), offset: 0.13, easing: FALL }, { ...pose(0, 0, 1.1, 0.88), offset: 0.24 }, { ...pose(0, side * -8, 1, 1, side * -4), offset: 0.38 }, { ...pose(0, side * -13, 1, 1, side * -6), offset: 0.52, easing: 'cubic-bezier(.6,0,.9,.5)' }, { ...pose(-13, side * 91, 0.94, 0.94, side * -30), offset: 0.76, easing: 'ease-out' }, { ...pose(-19, side * 72, 0.94, 0.94, side * -30), offset: 0.85, easing: 'ease-in' }, { ...pose(-13, side * 89, 0.94, 0.94, side * -32), offset: 0.93 }, down], { duration: 1000, delay: t, fill: 'forwards' });
    run(k.el.children[0], [{ transform: 'none' }, { transform: 'scaleX(1.25)' }], { duration: 240, delay: t + 520, fill: 'forwards' }); this.bits(k.at, 6, t + 760, 'puff', 1.1);
  }
  private no2(s: number, delay: number) { const w = this.on(s); if (w) run(this.body(w.el), [pose(), pose(0, -6, 1, 1, -3), pose(0, 5, 1, 1, 3), pose(0, -3), pose()], { duration: 320, delay, easing: 'ease-in-out' }); }

  /** Marks and stars that changed. */
  private told(was: View, v: View, land: number) {
    if (still()) return;
    for (const [s, m] of Object.entries(v.marks)) {
      if (was.marks[s] === m) continue; const q = sqOf(s), w = this.on(q);
      if (m === 'good') { this.bits(v.xy(q), 8, land, 'spark'); if (w && !v.quiet && !this.scene.length) run(this.body(w.el), [{ ...pose(), easing: RISE }, { ...pose(-24, 0, 1.08), offset: 0.38, easing: FALL }, { ...pose(0, 0, 1.12, 0.86), offset: 0.68 }, pose()], { duration: 380, delay: land + 130 }); }
      else if (m === 'bad') this.no2(q, land + 90);
    }
    const jar = v.jar?.current?.getBoundingClientRect(), r = was.stars.some((s) => !v.stars.includes(s)) ? this.root.getBoundingClientRect() : null;
    if (r && was.stars.length > v.stars.length) for (const s of was.stars) if (!v.stars.includes(s)) {
      const [x, y] = v.xy(sqOf(s)), q = r.width / 8, e = make('flown', this.high, STAR), at = (dx: number, dy: number, z: number, turn: number) => `translate(${(x + dx) * 100}%,${(y + dy) * 100}%) scale(${z}) rotate(${turn}deg)`; this.bits([x, y], 7, land, 'glint', 0.9);
      const tx = jar?.width ? (jar.left + jar.width / 2 - r.left) / q - x - 0.5 : 0, ty = jar?.width ? (jar.top + jar.height / 2 - r.top) / q - y - 0.5 : -1.5, hold = land + 210;
      run(e, [{ transform: at(0, 0, 0.72, 0), easing: SPRING }, { transform: at(0, -0.55, 1.25, 20), offset: 1 }], { duration: 210, delay: land, fill: 'both' });
      run(e, jar?.width ? [{ transform: at(0, -0.55, 1.25, 20), opacity: 1, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: at(tx * 0.55, ty * 0.4 - 0.7, 1, 150), opacity: 1, offset: 0.55, easing: 'cubic-bezier(.3,.4,.7,1)' }, { transform: at(tx, ty, 0.45, 290), opacity: 1 }] : [{ transform: at(0, -0.55, 1.25, 20), opacity: 1 }, { transform: at(0, ty, 0.5, 200), opacity: 0 }], { duration: jar?.width ? 430 : 360, delay: hold, fill: 'forwards' }, () => e.remove());
    }
    if (v.stars.length > was.stars.length || (v.stars.length && v.stars.every((s) => !was.stars.includes(s)))) this.arrive(v);
  }

  /** Now and then, when nothing happens, one piece moves a little. Never while the child touches the board. */
  private breathe() {
    clearTimeout(this.life); if (!this.v?.live || still()) return;
    this.life = window.setTimeout(() => {
      const v = this.v; if (!v || !this.root.isConnected) return; const stars = [...this.root.querySelectorAll('.star')];
      if (!document.hidden && !v.busy && !this.scene.length && performance.now() - this.touched > 5000) {
        if (stars.length && Math.random() < 0.7) run(any(stars), [{ transform: 'none' }, { transform: 'translateY(-9%) scale(1.12) rotate(-10deg)' }, { transform: 'scale(1.04) rotate(8deg)' }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' });
        else if (this.seen.size) { const w = any([...this.seen.values()]), b = this.body(w.el), eyes = w.el.querySelectorAll('.eye'), z: Record<number, Keyframe[]> = { 1: [pose(), pose(-9, 0, 1.02), pose(0, 0, 1.04, 0.96), pose()], 2: [pose(), pose(-2, -8), pose(0, 3), pose(-1, -5), pose()], 3: [pose(), pose(0, 6), pose(0, 6), pose()], 4: [pose(), pose(0, 0, 1.05, 0.95), pose(0, 0, 0.98, 1.03), pose()], 5: [pose(), pose(-3, -5), pose(-3, 5), pose()], 6: [pose(), pose(0, 0, 1.03, 1.05), pose(0, 0, 1.03, 1.05), pose()] };
          if (eyes.length && Math.random() < 0.6) eyes.forEach((e) => run(e, [{ transform: 'none' }, { transform: 'scaleY(.1)', offset: 0.4 }, { transform: 'scaleY(.1)', offset: 0.55 }, { transform: 'none' }], { duration: 230 })); else run(b, z[w.p & 7], { duration: 760, easing: 'ease-in-out' }); }
      }
      this.breathe();
    }, 9000 + Math.random() * 9000);
  }
}
const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
