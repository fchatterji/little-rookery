// One clock for everything that is moved by a script. Whoever wants to move joins in, and leaves when it has come to rest,
// so that nothing runs while nothing moves. On a slow device there are fewer small things, but what a child looks at never stops.
export type Step = (/** Seconds since the last picture, 0.05 at most. */ dt: number, /** Seconds since the page was opened. */ now: number) => boolean | void;

const soft = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)');
/** The child or the device asked for less movement. Then nothing joins the clock: everything is simply at its end. */
export const calm = () => typeof document === 'undefined' || !!soft?.matches || document.documentElement.classList.contains('calm');

const all = new Set<Step>(); let id = 0, last = 0;
/** How much a device can take: 2 everything, 1 half of the small things, 0 only the most important ones. */
export const quality = { level: 2 as 0 | 1 | 2 };
let slow = 0, fast = 0;
function measure(ms: number) {
  if (ms > 100) return; // it was away, that says nothing
  slow = slow * 0.97 + (ms > 24 ? 0.03 : 0); fast = ms < 19 ? fast + 1 : 0;
  if (slow > 0.45 && quality.level) { quality.level--; slow = 0; fast = 0; } else if (fast > 900 && quality.level < 2) { quality.level++; fast = 0; }
}
function frame(t: number) {
  const ms = last ? t - last : 16; last = t; measure(ms); const dt = Math.min(0.05, ms / 1000);
  for (const f of [...all]) { let on: boolean | void = false; try { on = f(dt, t / 1000); } catch (e) { console.error(e); } if (on === false) all.delete(f); }
  // The number is kept until here: who joins during a picture must not ask for a second one.
  id = all.size && !document.hidden ? requestAnimationFrame(frame) : 0; if (!id) last = 0;
}
const wake = () => { if (!id && all.size && !document.hidden) { last = 0; id = requestAnimationFrame(frame); } };
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', wake);
/** Joins the clock. The step is called for every picture until it returns false, or until the function that comes back is called. */
export function run(f: Step): () => void { all.add(f); wake(); return () => { all.delete(f); }; }
/** How many are moving now. For tests. */
export const moving = () => all.size;
