// How the pieces move. A movement is worked out once, before it starts: a way over the board, a height, and a body that leans and
// stretches by the forces of that way. The browser then plays the finished list of pictures alone, whatever else the page is doing.
import { Spring, clamp, lerp } from '../anim/spring';

export type XY = [number, number];
/** A body on its square: moved in % of a square, turned, wide, high. It stands on its foot. */
export interface Pose { x: number; y: number; r: number; w: number; h: number }
export const pose = (y = 0, r = 0, w = 1, h = w, x = 0): Pose => ({ x, y, r, w, h });
const two = (v: number) => Math.round(v * 100) / 100, three = (v: number) => Math.round(v * 1000) / 1000;
/** Always the same functions, so that any two poses blend. */
export const say = (p: Pose) => `translate(${two(p.x)}%,${two(p.y)}%) rotate(${two(p.r)}deg) scale(${three(p.w)},${three(p.h)})`;
export const place = ([x, y]: XY) => `translate(${two(x * 100)}%,${two(y * 100)}%)`;
/** The same body turned around a point above its foot: the head it hangs by, or the middle it tumbles around. */
export const about = (up: number, p: Pose): Pose => { const a = (p.r * Math.PI) / 180, q = up * p.h; return { ...p, x: p.x - q * Math.sin(a), y: p.y - up + q * Math.cos(a) }; };
/** Between two times: 0 before, 1 after, soft at both ends. */
export const seg = (t: number, a: number, b: number) => { const k = b > a ? clamp((t - a) / (b - a), 0, 1) : t < b ? 0 : 1; return k * k * (3 - 2 * k); };
/** Up and down again between two times, like something thrown. */
export const arc = (t: number, a: number, b: number) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k); };
/** Speeds up during the first part `a`, brakes during the last part `b`, and keeps its speed in between. */
export const slide = (k: number, a: number, b: number) => { if (k <= 0) return 0; if (k >= 1) return 1; const v = 1 / (1 - a / 2 - b / 2); return k < a ? (v * k * k) / (2 * a) : k > 1 - b ? 1 - (v * (1 - k) ** 2) / (2 * b) : v * (k - a / 2); };

/** The width of something that turns around itself, `k` times. It is never quite gone. */
export const spin = (k: number) => { const c = Math.cos(k * Math.PI * 2); return (c < 0 ? -1 : 1) * Math.max(0.3, Math.abs(c)); };

export const PIC = 1000 / 60;
/** Every picture from 0 to `ms`. */
export const film = <T,>(ms: number, f: (t: number) => T): T[] => { const n = Math.max(2, Math.ceil(ms / PIC)); return Array.from({ length: n + 1 }, (_, i) => f((i / n) * ms)); };
export const frames = (l: Pose[]): Keyframe[] => l.map((p) => ({ transform: say(p) }));
export const poses = (ms: number, f: (t: number) => Pose): Keyframe[] => frames(film(ms, f));

export interface Act {
  all: number;
  /** How far along the way, and how high above the board, in % of a square. */ p?: (t: number) => number; z?: (t: number) => number;
  /** What the body does by itself: a turn in degrees, a spin around its own axis (as a width), a stretch. */ turn?: (t: number) => number; spin?: (t: number) => number; stretch?: (t: number) => number;
  /** The most it leans, and how soft it is. */ lean?: number; soft?: [number, number]; give?: number; jelly?: [number, number];
  /** Hits: it is pressed together at that moment. And pushes to the side. */ thuds?: [number, number][]; nudges?: [number, number][];
  start?: Pose; blend?: number; /** It does not come nearer to the eye when it rises. */ flat?: boolean;
}
/** Plays the way `d` (in squares, y down) with a body on two springs: the top follows later than the foot, and swings on when the foot stands still. */
export function act([dx, dy]: XY, a: Act): Pose[] {
  const p = a.p ?? (() => 1), z = a.z ?? (() => 0), side = new Spring(0, ...(a.soft ?? [3.6, 0.36])), high = new Spring(0, ...(a.jelly ?? [5.2, 0.34])), s = a.start, blend = a.blend ?? 110; let was = -1;
  return film(a.all, (t) => {
    const h = 12, g = ((p(t + h) - 2 * p(t) + p(t - h)) / (h * h)) * 1e6, up = Math.abs(z(t + 8) - z(t - 8)) / 16; // squares a second and second; % a millisecond
    side.to = -(a.lean ?? 8) * Math.tanh((g * dx) / 150); high.to = (a.give ?? 0.07) * Math.tanh((g * dy) / 150) + (z(t) > 1 ? 0.13 * Math.tanh(up / 0.8) : 0);
    for (const [at, v] of a.thuds ?? []) if (at > was && at <= t) high.kick(-v); for (const [at, v] of a.nudges ?? []) if (at > was && at <= t) side.kick(v);
    was = t; side.step(PIC / 1000); high.step(PIC / 1000);
    const rest = 1 - seg(t, a.all - 110, a.all), H = clamp(1 + (high.x + (a.stretch?.(t) ?? 0)) * rest, 0.45, 1.6), big = a.flat ? 1 : 1 + z(t) / 330, q: Pose = { x: 0, y: -z(t), r: side.x * rest + (a.turn?.(t) ?? 0), w: H ** -0.75 * big * (a.spin?.(t) ?? 1), h: H * big };
    if (s && t < blend) { const k = 1 - seg(t, 0, blend); q.x += s.x * k; q.y += s.y * k; q.r += s.r * k; q.w *= lerp(1, s.w, k); q.h *= lerp(1, s.h, k); }
    return q;
  });
}

/** How each piece takes: a poke, a stamp from above, a slash, a ram, a whirl, a shove. */
export type How = 'poke' | 'stamp' | 'slash' | 'ram' | 'whirl' | 'shove';
export const HOW: How[] = ['shove', 'poke', 'stamp', 'slash', 'ram', 'whirl', 'shove'];
/** How hard each piece comes down. */
export const THUD = [6, 5, 10.5, 7, 11.5, 9, 8];
export interface Trip { /** ms until it is down, */ land: number; /** and until it hits what it takes. */ hit: number; hold: number; all: number; path: Keyframe[]; body: Pose[]; shade: Keyframe[]; /** Where on the way it touches the board: for dust and steps. */ touch: number[] }
export interface Wish { own: boolean; start?: Pose; /** The kind it takes. */ prey?: number; /** Just go there: a move that is taken back, or the next step of a lesson. */ plain?: boolean; /** Let go by a hand above the place. */ drop?: { pose: Pose; swing: number }; /** The last move of a game takes its time. */ grand?: boolean }

const shades = (z: number[], base = 0.16): Keyframe[] => z.map((v) => ({ transform: `scale(${three(clamp(1 - v / 170, 0.3, 1.3))})`, opacity: String(three(base * clamp(1 - v / 125, 0.25, 1))) }));

/** One piece goes from one place to another, in its own way. */
export function trip(k: number, from: XY, to: XY, o: Wish): Trip {
  const d: XY = [to[0] - from[0], to[1] - from[1]], far = Math.max(0.05, Math.hypot(...d)), sx = Math.abs(d[0]) < 0.2 ? 0 : Math.sign(d[0]), hold = o.prey ? 38 + 8 * (o.prey & 7) + (o.grand ? 90 : 0) : 0;
  const done = (land: number, a: Omit<Act, 'all'>, x: Partial<Trip> = {}): Trip => { const all = land + 340, A: Act = { all, start: o.start, ...a }, zs = film(all, (t) => A.z?.(t) ?? 0); return { land, hit: land, hold, all, path: film(all, (t) => ({ transform: place([from[0] + d[0] * (A.p?.(t) ?? 1), from[1] + d[1] * (A.p?.(t) ?? 1)]) })), body: act(d, A), shade: shades(zs), touch: [land], ...x }; };
  if (o.drop) { // It falls out of the hand, and turns upright while it falls.
    const s = o.drop.pose, h0 = -s.y, T = 118, swing = new Spring(s.r, 3.4, 0.36), hit = o.prey ? 96 : T, top = 26, down = hit + hold + 62; swing.v = o.drop.swing; swing.to = 0; const rs = film(T * 5, () => swing.step(PIC / 1000)), r = (t: number) => rs[Math.min(rs.length - 1, Math.round(t / PIC))] * (1 - seg(t, 300, 430));
    const z = (t: number) => (o.prey ? (t < hit ? lerp(h0, top, (t / hit) ** 2) : t < hit + hold ? top : top * (1 - Math.min(1, (t - hit - hold) / 62) ** 2)) : h0 * (1 - Math.min(1, t / T) ** 2)), land = o.prey ? down : T;
    const t0 = done(land, { start: undefined, flat: true, p: (t) => 1 - (1 - clamp(t / (hit * 0.9), 0, 1)) ** 2, z, lean: 3, thuds: o.prey ? [[hit, 7], [down, THUD[k] * 0.9]] : [[T, THUD[k] * 1.15]] }, { hit });
    t0.body = film(t0.all, (t) => t).map((t, i) => { const q = t0.body[i], big = 1 - Math.min(1, t / T), pv = 60 * big, w = 1 + (s.w - 1) * big, h = 1 + (s.h - 1) * big; return about(pv, { x: 0, y: q.y - pv * (q.h * h - 1), r: r(t) + q.r, w: q.w * w, h: q.h * h }); });
    return t0;
  }
  if (o.plain) { const T = 230 + 26 * far; return done(T, { p: (t) => slide(t / T, 0.35, 0.55), z: (t) => 4 * arc(t, 0, T), lean: 7, thuds: [[T * 0.96, 3]] }); }
  // Whoever is watched takes a breath first: it crouches, or leans back. A piece in the child's hand is up already.
  const W = o.own ? 0 : 62 + (o.grand ? 90 : 0), base = (o.own ? 165 + 22 * far : 225 + 30 * far) + (o.grand ? 110 : 0), back = o.own ? 0 : 0.075 / Math.max(1, far), go = (t: number, T: number, a: number, b: number) => (t < W ? -back * seg(t, 0, W) : lerp(-back, 1, slide((t - W) / (T - W), a, b))), crouch = (n: number) => (t: number) => W && -n * seg(t, 0, W) * (1 - seg(t, W, W + 30));
  if (o.prey) {
    const how = HOW[k], R = { poke: 0.52, stamp: 0, slash: 0.4, ram: 0.62, whirl: 0.5, shove: 0.6 }[how], c = Math.max(0, far - R) / far, H = how === 'stamp' ? base + 45 : how === 'shove' ? base + 50 : base * (0.72 + 0.28 * c) + 12, push = how === 'shove' ? 70 : 0, E = how === 'slash' ? 130 : how === 'stamp' ? 62 : 95, land = H + hold + push + E;
    if (how === 'stamp') { const top = 34; return done(land, { p: (t) => go(t, H, 0.14, 0.1), z: (t) => (t < H ? top * clamp((t - W) / (H - W), 0, 1) + 74 * arc(t, W, H) : t < H + hold ? top : top * (1 - Math.min(1, (t - H - hold) / E) ** 2)), turn: leap(sx, W, H), spin: twirl(sx, W, H), stretch: crouch(0.16), thuds: [[H, 6], [land, THUD[2]]], lean: 4 }, { hit: H }); }
    const p = (t: number) => (t < H ? c * go(t, H, how === 'ram' ? 0.75 : 0.5, 0) : t < H + hold ? c + (0.05 / far) * seg(t, H, H + hold) : t < H + hold + push ? lerp(c + 0.05 / far, c + 0.3 / far, seg(t, H + hold, H + hold + push)) : lerp(c + (push ? 0.3 : 0.05) / far, 1, slide((t - H - hold - push) / E, 0.05, 0.85)));
    // In the hold it stands in the middle of its blow, so that the eye can read it.
    const blow = (t: number) => seg(t, H - 55, H) * (1 - seg(t, H + hold + push, land)), tip = { poke: 19, slash: 13, ram: 12, whirl: 6, shove: 11, stamp: 0 }[how], w0 = H + hold * 0.5, w1 = land + 60;
    return done(land, { p, z: (t) => (how === 'poke' ? 15 * arc(t, W, H) + 13 * arc(t, H + hold, land) : how === 'shove' ? steps(t, W, H, 7) : how === 'whirl' ? 9 * arc(t, w0, w1) : 4 * arc(t, W, H)), turn: (t) => blow(t) * tip * sx, stretch: (t) => crouch(0.12)(t) + (sx ? 0.02 : 0.13) * blow(t), spin: how === 'whirl' ? (t) => spin(clamp((t - w0) / (w1 - w0), 0, 1)) : undefined, lean: how === 'ram' ? 7 : 10, soft: how === 'slash' ? [3, 0.3] : undefined, thuds: [[land, THUD[k] * 0.75]], nudges: [[H, -sx * 90]] }, { hit: H });
  }
  if (k === 1) { const n = far > 1.6 ? 2 : 1, T = o.own ? (n > 1 ? 262 : 190) : n > 1 ? 340 : 262, one = (T - W) / n, q = (t: number) => clamp((t - W) / one, 0, n), i = (t: number) => Math.min(n - 1, Math.floor(q(t))); return done(T, { p: (t) => (t < W ? -back * 0.6 * seg(t, 0, W) : lerp(-back * 0.6, 1, (i(t) + slide(q(t) - i(t), 0.4, 0.3)) / n)), z: (t) => (t < W ? 0 : 21 * arc(q(t) - i(t), 0, 1)), turn: (t) => (t < W ? 0 : arc(q(t) - i(t), 0, 1) * 6 * (i(t) ? -1 : 1)), stretch: crouch(0.13), give: 0.04, thuds: Array.from({ length: n }, (_, j) => [W + one * (j + 1), j < n - 1 ? 3.5 : 6.5]) }, { touch: Array.from({ length: n }, (_, j) => W + one * (j + 1)) }); }
  if (k === 2) { const T = base + 62; return done(T, { p: (t) => go(t, T, 0.16, 0.12), z: (t) => 66 * arc(t, W, T), turn: leap(sx, W, T), spin: twirl(sx, W, T), stretch: crouch(0.2), lean: 4, thuds: [[T, THUD[2]]] }); }
  if (k === 6) { const T = base + 48; return done(T, { p: (t) => (t < W ? 0 : (() => { const q = clamp((t - W) / (T - W), 0, 1) * 2, i = Math.min(1, Math.floor(q)); return (i + slide(q - i, 0.35, 0.45)) / 2; })()), z: (t) => steps(t, W, T, 9), turn: (t) => { const q = clamp((t - W) / (T - W), 0, 1); return Math.sin(q * Math.PI * 2) * 8; }, stretch: crouch(0.08), lean: 4, give: 0.03, thuds: [[W + (T - W) / 2, 3], [T, 6]] }, { touch: [W + (T - W) / 2, T] }); }
  if (k === 4) { const T = base * 1.07; return done(T, { p: (t) => go(t, T, 0.55, 0.17), z: (t) => (t > W && t < T * 0.93 ? 1.3 * Math.abs(Math.sin(t / 19)) : 0), lean: 10, give: 0.11, soft: [4.6, 0.36], stretch: crouch(0.1), thuds: [[T, 4.5]] }); }
  if (k === 3) { const T = base * 1.02; return done(T, { p: (t) => go(t, T, 0.24, 0.6), z: (t) => 5 * Math.min(1, arc(t, W, T) * 2), lean: 17, soft: [2.9, 0.3], give: 0.05, stretch: crouch(0.05), thuds: [[T, 2.6]] }); }
  const T = base * 1.02; return done(T, { p: (t) => go(t, T, 0.3, 0.42), z: (t) => 7 * Math.min(1, arc(t, W, T) * 1.8), lean: 14, soft: [3.1, 0.32], give: 0.09, stretch: crouch(0.09), thuds: [[T, 5.5]] });
}
const steps = (t: number, a: number, b: number, h: number) => { const m = (a + b) / 2; return h * (arc(t, a, m) + arc(t, m, b)); };
/** The horse looks to the left. Jumping there it throws up its nose and comes down with it. Jumping to the right it turns once around itself. */
const leap = (sx: number, a: number, b: number) => (t: number) => { const k = clamp((t - a) / (b - a), 0, 1), s = sx > 0 ? -1 : 1; return k <= 0 || k >= 1 ? 0 : s * lerp(17, -13, k) * Math.min(1, arc(k, 0, 1) * 2.2); };
const twirl = (sx: number, a: number, b: number) => (sx > 0 ? (t: number) => spin(slide((t - a) / (b - a), 0.3, 0.3)) : undefined);

/** The king and the rook dance around each other: the rook behind him in a leap, he in front of it with two steps. Then they bow. */
export function castle(k: number, from: XY, to: XY, own: boolean): Trip {
  const d = to[0] - from[0], W = own ? 20 : 70, T = (k === 6 ? 330 : 380) + (own ? 0 : 40), all = T + 400, rook = k === 4, p = (t: number) => slide((t - W) / (T - W), 0.35, 0.4), z = (t: number) => (rook ? 46 * arc(t, W, T) : steps(t, W, T, 11)), s = Math.sign(d);
  return { land: T, hit: T, hold: 0, all, path: film(all, (t) => ({ transform: place([from[0] + d * p(t), from[1] + (rook ? -0.36 : 0.13) * arc(p(t), 0, 1)]) })), body: act([d, 0], { all, p, z, lean: rook ? 9 : 5, stretch: (t) => -0.12 * seg(t, 0, W) * (1 - seg(t, W, W + 30)), turn: (t) => (rook ? 0 : Math.sin(clamp((t - W) / (T - W), 0, 1) * Math.PI * 2) * 8), thuds: [[T, rook ? 10 : 6]], nudges: [[T + 40, s * 85]] }), shade: shades(film(all, z)), touch: [T] };
}

/** What happens to the piece that is taken. It sees it coming, is hit, and flies: to a place beside the board, or off it. */
export function victim(how: How, kind: number, hit: number, hold: number, [dx, dy]: XY, home?: { d: XY; size: number }): { all: number; body: Keyframe[]; gone: Keyframe[] | null } {
  const L = Math.hypot(dx, dy) || 1, x = dx / L, y = dy / L, side = x > 0.1 ? 1 : x < -0.1 ? -1 : home ? Math.sign(home.d[0]) || 1 : 1, k = kind & 7, light = [1, 1.25, 1, 1.05, 0.85, 0.75, 0.7][k], push = how === 'shove' ? 70 : 0, off = hit + hold + (how === 'stamp' ? 18 : push);
  const fly = home ? Math.min(640, 400 + Math.hypot(...home.d) * 34) : 540 + 35 * k, all = off + fly, top = home ? 1.1 + 0.12 * Math.hypot(...home.d) : 0, whirl = how === 'whirl';
  const struck = ({ poke: { x: 9, r: 13, h: 0.9 }, stamp: { x: 0, r: 0, h: 0.42 }, slash: { x: 5, r: -14, h: 0.94 }, ram: { x: 13, r: 17, h: 0.86 }, whirl: { x: 4, r: 24, h: 0.96 }, shove: { x: 10, r: 9, h: 0.95 } } as const)[how];
  const body = poses(all, (t) => {
    if (t < hit) { const f = seg(t, hit - 190, hit - 60), jump = 9 * arc(t, hit - 190, hit - 85), shake = f * Math.sin(t / 7.5) * 1.3; return pose(-jump, side * (Math.abs(x) > 0.1 ? 7 : 3) * f + shake, 1 + 0.05 * f, 1 - 0.09 * f, 5 * x * f); }
    if (t < off) { const f = Math.min(1, (t - hit) / 26), s = push * seg(t, hit + hold, off) * 0.36, r = struck.r * side * f + (whirl ? (t - hit) * 0.5 * side : 0), buzz = t > hit + 20 ? Math.sin(t / 5) * 1.1 : 0; return pose(y * struck.x * f + y * s, r, lerp(1, struck.h ** -0.75, f), lerp(0.93, struck.h, f), 5 * x + (x * struck.x + buzz) * f + x * s); }
    const s = (t - off) / 1000, q = (t - off) / fly, pop = 1 + 0.2 * Math.exp(-s * 16) * Math.sin(s * 40);
    if (home) { const e = q ** 1.12, big = lerp(1, home.size, q) + 0.3 * arc(q, 0, 1) * (1 - q), turns = k === 1 ? 2 : 1; return about(36, { x: home.d[0] * 100 * e + struck.x * x * (1 - q), y: home.d[1] * 100 * e - top * 100 * arc(q, 0, 1) + struck.x * y * (1 - q), r: side * (struck.r * (1 - q) + 360 * turns * (1 - (1 - q) ** 1.35)), w: big / pop, h: big * pop }); }
    // Thrown like a ball: ahead, up towards the eye, and down again.
    const vx = (x * 6 + side * (whirl ? 2.8 : 1.4)) * light, vy = y * 4.6 * light - 7.2, big = 1 + 0.75 * arc(q, 0, 1.12) - 0.42 * q * q;
    return about(36, { x: vx * s * 100 + struck.x * x, y: (vy * s + 12.5 * s * s) * 100 + struck.x * y, r: side * (struck.r + (how === 'stamp' ? 300 : 430) * light * s), w: big / pop, h: big * pop });
  });
  return { all, body, gone: home ? null : [{ opacity: 1 }, { opacity: 1, offset: clamp((off + fly * 0.72) / all, 0, 1) }, { opacity: 0 }] };
}

/** A small jump on the spot. */
export const hop = (h = 20, thud = 7, wait = 0): { all: number; body: Keyframe[] } => { const a = 70 + wait, b = a + 150 + h * 3.4, all = b + 300; return { all, body: frames(act([0, 0], { all, z: (t) => h * arc(t, a, b), stretch: (t) => -0.13 * seg(t, wait, a) * (1 - seg(t, a, a + 35)), thuds: [[b, thud]] })) }; };
/** Falls onto the board from `h` % of a square, and bounces a little. */
export const fall = (k: number, h: number, wait: number): { all: number; land: number; body: Keyframe[] } => { const T = wait + Math.sqrt(h) * 21, B = 60 + 60 / (1 + THUD[k] / 8), all = T + 330; return { all, land: T, body: frames(act([0, 0], { all, z: (t) => (t < wait ? h : t < T ? h * (1 - ((t - wait) / (T - wait)) ** 2) : (46 / THUD[k]) * arc(t, T, T + B)), thuds: [[T, THUD[k] * 0.95], [T + B, 2]] })) }; };
/** Marches in from outside with two hops. */
export function march(k: number, from: XY, to: XY, wait: number, end: number): { all: number; path: Keyframe[]; body: Keyframe[]; land: number } {
  const T = wait + 300, all = end + 330, q = (t: number) => clamp((t - wait) / 150, 0, 2), i = (t: number) => Math.min(1, Math.floor(q(t))), p = (t: number) => (i(t) + slide(q(t) - i(t), 0.4, 0.3)) / 2;
  // At the end the whole army stamps its feet once.
  return { all, land: T, path: film(all, (t) => ({ transform: place([lerp(from[0], to[0], p(t)), lerp(from[1], to[1], p(t))]) })), body: frames(act([to[0] - from[0], to[1] - from[1]], { all, p, z: (t) => (t < wait ? 0 : 15 * arc(q(t) - i(t), 0, 1)) + 11 * arc(t, end - 120, end), turn: (t) => (t < wait ? 0 : arc(q(t) - i(t), 0, 1) * (i(t) ? -6 : 6)), give: 0.03, thuds: [[wait + 150, 3.5], [T, 5], [end, THUD[k]]] })) };
}

/** Pulled back home as if on a rubber band: slow, fast, a little too far, and still. */
export function snap(from: XY, home: XY, start: Pose, swing: number, k: number, refused: boolean): Trip {
  const d: XY = [home[0] - from[0], home[1] - from[1]], far = Math.hypot(...d) || 0.001, T = 130 + 16 * Math.min(8, far), over = Math.min(0.17, far * 0.2) / far, all = T + (refused ? 520 : 330), p = (t: number) => (t <= 0 ? 0 : t < T ? -0.05 * arc(t, 0, T * 0.45) * Math.min(1, 1 / far) + (t / T) ** 2.1 : 1 + over * Math.sin(((t - T) / 150) * 2 * Math.PI) * Math.exp(-(t - T) / 85) * (1 - seg(t, all - 130, all))), h0 = -start.y, z = (t: number) => h0 * (1 - clamp(t / T, 0, 1) ** 2.4), sp = new Spring(start.r, 3.2, 0.34); sp.v = swing; sp.to = 0; const rs = film(all, () => sp.step(PIC / 1000));
  const body = act(d, { all, p, z, flat: true, lean: 15, give: 0.12, soft: [3.4, 0.3], thuds: [[T, THUD[k] * 0.8]], turn: refused ? (t) => shake(t - T - 60) : undefined });
  return { land: T, hit: T, hold: 0, all, touch: [T], path: film(all, (t) => ({ transform: place([from[0] + d[0] * p(t), from[1] + d[1] * p(t)]) })), shade: shades(film(all, z)), body: body.map((q, i) => { const t = (i / (body.length - 1)) * all, big = 1 - Math.min(1, t / T), pv = 60 * big, w = q.w * (1 + (start.w - 1) * big), h = q.h * (1 + (start.h - 1) * big); return about(pv, { x: q.x, y: q.y - pv * (h - 1), r: q.r + rs[Math.min(rs.length - 1, i)] * big, w, h }); }) };
}
/** "No, no." In degrees, from 0 ms on. */
export const shake = (t: number) => (t < 0 || t > 400 ? 0 : 10 * Math.sin((t / 135) * 2 * Math.PI) * (1 - seg(t, 160, 400)) * seg(t, 0, 40));
