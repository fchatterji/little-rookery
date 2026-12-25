// What the hand feels. Phones with Android can do this in the browser; elsewhere nothing happens.
import { me } from '../state/store';
const FEEL = { tap: 7, pick: 9, drop: 14, slide: 5, take: [16, 24, 26], no: [22, 40, 22], check: [14, 50, 14], good: [10, 30, 18], win: [18, 50, 18, 50, 40], lose: 60, pop: 11, big: [30, 40, 60] } satisfies Record<string, number | number[]>;
export type Feel = keyof typeof FEEL; let last = 0;
export function feel(what: Feel) {
  if (typeof navigator === 'undefined' || !navigator.vibrate || me()?.set.buzz === false) return; const t = Date.now(); if (t - last < 25) return; last = t;
  try { navigator.vibrate(FEEL[what]); } catch { /* not allowed before the first touch */ }
}
