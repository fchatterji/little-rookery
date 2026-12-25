// Movements that are worked out beforehand and handed to the browser as key pictures. They go on smoothly while the page is busy with something else,
// for example with building the next page. Whatever must answer a finger at once is moved like this.
import { calm } from './loop';
import { Spring } from './spring';

/** The way of a spring from 0 to 1, in pictures of 1/60 second, until it rests. `v`: the speed it starts with. */
export function swing(hz = 4, z = 0.6, v = 0, most = 1.6): number[] { const s = new Spring(0, hz, z, 1), out = [0]; s.v = v; for (let t = 0; t < most; t += 1 / 60) { out.push(s.step(1 / 60)); if (s.rests(0.004)) break; } out.push(1); return out; }
const kept = new Map<string, number[]>();
/** The same way as `swing`, remembered: the same few springs are used all the time. */
export function spring(hz: number, z: number): number[] { const k = hz + ' ' + z; let a = kept.get(k); if (!a) kept.set(k, (a = swing(hz, z))); return a; }
export interface Way { hz?: number; z?: number; delay?: number; /** Stays where it ends. */ stay?: boolean; /** Is at its beginning while it waits. */ early?: boolean; add?: boolean }
/** Moves an element along a spring. `at` gives the look for k, which goes from 0 to 1 and a little too far. */
export function glide(el: Element | null | undefined, at: (k: number) => Keyframe, { hz = 4, z = 0.6, delay = 0, stay = false, early = true, add = false }: Way = {}): Animation | null {
  if (!el || calm() || !el.animate) return null; const K = spring(hz, z), F: Keyframe[] = []; for (let i = 0; i < K.length; i += 2) F.push(at(K[i])); F.push(at(1));
  return el.animate(F, { duration: (K.length - 1) * (1000 / 60), delay, fill: stay ? 'both' : early ? 'backwards' : 'none', easing: 'linear', composite: add ? 'add' : 'replace' });
}
/** Moves an element through a few poses. */
export const pose = (el: Element | null | undefined, F: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}) => (!el || calm() || !el.animate ? null : el.animate(F, { duration: ms, ...o }));
