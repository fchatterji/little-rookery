// One clock for everything that is moved by a script. Whoever wants to move joins in, and leaves when it has come to rest,
// so that nothing runs while nothing moves. On a slow device there are fewer small things, but what a child looks at never stops.
export type Step = (/** Seconds since the last picture, 0.05 at most. */ dt: number, /** Seconds since the page was opened. */ now: number) => boolean | void;

const soft = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)');
/** The child or the device asked for less movement. Then nothing joins the clock: everything is simply at its end. */
export const calm = () => typeof document === 'undefined' || !!soft?.matches || document.documentElement.classList.contains('calm');

const all = new Map<Step, (() => boolean) | undefined>(); let id = 0, last = 0;
/** How much a device can take: 2 everything, 1 half of the small things, 0 only the most important ones. */
export const quality = { level: 2 as 0 | 1 | 2 };
/** Called once, as soon as the device turns out to be a very weak one. */
export const whenWeak = (f: () => void) => { weak.push(f); }; const weak: (() => void)[] = [];
let slow = 0, good = 0, need = 900;
/** Down when almost every second picture comes late. Up again after a quarter of a minute without trouble; when that was too early, it waits four times as long the next time, so that nothing comes and goes all the time. */
function measure(ms: number) {
  if (ms > 1000) return; // it was away, that says nothing
  slow = slow * 0.97 + (ms > 24 ? 0.03 : 0); good = ms < 19 ? good + 1 : Math.max(0, good - 40);
  if (slow > 0.45 && quality.level) { if (!--quality.level) weak.splice(0).forEach((f) => f()); slow = good = 0; if (rose) need *= 4; rose = false; } else if (good > need && quality.level < 2) { quality.level++; good = 0; rose = true; }
}
let rose = false;
function frame(t: number) {
  const ms = last ? t - last : 16; last = t; measure(ms); const dt = Math.min(0.05, Math.max(0, ms) / 1000);
  busy = true; for (const f of [...all.keys()]) { let on: boolean | void = false; try { on = f(dt, t / 1000); } catch (e) { console.error(e); } if (on === false) all.delete(f); }
  busy = false; id = 0; next(); if (!id && !asked) last = 0;
}
// A picture that a script asks for is dear, even when nothing in it changes: the browser works out every animation on the page once more. So when all who are
// moving are painted by a worker, that worker gives the beat, and the page makes no pictures of its own.
/** Who joins during a picture must not ask for a second one. */
let busy = false;
let beat: ((ask: number) => void) | null = null, asked = 0, asks = 0;
/** Somebody else can give the beat. It is asked with a number, and answers with `tick`. */
export const beatBy = (f: typeof beat) => { beat = f; asked = 0; };
export const tick = (n: number, t: number) => { if (n !== asked) return; asked = 0; if (!document.hidden) frame(t); };
function next() {
  if (busy || id || !all.size || document.hidden) return; let quiet = !!beat; if (quiet) for (const q of all.values()) if (!q?.()) { quiet = false; break; }
  if (!quiet) { asked = 0; id = requestAnimationFrame(frame); } else if (!asked) beat!((asked = ++asks));
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (id) cancelAnimationFrame(id); id = asked = last = 0; next(); });
/** Joins the clock. The step is called for every picture until it returns false, or until the function that comes back is called. `quiet` says whether the step leaves the page alone at the moment. */
export function run(f: Step, quiet?: () => boolean): () => void { all.set(f, quiet); next(); return () => { all.delete(f); }; }
/** How many are moving now. For tests. */
export const moving = () => all.size;
