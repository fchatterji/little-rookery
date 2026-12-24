// The parts of the animation that need a script: whose turn it is to move, where a tap was, things that fly, numbers that count.
// The movements themselves are in styles/motion.css. Everything here moves only transform and opacity, and nothing ever waits for it.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

/** Little movement is wanted: calm mode, or the setting of the device. */
export const calm = () => document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
export type Pt = { x: number; y: number };
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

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

// ---- small things that fly ----
const ART = {
  star: '<svg viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.400 7 .9-5.200 4.800 1.400 7-6.300-3.500L5.700 21l1.400-7L1.900 9.100l7-.9z" fill="#ffc93c" stroke="#a86b08" stroke-width="1.300" stroke-linejoin="round"/><path d="M12 5l1.700 4" stroke="#fff3c4" stroke-width="1.600" stroke-linecap="round"/></svg>',
  gem: '<svg viewBox="0 0 24 24"><path d="M7 3.500h10l4.500 6L12 21.500 2.500 9.500z" fill="#58b7e8" stroke="#1d5f8a" stroke-width="1.300" stroke-linejoin="round"/><path d="M7 3.500l2 6 3 12 3-12 2-6M2.500 9.500h19" fill="none" stroke="#1d5f8a" stroke-width="1" opacity=".6"/><path d="M6 8l2-3" stroke="#e2f6ff" stroke-width="1.600" stroke-linecap="round"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 1q1.500 9.500 11 11-9.500 1.500-11 11Q10.500 13.500 1 12q9.500-1.500 11-11z" fill="#fff3b0"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20.500C5 15.500 3 12 3 8.700A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 9 1.700c0 3.300-2 6.800-9 11.800z" fill="#ff7d8c"/></svg>',
};
export type Bit = keyof typeof ART;
let sky: HTMLElement | null = null;
function bit(kind: Bit, size: number, p: Pt) { if (!sky?.isConnected) { sky = document.createElement('div'); sky.className = 'fx'; sky.setAttribute('aria-hidden', 'true'); document.body.append(sky); } const b = document.createElement('i'); b.innerHTML = ART[kind]; b.style.cssText = `left:${p.x - size / 2}px;top:${p.y - size / 2}px;width:${size}px;height:${size}px`; sky.append(b); return b; }
export const middle = (e?: Element | null): Pt | null => { const r = e?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
/** Sends stars or gems from one place to another, in a bow. `at` hears each one land. */
export async function fly(kind: Bit, n: number, from: Pt, to: () => Pt | null, at?: (k: number, of: number) => void, delay = 0) {
  const of = Math.min(8, n); if (calm()) { at?.(of, of); return; }
  if (delay) await wait(delay); const goal = to(); if (!goal) { at?.(of, of); return; }
  await Promise.all(Array.from({ length: of }, async (_, k) => {
    const b = bit(kind, 28, from), a = Math.PI * (1.1 + (0.8 * (k + 0.5)) / of), r = 34 + Math.random() * 26, mx = Math.max(18 - from.x, Math.min(innerWidth - 22 - from.x, Math.cos(a) * r)), my = Math.sin(a) * r, dx = goal.x - from.x, dy = goal.y - from.y, side = (k % 2 ? 1 : -1) * (24 + Math.random() * 30);
    await b.animate([
      { transform: 'translate(0,0) scale(.2)', opacity: 0, easing: 'cubic-bezier(.2,.9,.4,1)' }, { transform: `translate(${mx}px,${my}px) scale(1.150) rotate(${side}deg)`, opacity: 1, offset: 0.34, easing: 'cubic-bezier(.5,0,.8,.6)' },
      { transform: `translate(${mx + (dx - mx) * 0.55 + side}px,${my + (dy - my) * 0.5}px) scale(1) rotate(${side * 3}deg)`, opacity: 1, offset: 0.74, easing: 'linear' }, { transform: `translate(${dx}px,${dy}px) scale(.62) rotate(${side * 5}deg)`, opacity: 1 },
    ], { duration: 820, delay: k * 70, fill: 'both' }).finished.catch(() => {}); b.remove(); at?.(k + 1, of);
  }));
}
/** A little burst of sparks, for things that land, open or light up. */
export function burst(p: Pt | null, { n = 9, r = 46, kind = 'spark' as Bit, size = 15, up = 0, ms = 620 } = {}) {
  if (!p || calm()) return;
  for (let k = 0; k < n; k++) { const b = bit(kind, size * (0.7 + Math.random() * 0.7), p), a = (k / n) * Math.PI * 2 + Math.random() * 0.5, d = r * (0.65 + Math.random() * 0.6), x = Math.cos(a) * d, y = Math.sin(a) * d - up; void b.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${x * 0.8}px,${y * 0.8}px) scale(1) rotate(60deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x}px,${y + 10}px) scale(0) rotate(140deg)`, opacity: 0.4 }], { duration: ms * (0.8 + Math.random() * 0.5), easing: 'cubic-bezier(.15,.8,.4,1)', fill: 'both' }).finished.catch(() => {}).then(() => b.remove()); }
}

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
