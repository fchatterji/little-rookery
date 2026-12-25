// What it is made of when a child has earned something: paper from two poppers, things that land with weight, birds that jump and clap wings.
// Each is short. Nothing here ever waits for something, and nothing stands in the way of a tap.
import { calm } from './loop';
import { glide, pose } from './keys';
import { burst, mid, type Kind, type Pt } from './particles';
import { feel } from './haptics';
import { sfx } from '../core/sound';

/** Two poppers, one in each corner: paper, stars and feathers fly up, slow down in the air and flutter to the ground. The big ones are for rare moments. */
export function party(n = 54, delay = 0) {
  if (calm()) return; const W = innerWidth, H = innerHeight, K: Kind[] = ['paper', 'paper', 'star', 'paper', 'feather', 'paper', 'paper'], v = Math.min(2300, H * 1.9);
  for (const left of [true, false]) for (const [k, far] of [[0.62, 0.72], [0.38, 1.12]] as const) burst({ x: left ? -8 : W + 8, y: H * 0.82 }, { kind: K, n: (n / 2) * k, speed: v * far, dir: left ? -58 : -122, fan: 38, w: 10, h: 40, delay: delay / 1000 + (left ? 0 : 0.13) + (far > 1 ? 0.06 : 0), life: 2.7 });
}
/** The ground shakes a little because something heavy came down. What is near moves first. */
export function hit(els: Iterable<Element>, px = 5, from?: Pt | null) {
  for (const e of els) { const m = from ? mid(e) : null, far = m && from ? Math.hypot(m.x - from.x, m.y - from.y) : 0; glide(e, (k) => ({ translate: `0 ${(px * (1 - k) * (1 / (1 + far / 420))).toFixed(1)}px` }), { hz: 6.4, z: 0.24, delay: far * 0.13, early: false }); }
}
/** The time from the start of `slam` until it touches the ground. */
export const HIT = 230;
/** Comes from near the eye and slams onto the page: flat for a moment, then a little too big, then still. */
export const slam = (el: Element | null | undefined, wait: number, from = 3.4, turn = -34) => pose(el, [
  { transform: `translateY(-26px) scale(${from}) rotate(${turn}deg)`, opacity: 0, easing: 'cubic-bezier(.5, 0, 1, .7)' }, { transform: `translateY(-14px) scale(${1 + (from - 1) * 0.6}) rotate(${turn * 0.6}deg)`, opacity: 1, offset: 0.15, easing: 'cubic-bezier(.5, .1, 1, .8)' },
  { transform: 'scale(.74) rotate(3deg)', offset: 0.36, easing: 'cubic-bezier(.1, .8, .4, 1)' }, { transform: 'scale(1.32) rotate(-4deg)', offset: 0.54, easing: 'ease-in-out' }, { transform: 'scale(.93)', offset: 0.74, easing: 'ease-in-out' }, { transform: 'none', opacity: 1 }], HIT / 0.36, { delay: Math.max(0, wait), fill: 'backwards' });
/** A jump: down first, then up and long, then flat on the ground. */
export const jump = (el: Element | null | undefined, px = 26, delay = 0, times = 1, ms = 560) => pose(el, [
  { translate: '0 0', scale: '1 1', easing: 'cubic-bezier(.3, 0, .6, 1)' }, { translate: '0 0', scale: '1.09 .86', offset: 0.2, easing: 'cubic-bezier(.1, .7, .4, 1)' }, { translate: `0 ${-px}px`, scale: '.95 1.07', offset: 0.5, easing: 'cubic-bezier(.6, 0, .9, .4)' },
  { translate: '0 0', scale: '1.12 .85', offset: 0.78, easing: 'cubic-bezier(.2, .8, .4, 1)' }, { translate: '0 -2px', scale: '.98 1.03', offset: 0.9, easing: 'ease-in-out' }, { translate: '0 0', scale: '1 1' }], ms, { delay, iterations: times });
/** Something arrives in a purse, a box or a nest, which gives way and springs back. `k`: how many are in already, so that it gets livelier. */
export const plop = (el: Element | null | undefined, k = 1) => { const s = Math.min(0.3, 0.12 + k * 0.025); glide(el, (q) => ({ scale: `${(1 + s * (1 - q)).toFixed(3)} ${(1 - s * 0.9 * (1 - q)).toFixed(3)}` }), { hz: 5.4, z: 0.3, early: false }); };
/** A ring that opens, and sparks: the mark of every good thing that lands. */
const GOLD = ['#ffc93c', '#ffb224', '#fff0b0'];
export function mark(at: Pt | null, size = 60, big = false) { burst(at, { kind: 'ring', n: 1, size: size * (big ? 4.6 : 3), life: big ? 0.6 : 0.42, colors: ['#ffc93c'] }); if (big) burst(at, { kind: 'ring', n: 1, size: size * 2.8, life: 0.5, colors: ['#fff6cf'], delay: 0.07 }); burst(at, { kind: 'spark', n: big ? 18 : 9, speed: size * (big ? 9.5 : 6.6), size: size * (big ? 0.4 : 0.32), colors: GOLD }); if (big) burst(at, { kind: 'star', n: 6, speed: size * 8, size: size * 0.32, fan: 210 }); }

/** A list of things that went well is counted: each star lands on its line, higher and higher, and when all of them shine it is a party. For `ref`. */
export function tally(list: HTMLElement | null) {
  if (!list || calm()) return; const L = [...list.children], all = L.every((e) => e.classList.contains('on')); let n = 0;
  L.forEach((e, i) => { const t = 420 + i * 230 + (all && i === L.length - 1 ? 160 : 0), ok = e.classList.contains('on'), big = all && i === L.length - 1; glide(e, (k) => ({ translate: `0 ${(36 * (1 - k)).toFixed(1)}px`, opacity: Math.min(1, k * 4) }), { hz: 3.2, z: 0.55, delay: t - 260 }); if (!ok) return; n++; const icon = e.querySelector('.icon'); slam(icon, t - HIT, big ? 4.6 : 3); setTimeout(() => { if (!e.isConnected) return; sfx('star'); feel(big ? 'big' : 'drop'); mark(mid(icon), 26, big); hit([e], big ? 10 : 5); if (big) party(60, 60); }, t); });
}
/** The star of today comes down on its day, and the week around it feels it. For `ref`. */
export function dayStar(week: HTMLElement | null) { const day = week?.querySelector('.now.on'), icon = day?.querySelector('.icon'); if (!week || !icon || calm()) return; slam(icon, 420, 3.2); setTimeout(() => { if (!icon.isConnected) return; sfx('star'); feel('drop'); mark(mid(icon), 30); hit(week.children, 7, mid(icon)); }, 420 + HIT); }
/** What is on a sheet or a card follows it: each thing a little later than the one above, and the main button last. */
export function cascade(box: Element, gold = '.btn.gold, .btn.main') {
  const kids = [...box.children].filter((e) => !e.matches('.x, .sr')); kids.forEach((e, i) => glide(e, (k) => ({ translate: `0 ${((26 + 9 * i) * (1 - k)).toFixed(1)}px` }), { hz: 2.9, z: 0.55, delay: 40 + i * 30 }));
  glide(box.querySelector(gold), (k) => ({ scale: String(+(0.62 + 0.38 * k).toFixed(3)) }), { hz: 3.3, z: 0.4, delay: 110 + kids.length * 34 });
}
/** When star number `i` of the big stars lands. The third one lets the child wait a moment. */
export const starAt = (i: number) => 640 + i * 400 + (i > 1 ? 190 : 0);
export { feel };
