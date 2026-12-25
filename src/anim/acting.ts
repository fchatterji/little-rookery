// Acting without a puppet: things and whole figures that hop, lean and duck as one body, and whose turn it is to do something.
import { useEffect } from 'preact/hooks';
import { alone, calm, run } from './loop';
import { Spring } from './spring';

/** Does one thing after the other, on the shared clock. Times are in seconds. Returns a way to stop it. */
export function beats(list: [number, () => void][]): () => void { let t = 0, i = 0; return run((dt) => { t += dt; while (i < list.length && t >= list[i][0]) list[i++][1](); return i < list.length; }, () => true); }

export interface Pose { x?: number; y?: number; /** Degrees. */ r?: number; /** 0.1 is a tenth taller and thinner, -0.1 is pressed together. */ s?: number }
const FINE = 1 / 120, FRAME = 1 / 40, KEYS = ['x', 'y', 'r', 's'] as const;
/** The time of the picture that is on the screen, in milliseconds: from there a new plan goes on, so nothing jumps. */
const shown = () => (document.timeline?.currentTime as number | null) ?? performance.now();
/** A body that is moved as one piece by springs. It keeps its volume when it is pressed together or stretched.
 * Its way is worked out ahead until it rests, and given to the browser as one animation: so it costs the page nothing while it moves. A new push in the middle of it makes a new plan. */
export class Body {
  x = new Spring(0, 2.6, 0.62); y = new Spring(0, 3.2, 0.55); r = new Spring(0, 2.4, 0.42); s = new Spring(0, 3.6, 0.3);
  /** How high it is in the air during a hop, and how fast. */ private up = 0; private v = 0; private g = 0; private hit: (() => void) | undefined; private stop: (() => void) | null = null;
  /** For which moment the springs stand, and when the last plan was made. */ private at = 0; private made = 0; private act: Animation | null = null; private due = false; private lands = 0;
  constructor(public el: HTMLElement | SVGElement, private more = '') {}
  private step(dt: number) { if (this.g) { this.v += this.g * dt; this.up += this.v * dt; if (this.up >= 0) { this.up = 0; this.g = 0; this.s.kick(-Math.min(5, this.v / 130)); } } for (const k of KEYS) this[k].step(dt); }
  private rests() { return !this.g && this.x.rests(0.05) && this.y.rests(0.05) && this.r.rests(0.04) && this.s.rests(0.002); }
  /** Brings the springs to where the thing is seen now. */
  private now() { const t = shown(); if (this.act) for (let d = Math.min(5, (t - this.at) / 1000); d > 1e-4; d -= FINE) this.step(Math.min(d, FINE)); this.at = t; }
  private wake() { if (this.due) return; this.due = true; queueMicrotask(() => { this.due = false; this.plan(); }); }
  private plan() {
    const e = this.el; if (!e.isConnected) return; const was = this.act, t = shown(); if (!was) this.at = t;
    // Whoever is pushed again and again gets short plans.
    const n = t - this.made < 160 ? 14 : 160, keep = [this.up, this.v, this.g, ...KEYS.flatMap((k) => [this[k].x, this[k].v])], F: Keyframe[] = [{ transform: this.say() }], per = Math.round(FRAME / FINE); let land = this.g ? 0 : -1, i = 0; this.made = t;
    while (i < n && !this.rests()) { i++; for (let q = 1; q <= per; q++) { this.step(FINE); if (!land && !this.g) land = (i - 1) * FRAME + q * FINE; } F.push({ transform: this.say() }); }
    const done = this.rests(); if (done) F.push({ transform: this.say(true) }); e.style.transform = F[F.length - 1].transform as string; [this.up, this.v, this.g] = keep; KEYS.forEach((k, j) => { this[k].x = keep[3 + j * 2]; this[k].v = keep[4 + j * 2]; });
    if (land > 0) { clearTimeout(this.lands); this.lands = window.setTimeout(() => { const f = this.hit; this.hit = undefined; f?.(); }, land * 1000 - (t - this.at)); }
    const a = (this.act = F.length > 1 && e.animate ? e.animate(F, { duration: (F.length - 1) * FRAME * 1000 }) : null); if (a) { a.startTime = this.at; a.onfinish = () => { if (this.act !== a) return; this.now(); this.act = null; if (done) for (const k of KEYS) this[k].set(this[k].to); else this.plan(); }; } was?.cancel();
  }
  private say(end = false) { const p = (k: Spring) => (end ? k.to : k.x), h = 1 + Math.max(-0.4, Math.min(0.5, p(this.s) + (this.g ? Math.min(0.12, Math.abs(this.v) / 2600) : 0))); return `translate(${p(this.x).toFixed(2)}px,${(p(this.y) + this.up).toFixed(2)}px) rotate(${p(this.r).toFixed(2)}deg) scale(${(1 / Math.sqrt(h)).toFixed(4)},${h.toFixed(4)})${this.more}`; }
  /** Goes there, in its own soft way. What is not named stays. */
  to(p: Pose) { this.now(); for (const k of KEYS) if (p[k] !== undefined) this[k].to = p[k]!; this.wake(); return this; }
  kick(p: Pose) { this.now(); for (const k of KEYS) if (p[k] !== undefined) this[k].kick(p[k]!); this.wake(); return this; }
  set(p: Pose) { this.now(); for (const k of KEYS) if (p[k] !== undefined) this[k].set(p[k]!); this.act?.cancel(); this.act = null; this.el.style.transform = this.say(); if (!this.rests()) this.wake(); return this; }
  /** Bends down first, flies up `h` pixels and is back after `sec`. `x` is where it comes down. */
  hop(h: number, sec = 0.42, x?: number, hit?: () => void) { if (calm()) return this; this.stop?.(); this.to({ s: -0.15 }); this.stop = beats([[0.11, () => { this.now(); this.s.to = 0; this.s.kick(2.4); this.up = -0.01; this.v = (-4 * h) / sec; this.g = (8 * h) / sec / sec; this.hit = hit; if (x !== undefined) this.x.to = x; this.wake(); }]]); return this; }
  free() { this.stop?.(); clearTimeout(this.lands); this.hit = undefined; if (this.act) { this.now(); this.act.cancel(); this.act = null; this.el.style.transform = this.say(); } for (const k of KEYS) this[k].set(this[k].x); this.g = this.up = 0; }
}

// ---- whose turn it is ----
interface Turn { el: Element; /** Starts it and says how many seconds it takes. */ play: () => number; last: number; often: number }
const turns = new Set<Turn>(), BEAT = 0.2; let clock = 0, wait = 1.6, playing: Turn | null = null;
/** Somebody did something: the next little scene waits. */
export const hush = (sec = 2.5) => { wait = Math.max(wait, sec); };
function next() {
  if (!turns.size) { clearInterval(clock); clock = 0; return; } if (document.hidden || alone() || (wait -= BEAT) > 0) return; playing = null; wait = 1; if (document.querySelector('.veil')) return;
  const now = performance.now(), here = [...turns].filter((t) => { if (!t.el.isConnected || t.el.closest('.pg-old')) return false; const r = t.el.getBoundingClientRect(); return r.width && r.top > -r.height * 0.3 && r.bottom < innerHeight + r.height * 0.3; }); if (!here.length) return;
  // Whoever has waited longest comes first, but not always in the same order.
  playing = here.sort((a, b) => (now - b.last) * b.often * (0.7 + Math.random() * 0.6) - (now - a.last) * a.often * (0.7 + Math.random() * 0.6))[0]; playing.last = now; wait = playing.play() + 0.7 + Math.random() * 1.5;
}
/** Things on a page that can do something by themselves take turns, so that there is one thing to look at and never two. Only what can be seen gets a turn. */
export function useTurn(el: () => Element | null | undefined, play: () => number, often = 1, deps: unknown[] = []) {
  useEffect(() => { const e = el(); if (!e || calm()) return; const t: Turn = { el: e, play: () => (el() ? play() : 0.5), last: performance.now() - 20000 * Math.random(), often }; turns.add(t); if (!clock) { wait = 1.4; clock = window.setInterval(next, BEAT * 1000); } return () => { turns.delete(t); }; }, deps);
}
