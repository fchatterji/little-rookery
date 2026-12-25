// Everything that can be pressed gives way in the same picture in which the finger comes down, and springs back a little too far when it is let go.
// Buttons are wood on rubber: they go down flat. Cards are rubber: they dip where the finger is. What is wide is squeezed less, so that all feel alike.
import { calm } from './loop';
import { glide } from './keys';
import { feel } from './haptics';

const CAN = 'button, a[href], label.toggle, .option, summary', NOT = '.tabs > a, .board *, .nest-bird, .face, .x, .veil';
const HAS = typeof CSS !== 'undefined' && CSS.supports('scale', '1 1');
interface Down { el: HTMLElement; id: number; t: number; to: [number, number, number, number]; a: Animation | null }
let down: Down | null = null;
/** How far something gives: sideways, up and down, how many pixels it sinks, and how much it tips. */
function give(el: HTMLElement, x: number): [number, number, number, number] {
  const r = el.getBoundingClientRect(), side = Math.max(-1, Math.min(1, (x - r.left - r.width / 2) / (r.width / 2 || 1)));
  if (el.closest('.swatches')) return [0.84, 0.78, 0, 0]; if (el.matches('.btn')) return [1 + Math.min(0.05, 5 / r.width), 1 - Math.min(0.13, 6 / r.height), 1, 0];
  const px = 12 / Math.max(110, r.width), py = 9 / Math.max(64, r.height); return [1 - px, 1 - py, 2, side * Math.min(1.3, 220 / r.width)];
}
const look = ([sx, sy, y, turn]: Down['to'], k: number): Keyframe => ({ scale: `${(1 + (sx - 1) * k).toFixed(4)} ${(1 + (sy - 1) * k).toFixed(4)}`, translate: `0 ${(y * k).toFixed(2)}px`, rotate: `${(turn * k).toFixed(2)}deg` });
function up(joy: boolean) {
  const d = down; if (!d) return; down = null; const wait = Math.max(0, 85 - (performance.now() - d.t)); // a quick tap is seen, too
  setTimeout(() => { d.el.classList.remove('dn'); d.a?.cancel(); glide(d.el, (k) => look(d.to, 1 - k), joy ? { hz: d.el.matches('.btn') ? 5 : 3.9, z: 0.3 } : { hz: 5, z: 0.8 }); }, wait);
}
export function startPress() {
  document.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || calm()) return; const el = (e.target as Element).closest?.<HTMLElement>(CAN); if (!el || el.closest(NOT) || (el as HTMLButtonElement).disabled) return; up(false);
    const to = give(el, e.clientX); el.classList.add('dn'); down = { el, id: e.pointerId, t: performance.now(), to, a: HAS ? el.animate([look(to, 0.45), look(to, 1)], { duration: 60, easing: 'ease-out', fill: 'forwards' }) : null };
  }, { capture: true, passive: true });
  document.addEventListener('pointerup', (e) => { if (down?.id === e.pointerId) up(down.el.contains(e.target as Element)); }, { capture: true, passive: true });
  document.addEventListener('pointercancel', () => up(false), { capture: true, passive: true });
  document.addEventListener('click', (e) => { const el = (e.target as Element).closest?.(CAN); if (el && !el.closest('.tabs, .board *')) feel('tap'); }, { capture: true, passive: true });
}
