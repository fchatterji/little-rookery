// Springs: the reason why something feels like a thing and not like a picture that is moved. They can be pushed at any moment
// and never jump, because they keep their speed when the goal changes.
const STEP = 1 / 240;
export class Spring {
  v = 0;
  /** `hz`: how fast, about 2 for a heavy head, 6 for a button. `z`: how much it swings, 1 not at all, 0.5 clearly, 0.25 like jelly. */
  constructor(public x: number, public hz = 4, public z = 0.6, public to = x) {}
  /** Moves on by `dt` seconds. */
  step(dt: number): number {
    const w = this.hz * Math.PI * 2, k = w * w, c = 2 * this.z * w; let left = dt;
    while (left > 1e-6) { const h = Math.min(STEP, left); this.v += (k * (this.to - this.x) - c * this.v) * h; this.x += this.v * h; left -= h; }
    return this.x;
  }
  /** A push. */
  kick(v: number) { this.v += v; return this; }
  /** Puts it somewhere, at rest. */
  set(x: number) { this.x = this.to = x; this.v = 0; return this; }
  /** Nothing to be seen any more: `eps` in the unit of x. */
  rests(eps = 0.01) { return Math.abs(this.to - this.x) < eps && Math.abs(this.v) < eps * 20; }
}
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
/** Soft noise between -1 and 1 that never repeats in a way one could see: for wind, breath and hovering. */
export const drift = (t: number, seed = 0) => (Math.sin(t * 1.0 + seed * 12.9) + Math.sin(t * 1.73 + seed * 4.1) * 0.6 + Math.sin(t * 2.91 + seed * 7.7) * 0.3) / 1.9;
export const ease = { in: (k: number) => k * k * k, out: (k: number) => 1 - (1 - k) ** 3, inOut: (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2), back: (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 };
