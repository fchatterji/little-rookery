// The wind. It is worked out from the time alone, so everybody who asks gets the same answer: the page, the worker that draws the weather, and whoever wants to know what the wind will be in a few seconds.
import { drift, ease } from './spring';
/** `at` is in the seconds of `seconds()`, `wide` is how wide the screen is that it blows over. */
export interface Gust { at: number; power: number; dir: number; wide: number }
export const gusts: Gust[] = [];
/** A clock that is the same on the page and in a worker. */
export const seconds = () => ((performance.timeOrigin || Date.now() - performance.now()) + performance.now()) / 1000 - 1.76e9;
/** The wind at a place, `x` in pixels from the left: about 0.2 when it is quiet, 1 in a gust, less than 0 when it comes from the right. A gust travels over the screen, so what stands further away moves later. */
export function windAt(x: number, now = seconds()): number {
  let w = drift(now * 0.7 - x * 0.0022, 3) * 0.32 + 0.1;
  for (const g of gusts) { const t = now - g.at - (g.dir > 0 ? x : g.wide - x) / 720; if (t > 0 && t < 7) w += g.dir * g.power * (t < 0.4 ? ease.inOut(t / 0.4) : Math.exp(-(t - 0.4) * 1.25)) * (1 + 0.28 * Math.sin(t * 8)); }
  return w;
}
