// What a character can do once, as scores: for every moment a few goals, and the springs of the puppet make the way there. So a score only says what is
// done and when: first the other way, then the thing itself, then a small hold so that it can be read. `t` is in seconds.
import type { Clip } from './actor';
import type { Pose, Puppet } from './puppet';

export interface Score { d: number; f: (t: number, g: Pose, p: Puppet, size: number) => void }
/** 1 between two moments. */
export const on = (t: number, a: number, b: number) => (t >= a && t < b ? 1 : 0);
const score = (d: number, f: Score['f']): Score => ({ d, f }), sin = Math.sin, G = 1050;
const up = (g: Pose, side: number, v: number, x?: number, lag?: number) => { if (side > 0) { g.ar = v; if (x !== undefined) g.xr = x; if (lag) g.gr = lag; } else { g.al = v; if (x !== undefined) g.xl = x; if (lag) g.gl = lag; } };
const both = (g: Pose, v: number, x?: number) => { up(g, 1, v, x); up(g, -1, v, x); };
/** From 0 to 1 and back, softly: for things that have no spring. */
export const arc = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : sin(((t - a) / (b - a)) * Math.PI));
const ramp = (t: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const smile = (g: Pose, k: number, open = 0.6) => { if (!k) return; g.mc = 1.15; g.mo = Math.max(g.mo, open); g.ck = 1; g.mw = 1.05; };
/** A real throw: crouch, stretch, up and down, crouch. Returns the time in the air. */
export function leap(g: Pose, p: Puppet, t: number, t0: number, h: number, arms = 1): number {
  h *= p.nature.jump; const T = Math.sqrt((8 * h) / G), c = 0.13 + 0.05 / p.nature.q, k = (t - t0) / T, deep = Math.min(1, 0.45 + h / 40);
  if (t > t0 - c && t < t0) { g.sq -= 0.19 * deep; g.hy += 3 * deep; g.ty += 0.35; if (arms) both(g, -16, 0.9); }
  else if (k >= 0 && k < 1) { g.Y = Math.max(g.Y, 4 * h * k * (1 - k)); const v = Math.abs(1 - 2 * k); g.sq += 0.14 * v * deep; g.ty -= k < 0.5 ? 0.3 : -0.25; if (arms) both(g, 62 + 76 * Math.min(1, h / 24), 1); }
  else if (k >= 1 && t < t0 + T + 0.13) { g.sq -= 0.13 * deep; g.hy += 2 * deep; if (arms) both(g, 34, 0.9); }
  return T;
}
const wingbeat = (g: Pose, t: number, hz: number, mid = 88, far = 50) => { const s = sin(t * hz * 6.283); both(g, mid + s * far, 1); g.fan = 0.8; g.cape += 0.14 - s * 0.05; g.dang += 14; return s; };

export const CLIPS: Record<Clip, Score> = {
  blink: score(0.24, () => {}),
  nod: score(0.95, (t, g) => { const a = on(t, 0, 0.09), b = on(t, 0.09, 0.27), c = on(t, 0.27, 0.42), d = on(t, 0.42, 0.56); g.ty += -0.45 * a + 1.05 * b - 0.2 * c + 0.75 * d; g.hy += -1.5 * a + 6 * b - 0.5 * c + 4 * d; g.sq -= 0.035 * b + 0.02 * d; g.ll = Math.max(g.ll, 0.35 * (b + d)); g.lr = Math.max(g.lr, 0.35 * (b + d)); g.mc = 1.25; g.ck = 1; g.lean += 1.2 * (b + d); }),
  shake: score(1.15, (t, g) => { const s = on(t, 0.05, 0.2) * -1 + on(t, 0.2, 0.4) * 1 + on(t, 0.4, 0.59) * -0.85 + on(t, 0.59, 0.76) * 0.5; g.tx = s; g.px = -s * 0.5; g.py = 0; g.hr += s * 5; g.lean -= s * 1.8; const k = on(t, 0.05, 0.85); g.ll = Math.max(g.ll, 0.3 * k); g.lr = Math.max(g.lr, 0.3 * k); g.bs = Math.max(g.bs, k); g.bl += -2 * k; g.br += -2 * k; g.mc = 0.35; g.mw = 0.75; g.dang += s * 8; }),
  tilt: score(1.7, (t, g, p) => { const k = on(t, 0.1, 1.35), a = on(t, 0, 0.1), s = p.side; g.hr += s * (-4 * a + 16 * k); g.hx += s * 3 * k; g.lean -= s * 2.5 * k; g.wide = 1 + 0.1 * k; g.bs = Math.max(g.bs, k); g.bl += k * (s > 0 ? -1 : -5); g.br += k * (s > 0 ? -5 : -1); g.el -= 8 * k * Math.sign(p.nature.ear); g.er -= 8 * k * Math.sign(p.nature.ear); g.px = g.px * (1 - k) + k * p.aim.x * (p.aimed ? 1 : 0); g.py = g.py * (1 - k) - 0.1 * k; g.mc = 0.8; }),
  look: score(1.9, (t, g, p) => { if (p.aimed) { g.wide = 1 + 0.06 * on(t, 0, 0.5); return; } const a = on(t, 0, 0.72), b = on(t, 0.72, 1.5), x = p.side * (b - a), late = p.side * (on(t, 0.82, 1.55) - on(t, 0.1, 0.82)); g.px = x; g.py = 0.1; g.tx = late * 0.9; g.hr += late * 3; g.lean += p.side * (on(t, 0.95, 1.6) - on(t, 0.25, 0.95)) * 2.4; }),
  habit: score(1.4, (t, g) => { g.hr += sin(t * 9) * 6 * on(t, 0, 1.1); }),
  poke: score(1.2, (t, g, p, z) => { leap(g, p, t, 0.17, 12 * z); g.wide = 1 + 0.12 * on(t, 0.05, 0.6); smile(g, on(t, 0.1, 0.9)); }),
  wave: score(2.25, (t, g, p) => { const s = p.side, a = on(t, 0, 0.13), k = on(t, 0.13, 1.75); if (a) up(g, s, -22, 0.8); if (k) up(g, s, 146 + sin((t - 0.13) * 15.5) * 23, 1.06, sin((t - 0.2) * 15.5) * -24); g.fan = k; g.hr += s * (-3 * a + 8 * k + sin(t * 15.5 - 1) * 1.2 * k); g.lean += s * (2 * a - 4.5 * k); g.hy -= 1.5 * k; g.sq += -0.05 * a + 0.03 * k; g.ty -= 0.25 * k; smile(g, on(t, 0.2, 1.6), 0.55); if (on(t, 0.75, 1.55)) g.joy = 1; }),
  point: score(2.3, (t, g, p) => {
    const s = p.side, k = on(t, 0.17, 1.8), to = p.aimed ? Math.atan2(p.aim.x * s, p.aim.y) * 57.3 - 13 : 64, jab = on(t, 0.62, 0.7) + on(t, 0.95, 1.03); if (on(t, 0, 0.17)) { up(g, s, to * 0.55 - 20, 0.42); g.lean -= s * 5; g.hx -= s * 2; g.sq -= 0.05; } if (k) { up(g, s, to, 1.17 - jab * 0.35); g.lean += s * 5.5; g.hx += s * 2.5; g.sq += 0.02; g.fin = 1; }
    g.bs = Math.max(g.bs, k); g.bl -= 3 * k; g.br -= 3 * k; g.wide = 1 + 0.06 * k; if (on(t, 1.05, 1.5)) { g.px = g.py = 0; g.tx *= 0.3; g.ty *= 0.3; } smile(g, on(t, 0.7, 1.6), 0.4);
  }),
  reach: score(1.9, (t, g, p) => { const s = p.side, a = on(t, 0, 0.16), k = on(t, 0.16, 1.15), to = p.aimed ? Math.atan2(p.aim.x * s, p.aim.y) * 57.3 - 13 : 80; if (a) up(g, s, to * 0.4 - 30, 0.55); if (k) { up(g, s, to, 1.28); up(g, -s, 42, 0.9); } g.fan = k; g.lean += s * (-6 * a + 12 * k); g.hx += s * (-2 * a + 4 * k); g.hy += p.aim.y * 3 * k; g.x += s * 3 * k; g.sq += -0.07 * a + 0.05 * k; g.wide = 1 + 0.08 * k; g.mw = 1 - 0.3 * k; g.mo = Math.max(g.mo, 0.25 * k); if (s > 0) g.fl = 5 * k; else g.fr = 5 * k; }),
  lean: score(2, (t, g, p) => { const x = p.aimed ? p.aim.x : p.side, a = on(t, 0, 0.14), k = on(t, 0.14, 1.55); g.lean += x * (-4 * a + 11 * k); g.hx += x * (-1 * a + 5 * k); g.hr += x * 4 * k; g.hy += (p.aimed ? p.aim.y : 0.3) * 4 * k; g.sq += -0.05 * a; g.wide = 1 + 0.12 * k; g.pup = 1 + 0.08 * k; both(g, 4 - 40 * k, 0.72); g.mw = 1 - 0.25 * k; g.el -= 8 * k; g.er -= 8 * k; }),
  peek: score(2, (t, g, p) => { const a = on(t, 0, 0.2), k = on(t, 0.2, 1.5), x = p.aimed ? p.aim.x : p.side * (on(t, 0.2, 0.85) - on(t, 0.85, 1.5)); g.sq += -0.2 * a + 0.09 * k; g.hy += 4 * a - 7 * k; g.fl = g.fr = 3 * k; g.lean += x * 5 * k; g.hx += x * 3 * k; g.px = x || g.px; g.wide = 1 + 0.15 * k; g.bs = Math.max(g.bs, k); g.bl -= 4 * k; g.br -= 4 * k; both(g, -30 * k, 0.6); g.mw = 0.7; }),
  scratch: score(1.9, (t, g, p) => { const s = p.side, a = on(t, 0, 0.12), k = on(t, 0.12, 1.45); if (a) up(g, s, -10, 0.8); if (k) up(g, s, 158 + sin(t * 34) * 9, 0.9 + sin(t * 34) * 0.05); g.hr += s * (9 * k + sin(t * 34) * 1.1 * k); g.px = -s * 0.7 * k; g.py = -0.75 * k; g.bs = Math.max(g.bs, k); g.bl += k * (s > 0 ? -4 : 0); g.br += k * (s > 0 ? 0 : -4); g.mw = 0.62; g.mc = 0.1; g.mk = s; if (s > 0) g.lr = 0.35 * k; else g.ll = 0.35 * k; }),
  tap: score(1.9, (t, g, p) => { const s = p.side, k = on(t, 0.1, 1.6), beat = sin((t - 0.1) * 20.5) > 0 ? 1 : 0; if (s > 0) g.fr = 5.5 * k * beat; else g.fl = 5.5 * k * beat; g.lean -= s * 2.5 * k; g.hr += s * (3 + beat * 2) * k; if (k) { up(g, s, -62, 0.78); up(g, -s, 38, 0.52); } g.bs = Math.max(g.bs, k); g.br -= 3 * k; g.ty += beat * 0.12 * k; g.mw = 0.75; g.mk = s * 0.6; }),
  hop: score(1, (t, g, p, z) => { leap(g, p, t, 0.17, 17 * z); smile(g, on(t, 0.15, 0.75)); }),
  clap: score(1.75, (t, g, p) => { const k = on(t, 0.12, 1.5), b = sin((t - 0.12) * 27); if (on(t, 0, 0.12)) both(g, 40, 0.85); if (k) { both(g, b > 0 ? -34 : -62, 0.9); } g.hy += b * 1.3 * k; g.sq += b * 0.022 * k; g.lean += sin(t * 9) * 2.4 * k; g.hr += sin(t * 9 + 0.6) * 4 * k; g.ty -= 0.3 * k; g.joy = k; smile(g, k, 0.75); void p; }),
  giggle: score(1.5, (t, g, p) => { const k = on(t, 0.1, 1.2), b = sin(t * 46) * (1 - t * 0.45); g.ty += -0.55 * on(t, 0, 0.12) + 0.5 * k; g.hy += 2.5 * k + b * 1.5 * k; g.sq += b * 0.02 * k - 0.03 * k; if (k) up(g, p.side, -118, 0.98); g.hr += p.side * 7 * k; g.lean += p.side * 2 * k; g.joy = k; smile(g, k, 0.4 + b * 0.12); }),
  gasp: score(1.5, (t, g) => { const a = on(t, 0, 0.07), k = on(t, 0.07, 1.05); g.sq += -0.09 * a + 0.11 * k; g.hy += -4 * k; g.lean -= 2.5 * k; both(g, a ? -12 : 58, 0.78); g.fan = 1.2 * k; g.wide = 1 + 0.24 * k; g.pup = 1 - 0.28 * k; g.bs = Math.max(g.bs, k); g.bl = g.br = -6 * k; g.tl = -8 * k; g.tr = 8 * k; g.mo = 0.85 * k; g.mw = 0.5; g.mc = -0.6 * k; g.px *= 1 - k * 0.6; g.el -= 14 * k; g.er -= 14 * k; g.Y = 3.5 * arc(t, 0.05, 0.22); }),
  flinch: score(1.35, (t, g, p) => { const s = p.aimed ? -Math.sign(p.aim.x || 1) : -p.side, k = on(t, 0.03, 0.62), m = on(t, 0.62, 1.05); g.lean += s * (8 * k + 2 * m); g.sq -= 0.13 * k + 0.05 * m; g.hy += 5 * k + 2 * m; g.hx += s * 3 * k; if (k || m) both(g, -136, k ? 0.86 : 0.7); g.ll = k ? 1 : s > 0 ? 0.85 : 0; g.lr = k ? 1 : s > 0 ? 0 : 0.85; g.mw = 0.7; g.mc = -0.6; g.mo = 0.2; g.bs = 1; g.tl = -12; g.tr = 12; g.el += 24 * k; g.er += 24 * k; g.x += s * 2.5 * k + sin(t * 60) * 0.9 * k; g.tail -= 20 * k; }),
  shrug: score(1.75, (t, g, p) => { const a = on(t, 0, 0.12), k = on(t, 0.12, 1.25); g.sq += -0.05 * a; if (a) both(g, -8, 0.9); if (k) { both(g, 56, 0.66); g.gl = g.gr = 34; } g.hy += 5.5 * k; g.hr += p.side * 10 * k; g.fan = k; g.bs = Math.max(g.bs, k); g.bl = g.br = -5 * k; g.tl = -5 * k; g.tr = 5 * k; g.mw = 0.7; g.mc = -0.15 * k; g.mk = p.side * k; g.px = p.side * 0.5 * k; g.py = -0.5 * k; g.wide = 1 + 0.06 * k; }),
  sigh: score(2.1, (t, g) => { const a = on(t, 0, 0.55), k = on(t, 0.55, 1.6); g.sq += 0.06 * a - 0.09 * k; g.hy += -3.5 * a + 5.5 * k; g.ty += -0.4 * a + 0.7 * k; both(g, a ? 14 : -6, 1); g.ll = g.lr = 0.3 * a + 0.8 * k; g.mo = 0.3 * on(t, 0.55, 1.1); g.mw = 0.5; g.mc = -0.2 * k; g.el += 14 * k; g.er += 14 * k; g.kl += 22 * k; g.kr += 22 * k; g.tail -= 10 * k; }),
  yawn: score(2.9, (t, g, p) => { const a = on(t, 0.15, 1.65), b = on(t, 1.65, 2.5), w = arc(t, 0.2, 1.75); g.ty += -0.95 * a + 0.4 * b; g.hy += -4.5 * a + 2.5 * b; g.sq += 0.1 * w - 0.05 * b; g.hr += p.side * 5 * a; if (a) { up(g, p.side, 150, 0.98); up(g, -p.side, -126, 0.98); } g.fan = a; g.ll = g.lr = a ? 1 : 0.55 * b; g.mo = w * 1.15 + 0.12 * on(sin(t * 16), 0, 2) * b; g.mw = 0.75; g.mc = -0.2; g.bs = Math.max(g.bs, a); g.bl = g.br = -5 * a; g.el += 14 * a; g.er += 14 * a; }),
  proud: score(2.1, (t, g) => { const a = on(t, 0, 0.14), k = on(t, 0.14, 1.75), b = on(t, 0.8, 0.95) + on(t, 1.15, 1.3); g.sq += -0.09 * a + 0.075 * k - 0.05 * b; g.ty += 0.4 * a - 0.7 * k + 0.35 * b; g.hy += 2 * a - 3.5 * k; if (k) both(g, 42, 0.55); g.air += 0.035 * k; g.joy = on(t, 0.2, 1.6); g.mc = 1.3; g.mw = 1.05; g.ck = 1.3 * k; g.lean -= 1.5 * k; g.tail += 14 * k; g.fl = g.fr = 2.5 * b; }),
  cheer: score(2.35, (t, g, p, z) => { const a = leap(g, p, t, 0.2, 27 * z), b = 0.2 + a + 0.2, T2 = leap(g, p, t, b, 19 * z), c = b + T2 + 0.18; leap(g, p, t, c, 9 * z); const k = on(t, 0.2, 2.2); smile(g, k, 0.9); g.joy = on(t, 0.26, 2.1); if (k && !g.Y) both(g, 132, 1); g.fan = k; g.lean += (on(t, b, c) - on(t, 0.2, b)) * 4; g.hr += (on(t, 0.2, b) - on(t, b, c)) * 6; }),
  dance: score(3.4, (t, g, p) => { const beat = 0.36, n = Math.floor(t / beat), s = n % 2 ? 1 : -1, k = on(t, 0, 3.1), f = (t / beat) % 1; if (!k) return; g.x += s * 6.5; g.lean += s * 6.5; g.hr -= s * 9; g.Y = arc(f, 0, 0.62) * 5.5 * p.nature.jump; g.sq += f > 0.62 ? -0.07 : 0.04; const w = Math.floor(n / 2) % 2; both(g, w ? 128 : 30, w ? 1 : 0.55); up(g, s, w ? 158 : 74, 0.92); g.fan = 1; g.tail += s * 24; g.joy = n % 8 > 3 ? 1 : 0; g.tx += s * 0.4; smile(g, 1, 0.6); if (s > 0) g.fl = 4 * on(f, 0, 0.6); else g.fr = 4 * on(f, 0, 0.6); }),
  spin: score(1.5, (t, g, p) => { const a = on(t, 0, 0.2), k = ramp(t, 0.18, 0.92); g.sq += -0.14 * a; g.lean += p.side * -5 * a; g.tx = -p.side * a; both(g, a ? -30 : k < 1 && k > 0 ? 82 : 24, 0.95); g.fan = 1; g.spin = p.side * 720 * k; g.Y = 13 * p.nature.jump * arc(t, 0.2, 0.52); smile(g, on(t, 0.15, 1.2), 0.7); if (t > 0.95) { g.lean += sin(t * 13) * 4 * (1.5 - t) * 2; g.hr += sin(t * 13 + 1) * 5 * (1.5 - t) * 2; g.px = Math.cos(t * 16) * 0.7; g.py = sin(t * 16) * 0.7; } }),
  fly: score(2.1, (t, g, p) => { const k = on(t, 0.18, 1.62); if (t < 0.18) { g.sq -= 0.17; both(g, 128, 0.95); g.hy += 3; g.ty -= 0.4; } const h = 26 * (0.45 + 0.55 * p.nature.jump); if (k) { const s = wingbeat(g, t, 4.2 * Math.min(1.1, p.nature.q)); g.Y = h * (ramp(t, 0.18, 0.62) - ramp(t, 1.2, 1.62)) - s * 2.2 * arc(t, 0.3, 1.5); g.fl = g.fr = 6; g.lean += sin(t * 5) * 4; g.ty -= 0.25; smile(g, 1, 0.55); } else if (t > 1.62) both(g, 40, 0.9); }),
  land: score(0.95, (t, g) => { const a = on(t, 0, 0.12); g.sq -= 0.26 * a; g.hy += 6 * a; both(g, a ? 84 : 26, 0.9); g.fan = 1; g.ty += 0.4 * a; g.wide = 1 + 0.08 * a; smile(g, on(t, 0.2, 0.8), 0.4); }),
  enter: score(1.75, (t, g, p) => {
    const w = p.nature; if (p.kind === 'bird') { const k = Math.min(1, t / 0.82), e = 1 - (1 - k) ** 2; g.X = -p.side * 270 * (1 - e); g.Y = 190 * (1 - k) ** 1.35 * (k < 1 ? 1 : 0) + 24 * k * (1 - k); g.sq += 0.05 * (1 - k); if (on(t, 0.8, 0.95)) g.sq -= 0.14; g.roll = -p.side * 16 * (1 - k); if (k < 1) { wingbeat(g, t, 4.4, 92, 54); g.fl = g.fr = 6; g.tx = p.side * 0.5; } }
    else if (p.whole) { const T = 0.36 / Math.sqrt(w.q), n = Math.floor(t / T), f = (t / T) % 1; if (n < 3) { g.X = -p.side * 46 * (3 - n - f); g.Y = arc(f, 0, 0.86) * (15 - n * 2) * (0.5 + 0.5 * w.jump); g.sq += f > 0.86 ? -0.12 : 0.05; g.tx = p.side * 0.8; g.lean += p.side * 5; both(g, 50 - 40 * f, 0.9); } }
    else { const k = Math.min(1, t / 0.34); g.Y = -130 * (1 - k) ** 2 + (t > 0.34 ? 15 * w.jump * arc(t, 0.34, 0.34 + 0.32) : 0); g.sq += on(t, 0, 0.34) * 0.13; if (t < 0.6) both(g, 140, 1); }
    if (t > 1.05) { g.tx = g.px = 0; smile(g, 1, 0.5); g.hr += p.side * 5; }
  }),
  leave: score(1.4, (t, g, p) => {
    const w = p.nature, a = on(t, 0, 0.2), u = Math.max(0, t - 0.2); if (a) { g.sq -= 0.18; g.hy += 3; g.tx = p.side * 0.5; both(g, p.kind === 'bird' ? 120 : -14, 0.9); return; }
    if (p.kind === 'bird') { wingbeat(g, t, 4.6, 92, 54); g.X = p.side * 210 * u * u; g.Y = 40 * u + 150 * u * u; g.roll = p.side * 14 * Math.min(1, u * 2); g.fl = g.fr = 6; g.tx = p.side * 0.8; } else if (p.whole) { const T = 0.34 / Math.sqrt(w.q), n = u / T, f = n % 1; g.X = p.side * 46 * n; g.Y = arc(f, 0, 0.86) * 13 * (0.5 + 0.5 * w.jump); g.sq += f > 0.86 ? -0.12 : 0.05; g.tx = p.side; g.lean += p.side * 5; both(g, 50 - 40 * f, 0.9); } else { g.Y = 12 * arc(u, 0, 0.26) - (u > 0.26 ? 620 * (u - 0.26) ** 2 : 0); both(g, 130, 1); }
  }),
  bow: score(2, (t, g, p) => { const s = p.side, a = on(t, 0, 0.18), k = on(t, 0.18, 1.35); g.sq += 0.04 * a - 0.08 * k; g.hy += -2 * a + 10 * k; g.ty += -0.35 * a + 1.15 * k; g.lean += s * 4 * k; g.hr += s * 4 * k; if (a) both(g, 60, 0.95); if (k) { up(g, s, -66, 0.86); up(g, -s, 72, 1); } g.fan = k; g.ll = g.lr = 0.92 * k; g.mc = 1.2; g.ck = k; if (s > 0) g.fl = 3 * k; else g.fr = 3 * k; }),
  slump: score(2.2, (t, g) => { const a = on(t, 0, 0.16), k = on(t, 0.16, 1.7), n = on(t, 1, 1.12) - on(t, 1.12, 1.24) + on(t, 1.24, 1.34); g.sq += 0.04 * a - 0.11 * k; g.hy += -2 * a + 6.5 * k; g.ty += 0.75 * k; g.tx += n * 0.4 * k; both(g, a ? 18 : -7, 1.04); g.el += 20 * k; g.er += 20 * k; g.kl += 34 * k; g.kr += 34 * k; g.ll = g.lr = Math.max(g.ll, 0.45 * k); g.mc = -0.8; g.mw = 0.75; g.bs = 1; g.tl = -17; g.tr = 17; g.lean -= 2 * k; g.tail -= 22 * k; }),
};

// ---- what only one of them does ----
type F = (v: number) => number;
interface Self extends Partial<Record<Clip, Score>> { /** How this one stands when nothing is on its mind. */ pose?: (g: Pose, p: Puppet) => void; /** The parts that nobody else has. */ draw?: (p: Puppet, f: F, a: F, k: F) => void }
const pulse = (t: number, hz: number) => sin(t * hz * 6.283);
export const OWN: Record<string, Self> = {
  // Pip and all birds: shakes the feathers into place, and flaps when touched.
  bird: {
    pose: (g, p) => { if (p.mood === 'think') { g.ar = -152; g.al = -24; } else if (p.mood === 'oops' && g.al < 0) g.al = g.ar = Math.max(-158, g.al * 1.25); else if (p.mood === 'sleep') g.al = g.ar = -16; },
    habit: score(1.9, (t, g) => { const a = on(t, 0, 0.3), k = on(t, 0.3, 0.95), e = on(t, 0.95, 1.4), s = pulse(t, 9); g.sq += -0.07 * a + 0.05 * k + 0.05 * e; g.hy += 3.5 * a - 2 * e; both(g, a ? 10 : k ? 34 + s * 20 : 5, 0.9); g.fan = k; g.lean += s * 2.6 * k; g.hr -= s * 5 * k; g.tail += s * 20 * k; g.ll = g.lr = a || k ? 1 : 0; g.ty += -0.5 * e; g.ck = e; g.el += k * 26 * s; g.er -= k * 26 * s; g.air += 0.03 * k; }),
    poke: score(1.35, (t, g, p, z) => { const T = 0.52, k = on(t, 0.14, 0.14 + T); if (t < 0.14) { g.sq -= 0.2; both(g, 110, 0.9); g.hy += 3; } if (k) { const s = wingbeat(g, t, 6.2, 92, 46); g.Y = 19 * z * arc(t, 0.14, 0.14 + T) + s; g.fl = g.fr = 6; g.sq += 0.05; } else if (t > 0.6 && t < 0.8) { g.sq -= 0.13; both(g, 60, 0.9); } g.wide = 1 + 0.13 * on(t, 0.02, 0.7); smile(g, on(t, 0.1, 1.1), 0.8); g.joy = on(t, 0.75, 1.2); }),
  },
  // Dot sings to herself, and flies a little way.
  ladybird: {
    habit: score(2.3, (t, g) => { const k = on(t, 0, 2), b = sin(t * 9.4); g.hr += b * 9 * k; g.lean -= b * 2.4 * k; g.hx += b * 2 * k; g.mo = (0.35 + 0.4 * Math.abs(sin(t * 9.4 + 0.5))) * k; g.mw = 0.62 + 0.1 * b; g.mc = 0.2; g.ll = g.lr = 0.42 * k; g.ty -= 0.45 * k; both(g, 26 + b * 14, 0.8); g.el += b * 14; g.er -= b * 14; }),
    poke: score(1.7, (t, g, p, z) => { const k = on(t, 0.16, 1.2); g.sp = on(t, 0.04, 1.28); if (t < 0.16) { g.sq -= 0.16; both(g, 0, 0.85); } if (k) { g.Y = 21 * z * (ramp(t, 0.16, 0.5) - ramp(t, 0.86, 1.2)) + sin(t * 21) * 1.5 * arc(t, 0.2, 1.15); g.X = sin((t - 0.16) * 6) * 5 * arc(t, 0.16, 1.2); g.lean += sin((t - 0.16) * 6 + 1.2) * 7; both(g, 74, 0.95); g.fl = g.fr = 4; } g.wide = 1 + 0.1 * k; smile(g, on(t, 0.1, 1.5), 0.75); }),
    draw: (p, f, a, k) => { const s = p.now('sp'), w = Math.max(0, s), buzz = s > 0.35 ? sin(p.t * 97) : 0; p.put('x-case l', `rotate(${a(s * 46)}deg)`); p.put('x-case r', `rotate(${a(-s * 46)}deg)`); for (const c of ['l', 'r']) p.put('x-wing ' + c, `rotate(${a((c === 'l' ? 1 : -1) * (12 + buzz * 13))}deg) scale(${k(0.4 + 0.6 * w)},${k(0.4 + w * (0.5 + buzz * 0.2))})`, w > 0.08 ? 1 : 0); void f; },
  },
  // Tumble sniffs, and rolls up. After a while one eye looks out.
  hedgehog: {
    habit: score(2.4, (t, g) => { const k = on(t, 0.1, 0.95), m = on(t, 1.1, 1.75), s = pulse(t, 6); g.sq2 = (k + m) * (s > 0 ? 1 : -0.3); g.ty += 0.3 * k - 0.5 * m; g.tx += -0.7 * k + 0.7 * m; g.px = -0.8 * k + 0.8 * m; g.hx += (-k + m) * 2.6; g.hy += k * 3 - m; g.lean += (-k + m) * 2.6; g.mw = 0.7; both(g, -34 * (k + m) + 4, 0.75); }),
    poke: score(2.9, (t, g) => { const c = on(t, 0.12, 2.15), out = on(t, 1.5, 2.15); if (t < 0.12) { g.sq += 0.05; g.wide = 1.2; g.hy -= 3; } g.sp = c ? 1 : 0; g.hs = c ? 0.5 : 1; g.hy += c ? 14 : 0; g.uy = out * (t > 1.86 && t < 1.95 ? 0.1 : 1); g.ux = t < 1.84 ? -3 : 3; both(g, c ? -80 : 6, c ? 0.25 : 0.9); g.roll = 13 * sin((t - 0.4) * 7.6) * arc(t, 0.4, 1.5); g.sq += on(t, 0.12, 0.26) * -0.1; smile(g, on(t, 2.25, 2.8), 0.6); }),
    draw: (p, f, a, k) => { const s = Math.max(0, p.now('sp')), n = p.now('sq2'); p.put('x-ball', `scale(${k(s < 0.05 ? 0 : s)}) rotate(${a(s * -24 + 24)}deg)`, s < 0.05 ? 0 : 1); p.put('x-peek', `scale(1,${k(p.g.uy)})`, p.g.uy > 0.05 ? 1 : 0); p.put('x-look', `translate(${f(p.g.ux * 0.7)}px,0)`); const b = Math.min(1.12, 1 + Math.abs(p.now('sq')) * 0.35); p.put('x-quill', `scale(${k(b)}) rotate(${a(p.now('er') * 0.12 - p.now('el') * 0.12)}deg)`); p.put('x-quill b', `scale(${k(b * 1.01)}) rotate(${a(p.now('el') * 0.14 - p.now('er') * 0.14)}deg)`); p.put('c-nose', `translate(${f(p.now('tx') * 1.7)}px,${f(p.now('ty') * 1.3 - n * 2.4)}px) scale(${k(1 + n * 0.13)},${k(1 - n * 0.06)})`); },
  },
  // Waffles wags with everything.
  puppy: {
    habit: score(2.1, (t, g, p) => { const k = on(t, 0.1, 1.8), s = pulse(t, 4.6); g.hr += p.side * 14 * k; g.hx += 3 * k; g.tail += s * 34 * k; g.curl += s * 20 * k; g.lean += s * 1.8 * k; g.sp = pulse(t, 5) * 0.28 * k; g.bs = Math.max(g.bs, k); g.br -= 4 * k; g.bl -= 1 * k; g.wide = 1 + 0.07 * k; }),
    poke: score(1.7, (t, g, p, z) => { const s = pulse(t, 5.4); const T = leap(g, p, t, 0.15, 17 * z); leap(g, p, t, 0.15 + T + 0.16, 12 * z); g.tail += s * 38; g.curl += s * 22; g.lean += s * 2.4; smile(g, on(t, 0.12, 1.4), 0.55 + 0.4 * Math.max(0, pulse(t, 2.6))); g.wide = 1.08; }),
  },
  // Pebble does everything slowly, except going home.
  turtle: {
    habit: score(3.3, (t, g, p) => { const a = on(t, 0, 2.5), b = on(t, 0.7, 1.5) - on(t, 1.5, 2.3); g.hy -= 9 * a; g.ty -= 0.35 * a; g.tx += b * p.side; g.px = b * p.side; g.hr += b * p.side * 5; g.ll = g.lr = 0.3 * a + 0.7 * on(t, 1.35, 1.65); }),
    poke: score(3.1, (t, g) => { const c = on(t, 0.05, 1.15), m = on(t, 1.15, 2.1); g.hy += c * 44 + m * 27; g.hs = 1 - c * 0.5 - m * 0.16; g.sq -= 0.1 * on(t, 0.05, 0.22); both(g, c ? -46 : m ? -20 : 2, c ? 0.36 : m ? 0.55 : 0.92); g.fl = g.fr = c * 4; g.x += sin(t * 44) * 0.8 * on(t, 0.3, 0.7); if (m) { g.px = t < 1.6 ? -0.9 : 0.9; g.py = -0.4; g.wide = 1.12; } if (t > 2.1) smile(g, 1, 0.3); }),
    draw: (p, _f, _a, k) => p.put('x-neck', `scale(1,${k(Math.max(0.05, 1 - Math.max(0, p.now('hy')) / 40))})`),
  },
  // Ziggy croaks, and jumps higher than anybody.
  frog: {
    habit: score(1.9, (t, g) => { const k = on(t, 0.1, 0.48) + on(t, 0.78, 1.2); g.sp = k * 1.05; g.ty -= 0.35 * k; g.hy -= 3 * k; g.sq += 0.05 * k; g.ll = g.lr = 0.35 * k; g.mc = 0.8; g.mw = 0.95 - 0.12 * k; }),
    poke: score(1.6, (t, g, p, z) => { leap(g, p, t, 0.26, 23 * z); if (t < 0.26) { g.sq -= 0.13; g.wide = 1.12; g.py = -0.8; } smile(g, on(t, 0.26, 1.2), 0.9); g.fl = g.fr = on(t, 0.26, 0.7) * -7; g.fan = 1; }),
    draw: (p, _f, _a, k) => { const s = Math.max(0, p.now('sp')); p.put('x-bubble', `scale(${k(s < 0.03 ? 0 : s)},${k(s < 0.03 ? 0 : s * 1.04)})`); },
  },
  // Marzipan washes behind an ear, and is not impressed.
  cat: {
    pose: (g, p) => { if (p.mood === 'happy') { g.ll = g.lr = 0.16; } g.tail += sin(p.t * 0.9) * 9; g.curl += sin(p.t * 0.9 - 1.1) * 26; },
    habit: score(3, (t, g, p) => { const a = on(t, 0.1, 0.8), k = on(t, 0.8, 2.4), s = p.side, rub = sin(t * 11); if (a) { up(g, s, -130, 1.1 + 0.05 * sin(t * 18)); g.mo = 0.18 + 0.14 * sin(t * 18); g.ty += 0.6; g.hy += 3; g.hr += s * 5; } if (k) { up(g, s, 142 + rub * 15, 0.86); g.hr += s * (15 + rub * 2.5); g.hy += 3; if (s > 0) g.er += 26 + rub * 16; else g.el += 26 + rub * 16; } g.ll = g.lr = a ? 0.5 : k ? 1 : 0.16; g.curl += 18 * k; }),
    poke: score(2, (t, g, p) => { const k = on(t, 0.12, 1.6); if (t < 0.12) { g.wide = 1.16; g.hy -= 2.5; g.ll = g.lr = 0; } g.ty -= 0.95 * k; g.tx = p.side * 0.75 * k; g.hr += p.side * -8 * k; g.hy -= 3.5 * k; g.ll = g.lr = k; g.mc = 0.5; g.dang += pulse(t, 3.6) * 26 * on(t, 0.05, 0.9) * (1 - t * 0.6); g.tail += pulse(t, 2.4) * 20 * k; g.curl -= pulse(t, 2.4) * 34 * k; both(g, -36 * k, 0.72); }),
  },
  // Bramble says hmm, and digs.
  badger: {
    habit: score(2.6, (t, g, p) => { const k = on(t, 0.15, 2.1), s = sin(t * 5.2); if (k) up(g, p.side, -122 + s * 7, 0.96 + s * 0.05); g.hr += p.side * 5 * k; g.px = p.side * -0.5 * k; g.py = -0.7 * k; g.bl -= 1.5 * k; g.br += 2.4 * k; g.ll = 0.12; g.lr = 0.32 * k; g.mw = 0.7; g.mk = 0.8 * k; g.ty -= 0.2 * k; }),
    poke: score(2, (t, g) => { const k = on(t, 0.18, 1.35), s = pulse(t, 4.4); if (t < 0.18) { g.sq += 0.06; both(g, 104, 0.9); } g.hy += 9 * k; g.ty += 0.7 * k; g.sq -= 0.13 * k; g.lean += s * 5 * k; if (k) { g.al = -20 + s * 46; g.ar = -20 - s * 46; g.xl = 1 + s * 0.12; g.xr = 1 - s * 0.12; } g.ll = g.lr = 0.35 * k; g.mc = 0.6; if (t > 1.35) { g.wide = 1.08; smile(g, 1, 0.4); } g.ur = t; }),
    draw: (p, f, a, k) => { const u = p.playing === 'poke' ? p.g.ur : 0; for (let i = 0; i < 4; i++) { const v = u ? (u - 0.3 - i * 0.23) / 0.55 : 0, z = i % 2 ? 1 : -1; p.put(`x-clod ${i}`, `translate(${f(z * (26 + v * (30 + i * 5)))}px,${f(-150 * v * (1 - v))}px) rotate(${a(v * 300 * z)}deg)`, v > 0 && v < 1 ? k(Math.min(1, (1 - v) * 5)) : 0); } },
  },
  // Captain Fizz has two good eyes, but do not tell.
  fox: {
    habit: score(2.2, (t, g, p) => { const k = on(t, 0.3, 1.5), a = on(t, 0.05, 0.3); if (a || k) up(g, 1, a ? 150 : 160, a ? 1 : 1.3); g.hup = -9 * k; g.hat = 15 * k; g.hr -= 5 * a; g.hr += 13 * k; g.lean += 3 * k; g.hy += 8 * k; g.ty += 0.4 * k; g.ll = g.lr = 0.6 * k; g.mc = 1.3; g.tail += pulse(t, 1.7) * 16; void p; }),
    poke: score(2.2, (t, g) => { const k = on(t, 0.2, 1.55); if (t < 0.2) { g.wide = 1.14; g.hy -= 2; } g.sp = k; if (k || t < 0.2) { g.al = k ? 160 : 60; g.xl = k ? 0.78 : 0.9; } g.hr -= 5 * k; g.ty -= 0.15 * k; g.lr = on(t, 0.75, 1.3); g.px = -0.1; g.ck = k; smile(g, k, 0.5); g.er -= 12 * k; g.el -= 12 * k; }),
    draw: (p, f, a) => { const s = p.now('sp'); p.put('x-patch', `translate(${f(s * 2)}px,${f(s * -17)}px) rotate(${a(s * -9)}deg)`); },
  },
  // Juniper cannot stand still.
  rabbit: {
    habit: score(1.8, (t, g, p) => { const k = on(t, 0.35, 1.05), s = pulse(t, 6.4) > 0 ? 1 : 0; g.fr = 7 * k * s; g.x -= 1.5 * k; g.lean -= 2 * k; g.hy -= s * 1.8 * k; g.sq += (s - 0.5) * 0.045 * k; g.sq2 = on(t, 1.05, 1.7) * (pulse(t, 7) > 0 ? 1 : 0); if (p.side > 0) { g.er += 10; g.kr += on(t, 0.1, 1.2) * 72; } else { g.el += 10; g.kl += on(t, 0.1, 1.2) * 72; } g.tx += 0.4 * k; }),
    poke: score(1.7, (t, g, p, z) => { let a = 0.13; for (const h of [11, 13, 19]) a += leap(g, p, t, a, h * z) + 0.12; smile(g, on(t, 0.1, 1.4), 0.75); g.wide = 1.08; }),
    draw: (p, f, _a, k) => { const n = p.now('sq2'); p.put('c-nose', `translate(${f(p.now('tx') * 1.7)}px,${f(p.now('ty') * 1.3 - n * 1.7)}px) scale(${k(1 + n * 0.16)},${k(1 - n * 0.05)})`); },
  },
  // Otis juggles with his shell.
  otter: {
    habit: score(2.4, (t, g) => { const k = on(t, 0.15, 2.05), b = sin((t - 0.15) * 15.7); g.al = k ? -62 : 4; g.xl = 0.86; if (k) { g.ar = b > 0 ? -30 : -60; g.xr = 0.84; } g.uy = k * Math.max(0, -b) * 1.4; g.lean += sin(t * 3.9) * 5 * k; g.hr -= sin(t * 3.9 - 0.5) * 6 * k; g.py = 0.8 * k; g.ty += 0.4 * k; g.mc = 1.2; }),
    poke: score(1.9, (t, g, p, z) => { const T = 0.86, a = 0.18, k = (t - a) / T, fly = k > 0 && k < 1; if (t < a) { both(g, -64, 0.8); g.sq -= 0.13; g.uy = 4; } if (fly) { g.uy = -4 * 104 * z * k * (1 - k); g.ur = 540 * k; g.ux = sin(k * 3.14) * 9; both(g, k < 0.3 ? 138 : 40 - 90 * k, 0.95); g.sq += 0.05; g.py = -1; g.px = 0.2; g.ty -= 0.8 * Math.min(1, 3 * k * (1 - k) + 0.3); } if (k >= 1 && k < 1.2) { both(g, -58, 0.84); g.sq -= 0.12; g.uy = 3; } if (k >= 1) { smile(g, 1, 0.7); g.joy = on(t, 1.15, 1.8); } }),
    draw: (p, f, a) => { const g = p.g; p.put('x-shell', `translate(${f(g.ux + p.now('lean') * 0.1)}px,${f(g.uy)}px) rotate(${a(g.ur + p.now('dang') * 0.5)}deg)`); },
  },
  // Maple bows, and blossoms.
  deer: {
    habit: score(2.7, (t, g, p) => { const k = on(t, 0.15, 1.5); g.hy += 9 * k - on(t, 0, 0.15) * 2; g.ty += 1.05 * k; g.hr += p.side * -6 * k; g.lean += p.side * 3 * k; g.sq -= 0.05 * k; g.ll = g.lr = 0.85 * k; if (k) { up(g, p.side, -64, 0.86); up(g, -p.side, 34, 0.95); } g.er += on(t, 1.75, 1.85) * 40 + on(t, 1.98, 2.08) * 30; g.mc = 1.15; }),
    poke: score(3, (t, g) => { const k = on(t, 0.16, 2.5); g.sp = k; if (t < 0.16) { g.sq -= 0.1; g.hy += 3; } g.ty -= 0.45 * k; g.hy -= 3 * k; g.sq += 0.04 * k; g.joy = on(t, 0.5, 2.2); both(g, 34 * k + 4, 0.86); g.ck = 1.2 * k; g.mc = 1.2; g.hr += sin(t * 3) * 5 * k; g.el -= 10 * k; g.er -= 10 * k; }),
    pose: (g, p) => { if (p.mood === 'cheer') g.sp = 1; },
    draw: (p, _f, _a, k) => { const s = p.now('sp'); for (let i = 0; i < 6; i++) { const o = (i * 0.41) % 1, v = Math.max(0, Math.min(1, s * 1.9 - o * 0.9)); p.put(`x-petal ${i}`, `scale(${k(v ? v * (1 + 0.35 * sin(v * 3.14)) : 0)}) rotate(${k((1 - v) * 90)}deg)`); } },
  },
  // Sable listens, and howls at the moon.
  wolf: {
    pose: (g, p) => { if (p.mood === 'happy') g.ll = g.lr = 0.1; },
    habit: score(2.4, (t, g) => { const a = on(t, 0.1, 0.85), b = on(t, 0.95, 1.7), k = a + b; g.el += a * -24 + b * 20; g.er += b * -24 + a * 20; g.ll = g.lr = 0.42 * k; g.tx += -0.7 * a + 0.7 * b; g.px = -0.9 * a + 0.9 * b; g.hy -= 2.4 * k; g.lean += (-a + b) * 2; g.mw = 0.8; }),
    poke: score(2.9, (t, g) => { const a = on(t, 0, 0.26), k = on(t, 0.26, 2.15); g.sq += -0.1 * a + 0.075 * k; g.hy += 5 * a - 7 * k; g.ty += 0.5 * a - 1.2 * k; g.hr += 7 * k; g.ll = g.lr = k; g.mo = 0.75 * k * (0.85 + 0.15 * sin(t * 13)); g.mw = 0.62; g.mc = -0.5 * k; g.sp = on(t, 0.34, 2.05); both(g, a ? 14 : -10, 0.95); g.el += 18 * k; g.er += 18 * k; g.tail += 16 * k; g.lean -= 2 * k; }),
    draw: (p, f, _a, k) => { const s = Math.max(0, p.now('sp')), w = (p.t * 1.5) % 1; p.put('x-howl', `translate(${f(-9 * w)}px,${f(-12 * w)}px) scale(${k(0.75 + w * 0.6)})`, k(s * sin(w * 3.14))); p.put('x-moon', '', k(1 - s * 0.3 * (0.5 + 0.5 * sin(p.t * 7)))); },
  },
  // Professor Quill looks at it from every side, and once around.
  owl: {
    habit: score(2.9, (t, g, p) => { const a = on(t, 0.1, 1.05), b = on(t, 1.05, 2.05), s = p.side; g.hr += s * (-27 * a + 27 * b); g.hx += s * (-2 * a + 2 * b); g.sp = on(t, 1.2, 1.75); g.wide = 1 + 0.05 * (a + b); g.lr = 0; g.bs = Math.max(g.bs, a + b); g.br -= 3 * (a + b); }),
    poke: score(1.9, (t, g) => { const k = ramp(t, 0.16, 0.95); if (t < 0.16) { g.hr -= 8; g.hy += 3; } g.hspin = 360 * k; g.hup = -9 * on(t, 0.2, 0.85); g.hy -= 3 * on(t, 0.16, 0.95); both(g, on(t, 0.16, 0.95) ? 36 : 2, 0.85); g.wide = 1 + 0.12 * on(t, 0.95, 1.5); if (t > 0.95) { g.px = Math.cos(t * 15) * 0.5 * (1.9 - t); g.py = sin(t * 15) * 0.5 * (1.9 - t); } }),
    draw: (p, f, _a, k) => { const s = p.now('sp'); p.put('x-glint', `translate(${f((s - 0.5) * 10)}px,0)`, k(Math.max(0, Math.min(0.85, s * 0.9 * (p.playing === 'habit' ? 1 : 0))))); },
  },
  // Old Ember smoulders.
  dragon: {
    pose: (g, p) => { if (p.mood === 'happy') g.ll = g.lr = 0.14; },
    habit: score(3.2, (t, g) => { const a = on(t, 0, 0.6), k = on(t, 0.6, 1.5); g.sq += 0.05 * a - 0.04 * k; g.hy += -3 * a + 2 * k; g.ty += -0.45 * a + 0.35 * k; g.air += 0.03 * a; g.ur = t > 0.6 ? t - 0.6 : 0; g.sq2 = on(t, 0.7, 1.05) + on(t, 1.4, 1.75); g.ll = g.lr = 0.3 + 0.4 * k; g.mc = 1.1; }),
    poke: score(2.2, (t, g) => { const a = on(t, 0, 0.3), h = on(t, 0.3, 0.44), k = on(t, 0.4, 1.35); g.hy += 4 * a - 8 * h; g.sq += -0.08 * a + 0.13 * h; g.ty += 0.45 * a - 0.5 * h + 0.15 * k; g.mw = a ? 0.6 : 1; g.mo = Math.max(h, 0.85 * k); g.sp = k * (1 + 0.14 * sin(t * 41)); g.wide = 1 + 0.16 * (h + k); g.pup = 1 - 0.15 * k; g.sq2 = k; both(g, a ? -30 : k ? 52 : 5, 0.85); if (t > 1.4) { up(g, 1, -132, 1); g.ck = 1; g.bs = 1; g.bl -= 4; g.br -= 4; } }),
    draw: (p, f, a, k) => { const s = Math.max(0, p.now('sp')), w = p.now('sq2') * 17 + p.now('al') * 0.05 + p.now('kl') * 0.22; p.put('x-wing l', `rotate(${a(w)}deg)`); p.put('x-wing r', `rotate(${a(-w)}deg)`); p.put('x-flame', `scale(${k(s < 0.05 ? 0 : s)},${k(s < 0.05 ? 0 : s * (1 + 0.1 * sin(p.t * 33)))})`); const u = p.playing === 'habit' ? p.g.ur : 0; for (let i = 0; i < 3; i++) { const v = u ? (u - i * 0.3) / 1.7 : 0; p.put(`x-puff ${i}`, `translate(${f((i === 0 ? -1 : i === 1 ? 1 : 0.4) * (40 * v ** 0.6 + sin(v * 9) * 3))}px,${f(6 * arc(v, 0, 0.4) - 58 * v * v)}px) scale(${k(0.5 + v * 2)})`, v > 0 && v < 1 ? k(0.95 * Math.min(1, v * 8) * (1 - v * v)) : 0); } },
  },
};
