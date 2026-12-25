// The air of a place. `blow` lets something on the page bend in the wind. `<Ambience kind="meadow" />` is a canvas with the weather of a place.
// It answers: a tap scatters what flies there, a swipe is a gust. In calm mode it is a still picture.
// None of it costs the page any time: where a thing will be in the next seconds is worked out ahead and given to the browser as one animation,
// and the weather is drawn in a worker. Without OffscreenCanvas (Safari 15) the page draws it, 30 times a second.
import { h } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { alone, calm, quality, run, whenAlone } from './loop';
import { Spring, clamp, lerp } from './spring';
import { Air, type Look } from './air';
import { gusts, seconds, windAt } from './wind';
import type { Order } from './air.worker';
import type { Pt } from './particles';
export { windAt };

// ---- gusts ----
/** Always known a few seconds ahead, because that is how far `plan` looks. */
function weather(now: number) { while (gusts.length && now - gusts[0].at > 8) gusts.shift(); if (!gusts.some((g) => g.at > now)) { const l = gusts[gusts.length - 1], quiet = !l || now - l.at > 30; gusts.push({ at: quiet ? now + 1.5 : Math.max(now + 6, l.at + 7 + Math.random() * 8), power: 0.55 + Math.random() * 0.5, dir: 1, wide: innerWidth }); tellAll(); } }
/** A gust of wind now. `dir` is 1 from the left and -1 from the right. */
export function gust(power = 1, dir = 1) { if (calm()) return; const now = seconds(); while (gusts.length && gusts[gusts.length - 1].at > now) gusts.pop(); if (gusts.length > 4) gusts.shift(); gusts.push({ at: now, power, dir, wide: innerWidth }); tellAll(); for (const r of reeds.values()) r.end = Math.min(r.end, now + (dir > 0 ? r.x : innerWidth - r.x) / 720); wake(0); }

// ---- things that bend ----
/** What the wind does to a thing: `w` is the wind as the thing feels it. Returns a transform. */
export type Bend = (w: number, now: number) => string;
interface Reed { el: Element; bend: Bend; hz: number; z: number; free: boolean; fine: boolean; x: number; y: number; seen: boolean; /** When it needs a new plan. */ end: number; from: number; xs: number[]; vs: number[]; run: Animation | null }
const reeds = new Map<Element, Reed>(), STEP = 1 / 12; let eye: IntersectionObserver | null = null, beat = 0;
/** Where it is now, and how fast it moves. */
const state = (r: Reed, now: number): [number, number] => { const f = clamp((now - r.from) / STEP, 0, Math.max(0, r.xs.length - 1)), i = Math.min(r.xs.length - 2, Math.floor(f)); return r.xs.length < 2 ? [r.free ? 0 : 0.1, 0] : [lerp(r.xs[i], r.xs[i + 1], f - i), lerp(r.vs[i], r.vs[i + 1], f - i)]; };
/** Works out how it will move in the next seconds. It follows the wind late, swings over and comes to rest. */
function plan(r: Reed, now: number, kick = 0) {
  const [x, v] = state(r, now), s = new Spring(x, r.hz, r.z), n = r.free ? 80 : 60 + Math.floor(Math.random() * 24), frames: Keyframe[] = [], old = r.run; s.v = v + kick; r.xs = []; r.vs = [];
  for (let k = 0; k <= n; k++) { const t = now + k * STEP; r.xs.push(s.x); r.vs.push(s.v); frames.push({ transform: r.bend(s.x, t) }); if (r.free && k > 4 && s.rests(0.004)) break; s.to = r.free ? 0 : windAt(r.x, t + STEP); s.step(STEP); }
  const secs = (frames.length - 1) * STEP, a = r.run = r.el.animate(frames, { duration: secs * 1000, fill: 'forwards' }); if (old?.startTime != null && kick === 0 && now - r.from < 60) a.startTime = +old.startTime + (now - r.from) * 1000; old?.cancel(); r.from = now; r.end = r.free ? Infinity : now + secs - 0.5 - Math.random() * 0.7;
}
/** A few of them get a new plan at a time, so that no picture has to wait for it. */
function tick() {
  beat = 0; if (document.hidden || alone() || !reeds.size && !stages.size) return; const now = seconds(); weather(now); let some = 2; for (const r of reeds.values()) if (r.seen && r.end <= now) { if (r.fine && (quality.level < 2 || innerWidth < 720)) r.end = Infinity; else if (some-- > 0) plan(r, now); }
  if (q !== quality.level) { q = quality.level; order({ id: 0, q }); } wake(some < 0 ? 24 : 110);
}
const wake = (ms: number) => { if (beat && ms) return; clearTimeout(beat); beat = window.setTimeout(tick, ms); };
/** Lets something bend in the wind. `hz` and `z` are as in Spring. `free` things do not feel the wind and only move when they are pushed. `fine` ones are ornaments: on a phone or a slow device they rest until somebody touches them or a gust is made. */
export function blow(el: Element, bend: Bend, { hz = 1.2, z = 0.3, free = false, fine = false } = {}): () => void {
  if (calm()) return () => {}; const r: Reed = { el, bend, hz, z, free, fine, x: 0, y: 0, seen: false, end: free ? Infinity : 0, from: 0, xs: [], vs: [], run: null };
  eye ??= new IntersectionObserver((all) => { for (const e of all) { const k = reeds.get(e.target); if (k) { const b = e.boundingClientRect; k.seen = e.isIntersecting; k.x = b.left + b.width / 2; k.y = b.top + b.height / 2 + scrollY; } } wake(40); }, { rootMargin: '40px' });
  reeds.set(el, r); eye.observe(el); hear(); return () => { reeds.delete(el); eye?.unobserve(el); r.run?.cancel(); };
}
/** Pushes one thing that hangs in the wind, like a bell. */
export const nudge = (el: Element | null | undefined, v: number) => { const r = el && reeds.get(el); if (r) plan(r, seconds(), v); };
/** Shakes everything around a place on the screen, as when somebody touches the leaves. */
export function rustle(at: Pt, power = 6, far = 190) { const now = seconds(); for (const r of reeds.values()) { const dx = r.x - at.x, d = Math.hypot(dx, r.y - scrollY - at.y); if (r.seen && !r.free && d < far) plan(r, now, power * (1 - d / far) * (dx < 0 ? -1 : 1)); } }

// ---- the canvases ----
interface Stage { cv: HTMLCanvasElement; quiet: boolean; give(o: Partial<Order>): void }
const stages = new Set<Stage>(), here = new Set<Air>(); let ids = 0, worker: Worker | null | undefined, q = 2, off = false;
const order = (o: Order, move: Transferable[] = []) => worker?.postMessage(o, move), tellAll = () => order({ id: 0, gusts });
const can = () => { if (worker === undefined) { worker = null; try { if ('transferControlToOffscreen' in HTMLCanvasElement.prototype && new OffscreenCanvas(1, 1).getContext('2d')) worker = new Worker(new URL('./air.worker.ts', import.meta.url), { type: 'module' }); if (worker) worker.onerror = () => { worker = null; }; } catch { /* the page draws it */ } } return worker; };
function put(cv: HTMLCanvasElement, look: Look): Stage {
  const id = ++ids; if (!look.still && can()) { const off = cv.transferControlToOffscreen(); order({ id, make: { ...look, cv: off } }, [off]); tellAll(); return { cv, quiet: look.quiet, give: (o) => order({ id, ...o }) }; }
  const a = new Air(cv, look); if (!look.still) { here.add(a); if (!off) { off = true; run((dt) => { if (!here.size) return off = false; const now = seconds(); for (const x of here) if (x.seen) { x.top = scrollY; x.q = quality.level; x.step(dt, now, true); } return true; }); } }
  return { cv, quiet: look.quiet, give: (o) => { if (o.end) here.delete(a); if (o.size) a.size(...o.size); if (o.seen !== undefined) a.seen = o.seen; if (o.poke) a.poke(o.poke.x, o.poke.y); if (o.seats) a.seats = o.seats; } };
}

// ---- a finger or a mouse that brushes over the page ----
let from: { x: number; y: number; t: number } | null = null, hears = false;
const down = (e: PointerEvent) => { from = { x: e.clientX, y: e.clientY, t: performance.now() }; if (!calm()) for (const s of stages) if (!s.quiet) { const r = s.cv.getBoundingClientRect(); s.give({ poke: { x: e.clientX - r.left, y: e.clientY - r.top } }); } };
const up = (x: number, y: number) => { if (!from) return; const dx = x - from.x, dt = performance.now() - from.t; if (Math.abs(dx) > 70 && Math.abs(dx) > 1.7 * Math.abs(y - from.y) && dt < 600 && !document.querySelector('.board.live')) gust(clamp(Math.abs(dx) / dt, 0.6, 1.6), Math.sign(dx)); from = null; };
function hear() {
  wake(60); if (hears) return; hears = true; const o = { passive: true };
  document.addEventListener('pointerdown', down, o); document.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') up(e.clientX, e.clientY); }, o); document.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; if (t) up(t.clientX, t.clientY); }, o);
  addEventListener('scroll', () => { if (stages.size) order({ id: 0, top: scrollY }); }, o); const rest = () => { order({ id: 0, rest: document.hidden || alone() }); wake(60); }; document.addEventListener('visibilitychange', rest); whenAlone(rest);
}
/** The weather of a place, on a canvas. `kind` is a world (see `airOf`), a time of the day (`day`, `day-sky` ...) or one single thing (`snow`). `quiet` is for the land behind a board: few, pale, slow. `seats` are places on the screen where a butterfly may sit down. */
export function Ambience({ kind, quiet = false, class: cls = '', seats }: { kind: string; quiet?: boolean; class?: string; seats?: () => Pt[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, still = calm(), s = put(cv, { kind, quiet, w: cv.clientWidth, h: cv.clientHeight, dpr: devicePixelRatio, top: scrollY, q: quality.level, still, part: cls === 'in-sky' ? 0.56 : 1 }), size = new ResizeObserver(() => s.give({ size: [cv.clientWidth, cv.clientHeight] })); size.observe(cv); if (still) return () => size.disconnect();
    const see = new IntersectionObserver((e) => s.give({ seen: e[e.length - 1].isIntersecting })), sit = () => { const r = cv.getBoundingClientRect(); s.give({ seats: seats!().map((p) => ({ x: p.x - r.left, y: p.y - r.top })) }); }, T = seats ? window.setInterval(sit, 1700) : 0; if (seats) sit(); see.observe(cv); stages.add(s); hear();
    return () => { stages.delete(s); s.give({ end: true }); clearInterval(T); size.disconnect(); see.disconnect(); };
  }, [kind, quiet]);
  return h('canvas', { key: kind + quiet, ref, class: `ambience ${cls}`, 'aria-hidden': 'true' });
}
/** The last world has the same name as a time of the day. */
export const airOf = (world: string) => (world === 'dawn' ? 'edge' : world);
