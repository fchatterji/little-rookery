// The way of a thing from a shelf or a parcel to the bird that puts it on.
import { copy as twin } from '../anim/turn';
import { calm } from '../anim/loop';
import { mid } from '../anim/particles';
import { pose } from '../anim/keys';
import { beats } from '../anim/acting';
import '../styles/gifts.css';

/** Where on the bird a thing belongs, from the top left corner. */
export const SPOT: Record<string, [number, number]> = { hat: [0.5, 0.14], eyes: [0.5, 0.42], neck: [0.5, 0.72], body: [0.5, 0.6], nest: [0.5, 0.9] };
/** Lets a thing fly in a bow from its shelf to where it is worn. Says when it is there. */
export function hand(from: Element | null | undefined, to: { x: number; y: number } | null, size: number, there: () => void): () => void {
  const a = mid(from); if (calm() || !from || !a || !to) { there(); return () => {}; } const g = document.createElement('span'); g.className = 'on-its-way'; g.append(twin(from)); const s = from.getBoundingClientRect().width || 80; Object.assign(g.style, { left: `${a.x - s / 2}px`, top: `${a.y - s / 2}px`, width: `${s}px`, height: `${s}px` }); document.body.append(g);
  const x = to.x - a.x, y = to.y - a.y, k = size / s, up = Math.min(0, y) - 34, d = x < 0 ? -1 : 1; pose(g, [{ transform: 'none', easing: 'cubic-bezier(.2, .6, .5, 1)' }, { transform: `translate(${x * 0.42}px, ${up}px) rotate(${d * 14}deg) scale(${(1 + k) / 1.8})`, offset: 0.6, easing: 'cubic-bezier(.6, 0, .9, .6)' }, { transform: `translate(${x}px, ${y}px) scale(${k})` }], 430, { fill: 'forwards' });
  const T = beats([[0.42, () => { g.remove(); there(); }]]); return () => { T(); g.remove(); };
}
