// Everything that can be pressed gives way in the same picture in which the finger comes down, and springs back a little too far when it is let go.
// Buttons are wood on rubber: they go down flat. Cards are rubber: they dip where the finger is. What is wide is squeezed less, so that all feel alike.
import { calm } from './loop';
import { glide } from './keys';
import { feel } from './haptics';

const CAN = 'button, a[href], label.toggle, .option, summary', NOT = '.tabs > a, .board *, .nest-bird, .face, .x';
const HAS = typeof CSS !== 'undefined' && CSS.supports('scale', '1 1');
interface Down { el: HTMLElement; id: number; t: number; to: [number, number, number, number]; a: Animation | null }
let down: Down | null = null;
/** How far something gives: sideways, up and down, how many pixels it sinks, and how much it tips. */
function give(el: HTMLElement, x: number): [number, number, number, number] {
  const r = el.getBoundingClientRect(), side = Math.max(-1, Math.min(1, (x - r.left - r.width / 2) / (r.width / 2 || 1)));
  if (el.closest('.swatches, .gives')) return [0.88, 0.8, 0, 0]; if (el.matches('.btn')) return [1 + Math.min(0.05, 5 / r.width), 1 - Math.min(0.13, 6 / r.height), 1, 0];
  const px = 12 / Math.max(110, r.width), py = 9 / Math.max(64, r.height); return [1 - px, 1 - py, 2, side * Math.min(1.3, 220 / r.width)];
}
const look = ([sx, sy, y, turn]: Down['to'], k: number): Keyframe => ({ scale: `${(1 + (sx - 1) * k).toFixed(4)} ${(1 + (sy - 1) * k).toFixed(4)}`, translate: `0 ${(y * k).toFixed(2)}px`, rotate: `${(turn * k).toFixed(2)}deg` });
function up(joy: boolean) {
  const d = down; if (!d) return; down = null; const wait = Math.max(0, 85 - (performance.now() - d.t)); // a quick tap is seen, too
  setTimeout(() => { d.el.classList.remove('dn'); d.a?.cancel(); glide(d.el, (k) => look(d.to, 1 - k), joy ? { hz: d.el.matches('.btn') ? 5 : 3.9, z: 0.3 } : { hz: 5, z: 0.8 }); }, wait);
}
/** What the finger came down on, and the last tap that did something. */
let on: { el: HTMLElement; x: number; y: number } | null = null, last = { x: 0, y: 0, t: -1e4 }, came = -1e4;
/** A page or a sheet has just appeared under the finger. */
export const appeared = () => { came = performance.now(); };
/** Things move, fingers are slow. A tap belongs to what the finger came down on, also when that has moved on before the finger went up. And the second half of a double tap does nothing to a page that has just come. */
function sure(e: MouseEvent) {
  if (!e.isTrusted || !e.detail) return; const d = on, t = performance.now(), near = (p: { x: number; y: number }, px: number) => Math.hypot(e.clientX - p.x, e.clientY - p.y) < px; on = null;
  if (t - last.t < 350 && came > last.t && near(last, 24)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  last = { x: e.clientX, y: e.clientY, t }; if (!d || !d.el.isConnected || d.el.contains(e.target as Node) || (e.target as Element).closest('label')?.contains(d.el) || !near(d, 14) || d.el.closest('[inert]')) return;
  e.preventDefault(); e.stopImmediatePropagation(); d.el.click();
}
export function startPress() {
  document.addEventListener('pointerdown', (e) => { const el = e.button > 0 ? null : (e.target as Element).closest?.<HTMLElement>(CAN); on = el && !el.closest('.board') ? { el, x: e.clientX, y: e.clientY } : null; }, { capture: true, passive: true });
  document.addEventListener('pointercancel', () => { on = null; }, { capture: true, passive: true });
  document.addEventListener('click', sure, { capture: true });
  for (const x of ['keydown', 'change']) document.addEventListener(x, () => { last.t = -1e4; }, true); // something else came in between, so this is no double tap
  document.addEventListener('pointerdown', (e) => {
    // What stands on a shelf gives way itself, and the shelf stays where it is.
    if (e.button > 0 || calm()) return; const b = (e.target as Element).closest?.<HTMLElement>(CAN); if (!b || b.closest(NOT) || (b as HTMLButtonElement).disabled) return; up(false); const el = b.querySelector<HTMLElement>(':scope > .gives') ?? b;
    const to = give(el, e.clientX); el.classList.add('dn'); down = { el, id: e.pointerId, t: performance.now(), to, a: HAS ? el.animate([look(to, 0.45), look(to, 1)], { duration: 60, easing: 'ease-out', fill: 'forwards' }) : null };
  }, { capture: true, passive: true });
  document.addEventListener('pointerup', (e) => { if (down?.id === e.pointerId) up((down.el.closest(CAN) ?? down.el).contains(e.target as Element)); }, { capture: true, passive: true });
  document.addEventListener('pointercancel', () => up(false), { capture: true, passive: true });
  document.addEventListener('click', (e) => { const el = (e.target as Element).closest?.(CAN); if (el && !el.closest('.tabs, .board *')) feel('tap'); }, { capture: true, passive: true });
}
