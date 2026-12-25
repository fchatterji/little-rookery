// The parts of the animation that need a script: whose turn it is to move, where a tap was, things that fly, numbers that count.
// The movements themselves are in styles/motion.css. Everything here moves only transform and opacity, and nothing ever waits for it.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { calm } from '../anim/loop';
import { burst as shower, mid, send } from '../anim/particles';

export { calm };
export type Pt = { x: number; y: number };

// ---- the cast: all characters that are on screen now ----
type Actor = SVGSVGElement & { blinkAt?: number; turnAt?: number; until?: number };
const cast = new Set<Actor>(); const CROWD = 5;
let beat = 0, nextTurn = 0;
const soon = (a: number, b: number) => Date.now() + a + Math.random() * (b - a);
/** While a child thinks about a position, characters breathe and blink, no more. */
const quiet = () => !!document.querySelector('.focus main.game') && !document.querySelector('.sheet');
/** Lets a character do something once. `what` is a name from motion.css. */
export function act(el: Element | null | undefined, what: string, ms: number) {
  if (!el || calm()) return; const a = el as Actor; a.removeAttribute('data-do'); void a.getBoundingClientRect(); a.setAttribute('data-do', what); a.until = Date.now() + ms;
  setTimeout(() => { if (a.until && a.until <= Date.now() + 20) { a.until = 0; a.removeAttribute('data-do'); } }, ms);
}
function tick() {
  beat = 0; if (calm() || document.hidden) return; const now = Date.now(), free = [...cast].filter((a) => !a.until && !a.hasAttribute('data-sleep'));
  for (const a of free) if (now > (a.blinkAt ??= soon(400, 4000))) { a.blinkAt = soon(2200, 6000); act(a, 'blink', 190); }
  // One character at a time does its little habit. In a crowd the turn goes round faster.
  if (now > nextTurn && !quiet()) { const a = free.filter((x) => !x.until && x.dataset.habit).sort((x, y) => (x.turnAt ?? 0) - (y.turnAt ?? 0) + Math.random() - 0.5)[0]; if (a) { a.turnAt = now; if (Math.random() < 0.35) act(a, 'look', 1700); else act(a, 'habit', +a.dataset.habit!); } nextTurn = cast.size > CROWD ? soon(1100, 2300) : soon(3200, 6500); }
  wake();
}
function wake() { if (!beat && cast.size && !document.hidden) beat = window.setTimeout(tick, 380); }
let eye: IntersectionObserver | null = null;
/** Movement stops for everything that is out of sight. */
const watch = () => (eye ??= new IntersectionObserver((es) => {
  for (const e of es) { const a = e.target as Actor; a.toggleAttribute('data-on', e.isIntersecting); if (a.dataset.cast === undefined) continue; if (e.isIntersecting) cast.add(a); else cast.delete(a); }
  document.documentElement.toggleAttribute('data-crowd', cast.size > CROWD); wake();
}, { threshold: 0.05 }));
/** Marks an element with data-on while it can be seen. Characters also get their turns to blink and move. */
export function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  useEffect(() => { const el = ref.current; if (!el) return; watch().observe(el); return () => { watch().unobserve(el); cast.delete(el as unknown as Actor); }; }, []);
  return ref;
}

// ---- taps: characters look at them, and answer when they are touched ----
let last = { x: 0, y: 0, at: 0 }, looking = 0;
/** Where the last tap was, if it is fresh. Rewards start there. */
export const tapped = (): Pt => (Date.now() - last.at < 4000 ? last : { x: innerWidth / 2, y: innerHeight * 0.55 });
export function startMotion() {
  document.addEventListener('pointerdown', (e) => {
    last = { x: e.clientX, y: e.clientY, at: Date.now() }; const hit = (e.target as Element).closest?.<SVGSVGElement>('svg[data-cast]'); if (calm()) return;
    if (hit) act(hit, 'poke', +(hit.dataset.poke ?? 1100));
    if (cast.size > CROWD) return; for (const a of cast) if (a !== hit) glance(a, last); clearTimeout(looking); looking = window.setTimeout(() => cast.forEach((a) => { a.style.removeProperty('--lx'); a.style.removeProperty('--ly'); }), 1300);
  }, { passive: true });
  // A hidden tab stands still.
  document.addEventListener('visibilitychange', () => { document.documentElement.toggleAttribute('data-hidden', document.hidden); wake(); });
}
/** A weak tablet cannot draw all the small movements in the pictures at once, and then everything stutters. So this looks how fast it draws. If that is slow, the movements in drawings that never end stand still. Whatever answers a tap still moves. */
export function easeOff() {
  const still = (a: Animation) => { const e = a.effect as KeyframeEffect | null; if (e?.target instanceof SVGElement && e.getComputedTiming().iterations === Infinity) a.pause(); };
  let left = 8, poor = 0; const look = () => {
    if (document.hidden || calm()) { setTimeout(look, 5000); return; } let n = -1, from = 0;
    const f = (t: number) => { if (!++n) from = t; if (n < 40) { requestAnimationFrame(f); return; } poor = t - from > 40 * 36 ? poor + 1 : 0; if (poor > 1) { document.getAnimations().forEach(still); document.addEventListener('animationstart', (e) => (e.target as Element).getAnimations().forEach(still)); } else if (--left) setTimeout(look, 2500); };
    requestAnimationFrame(f);
  }; look();
}
function glance(a: SVGSVGElement, p: Pt) { const r = a.getBoundingClientRect(), dx = p.x - r.left - r.width / 2, dy = p.y - r.top - r.height * 0.45, d = Math.hypot(dx, dy) || 1, s = Math.min(1, d / 90); a.style.setProperty('--lx', ((dx / d) * s).toFixed(2)); a.style.setProperty('--ly', ((dy / d) * s).toFixed(2)); }

// ---- small things that fly: see anim/particles.ts ----
export type Bit = 'star' | 'gem' | 'spark' | 'heart';
export const middle = (e?: Element | null): Pt | null => mid(e);
/** Sends stars or gems from one place to another. `at` hears each one land. */
export const fly = (kind: Bit, n: number, from: Pt, to: () => Pt | null, at?: (k: number, of: number) => void, delay = 0) => new Promise<void>((done) => send(kind, Math.min(8, n), from, to, (k, of) => { at?.(k, of); if (k === of) done(); }, { delay: delay / 1000 }));
/** A little burst of sparks, for things that land, open or light up. `r` is about how far they get. */
export function burst(p: Pt | null, { n = 9, r = 46, kind = 'spark' as Bit, size = 15, up = 0, ms = 620 } = {}) { shower(p, { kind, n, speed: r * (kind === 'spark' ? 4.6 : 3.4) + up * 2, size: size * 1.1, life: ms / 760, g: kind === 'spark' ? 120 : undefined, dir: -90, fan: up ? 210 : 360 }); }

/** A number that counts to its new value. `from` is where it starts the first time. */
export function useCount(n: number, from = n, ms = 650, delay = 0): number {
  const [v, set] = useState(from), now = useRef(from);
  useEffect(() => {
    const a = now.current; if (a === n) return; if (calm() || Math.abs(n - a) > 5000) { now.current = n; set(n); return; }
    let t0 = 0, id = 0; const step = (t: number) => { t0 ||= t + delay; const k = Math.max(0, Math.min(1, (t - t0) / ms)), x = Math.round(a + (n - a) * (1 - (1 - k) ** 2)); if (x !== now.current) { now.current = x; set(x); } if (k < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [n]);
  return v;
}
/** Runs a sequence of steps. Returns the step it is at, and a way to go to the end at once: every sequence can be skipped with a tap. */
export function useScript(times: number[]): [number, () => void] {
  const end = times.length, [k, set] = useState(() => (calm() ? end : 0));
  useEffect(() => { if (k >= end) return; const T = times.map((t, i) => setTimeout(() => set((x) => Math.max(x, i + 1)), t)); return () => T.forEach(clearTimeout); }, []);
  return [k, () => set(end)];
}
/** True for as long as somebody should be seen talking: while the text is new, and while it is read aloud. */
export function useTalk(text: string, on = true): boolean {
  const [talk, set] = useState(false);
  useLayoutEffect(() => {
    if (!on || !text || text === '...' || calm()) { set(false); return; } set(true); const end = Date.now() + Math.max(500, Math.min(2200, text.split(/\s+/).length * 170)), loud = () => typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking;
    const t = setInterval(() => { if (Date.now() > end && !loud()) { set(false); clearInterval(t); } }, 160); return () => clearInterval(t);
  }, [text, on]);
  return talk;
}
