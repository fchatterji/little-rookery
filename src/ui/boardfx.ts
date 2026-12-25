// Everything that moves on the board. Board.tsx draws the position as it is, at once. After that this file compares it with
// the position before and shows the difference: only transforms and opacity, nothing that the next touch has to wait for.
// How a piece moves is worked out in ui/moves.ts. Here is who moves when, and what the others do meanwhile.
import { KG, sqName, sqOf, type Chess, type Color } from '../core/chess';
import { landing, sfx } from '../core/sound';
import { calm, run as clock } from '../anim/loop';
import { Spring, clamp, lerp } from '../anim/spring';
import { burst, mid, send, type Burst, type Pt } from '../anim/particles';
import { feel } from '../anim/haptics';
import { on as listen, tell, type Deeds } from '../anim/bus';
import { HOW, THUD, about, act, arc, castle, fall, film, frames, hop, march, place, pose, poses, say, seg, shake, slide, snap, spin, trip, victim, type How, type Pose, type Trip, type XY } from './moves';

type Ref<T> = { current: T | null };
/** Somewhere on the screen. */
export interface Place { getBoundingClientRect(): DOMRect }
interface Seen { key: number; s: number; p: number; at: XY; el: HTMLElement; art: Element | null }
export interface View {
  list: { key: number; p: number; s: number }[]; xy: (s: number) => XY; flip: boolean; pos: Chess;
  /** A new position instead of a move. */ fresh: boolean;
  last?: string | null; marks: Record<string, string>; stars: string[]; quiet: boolean; live: boolean; busy: boolean; up: number | null; own: boolean; /** The big wave comes, so the small one does not. */ solved?: boolean;
  /** Where a new piece comes from, and where the stars go. */ hand?: Ref<Place>; jar?: Ref<Place>; /** The place of a taken piece in the row beside the board. */ tray?: (p: number) => Element | null;
}
/** The child or the device asked for less movement. */
export const still = calm;

/** How a picked up piece stands on its square, see .pc.up in board.css. */
const UP = pose(-11, 0, 1.12);
const RISE = 'cubic-bezier(.15,.6,.4,1)', OUT = 'cubic-bezier(.16,.84,.34,1)';
const acts = new WeakMap<Element, Animation[]>(), plan = new WeakMap<Animation, { f: Keyframe[]; ms: number; wait: number }>(), moves = new WeakSet<Animation>();
function run(el: Element, frames: Keyframe[], o: KeyframeAnimationOptions, end?: () => void) {
  const a = el.animate(frames, o), list = acts.get(el) ?? []; list.push(a); if (frames[0].transform) moves.add(a); if (!o.easing && frames[0].transform && frames[1].offset === undefined) plan.set(a, { f: frames, ms: +o.duration!, wait: o.delay ?? 0 }); acts.set(el, list);
  a.onfinish = a.oncancel = () => { const i = list.indexOf(a); if (i >= 0 && o.fill !== 'forwards' && o.fill !== 'both') list.splice(i, 1); end?.(); }; return a;
}
const halt = (el: Element) => { const l = acts.get(el); acts.delete(el); l?.forEach((a) => a.cancel()); };
const busy = (el: Element) => !!acts.get(el)?.some((a) => a.playState === 'running' || a.pending);
/** The numbers of a movement at this moment. They are read from its own keyframes, because the browser would have to work out the whole page to answer. */
function stance(el: Element): number[] | undefined {
  if (!busy(el)) return undefined; const all = acts.get(el)!, a = [...all].reverse().find((x) => x.playState === 'running' && plan.has(x));
  // A piece that only fades in has not moved: its style says already where it goes next, not where it is.
  if (!a && !all.some((x) => x.playState === 'running' && moves.has(x))) return undefined;
  if (!a) { const w = (el as HTMLElement).offsetWidth || 1, m = new DOMMatrix(getComputedStyle(el).transform); return [(m.e / w) * 100, (m.f / w) * 100, (Math.atan2(m.b, m.a) * 180) / Math.PI, Math.hypot(m.a, m.b) || 1, Math.hypot(m.c, m.d) || 1]; }
  const { f, ms, wait } = plan.get(a)!, i = clamp(((+(a.currentTime ?? 0) - wait) / ms) * (f.length - 1), 0, f.length - 1), A = nums(f[Math.floor(i)]), B = nums(f[Math.ceil(i)]); return A.map((x, k) => lerp(x, B[k], i % 1));
}
const nums = (k: Keyframe) => (String(k.transform).match(/-?[\d.]+(?=%|deg|,|\))/g) ?? []).map(Number);
function make(cls: string, to: Element, html = '') { const e = document.createElement('i'); e.className = cls; if (html) e.innerHTML = html; to.append(e); return e; }
const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const gold = ['#ffd23f', '#fff6c9', '#ffc93c', '#ffffff'];

/** Little stars from a button or a picture that was the right answer. */
export function cheer(el: Element | null | undefined, n = 12) {
  const r = el?.getBoundingClientRect(); if (!r?.width) return; const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  burst(at, { kind: ['star', 'spark', 'spark'], n, speed: 330, dir: -90, fan: 210, w: r.width * 0.9, h: r.height * 0.5, size: 16 });
}

/** The board that is on the screen now. The next step of a lesson takes over its pieces, so only what differs moves. */
let stage: { fx: BoardFx; list: View['list']; flip: boolean } | null = null;
export function prior(flip: boolean) {
  const s = stage; if (!s || s.flip !== flip || !(s.fx.root.isConnected || performance.now() - s.fx.left < 120)) return null; return s;
}
/** Where a square of the big board is on the screen now, for characters that point at it. */
export const spot = (sq: string): Pt | null => (stage?.fx.root.isConnected ? mid(stage.fx.root.querySelector(`[data-sq="${sq}"]`)) : null);

/** The piece in the hand. It follows the finger exactly; what swings is the body that hangs on it. */
interface Hand { key: number; el: HTMLElement; at: XY; dx: Spring; dy: Spring; lift: Spring; swing: Spring; long: Spring; v: XY; was: XY; big: number; rise: number; box: DOMRect; told: XY; calm: number; stop: () => void }
const held = (h: Hand): Pose => { const L = h.lift.x, s = 1 + h.big * L, H = s * (1 + h.long.x); return { x: 0, y: -h.rise * L, r: h.swing.x, w: s * (1 + h.long.x) ** -0.7, h: H }; };
const hang = (p: Pose) => say(about(60, { ...p, y: p.y - 60 * (p.h - 1) }));

export class BoardFx {
  left = 0; private seen = new Map<number, Seen>(); private v: View | null = null; private scene: Element[] = []; private kept: Element[] = [];
  private drop: { key: number; at: XY; pose: Pose; swing: number } | null = null; private hand: Hand | null = null; private lifted: number | null = null; private afraid: Element | null = null;
  private life = 0; private touched = 0; private due: { id: number; f: () => void; must: boolean }[] = []; private boxed = 0; private finale: Animation[] | null = null; private off: () => void;
  constructor(public root: HTMLElement, private low: HTMLElement, private high: HTMLElement, from: BoardFx | null) {
    if (from) this.seen = new Map(from.seen);
    this.off = listen('solved', (d) => { if (stage?.fx === this && this.v && !this.v.quiet) this.glow(d.at, true); });
  }

  private el = (key: number) => this.root.querySelector<HTMLElement>(`[data-k="${key}"]`);
  private body = (el: Element) => el.children[1];
  private on(s: number) { for (const w of this.seen.values()) if (w.s === s) return w; return undefined; }
  /** Takes away what belongs to the position before. */
  private clear() { this.scene.forEach((e) => e.remove()); this.kept.forEach(halt); this.scene = []; this.kept = []; this.finale = null; this.seen.forEach((w) => w.el.classList.contains('b-lit') && w.el.classList.remove('b-lit')); }
  /** Where a piece is at this moment, also in the middle of a move, and how its body stands. */
  private where(el: HTMLElement): XY | null { const m = stance(el); return m ? [m[0] / 100, m[1] / 100] : null; }
  private stand(el: HTMLElement): Pose | undefined { const m = stance(this.body(el)); return m && { x: m[0], y: m[1], r: m[2] ?? 0, w: m[3] ?? 1, h: m[4] ?? m[3] ?? 1 }; }
  box: DOMRect | null = null; private fresh = 0;
  /** The finger has just measured the board. That is good enough for the move it makes: measuring again after everything has changed costs a layout. */
  measured(r: DOMRect) { this.box = r; this.fresh = performance.now(); }
  private renew() { if (performance.now() - this.fresh > 150) this.box = null; }
  /** A place on the board as a place on the screen: the middle of a square. */
  private screen([x, y]: XY, fy = 0.5): Pt { const r = (this.box ??= this.root.getBoundingClientRect()); return { x: r.left + ((x + 0.5) * r.width) / 8, y: r.top + ((y + fy) * r.height) / 8 }; }

  // ---- telling it, at the right moment ----
  /** Something that belongs to a moment of the move. When the next position comes early, it happens before that. */
  private later(ms: number, f: () => void, must = true) { if (ms <= 4) { f(); return; } const d = { id: 0, f, must }; d.id = window.setTimeout(() => { this.due.splice(this.due.indexOf(d), 1); f(); }, ms); this.due.push(d); }
  private flush() { const all = this.due; this.due = []; for (const d of all) { clearTimeout(d.id); if (d.must) d.f(); } }
  private tell<K extends keyof Deeds>(k: K, d: Deeds[K]) { if (!this.v?.quiet) tell(k, d); }

  gone() { this.flush(); this.off(); this.hand?.stop(); this.hand = null; this.clear(); clearTimeout(this.life); this.left = performance.now(); this.low.replaceChildren(); this.high.replaceChildren(); }

  /** Tells whether the child has a piece in the hand. */
  settle(live: boolean, held: boolean, up: number | null) {
    if (!this.v) return; const wake = live && !this.v.live; this.v = { ...this.v, live, busy: held }; if (wake) this.breathe();
    if (up === this.lifted) return; const old = this.lifted, no = this.denied; this.denied = null; this.lifted = up; if (still() || this.v.quiet) return;
    // It jumps up under the finger, and is put down with a small bump.
    const a = old === null ? null : this.seen.get(old), b = up === null ? null : this.seen.get(up);
    if (a && a.key !== no && !busy(a.el) && !this.held(a.key)) this.rise(a, UP, pose(), 260);
    if (b && !busy(b.el)) this.rise(b, this.stand(b.el) ?? pose(), UP, 420);
  }
  /** Who is just saying no, and comes down in its own way. */ private denied: number | null = null;
  private held = (key: number) => this.hand?.key === key;
  private rise(w: Seen, from: Pose, to: Pose, ms: number) {
    const b = this.body(w.el), up = to === UP, y = new Spring(from.y, up ? 4.6 : 6, up ? 0.38 : 0.8, to.y), z = new Spring(from.h, up ? 4.2 : 5, 0.36, to.h), r = new Spring(from.r, 3.6, 0.3, 0); if (up) { z.kick(2.6); y.kick(-60); r.kick(any([-70, 70])); } else z.kick(-2);
    halt(b); run(b, poses(ms, (t) => { if (t) { y.step(1 / 60); z.step(1 / 60); r.step(1 / 60); } const k = 1 - seg(t, ms - 120, ms), h = to.h + (z.x - to.h) * k; return pose(to.y + (y.x - to.y) * k, r.x * k, to.w * (h / to.h) ** -0.6, h); }), { duration: ms });
  }

  // ---- what the finger does ----
  touch() { this.touched = performance.now(); if (this.finale) { this.finale.forEach((a) => { if (a.playState !== 'finished') a.finish(); }); this.finale = null; } }
  /** A piece is chosen, by a finger, a click or a key. */
  pick(key: number) { feel('pick'); const w = this.seen.get(key); this.renew(); if (w) this.tell('pick', { piece: w.p, at: this.screen(w.at) }); }
  /** The finger starts to pull. `at` is where the foot of the piece belongs now, in squares. */
  hold(key: number, at: XY, box: DOMRect, touch: boolean) {
    const w = this.seen.get(key), el = this.el(key); if (!el || !w) return; const p = this.where(el) ?? w.at, now = this.stand(el) ?? (this.lifted === key ? UP : pose()); halt(el); halt(this.body(el)); halt(el.children[0]); this.drop = null; this.hand?.stop();
    const big = touch ? 0.42 : 0.26, L = clamp((now.h - 1) / big, 0, 1), h: Hand = { key, el, at, box, big, rise: touch ? 26 : 9, dx: new Spring(p[0] - at[0], 5.5, 0.72, 0), dy: new Spring(p[1] - at[1], 5.5, 0.72, 0), lift: new Spring(L, 4.4, 0.42, 1), swing: new Spring(now.r, 2.5, 0.2, 0), long: new Spring(0, 4.6, 0.3), v: [0, 0], was: at, told: at, calm: 0, stop: () => {} };
    if (!still()) this.stare(el, 40, 420);
    if (still()) { h.dx.set(0); h.dy.set(0); h.lift.set(1); } this.hand = h; this.draw(h); h.stop = still() ? () => {} : clock((dt) => this.swing(h, dt));
  }
  drag(at: XY) { const h = this.hand; if (!h) return; h.at = at; h.calm = 0; if (still()) { this.draw(h); this.carried(h); } }
  /** One picture of the piece in the hand. The body hangs by its head: it stays behind when the hand speeds up, and swings on when it stops. */
  private swing(h: Hand, dt: number): boolean {
    if (this.hand !== h || !h.el.isConnected) return false; const k = 1 - Math.exp(-dt / 0.038);
    for (const i of [0, 1] as const) { h.v[i] += ((h.at[i] - h.was[i]) / Math.max(dt, 0.004) - h.v[i]) * k; } h.was = h.at; h.dx.step(dt); h.dy.step(dt); h.lift.step(dt);
    h.swing.to = 34 * Math.tanh(h.v[0] / 13); h.swing.step(dt); h.long.to = -0.14 * Math.tanh(h.v[1] / 12); h.long.step(dt);
    // Held still for a while, it kicks its legs a little.
    h.calm += dt; if (h.calm > 1.5) { h.calm = 0.2 + Math.random() * 0.4; h.swing.kick(any([-1, 1]) * 95); h.long.kick(0.7); }
    this.draw(h); this.carried(h); return true;
  }
  private carried(h: Hand) { if (Math.hypot(h.at[0] - h.told[0], h.at[1] - h.told[1]) < 0.04) return; h.told = h.at; const r = h.box; this.tell('drag', { at: { x: r.left + ((h.at[0] + 0.5) * r.width) / 8, y: r.top + ((h.at[1] + 0.5) * r.height) / 8 } }); }
  private hx = (h: Hand): XY => [h.at[0] + h.dx.x, h.at[1] + h.dy.x];
  private draw(h: Hand) {
    const p = held(h), L = Math.max(0, h.lift.x), b = this.body(h.el) as HTMLElement, s = h.el.children[0] as HTMLElement; h.el.style.transform = place(this.hx(h)); b.style.transform = hang(p);
    // The shadow stays on the board. The higher the piece, the further away, the bigger and the softer.
    s.style.transform = `translate(${(14 * L - h.swing.x * 0.35).toFixed(1)}%,${(70 * L).toFixed(1)}%) scale(${(1 + 0.42 * L).toFixed(3)})`; s.style.opacity = (0.2 - 0.05 * L).toFixed(3);
  }
  /** The finger let go. The piece stays there until the new position comes, or goes home. */
  release(refused: boolean, away: boolean) {
    const h = this.hand; if (!h) return; this.hand = null; h.stop(); const w = this.seen.get(h.key), at = this.hx(h), p = held(h), el = h.el; this.box = h.box; this.tell('drop', { at: this.screen(at), ok: !refused && away }); if (!w) { this.free(el); return; } this.drop = { key: h.key, at, pose: p, swing: h.swing.v };
    if (refused) feel('no'); const back = () => {
      if (this.drop?.key !== h.key) return; this.drop = null; const w = this.seen.get(h.key); this.free(el); if (!w || !el.isConnected) return; el.style.transform = place(w.at); // home is where the piece is now, whatever happened meanwhile
      if (still()) return; const up = this.lifted === h.key, far = Math.hypot(at[0] - w.at[0], at[1] - w.at[1]) > 0.75 || refused, t = far ? snap(at, w.at, p, h.swing.v, w.p & 7, refused) : trip(w.p & 7, at, w.at, { own: true, drop: { pose: p, swing: h.swing.v } }); this.play1(el, t, up); if (!up) this.later(t.land, () => feel('drop'), false); if (far) this.puff(w.at, 3, t.land);
    };
    if (refused || !away) back(); else setTimeout(back, 60);
  }
  /** What the hand wrote on a piece goes away. */
  private free(el: HTMLElement) { for (const e of [this.body(el), el.children[0]] as HTMLElement[]) { e.style.transform = ''; e.style.opacity = ''; } }
  private play1(el: HTMLElement, t: Trip, up = false, z = '4') { const n = t.body.length - 1, body = up ? t.body.map((p, i) => { const k = seg((i / n) * t.all, t.land + 40, t.land + 230); return { ...p, y: p.y + UP.y * k, w: p.w * (1 + (UP.w - 1) * k), h: p.h * (1 + (UP.h - 1) * k) }; }) : t.body; halt(el); halt(this.body(el)); halt(el.children[0]); run(el, t.path, { duration: t.all }); this.fly(el, t.land + 60, z); run(this.body(el), frames(body), { duration: t.all }); run(el.children[0], t.shade, { duration: t.all }); }
  /** It flies above the others, until it has landed. */
  private fly(el: HTMLElement, ms: number, z: string) { el.style.zIndex = z; clearTimeout(this.above.get(el)); this.above.set(el, window.setTimeout(() => (el.style.zIndex = ''), ms)); }
  private above = new WeakMap<HTMLElement, number>();

  /** "Here I am, tap me!" A hop, and a small one after it. */
  call(key: number, wait = 0) {
    const w = this.seen.get(key); if (!w || still() || this.lifted === key) return; const b = this.body(w.el); if (busy(b)) return; const up = (t: number, a: number, z: number) => (t > a && t < z ? 4 * seg(t, a, z) * (1 - seg(t, a, z)) : 0);
    run(b, poses(860, (t) => { const s = 0.14 * up(t, 0, 130) - 0.08 * up(t, 110, 330) + 0.16 * up(t, 390, 500) + 0.09 * up(t, 650, 780); return pose(-34 * up(t, 110, 400) - 11 * up(t, 480, 660), 5 * up(t, 110, 400) - 4 * up(t, 480, 660), 1 + s * 0.8, 1 - s); }), { duration: 860, delay: wait });
  }
  /** "I cannot go there", with a shake of the head. A piece that cannot go anywhere pulls and pulls, but its foot sticks to the board. */
  no(key: number, stuck: boolean) {
    const w = this.seen.get(key); feel('no'); if (!w || still()) return; const b = this.body(w.el), up = this.lifted === key; halt(b);
    // It shakes its head up there first, and comes down in the middle of it.
    if (!stuck) {
      this.denied = key; run(b, poses(560, (t) => { const k = up ? 1 - seg(t, 130, 300) ** 2 : 0, d = up && t > 300 ? -0.1 * Math.exp((300 - t) / 70) * Math.cos((t - 300) / 26) : 0; return pose(UP.y * k, shake(t) * 1.25, 1 + (UP.w - 1) * k - d * 0.7, 1 + (UP.h - 1) * k + d, shake(t) * 0.6); }), { duration: 560 }); return;
    }
    const pull = (t: number) => seg(t, 70, 170) * (1 - seg(t, 200, 235)) + 1.25 * seg(t, 250, 380) * (1 - seg(t, 520, 548));
    run(b, frames(act([0, 0], { all: 980, stretch: (t) => 0.27 * pull(t) - 0.12 * seg(t, 0, 60) * (1 - seg(t, 60, 100)), turn: (t) => pull(t) * Math.sin(t / 10) * 2.6, thuds: [[230, 3], [545, 10]], jelly: [4.6, 0.2] })), { duration: 980 });
  }
  /** Whoever has eyes opens them wide, for so long or until somebody stops it. */
  private stare(el: Element, delay: number, ms: number) { el.querySelectorAll('.eye').forEach((e) => { run(e, [{ transform: 'none' }, { transform: 'scale(1.75)' }], { duration: 90, delay, fill: ms ? 'none' : 'forwards', easing: OUT }); if (ms) run(e, [{ transform: 'scale(1.75)' }, { transform: 'scale(1.75)', offset: 0.8 }, { transform: 'none' }], { duration: ms, delay: delay + 90 }); }); }
  /** The finger holds a piece over this one: it is afraid. */
  scare(key: number | null) {
    const el = key === null || still() ? null : this.el(key), b = el && this.body(el); if (this.afraid === b) return; if (this.afraid) { halt(this.afraid); this.afraid.querySelectorAll('.eye').forEach(halt); } this.afraid = b; if (!b || busy(b)) return; this.stare(b, 0, 0);
    run(b, poses(150, (t) => pose(0, 0, 1, 1, 0)), { duration: 1 }); run(b, poses(110, (t) => ({ ...pose(0, 1.6 * Math.sin((t / 110) * Math.PI * 2), 1.06, 0.9), x: 1.4 * Math.sin((t / 55) * Math.PI * 2) })), { duration: 110, iterations: Infinity });
  }

  /** Shows why a position is mate, on a board that nobody has moved on. */
  show() { const v = this.v; if (!v || this.scene.length || performance.now() < this.told || v.pos.king[v.pos.turn] < 0 || v.pos.legal().length) return; this.caught(v, v.pos.king[v.pos.turn], v.pos.inCheck(), 120, still(), null); }

  // ---- a new picture of the board ----
  /** The position stands already. If showing the way to it fails, the pieces simply are where they belong, and the game goes on. */
  commit(v: View) {
    try { this.change(v); } catch (e) {
      console.error(e); this.v = v; this.drop = null; this.scene.forEach((x) => x.remove()); this.scene = []; this.finale = null; this.seen = new Map();
      for (const o of v.list) { const el = this.el(o.key); if (!el) continue; for (const x of [el, ...el.children]) halt(x); this.free(el); this.seen.set(o.key, { key: o.key, s: o.s, p: o.p, at: v.xy(o.s), el, art: this.body(el).firstElementChild }); }
      if (!v.quiet) stage = { fx: this, list: v.list, flip: v.flip };
    }
  }
  private change(v: View) {
    const old = this.seen, was = this.v, first = !was, now = new Map<number, Seen>(), moved: { key: number; w: Seen; n: Seen }[] = [], born: Seen[] = [], grown: { w: Seen; n: Seen }[] = []; let gone: Seen[] = [];
    this.renew(); this.v = v;
    for (const o of v.list) {
      const w = old.get(o.key), el = first || !w ? this.el(o.key)! : w.el, n: Seen = { key: o.key, s: o.s, p: o.p, at: v.xy(o.s), el, art: this.body(el).firstElementChild }; now.set(o.key, n);
      if (!w) born.push(n); else { if (w.at[0] !== n.at[0] || w.at[1] !== n.at[1]) moved.push({ key: o.key, w, n }); if (w.p !== n.p) grown.push({ w, n }); }
    }
    for (const [k, w] of old) if (!now.has(k)) gone.push(w);
    const quiet = still(), turned = !!was && was.flip !== v.flip, any = moved.length + born.length + gone.length + grown.length > 0; let land = 0;
    if (any || turned) { this.flush(); this.clear(); this.scare(null); }
    this.seen = now; if (!v.quiet) stage = { fx: this, list: v.list, flip: v.flip };
    if (v.quiet) { if (first) return; if (!any) { this.marked(was!, v, 0); return; } }
    // What was let go on a new place is there now, and so is what a hand still holds while the board changes.
    if (any && this.drop) { const e = this.el(this.drop.key); if (e) this.free(e); }
    if (turned || (any && (v.fresh || (first && !old.size)))) {
      if (!v.fresh) for (const m of moved) { halt(m.n.el); if (quiet) run(m.n.el, [{ transform: place(m.w.at) }, { transform: place(m.n.at) }], { duration: 120 }); else this.turn(m.w, m.n); }
      gone.forEach((g, i) => this.vanish(g, quiet ? 0 : i * 9)); this.setUp(v.fresh ? [...born, ...moved.map((m) => m.n)] : born, quiet, first, v);
    } else if (any) land = this.play(v, was, moved, born, gone, grown, quiet);
    if (first) { if (!quiet && !v.quiet) { this.arrive(v); this.marked({ ...v, marks: {} }, v, 260, true); } } else this.marked(was!, v, land);
    if (any) this.drop = null; if (!v.quiet) this.breathe();
  }

  /** The board is turned: everybody walks half a circle around the middle, and nobody steps over the edge. */
  private turn(w: Seen, n: Seen) {
    const x = w.at[0] - 3.5, y = w.at[1] - 3.5, T = 560, far = Math.hypot(x, y), away = Math.max(0, far - 3.6) / far, side = Math.sign(y || x); run(n.el, film(T, (t) => { const a = slide(t / T, 0.45, 0.55) * Math.PI, k = 1 - away * Math.sin(a); return { transform: place([3.5 + (x * Math.cos(a) - y * Math.sin(a)) * k, 3.5 + (x * Math.sin(a) + y * Math.cos(a)) * k]) }; }), { duration: T });
    run(this.body(n.el), frames(act([0, 0], { all: T + 260, turn: (t) => side * 9 * arc(t, 0, T), z: (t) => 5 * Math.abs(Math.sin((t / T) * Math.PI * 3)) * (t < T ? 1 : 0), thuds: [[T, 4]] })), { duration: T + 260 });
  }
  /** Pieces come onto an empty board: two armies march in, or the pieces of a puzzle fall down like out of a box. */
  private setUp(born: Seen[], quiet: boolean, first: boolean, v: View) {
    if (quiet) { born.forEach((n) => run(n.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 120 })); return; }
    if (v.pos.inCheck()) this.alarm(v.pos.king[v.pos.turn], 560);
    const rank = (n: Seen) => (n.p > 8 ? 7 - (n.s >> 3) : n.s >> 3), army = born.length > 12 && born.length === this.seen.size && born.every((n) => rank(n) < 2);
    if (army) {
      const end = 830; for (const n of born) {
        const file = Math.abs(n.at[0] - 3.5) - 0.5, down = n.at[1] > 3.5 ? 1 : -1, wait = (first ? 40 : 0) + file * 62 + (rank(n) ? 0 : 150) + (down > 0 ? 0 : 28), m = march(n.p & 7, [n.at[0], n.at[1] + down * (rank(n) ? 2 : 1)], n.at, wait, end + (down > 0 ? 0 : 0));
        run(n.el, m.path, { duration: m.all }); run(this.body(n.el), m.body, { duration: m.all }); run(n.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 60, delay: wait, fill: 'backwards' });
      }
      if (first && !v.quiet) { sfx('setup'); this.later(end, () => feel('slide'), false); } return;
    }
    // The lowest rows first, so that nobody falls through somebody else.
    const list = [...born].sort((a, b) => b.at[1] - a.at[1] || a.at[0] - b.at[0]), gap = Math.min(26, 300 / Math.max(1, list.length));
    list.forEach((n, i) => { const f = fall(n.p & 7, 130, (first ? 50 : 70) + i * gap + ((i * 7) % 5) * 9), start = f.land - Math.sqrt(130) * 21; run(this.body(n.el), f.body, { duration: f.all }); run(n.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 34, delay: start, fill: 'backwards' }); run(n.el.children[0], [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.16 }], { duration: Math.sqrt(130) * 21, delay: start, fill: 'backwards', easing: 'ease-in' }); });
    if (first && born.length > 3 && !v.quiet) sfx('drops');
  }
  /** Stars come up one by one when a task starts. */
  private arrive(v: View) { v.stars.forEach((s, i) => { const e = this.root.querySelector(`[data-sq="${s}"] .star`); if (e) run(e, [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.28,1.18) rotate(12deg)', offset: 0.5 }, { transform: 'scale(.92,1.04) rotate(-5deg)', offset: 0.74 }, { transform: 'none' }], { duration: 460, delay: 160 + i * 80, fill: 'backwards', easing: 'ease-out' }); }); }

  /** A piece flies beyond the edge. It must not go behind what stands around the board. */
  private out(ms: number) { this.root.style.zIndex = '4'; clearTimeout(this.outside); this.outside = window.setTimeout(() => (this.root.style.zIndex = ''), ms + 60); }
  private outside = 0;
  private ghost(w: Seen, to = this.low) { const c = w.el.cloneNode(true) as HTMLElement; c.className = 'pc ghost'; c.removeAttribute('data-k'); c.removeAttribute('style'); c.style.transform = place(w.at); for (const e of [...c.children] as HTMLElement[]) e.removeAttribute('style'); to.append(c); return c; }
  private fade(w: Seen, delay = 0) { const c = this.ghost(w); run(c, [{ opacity: 1 }, { opacity: 0 }], { duration: still() ? 90 : 170, delay, fill: 'both' }, () => c.remove()); }
  /** It pops like a bubble: pressed together, and gone. */
  private vanish(w: Seen, delay = 0) { if (still() || this.v?.quiet) { this.fade(w, delay); return; } const c = this.ghost(w); run(this.body(c), [{ transform: say(pose()) }, { transform: say(pose(0, 0, 1.16, 0.84)), offset: 0.3, easing: 'ease-in' }, { transform: say(pose(-26, 0, 0.2, 0.3)) }], { duration: 190, delay, fill: 'both' }); run(c, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 190, delay, fill: 'both' }, () => c.remove()); }

  /** A piece that did not belong there goes back to the hand it came from. */
  private home(w: Seen, hand: Place, quiet: boolean) {
    const h = hand.getBoundingClientRect(), r = this.root.getBoundingClientRect(), q = r.width / 8; if (quiet || !h.width) { this.fade(w); return; }
    this.out(700); const c = this.ghost(w, this.high), to: XY = [(h.left + h.width / 2 - r.left) / q - 0.5, (h.top + h.height / 2 - r.top) / q - 0.5], t = snap(w.at, to, pose(-6), 0, w.p & 7, false);
    run(c, t.path.slice(0, Math.ceil((t.path.length * t.land) / t.all)), { duration: t.land + 90, fill: 'forwards' }, () => c.remove()); run(this.body(c), [{ transform: say(pose()) }, { transform: say(pose(-26, -8, 1.12)), offset: 0.4 }, { transform: say(pose(0, 0, h.width / q)) }], { duration: t.land + 90, fill: 'forwards' });
  }

  /** One move, forwards or taken back. Returns after how many ms the piece is down. */
  private play(v: View, was: View | null, moved: { key: number; w: Seen; n: Seen }[], born: Seen[], gone: Seen[], grown: { w: Seen; n: Seen }[], quiet: boolean): number {
    // Between two steps of a lesson nobody has moved: pieces just go to their new places.
    const step = !was, real = !step && moved.length + grown.length > 0 && !born.length && gone.length < 2, pair = moved.length === 2 && moved.some((m) => (m.n.p & 7) === 6 && Math.abs(m.w.at[0] - m.n.at[0]) >= 1) && moved.some((m) => (m.n.p & 7) === 4) && moved[0].n.p >> 3 === moved[1].n.p >> 3;
    const c = v.pos.turn, king = v.pos.king[c], undone = !!was && moved.some((m) => was.marks[sqName(m.w.s)] === 'bad'), done = !step && !undone && king >= 0 && (real ? (moved[0]?.n ?? grown[0].n).p >> 3 !== c : born.length === 1 && !moved.length && !gone.length), check = done && v.pos.inCheck(), stuck = done && !v.pos.legal().length, shown = !step && !undone && !!v.last && moved.some((m) => m.w.s === sqOf(v.last!) && m.n.s === sqOf(v.last!.slice(2))), /* On the first boards of a child there are no kings, and one side moves again and again. A move is a move there, too. */ forward = real && !undone && (done || shown);
    this.boxed = 0; let land = 0, down = 0, kind = 0, how: How | undefined, main: Seen | undefined; const left = new Set(gone);
    for (const m of moved) {
      const { el, p } = m.n, k = p & 7, drop = this.drop?.key === m.key ? this.drop : null, from = drop ? drop.at : this.where(el) ?? m.w.at;
      const prey = [...left].find((g) => g.s === m.n.s) ?? (k === 1 ? [...left].find((g) => (g.p & 7) === 1 && (g.s & 7) === (m.n.s & 7) && g.s >> 3 === m.w.s >> 3) : undefined), passing = !!prey && prey.s !== m.n.s; if (prey) left.delete(prey);
      if (quiet) { halt(el); halt(this.body(el)); run(el, [{ transform: place(from) }, { transform: place(m.n.at) }], { duration: 130, easing: 'ease-out' }); land = down = 90; if (prey) this.fade(prey, 40); kind = k; main = m.n; continue; }
      const hit = !!prey && forward && !passing, start = this.stand(el) ?? (m.key === v.up && !drop ? UP : undefined), t = pair && forward && !drop ? castle(k, from, m.n.at, v.own) : trip(k, from, m.n.at, { own: v.own, start, prey: hit ? prey!.p : undefined, plain: step || undone || !real, drop: drop ?? undefined, grand: stuck && check && !v.own });
      this.play1(el, t, false, pair && k === 6 ? '5' : '4'); const dir: XY = [m.n.at[0] - m.w.at[0], m.n.at[1] - m.w.at[1]], lead = !pair || k === 6;
      if (lead) { land = hit ? t.hit : t.land; down = t.land; kind = k; main = m.n; if (hit) how = HOW[k]; }
      if (!step && !v.quiet) this.ground(m.n, t, dir, lead ? !!drop : false, hit);
      if (!v.quiet && !drop && !hit && k === 5 && forward) this.trail(m.w.at, m.n.at, t.land);
      if (hit && !v.quiet) this.blow(HOW[k], m.n.at, dir, t.hit, prey!.p);
      if (prey) { if (!real || undone || !forward) this.vanish(prey, t.land * 0.6); else if (passing) { how = 'poke'; this.passed(prey, m.n, t.land); this.fling(prey, how, [0, prey.at[1] - m.n.at[1]], t.land + 10, 90, v); } else this.fling(prey, HOW[k], dir, t.hit, t.hold, v); }
    }
    for (const g of grown) if (real && !quiet) this.promote(g.w, g.n, down); main ??= grown[0]?.n; kind ||= grown.length ? 5 : 0;
    const hand = v.hand?.current;
    for (const g of left) { if (hand && !step) this.home(g, hand, quiet); else this.vanish(g, step ? 20 : moved.length ? 40 : 0); }
    for (const n of born) {
      const h = hand && !step && born.length === 1 ? hand.getBoundingClientRect() : null, r = h?.width ? this.root.getBoundingClientRect() : null, k = n.p & 7;
      if (r && !quiet) {
        this.out(700); const q = r.width / 8, from: XY = [(h!.left + h!.width / 2 - r.left) / q - 0.5, (h!.top + h!.height / 2 - r.top) / q - 0.5], far = Math.hypot(n.at[0] - from[0], n.at[1] - from[1]), t = trip(k, from, n.at, far < 1 ? { own: true, drop: { pose: pose(-10, 0, h!.width / q), swing: 0 } } : { own: true, plain: true, start: pose(0, 0, h!.width / q) }); land = down = t.land; kind = k; main = n; this.play1(n.el, t); this.ground(n, t, [0, 1], true, false);
      } else if (quiet) run(n.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
      else { const f = fall(k, 60, moved.length ? Math.max(60, land * 0.6) : 0), s = f.land - Math.sqrt(60) * 21; if (!moved.length) { land = down = f.land; kind = k; main = n; if (!v.quiet && !step) this.puff(n.at, 4, f.land); } run(n.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 70, delay: s, fill: 'backwards' }); run(this.body(n.el), f.body, { duration: f.all }); }
    }
    // What the move did. A position taken back, or one that a lesson starts with, tells nothing.
    const now = down + (grown.length && real && !quiet ? 560 : 0), taken = real && gone[0] ? gone[0].p : 0, mate = check && stuck;
    if (!step && (moved.length || born.length === 1 || grown.length)) landing({ ms: land, kind, how: taken ? how : undefined, hop: kind === 2, castle: pair, slide: kind > 2 && kind < 6 && !this.drop && land > 160, drop: !!this.drop, taken: taken & 7, down, check, promo: grown.length > 0 && real, say: now, fall: mate && !quiet ? now + FALL : mate ? now : undefined, own: v.own, home: this.boxed || undefined });
    if (!v.quiet && !step && main && (moved.length || grown.length)) {
      const n = main, own = v.own, at = this.screen(n.at), m = moved.find((x) => x.n === n), piece = m?.w.p ?? n.p, tk = taken || undefined;
      if (forward) this.tell('move', { piece, from: this.screen(m && this.drop?.key === m.key ? this.drop.at : m?.w.at ?? n.at), to: at, ms: land, own, taken: tk });
      if (forward) this.later(land, () => this.tell('land', { piece, at, own, taken: tk })); this.later(land, () => feel(tk && forward ? 'take' : own || kind === 2 || kind > 3 ? 'drop' : 'slide'), false);
      if (grown.length && forward) this.later(down + 330, () => { this.tell('promo', { at, own }); feel('good'); });
      if (check) { const K = this.screen(v.xy(king)); this.later(now, () => { this.tell(mate ? 'mate' : 'check', { king: K, own }); if (!mate) feel('check'); }); if (mate && !quiet) this.later(now + FALL, () => feel('big'), false); }
    }
    // The square of the king turns red when the piece is there, not before.
    if (check) this.alarm(king, now);
    if (stuck) { const by = main ?? null, from = performance.now(); if (mate && !quiet) this.finale = []; this.soon(quiet ? 0 : now, (t) => this.caught(v, king, check, t, quiet || this.touched > from, by)); } else if (check && !quiet) this.shiver(v, king, now);
    this.told = performance.now() + (mate && !quiet ? now + FALL + 420 : down); return land;
  }
  /** When the move and what it did have been seen, so that explanations may come. */ private told = 0;
  /** New arrows wait for the piece, and for the king to fall. */
  arrows() { const ms = Math.round(Math.max(0, this.told - performance.now())); this.root.querySelectorAll<HTMLElement>('.arw:not([data-t])').forEach((e) => { e.dataset.t = ''; if (ms && !still()) e.style.setProperty('--after', `${ms}ms`); }); }
  /** The whole puzzle is solved. Told when the last piece is down. */
  won(sq: string | null, clean: boolean) { const v = this.v; if (!v || v.quiet) return; this.later(Math.max(0, this.told - (this.finale ? 420 : 0) - performance.now()), () => { this.box = null; this.tell('solved', { at: sq ? this.screen(v.xy(sqOf(sq))) : null, clean }); }); }

  private alarm(king: number, ms: number) { if (king >= 0) this.root.querySelector<HTMLElement>(`[data-sq="${sqName(king)}"]`)?.style.setProperty('--say', `${Math.round(ms)}ms`); }
  /** Dust under it, and the neighbours feel it when somebody heavy comes down. */
  private ground(n: Seen, t: Trip, dir: XY, dropped: boolean, hit: boolean) {
    const k = n.p & 7, L = Math.hypot(...dir) || 1; if (!hit) t.touch.forEach((ms, i) => this.puff(n.at, i < t.touch.length - 1 ? 2 : [0, 3, 6, 2, 5, 4, 3][k] + (dropped ? 1 : 0), ms, i < t.touch.length - 1 ? [-dir[0] * (1 - (i + 1) / t.touch.length), -dir[1] * (1 - (i + 1) / t.touch.length)] : undefined));
    if (k === 4 && !dropped && !hit) for (const [f, ms] of [[0.92, 0.12], [0.3, 0.84]]) this.puff(n.at, 2, t.land * ms, [-dir[0] * f, -dir[1] * f]);
    const force = THUD[k] * (dropped ? 1.1 : 1); if (force > 7.9) this.jolt(n.at, force, t.land, n.key); if (hit && k > 3) this.quake(t.hit, k === 5 || k === 4 ? 1 : 0.6, [dir[0] / L, dir[1] / L]);
  }
  /** Those who stand near jump up a little, the nearest first. */
  private jolt(at: XY, force: number, ms: number, but: number) { this.soon(ms, (t) => this.bump(at, force, t, but)); }
  private bump(at: XY, force: number, delay: number, but: number) {
    for (const w of this.seen.values()) { const d = Math.hypot(w.at[0] - at[0], w.at[1] - at[1]); if (w.key === but || d > 1.6 || busy(this.body(w.el))) continue; const h = (force - 4) * (d < 1.1 ? 1.15 : 0.7), ms = 110 + h * 9; run(this.body(w.el), poses(ms + 90, (t) => { const z = h * arc(t, 0, ms), s = arc(t, ms, ms + 90) * 0.07; return pose(-z, Math.sign(w.at[0] - at[0]) * z * 0.35, 1 + s * 0.8, 1 - s); }), { duration: ms + 90, delay: delay + d * 22 }); }
  }
  /** The whole board takes the blow. */
  private quake(delay: number, force: number, [x, y]: XY) { const f = (k: number) => `translate(${(x * k * force).toFixed(2)}%,${(y * k * force).toFixed(2)}%)`; run(this.root, [{ transform: f(0) }, { transform: f(0.85), offset: 0.16 }, { transform: f(-0.42), offset: 0.42 }, { transform: f(0.18), offset: 0.7 }, { transform: f(0) }], { duration: 260, delay }); }
  /** What a blow looks like at the moment of the hit. */
  private blow(how: How, at: XY, dir: XY, t: number, prey: number) {
    const L = Math.hypot(...dir) || 1, k = prey & 7, z = 0.75 + k * 0.09, a = Math.atan2(dir[1], dir[0]);
    const flash = make('b-flash', this.low, FLASH); flash.style.transform = place(at); run(flash.firstElementChild!, [{ transform: `rotate(${k * 17}deg) scale(${0.35 * z})`, opacity: 1 }, { transform: `rotate(${k * 17 + 8}deg) scale(${1.12 * z})`, opacity: 1, offset: 0.35, easing: 'ease-in' }, { transform: `rotate(${k * 17 + 14}deg) scale(${1.3 * z})`, opacity: 0 }], { duration: 170, delay: t - 8, fill: 'both', easing: OUT }, () => flash.remove());
    if (how === 'slash') { const e = make('b-slash', this.high); e.style.cssText = `left:${(at[0] + 0.5) * 12.5}%;top:${(at[1] + 0.5) * 12.5}%;transform:rotate(${a + 0.16}rad)`; const i = make('', e); run(i, [{ transform: 'translateX(-60%) scaleX(0)', opacity: 1 }, { transform: 'translateX(0) scaleX(1)', opacity: 1, offset: 0.4 }, { transform: 'translateX(62%) scaleX(.05)', opacity: 0.6 }], { duration: 210, delay: t - 45, fill: 'both', easing: OUT }, () => e.remove()); }
    if (how === 'whirl') { const e = make('b-whirl', this.high); e.style.transform = place(at); const i = make('', e); run(i, [{ transform: 'scale(.3,.2) rotate(0deg)', opacity: 0 }, { transform: 'scale(1,.62) rotate(200deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.25,.8) rotate(420deg)', opacity: 0 }], { duration: 330, delay: t, fill: 'both', easing: 'ease-out' }, () => e.remove()); }
    if (how === 'ram') this.puff(at, 3, t, [-dir[0] / L * 0.6, -dir[1] / L * 0.6]);
    this.puff(at, 3 + k, t); const from = this.screen(at, 0.45), size = this.box!.width / 8; this.spray(t, from, { kind: 'shard', n: 1 + k, speed: size * 8, dir: how === 'stamp' ? -90 : (a * 180) / Math.PI - 25, fan: how === 'stamp' ? 200 : 110, size: size * 0.2, colors: prey > 8 ? ['#4a5a86', '#33406a'] : ['#fffaf0', '#e3d3b4'], g: 1100, life: 0.62 });
  }
  private spray(ms: number, at: Pt, o: Burst) { this.soon(ms, (t) => burst(at, { ...o, delay: Math.max(0, t - 8) / 1000 })); }
  /** What only happens at the end of a movement is prepared shortly before, so that the piece itself starts in the very next picture. */
  private soon(ms: number, f: (ms: number) => void) { if (ms < 90) { f(ms); return; } const at = performance.now() + ms; this.later(ms - 50, () => f(Math.max(0, at - performance.now())), false); }
  /** The queen leaves a ribbon of light behind her. */
  private trail(a: XY, b: XY, ms: number) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = make('b-trail', this.low); e.style.cssText = `left:${(a[0] + 0.5) * 12.5}%;top:${(a[1] + 0.62) * 12.5}%;width:${L * 12.5}%;transform:rotate(${Math.atan2(b[1] - a[1], b[0] - a[0])}rad)`; const i = make('', e);
    run(i, [{ transform: 'translateX(0) scaleX(0)', opacity: 0.9 }, { transform: 'translateX(0) scaleX(.94)', opacity: 0.9, offset: 0.5 }, { transform: 'translateX(100%) scaleX(0)', opacity: 0 }], { duration: ms * 1.75, delay: ms * 0.08, fill: 'both', easing: 'cubic-bezier(.4,.1,.5,1)' }, () => e.remove());
  }

  private fling(w: Seen, how: How, dir: XY, hit: number, hold: number, v: View) {
    const box = v.tray?.(w.p) ?? null, h = box?.getBoundingClientRect(), r = h?.width ? this.root.getBoundingClientRect() : null, q = r ? r.width / 8 : 1, d: XY = h && r ? [(h.left + h.width / 2 - r.left) / q - 0.5 - w.at[0], (h.top + h.height / 2 - r.top) / q - 0.5 - w.at[1]] : [0, 0];
    const c = this.ghost(w), x = victim(how, w.p, hit, hold, dir, h?.width ? { d, size: h.width / q } : undefined);
    this.stare(c, Math.max(0, hit - 190), 0); run(this.body(c), x.body, { duration: x.all, fill: 'forwards' }, () => c.remove()); if (x.gone) run(this.body(c), x.gone, { duration: x.all, fill: 'forwards' }); run(c.children[0], [{ opacity: 0.16 }, { opacity: 0 }], { duration: 70, delay: hit + hold, fill: 'forwards' });
    if (box && h?.width) { this.out(x.all); halt(box); run(box, [{ opacity: 0 }, { opacity: 0 }], { duration: x.all }); run(box, [{ transform: 'scale(1.25,.7)' }, { transform: 'scale(.86,1.2)', offset: 0.35 }, { transform: 'scale(1.07,.94)', offset: 0.68 }, { transform: 'none' }], { duration: 300, delay: x.all, easing: 'ease-out' }); this.boxed = x.all; }
  }
  /** Taken in passing: a ring shows the square where the pawn stood, because nobody has gone there. */
  private passed(prey: Seen, by: Seen, t: number) { const e = make('b-ping amber', this.low); e.style.transform = place(prey.at); const i = make('', e); run(i, [{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.25 }, { transform: 'scale(1)', opacity: 1, offset: 0.75 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 900, delay: Math.max(0, t - 120), fill: 'both' }, () => e.remove()); this.puff(prey.at, 4, t + 10); }

  /** Dust that is pushed away along the ground. */
  private puff(at: XY, n: number, ms: number, off?: XY) { this.soon(ms, (t) => this.dust(at, n, t, off)); }
  private dust([x, y]: XY, n: number, delay: number, off?: XY) {
    if (off) { x += off[0]; y += off[1]; }
    for (let i = 0; i < n; i++) {
      const b = make('bit', this.low), a = (n > 1 ? (i / (n - 1)) * Math.PI : Math.random() * Math.PI) + (Math.random() - 0.5) * 0.5, r = 70 + Math.random() * 75, cx = Math.cos(a) * r, cy = -Math.sin(a) * r * 0.2 + 6, z = 0.75 + Math.random() * 0.6; b.style.left = `${(x + 0.5 + Math.cos(a) * 0.2) * 12.5}%`; b.style.top = `${(y + 0.86) * 12.5}%`;
      run(b, [{ transform: 'translate(0%,0%) scale(.25)', opacity: 0.95 }, { transform: `translate(${cx * 0.8}%,${cy}%) scale(${z})`, opacity: 0.8, offset: 0.4 }, { transform: `translate(${cx}%,${cy - 26}%) scale(${z * 0.6})`, opacity: 0 }], { duration: 330 + Math.random() * 130, delay, fill: 'forwards', easing: 'cubic-bezier(.15,.7,.4,1)' }, () => b.remove());
    }
  }

  /** The pawn is lifted into a beam of light and grows, and somebody else comes down. */
  private promote(w: Seen, n: Seen, t: number) {
    const old = document.createElement('div'); old.className = 'bd'; if (w.art) old.append(w.art.isConnected ? w.art.cloneNode(true) : w.art); n.el.append(old); n.el.classList.add('b-lit');
    const beam = make('b-heaven', this.low); beam.style.transform = place(n.at); const ray = make('', beam); run(ray, [{ transform: 'scale(.1,1)', opacity: 0 }, { transform: 'scale(1,1)', opacity: 1, offset: 0.2 }, { transform: 'scale(1.1,1)', opacity: 1, offset: 0.55 }, { transform: 'scale(.5,1)', opacity: 0 }], { duration: 950, delay: t, fill: 'both', easing: 'ease-in-out' }, () => beam.remove());
    const sun = make('rays', this.low); sun.style.transform = place(n.at); const inner = make('', sun); run(inner, [{ transform: 'scale(.2) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(35deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.2) rotate(100deg)', opacity: 0 }], { duration: 1300, delay: t + 160, fill: 'both', easing: 'ease-out' }, () => sun.remove());
    // It rises, turns faster and faster, and at the brightest moment it is somebody else.
    const S = 330;
    run(old, poses(S, (u) => { const k = seg(u, 0, S); return pose(-46 * k, 0, spin((u / S) ** 2 * 1.75) * (1 + 0.15 * k), 1 + 0.22 * k); }), { duration: S, delay: t, fill: 'both' }); run(old, [{ opacity: 1 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }], { duration: S, delay: t, fill: 'both' }, () => old.remove());
    const b = this.body(n.el), all = 1020, down = S + 250; halt(b); run(b, [{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], { duration: t + S - 10, fill: 'backwards' });
    run(b, act([0, 0], { all: all - S, z: (u) => (u < 130 ? 46 + 12 * seg(u, 0, 130) : 58 * (1 - clamp((u - 130) / 120, 0, 1) ** 2)), spin: (u) => (u < 150 ? spin((1 - u / 150) ** 2) : 1), stretch: (u) => 0.12 * (1 - seg(u, 0, 160)), thuds: [[250, 13]], flat: true }).map((q, i, l) => { const k = 1 + 0.3 * (1 - seg((i / (l.length - 1)) * (all - S), 120, 250)); return { transform: say({ ...q, w: q.w * k, h: q.h * k }) }; }), { duration: all - S, delay: t + S - 10, fill: 'backwards' });
    this.jolt(n.at, 12, t + down, n.key); this.puff(n.at, 6, t + down); this.quake(t + down, 0.5, [0, 1]); const p = this.screen(n.at, 0.2); this.spray(t + S, p, { kind: ['star', 'spark', 'spark'], n: 16, speed: 330, colors: gold }); this.later(t + down + 200, () => n.el.classList.remove('b-lit')); this.scene.push(old, beam, sun);
  }

  /** A line of light from one square to another. */
  private beam(v: View, a: number, b: number, cls: string, delay: number, stay: number) {
    const [x, y] = v.xy(a), [x2, y2] = v.xy(b), L = Math.hypot(x2 - x, y2 - y), e = make('beam ' + cls, this.low); e.style.cssText = `left:${(x + 0.5) * 12.5}%;top:${(y + 0.5) * 12.5}%;width:${L * 12.5}%;transform:rotate(${Math.atan2(y2 - y, x2 - x)}rad)`;
    const i = make('', e); this.scene.push(e); if (still()) { i.style.opacity = String(stay); return; } run(i, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 80 + L * 9, delay, fill: 'both', easing: 'ease-out' }); run(i, [{ opacity: 1 }, { opacity: stay }], { duration: 420, delay: delay + 260, fill: 'forwards' });
  }
  private ring(at: XY, cls: string, delay: number, z = 1) { const e = make('b-ping ' + cls, this.low); e.style.transform = place(at); const i = make('', e); run(i, [{ transform: `scale(${0.4 * z})`, opacity: 0 }, { transform: `scale(${1.1 * z})`, opacity: 1, offset: 0.3 }, { transform: `scale(${2.2 * z})`, opacity: 0 }], { duration: 620, delay, fill: 'both', easing: 'ease-out' }, () => e.remove()); }
  /** The king notices a check: he jumps up, and trembles towards the one he is afraid of. */
  private shiver(v: View, king: number, t: number) {
    const foe = (1 - v.pos.turn) as Color, k = this.on(king); if (!k) return; let hit = 0, side = 1; for (const a of v.pos.attackers(king, foe)) { const [x, y] = v.xy(a); side = Math.sign(k.at[0] - x) || 1; hit = Math.max(hit, 60 + Math.hypot(x - k.at[0], y - k.at[1]) * 8); this.beam(v, a, king, 'alarm', t, 0); }
    this.ring(k.at, '', t + hit); this.stare(k.el, t + hit, 640); const all = 820; run(this.body(k.el), frames(act([0, 0], { all, z: (u) => 24 * arc(u, 50, 215), stretch: (u) => -0.12 * seg(u, 0, 45) * (1 - seg(u, 45, 80)) - 0.07 * seg(u, 240, 320) * (1 - seg(u, 620, 760)), turn: (u) => side * 8 * seg(u, 230, 310) * (1 - seg(u, 620, 780)) + Math.sin(u / 11) * 2.4 * seg(u, 240, 300) * (1 - seg(u, 560, 700)), thuds: [[215, 8]] })), { duration: all, delay: t + hit });
  }
  /** Checkmate: the light goes down, who gives check and who guards each way out is shown, and then the king falls. In a stalemate the ways out are shut too, but he stays on his feet. */
  private caught(v: View, king: number, mate: boolean, t: number, quiet: boolean, by: Seen | null) {
    const g = v.pos, c = g.turn, foe = (1 - c) as Color, k = this.on(king); if (!k) return; const me = g.b[king], all: Animation[] = [], fine = (a: Animation) => { all.push(a); return a; };
    g.b[king] = 0; const shut = KG[king].filter((q) => !g.b[q] || g.b[q] >> 3 !== c).map((q) => [q, g.attackers(q, foe)[0]] as const).filter((x) => x[1] !== undefined); g.b[king] = me; const hunters = mate ? g.attackers(king, foe) : [];
    if (mate && !quiet) {
      const night = make('b-hush', this.low); this.scene.push(night); fine(run(night, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: t, fill: 'both', easing: 'ease-out' })); fine(run(night, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: t + FALL + 500, fill: 'forwards' }));
      for (const w of [k, ...hunters.map((a) => this.on(a))]) w?.el.classList.add('b-lit'); this.ring(k.at, '', t + 60, 1.2);
    }
    if (mate && !quiet) this.stare(k.el, t, FALL - 200); for (const a of hunters) this.beam(v, a, king, 'alarm', quiet ? 0 : t, 0.75);
    const proud = new Set<number>(), slot = Math.min(75, 300 / Math.max(1, shut.length)); let i = 0;
    for (const [q, a] of shut) {
      const guard = this.on(a), hail = (d: number) => { if (quiet || !guard || proud.has(a) || busy(this.body(guard.el))) return; proud.add(a); const h = hop(11, 5); run(this.body(guard.el), h.body, { duration: h.all, delay: d - 60 }); };
      if (g.b[q]) { hail(t + 210 + i * slot); continue; } // a guarded piece stands there, that says enough
      const e = make('shut' + (mate ? '' : ' blue'), this.low, '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>'); e.style.transform = place(v.xy(q)); this.scene.push(e); if (quiet) continue; const d = t + 210 + i++ * slot;
      fine(run(e.firstElementChild!, [{ transform: 'scale(0) rotate(-40deg)', opacity: 0 }, { transform: 'scale(1.22) rotate(8deg)', opacity: 1, offset: 0.45 }, { transform: 'scale(.94)', opacity: 1, offset: 0.72 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: d, fill: 'backwards', easing: 'ease-out' }));
      hail(d);
    }
    const b = this.body(k.el); if (!mate) { if (!quiet) run(b, poses(1300, (u) => pose(0, 9 * (seg(u, 0, 160) - 2 * seg(u, 420, 640) + seg(u, 1000, 1200)))), { duration: 1300, delay: t + 200 }); return; }
    // He falls away from the one who caught him, if there is room, and never off the board.
    const kx = v.xy(king)[0], foeX = by?.at[0] ?? this.on(hunters[0] ?? -1)?.at[0] ?? 0, side = kx > 6.5 ? -1 : kx < 0.5 ? 1 : foeX > kx ? -1 : 1, lie = pose(-14, side * 88, 0.96, 0.96, side * -30); this.kept.push(b, k.el.children[0]);
    if (quiet) { run(b, [{ transform: say(lie) }, { transform: say(lie) }], { duration: 1, fill: 'forwards' }); return; }
    // He starts up, looks for a way out on both sides, sways, and falls like a tree: slowly first.
    const F = FALL, tip = 560, look = (u: number) => 11 * (seg(u, 210, 290) - 2 * seg(u, 350, 440) + seg(u, 500, 570));
    fine(run(b, act([0, 0], { all: F + 420, z: (u) => 26 * arc(u, 40, 190) + 14 * Math.max(0, seg(u, tip + 120, F)), flat: true, stretch: (u) => -0.12 * seg(u, 0, 40) * (1 - seg(u, 40, 70)) - 0.05 * seg(u, 210, 260) * (1 - seg(u, tip, F)), turn: (u) => { const d = clamp((u - tip) / (F - tip), 0, 1), after = u - F; return look(u) * side * -1 + (u < tip ? Math.sin(u / 10) * 1.6 * seg(u, 210, 300) : side * (-13 * arc(d, 0, 0.75) + 88 * d ** 2.6)) + (after > 0 ? -side * (15 * arc(after, 0, 170) + 4 * arc(after, 170, 280)) : 0); }, thuds: [[190, 7]] }).map((q, j, l) => { const u = (j / (l.length - 1)) * (F + 420), d = clamp((u - tip) / (F - tip), 0, 1) ** 2.6; return { transform: say({ ...q, x: q.x + side * -30 * d, w: q.w * (1 - 0.04 * d), h: q.h * (1 - 0.04 * d) }) }; }), { duration: F + 420, delay: t, fill: 'forwards' }));
    fine(run(k.el.children[0], [{ transform: 'none' }, { transform: `translateX(${side * 6}%) scaleX(1.5)` }], { duration: 170, delay: t + F - 130, fill: 'forwards' })); this.puff(k.at, 7, t + F, [side * 0.2, 0]); this.quake(t + F, 0.9, [side * 0.4, 1]); this.jolt(k.at, 11, t + F, k.key);
    // What comes after the fall is made when he falls, so that few things wait on the board until then.
    const start = performance.now(); this.soon(t + F - 60, (w) => {
      if (this.touched > start) return; const f = w + 60;
      // His crown comes off and rolls away until it tips over.
      const crown = make('b-crown', this.high, CROWN); crown.style.transform = place(k.at); this.scene.push(crown); const edge = (side > 0 ? 7 - kx : kx) + 0.4, R = 820; // it bounces back from the rim of the board
      fine(run(crown.firstElementChild!, poses(R, (u) => { const q = u / R, roll = 1 - (1 - q) ** 2.2, far = 0.62 + 1.9 * roll, x = side * (far > edge ? edge - (far - edge) * 0.6 : far) * 100; return about(12, { x, y: -(46 * (1 - Math.min(1, u / 130) ** 2) + 26 * arc(u, 130, 300) + 8 * arc(u, 300, 400)), r: side * (20 + 356 * roll + (q > 0.72 ? 16 * Math.sin((q - 0.72) * 42) * (1 - q) * 3.5 : 0)), w: 1, h: 1 }); }), { duration: R, delay: f - 40, fill: 'forwards' })); fine(run(crown, [{ opacity: 0 }, { opacity: 0, offset: 0.98 }, { opacity: 1 }], { duration: f - 40, fill: 'backwards' })); fine(run(crown, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: f + R + 500, fill: 'forwards' }));
      // The winners jump for joy, and the one who did it stands in the light.
      const hero = by && by.p >> 3 === foe ? by : this.on(hunters[0] ?? -1); if (hero) { const sun = make('rays slow', this.low); sun.style.transform = place(hero.at); this.scene.push(sun); fine(run(make('', sun), [{ transform: 'scale(.2) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(40deg)', opacity: 1, offset: 0.2 }, { transform: 'scale(1.05) rotate(150deg)', opacity: 1, offset: 0.8 }, { transform: 'scale(1.1) rotate(180deg)', opacity: 0 }], { duration: 2100, delay: f - 60, fill: 'both' })); }
      const from = hero?.at ?? k.at; for (const w of this.seen.values()) if (w.p >> 3 === foe) { const d = Math.hypot(w.at[0] - from[0], w.at[1] - from[1]), h = hop(w === hero ? 46 : 27, 7); for (const n of w === hero ? [0, 1] : [0]) run(this.body(w.el), h.body, { duration: h.all, delay: f + 90 + d * 62 + n * 430 }); }
      if (hero) this.spray(f + 160, this.screen(hero.at, 0.2), { kind: ['star', 'spark'], n: 12, speed: 340, colors: gold });
    }); this.finale = all;
  }

  /** A soft wave of light runs over the board from a square. The pieces rise a little when it passes. */
  private glow(from: Pt | null, big: boolean) {
    if (still() || !this.v) return; this.box = null; const r = this.root.getBoundingClientRect(), at: XY = from ? [((from.x - r.left) / r.width) * 8 - 0.5, ((from.y - r.top) / r.height) * 8 - 0.5] : [3.5, 3.5]; this.wave(at, 0, big);
  }
  private wave(at: XY, ms: number, big: boolean) { this.soon(ms, (t) => this.shine(at, t, big)); }
  private shine(at: XY, delay: number, big: boolean) {
    const s = make('b-wave', this.root), ms = big ? 1050 : 800; for (let i = 0; i < (big ? 2 : 1); i++) { const w = make(big ? 'great' : '', s); w.style.left = `${(at[0] + 0.5) * 12.5}%`; w.style.top = `${(at[1] + 0.5) * 12.5}%`; run(w, [{ transform: 'scale(.06)', opacity: 0 }, { transform: 'scale(.3)', opacity: 1, offset: 0.16 }, { transform: `scale(${big ? 1.5 : 0.95})`, opacity: 0 }], { duration: ms, delay: delay + i * 190, fill: 'both', easing: 'cubic-bezier(.25,.5,.5,1)' }, i || !big ? () => s.remove() : undefined); }
    for (const w of this.seen.values()) { const d = Math.hypot(w.at[0] - at[0], w.at[1] - at[1]); if (d < 0.4 || d > (big ? 9 : 3.2) || busy(this.body(w.el))) continue; const h = (big ? 13 : 9) * (1 - d / (big ? 14 : 5)); run(this.body(w.el), poses(300, (t) => { const s = arc(t, 200, 300) * 0.06; return pose(-h * arc(t, 0, 200), 0, 1 + s, 1 - s); }), { duration: 300, delay: delay + 60 + d * (big ? 78 : 95) }); }
  }

  /** Marks and stars that changed. */
  private marked(was: View, v: View, land: number, first = false) {
    const own = v.last?.slice(2, 4), wait = Math.round(Math.max(0, this.told - performance.now())), mate = !!this.finale && land > 0, seen = land && !mate ? wait : land;
    for (const [s, m] of Object.entries(v.marks)) {
      if (was.marks[s] !== m && !still()) { const e = this.root.querySelector<HTMLElement>(`[data-sq="${s}"]`); e?.style.setProperty('--after', `${s === own ? Math.round(land) : first ? 0 : wait}ms`); }
      if (was.marks[s] === m || (m !== 'good' && m !== 'bad') || first) continue; const q = sqOf(s), at = v.xy(q), w = this.on(q), mine = s === own || !v.pos.b[q] || !own;
      if (!v.quiet && mine) this.later(seen, () => { this.box = null; this.tell(m === 'good' ? 'right' : 'wrong', { at: this.screen(at) }); });
      if (still()) continue;
      if (m === 'good') { if (!v.quiet) { const found = !own && !v.solved, B = this.screen(at, 0.35), W = this.box!.width; /* One of many squares that were found is worth a ring, a good move a wave of light. */ if (found) this.spray(land, this.screen(at), { kind: 'ring', n: 1, size: W / 3.6, life: 0.4, colors: ['#fff6cf'] }); else if (!v.solved) this.wave(at, mate ? wait - 360 : seen, false); this.spray(land, B, { kind: found ? 'spark' : ['star', 'spark', 'spark'], n: found ? 6 : 9, speed: found ? 190 : 260, colors: gold, size: W / 26 }); } if (w && !this.scene.length) { const h = hop(26, 8); run(this.body(w.el), h.body, { duration: h.all, delay: land + 170 }); } }
      else if (w) run(this.body(w.el), poses(420, (t) => ({ ...pose(0, shake(t)), x: shake(t) * 0.4 })), { duration: 420, delay: land + 120 });
    }
    if (still()) return; const caught = was.stars.filter((s) => !v.stars.includes(s));
    if (was.stars.length > v.stars.length) for (const s of caught) {
      const at = v.xy(sqOf(s)), p = this.screen(at, 0.4), q = this.box!.width / 8, jar = v.jar; this.spray(land, p, { kind: 'spark', n: 9, speed: 240, colors: gold, size: q * 0.34 });
      if (jar?.current?.getBoundingClientRect().width) send('star', 1, p, () => { const r = jar.current?.getBoundingClientRect(); return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, undefined, { delay: land / 1000, size: q * 0.85 }); else this.spray(land, p, { kind: 'star', n: 1, speed: 420, fan: 10, size: q * 0.85 });
    }
    if (v.stars.length > was.stars.length || (v.stars.length && v.stars.every((s) => !was.stars.includes(s)))) this.arrive(v);
  }

  /** Now and then, when nothing happens, one piece shows that it is alive. Never while the child touches the board. */
  private breathe() {
    clearTimeout(this.life); if (!this.v?.live || still()) return;
    this.life = window.setTimeout(() => {
      const v = this.v; if (!v || !this.root.isConnected) return; const stars = [...this.root.querySelectorAll('.star')];
      if (!document.hidden && !v.busy && !this.scene.length && !this.hand && performance.now() - this.touched > 4000) {
        if (stars.length && Math.random() < 0.6) run(any(stars), [{ transform: 'none' }, { transform: 'scale(1.1,.88)', offset: 0.14 }, { transform: 'translateY(-16%) scale(.98,1.08) rotate(-14deg)', offset: 0.4 }, { transform: 'scale(1.1,.9) rotate(4deg)', offset: 0.64 }, { transform: 'scale(.97,1.03)', offset: 0.82 }, { transform: 'none' }], { duration: 720, easing: 'ease-in-out' });
        else if (this.seen.size) this.idle(any([...this.seen.values()]));
      }
      this.breathe();
    }, 5000 + Math.random() * 6000);
  }
  /** Each kind has its own habit. Eyes move first, the body follows. */
  private idle(w: Seen) {
    const b = this.body(w.el), k = w.p & 7, eyes = [...w.el.querySelectorAll('.eye')]; if (busy(b)) return; const go = (ms: number, f: (t: number) => Pose) => run(b, poses(ms, f), { duration: ms }), s = any([-1, 1]);
    const look = (from: number, to: number, x: number) => eyes.forEach((e) => run(e, [{ transform: 'none' }, { transform: `translateX(${x}px)`, offset: 0.12 }, { transform: `translateX(${x}px)`, offset: 0.88 }, { transform: 'none' }], { duration: to - from, delay: from })), wink = (d: number) => eyes.forEach((e) => run(e, [{ transform: 'none' }, { transform: 'scaleY(.1)', offset: 0.4 }, { transform: 'scaleY(.1)', offset: 0.55 }, { transform: 'none' }], { duration: 190, delay: d }));
    if (eyes.length) wink(any([0, 1000])); if (Math.random() < 0.22) { const at = this.screen2(w); burst(at, { kind: 'spark', n: 1, speed: 0, size: at.q * 0.42, life: 0.7, g: 0, colors: ['#ffffff'] }); return; } // a glint of light on its head
    if (k === 1) { look(60, 560, s * -2.4); look(620, 1120, s * 2.4); go(1300, (t) => { const l = seg(t, 110, 240) * (1 - seg(t, 500, 640)), r = seg(t, 660, 800) * (1 - seg(t, 1080, 1230)); return pose(0, s * (r - l) * 11, 1 - 0.02 * (l + r), 1 + 0.03 * (l + r)); }); }
    else if (k === 2) go(1150, (t) => { const m = seg(t, 60, 160) * (1 - seg(t, 520, 640)); return pose(-10 * arc(t, 700, 840) - 10 * arc(t, 850, 980), 9 * m * Math.sin((t - 60) / 34), 1 + 0.06 * arc(t, 980, 1090), 1 - 0.07 * arc(t, 980, 1090)); });
    else if (k === 3) go(1400, (t) => { const m = seg(t, 80, 420) * (1 - seg(t, 760, 1180)); return pose(0, s * 17 * m - s * 3 * arc(t, 0, 120), 1 + 0.03 * m, 1 - 0.04 * m); });
    else if (k === 4) go(1250, (t) => { const m = seg(t, 60, 420) * (1 - seg(t, 640, 700)); const u = t - 690; return pose(0, m * Math.sin(t / 15) * 0.8, 1 - 0.07 * m + (u > 0 ? 0.13 * Math.exp(-u / 110) * Math.cos(u / 26) : 0), 1 + 0.13 * m - (u > 0 ? 0.15 * Math.exp(-u / 110) * Math.cos(u / 26) * (1 - seg(u, 380, 540)) : 0)); });
    else if (k === 5) go(950, (t) => { const c = spin(seg(t, 160, 640)), z = arc(t, 140, 640); return pose(-9 * z, 0, c * (1 + 0.05 * arc(t, 640, 820)), 1 - 0.08 * arc(t, 0, 180) - 0.08 * arc(t, 640, 820) + 0.04 * z); });
    else go(1700, (t) => { const y = seg(t, 80, 620) * (1 - seg(t, 900, 1120)), z = arc(t, 1060, 1300); return pose(0, -s * 5 * y, 1 - 0.05 * y + 0.06 * z, 1 + 0.11 * y - 0.08 * z); });
  }
  private screen2(w: Seen) { this.box = null; return { ...this.screen([w.at[0] + 0.12, w.at[1]], 0.2), q: this.box!.width / 8 }; }
}
/** ms from the check to the king lying on the board. */
const FALL = 860;
const FLASH = '<svg viewBox="-50 -50 100 100"><path d="M0-48L10-17 36-34 21-6 48 4 20 14 28 42 4 24-16 46-15 17-46 20-22 0-42-24-13-15z" fill="#fff6c9" stroke="#ffb61f" stroke-width="5" stroke-linejoin="round"/></svg>';
const CROWN = '<svg viewBox="0 0 100 100"><path d="M27 62L22 34l15 12 13-20 13 20 15-12-5 28q-23 8-46 0z" fill="#ffc93c" stroke="#7a4a06" stroke-width="4.5" stroke-linejoin="round"/><path d="M29 60q21 7 42 0" stroke="#fff3b8" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="22" cy="33" r="5" fill="#ef6351" stroke="#7a4a06" stroke-width="3"/><circle cx="50" cy="25" r="5.500" fill="#58b7e8" stroke="#7a4a06" stroke-width="3"/><circle cx="78" cy="33" r="5" fill="#ef6351" stroke="#7a4a06" stroke-width="3"/></svg>';
