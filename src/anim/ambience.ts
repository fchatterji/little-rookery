// The air of a place: wind that goes through everything together, and what lives in it (leaves, fireflies, snow, birds far away).
// `blow` lets something on the page bend in the wind. `<Ambience kind="meadow" />` is a canvas with the weather of a place.
// It answers: a tap scatters what flies there, a swipe is a gust. In calm mode it is a still picture.
import { h } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { calm, quality, run } from './loop';
import { Spring, clamp, drift, ease, lerp } from './spring';
import type { Pt } from './particles';

const TAU = Math.PI * 2, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), any = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

// ---- the wind ----
let clock = 0, next = 0; const gusts: { at: number; power: number; dir: number }[] = [];
/** The wind at a place, `x` in pixels from the left: about 0.2 when it is quiet, 1 in a gust, less than 0 when it comes from the right. A gust travels over the screen, so what stands further away moves later. */
export function windAt(x: number, now = clock): number {
  let w = drift(now * 0.7 - x * 0.0022, 3) * 0.32 + 0.1;
  for (const g of gusts) { const t = now - g.at - (g.dir > 0 ? x : innerWidth - x) / 720; if (t > 0) w += g.dir * g.power * (t < 0.4 ? ease.inOut(t / 0.4) : Math.exp(-(t - 0.4) * 1.25)) * (1 + 0.28 * Math.sin(t * 8)); }
  return w;
}
/** A gust of wind. `dir` is 1 from the left and -1 from the right. */
export function gust(power = 1, dir = 1) { if (calm()) return; if (gusts.length > 3) gusts.shift(); gusts.push({ at: clock, power, dir }); next = clock + rnd(14, 8); }

// ---- things that bend ----
interface Reed { el: Element; s: Spring; x: number; y: number; seen: boolean; free: boolean; draw: (w: number, now: number) => void }
const reeds = new Map<Element, Reed>(), airs = new Set<Air>(); let off = false, eye: IntersectionObserver | null = null;
const place = (r: Reed, b: DOMRectReadOnly) => { r.x = b.left + b.width / 2; r.y = b.top + b.height / 2 + scrollY; };
/** Lets something bend in the wind. `draw` gets the wind as the thing feels it: it follows late, swings over and comes to rest, by `hz` and `z` as in Spring. `air` is how much of the wind it feels. */
export function blow(el: Element, draw: Reed['draw'], { hz = 1.2, z = 0.3, free = false } = {}): () => void {
  const r: Reed = { el, s: new Spring(0.1, hz, z), x: 0, y: 0, seen: true, free, draw }; if (calm()) return () => {};
  eye ??= new IntersectionObserver((all) => { for (const e of all) { const k = reeds.get(e.target); if (k) { k.seen = e.isIntersecting; place(k, e.boundingClientRect); } } }, { rootMargin: '40px' });
  reeds.set(el, r); eye.observe(el); join(); return () => { reeds.delete(el); eye?.unobserve(el); };
}
/** Pushes one thing that hangs in the wind, like a bell. */
export const nudge = (el: Element | null | undefined, v: number) => { if (el) reeds.get(el)?.s.kick(v); };
/** Shakes everything around a place on the screen, as when somebody touches the leaves. */
export function rustle(at: Pt, power = 6, far = 190) { for (const r of reeds.values()) { const dx = r.x - at.x, d = Math.hypot(dx, r.y - scrollY - at.y); if (r.seen && d < far) r.s.kick(power * (1 - d / far) * (dx < 0 ? -1 : 1)); } }

// ---- small pictures that are drawn once and then only moved ----
const pics = new Map<string, HTMLCanvasElement>();
function pic(key: string, size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) { let p = pics.get(key); if (!p) { p = document.createElement('canvas'); p.width = p.height = size; const c = p.getContext('2d')!; c.translate(size / 2, size / 2); draw(c, size / 2); pics.set(key, p); } return p; }
const glow = (c: string, core = 0.16) => pic('glow' + c + core, 96, (x, s) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, s); g.addColorStop(0, '#ffffff'); g.addColorStop(core, c); g.addColorStop(core + 0.12, c + '66'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(-s, -s, s * 2, s * 2); });
const soft = (c: string, edge: number) => pic('soft' + c + edge, 64, (x, s) => { const g = x.createRadialGradient(0, 0, s * edge, 0, 0, s); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, s, 0, 7); x.fill(); });
const leafPic = (c: string) => pic('leaf' + c, 48, (x, s) => { x.scale(s, s); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0.92); x.bezierCurveTo(-0.78, 0.35, -0.6, -0.5, 0, -0.95); x.bezierCurveTo(0.6, -0.5, 0.78, 0.35, 0, 0.92); x.fill(); x.fillStyle = '#ffffff30'; x.beginPath(); x.moveTo(0, 0.9); x.bezierCurveTo(-0.78, 0.35, -0.6, -0.5, 0, -0.95); x.fill(); x.strokeStyle = '#00000038'; x.lineWidth = 0.09; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0.98); x.lineTo(0, -0.6); x.stroke(); });
const petalPic = (c: string) => pic('petal' + c, 40, (x, s) => { x.scale(s, s); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0.9); x.bezierCurveTo(-1, 0.3, -0.8, -0.8, -0.12, -0.72); x.lineTo(0, -0.5); x.lineTo(0.12, -0.72); x.bezierCurveTo(0.8, -0.8, 1, 0.3, 0, 0.9); x.fill(); });
const paperPic = (c: string) => pic('paper' + c, 24, (x, s) => { x.fillStyle = c; x.fillRect(-s * 0.8, -s * 0.5, s * 1.6, s); });
const seedPic = () => pic('seed', 56, (x, s) => { x.scale(s, s); x.strokeStyle = '#ffffff'; x.lineCap = 'round'; x.lineWidth = 0.05; for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * 0.36; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 0.72, Math.sin(a) * 0.72); x.stroke(); } x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 0.78); x.stroke(); x.fillStyle = '#b98a4c'; x.beginPath(); x.ellipse(0, 0.82, 0.07, 0.14, 0, 0, 7); x.fill(); });
const lampPic = () => pic('lamp', 72, (x, s) => { x.scale(s, s); const g = x.createLinearGradient(0, -0.8, 0, 0.8); g.addColorStop(0, '#ff9d4d'); g.addColorStop(1, '#ffeaa0'); x.fillStyle = g; x.beginPath(); x.moveTo(-0.46, 0.7); x.bezierCurveTo(-0.85, 0, -0.7, -0.85, 0, -0.85); x.bezierCurveTo(0.7, -0.85, 0.85, 0, 0.46, 0.7); x.closePath(); x.fill(); x.strokeStyle = '#a6521f'; x.lineWidth = 0.07; x.stroke(); x.fillStyle = '#fffbe0'; x.beginPath(); x.ellipse(0, 0.42, 0.16, 0.24, 0, 0, 7); x.fill(); });

// ---- what can be in the air ----
/** One small thing. `z` is how near it is: 0 far away, 1 right in front. */
interface Mote { k: Weather; x: number; y: number; z: number; vx: number; vy: number; r: number; p: number; q: number; s: number; seed: number; age: number; c: string; o: number; tx: number; ty: number }
interface Weather {
  /** How many there are on a phone. More on a big screen, fewer on a slow device. */ n: number;
  /** Few things that come one after another, with a pause of so many seconds. */ every?: [number, number];
  /** Can be seen in a still picture. */ still?: boolean;
  c: readonly string[]; /** From and to, in pixels. */ size: [number, number];
  born(m: Mote, a: Air, first: boolean): void;
  /** Returns false when it is gone. */ move(m: Mote, a: Air, dt: number): boolean | void;
  draw(c: CanvasRenderingContext2D, m: Mote, a: Air): void;
  /** Somebody touched the screen, `d` pixels away in the direction `x`, `y`. */ poke?(m: Mote, x: number, y: number, d: number): void;
}
/** Puts a small picture there: turned by `r`, `f` is how much of its flat side can be seen. */
const put = (c: CanvasRenderingContext2D, a: Air, p: HTMLCanvasElement, x: number, y: number, s: number, r = 0, f = 1, sx = 1) => { const k = (s * a.ratio) / p.width, co = Math.cos(r) * k, si = Math.sin(r) * k; c.setTransform(co * sx, si * sx, -si * f, co * f, x * a.ratio, y * a.ratio); c.drawImage(p, -p.width / 2, -p.height / 2); };
const away = (m: Mote, x: number, y: number, d: number, far: number, v: number) => { if (d < far) { const k = (v * (1 - d / far)) / (d || 1); m.vx += x * k; m.vy += y * k; } };
/** Falls like a leaf: it swings from side to side, tilts with each swing and stands still for a moment at the end of it. */
const falling = (n: number, c: readonly string[], size: [number, number], p: (c: string) => HTMLCanvasElement, speed: number): Weather => ({
  n, c, size,
  born(m, a, first) { m.x = rnd(a.w * 1.15, -a.w * 0.3); m.y = first ? rnd(a.h) : -30; m.p = rnd(TAU); m.q = rnd(1.9, 1.1); m.vy = speed * lerp(0.7, 1.15, m.z); },
  move(m, a, dt) {
    const w = windAt(m.x); m.p += dt * m.q * (1.6 + Math.abs(w)); m.vx += (w * lerp(90, 210, m.z) - m.vx) * Math.min(1, dt * 2.2); const swing = Math.cos(m.p);
    m.x += (m.vx + swing * 58 * lerp(0.6, 1.1, m.z)) * dt; m.y += (m.vy * (0.45 + 0.75 * Math.abs(swing)) - Math.max(0, w - 0.45) * 70) * dt; m.r = Math.sin(m.p) * 0.85 + m.seed * 2; return m.y < a.h + 30 && m.x < a.w * 1.35 && m.x > -a.w * 0.35;
  },
  draw(c, m, a) { c.globalAlpha = m.o * Math.min(1, m.age * 2.5); put(c, a, p(m.c), m.x, m.y, m.s, m.r, 0.34 + 0.66 * Math.abs(Math.cos(m.p * 0.5 + m.seed)), 1); },
  poke(m, x, y, d) { away(m, x, y * 0.4, d, 150, 420); },
});
/** Goes up: bubbles, sparks, lanterns. `wide` is how far it wanders to the sides. */
const rising = (n: number, c: readonly string[], size: [number, number], speed: number, wide: number, draw: Weather['draw'], more: Partial<Weather> = {}): Weather => ({
  n, c, size, draw, born(m, a, first) { m.x = rnd(a.w); m.y = first ? rnd(a.h) : a.h + 30; m.p = rnd(TAU); m.vy = -speed * lerp(0.6, 1.2, m.z) * rnd(1.2, 0.8); m.vx = 0; },
  move(m, a, dt) { m.p += dt * lerp(1.1, 2, m.seed); m.vx += (windAt(m.x) * 34 - m.vx) * dt; m.x += (m.vx + Math.cos(m.p) * wide) * dt; m.y += m.vy * (0.85 + 0.15 * Math.sin(m.p * 1.7)) * dt; return m.y > -50; }, poke(m, x, y, d) { away(m, x, 0, d, 140, 260); }, ...more,
});
/** Flaps with its wings and then sails for a while. */
const flying = (bat: boolean, c: readonly string[], n = 1): Weather => ({
  n, c, size: bat ? [11, 17] : [10, 16], every: [9, 21],
  born(m, a) { m.vx = (Math.random() < 0.5 ? 1 : -1) * rnd(bat ? 78 : 58, bat ? 56 : 40); m.q = Math.round(rnd(4.4, 2.6)); m.x = m.vx > 0 ? -90 : a.w + 90; m.y = rnd(a.h * 0.26, a.h * 0.07); m.vy = 0; },
  move(m, a, dt) { m.x += m.vx * (1 + 0.2 * drift(m.age, m.seed)) * dt; m.vy *= Math.exp(-dt); m.y += (m.vy + (bat ? Math.sin(m.age * 5) * 26 : drift(m.age * 0.8, m.seed) * 9)) * dt; return m.x > -170 && m.x < a.w + 170 && m.y > -90; },
  draw(c, m, a) {
    c.globalAlpha = m.o * 0.8; c.strokeStyle = c.fillStyle = m.c; c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < m.q; i++) {
      const side = i % 2 ? 1 : -1, back = Math.ceil(i / 2), s = m.s * (1 - i * 0.05), x = m.x - Math.sign(m.vx) * back * s * 2.7 + Math.sin(m.age * 1.3 + i * 2) * 4, y = m.y + side * back * s * 1.25 + Math.cos(m.age * 1.1 + i * 1.7) * 4;
      const t = m.age * (bat ? 2.6 : 1.9) + i * 0.23, sail = bat ? 1 : clamp(Math.sin(m.age * 0.9 + i * 0.35) * 3 + 0.7, 0, 1), f = Math.sin(t * TAU) * sail + (1 - sail) * 0.32; // up and down, or held still
      c.setTransform(a.ratio * Math.sign(m.vx), 0, 0, a.ratio, x * a.ratio, y * a.ratio);
      if (bat) { c.beginPath(); c.moveTo(0, -s * 0.12); for (const d of [1, -1]) { c.quadraticCurveTo(d * s * 0.4, -s * (0.5 * f + 0.35), d * s, -s * 0.62 * f); c.quadraticCurveTo(d * s * 0.72, -s * 0.2 * f + s * 0.12, d * s * 0.5, s * 0.16); c.quadraticCurveTo(d * s * 0.3, 0, 0, s * 0.34); if (d === 1) c.lineTo(0, -s * 0.12); } c.fill(); }
      else { c.lineWidth = Math.max(1.6, s * 0.2); c.beginPath(); c.moveTo(-s, -s * 0.55 * f + s * 0.1); c.quadraticCurveTo(-s * 0.5, -s * (0.62 * f + 0.28), 0, 0); c.quadraticCurveTo(s * 0.5, -s * (0.62 * f + 0.28), s, -s * 0.55 * f + s * 0.1); c.stroke(); c.beginPath(); c.ellipse(s * 0.06, s * 0.03, s * 0.26, s * 0.12, 0, 0, 7); c.fill(); }
    }
  },
  poke(m, _x, y, d) { if (d < 260) { m.vy -= 70 * (1 - d / 260) * (y > 0 ? -0.6 : 1); m.vx *= 1.25; } },
});

const SKY: Record<string, Weather> = {
  leaf: falling(5, ['#6fb45c', '#8cc26a', '#a3d77d', '#e0a33c'], [11, 23], leafPic, 46), fall: falling(5, ['#d9722e', '#e0a33c', '#c98a4a'], [11, 21], leafPic, 46), shade: falling(5, ['#35705c', '#4d8a78', '#6a7fae'], [11, 22], leafPic, 40),
  petal: falling(9, ['#f9b7cc', '#fbd3e0', '#f48fb1', '#ffffff'], [8, 16], petalPic, 34), confetti: falling(9, ['#ef6351', '#ffd166', '#3aa17e', '#3a86c8', '#c58ae0'], [7, 13], paperPic, 44),
  seed: { ...falling(4, ['#fff'], [16, 30], seedPic, -13), born(m, a, first) { m.x = first ? rnd(a.w) : rnd(a.w * 0.5, -40); m.y = first ? rnd(a.h) : rnd(a.h, a.h * 0.5); m.p = rnd(TAU); m.q = 0.7; m.vy = -13; }, move(m, a, dt) { const w = windAt(m.x); m.p += dt * 0.9; m.vx += (w * 90 + 10 - m.vx) * dt; m.x += m.vx * dt; m.y += (m.vy + Math.sin(m.p) * 9 - w * 12) * dt; m.r = clamp(m.vx * 0.007, -0.8, 0.8) + Math.sin(m.p) * 0.12; return m.x < a.w + 40 && m.y > -40; }, draw(c, m, a) { c.globalAlpha = m.o * Math.min(1, m.age); put(c, a, seedPic(), m.x, m.y, m.s, m.r); } },
  snow: { n: 34, c: ['#ffffff'], size: [3, 13], still: true, born(m, a, first) { m.x = rnd(a.w * 1.1, -a.w * 0.2); m.y = first ? rnd(a.h) : -20; m.p = rnd(TAU); m.vy = lerp(20, 74, m.z); }, move(m, a, dt) { const w = windAt(m.x); m.p += dt * 1.1; m.vx += (w * lerp(30, 150, m.z) - m.vx) * dt * 1.6; m.x += (m.vx + Math.cos(m.p) * lerp(5, 16, m.z)) * dt; m.y += m.vy * dt; if (m.x > a.w + 20) m.x = -20; if (m.x < -a.w * 0.25) m.x = a.w + 10; return m.y < a.h + 20; }, draw(c, m, a) { c.globalAlpha = m.o; put(c, a, soft('#ffffff', m.z > 0.8 ? 0.3 : 0.6), m.x, m.y, m.s); }, poke(m, x, y, d) { away(m, x, y, d, 130, 300); } },
  firefly: { n: 11, c: ['#eaff8a', '#fff2a0'], size: [26, 58], still: true, born(m, a, first) { m.x = rnd(a.w); m.y = first ? rnd(a.h, a.h * 0.22) : a.h + 20; m.p = rnd(TAU); m.q = rnd(1.5, 0.9); m.tx = m.x; m.ty = m.y; },
    move(m, a, dt) { m.p += dt * m.q; const v = lerp(14, 34, m.z), hold = Math.exp(-dt * 1.5); m.vx = m.vx * hold + drift(m.age * 0.9, m.seed) * v * dt * 2.4 + (windAt(m.x) - 0.1) * 26 * dt; m.vy = m.vy * hold + drift(m.age * 0.75, m.seed + 5) * v * dt * 2.4; if (m.x < 20) m.vx += 30 * dt; if (m.x > a.w - 20) m.vx -= 30 * dt; if (m.y < a.h * 0.14) m.vy += 30 * dt; if (m.y > a.h - 24) m.vy -= 40 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.r *= Math.exp(-dt * 1.4); },
    draw(c, m, a) { const b = Math.max(0, Math.sin(m.p)) ** 2.5, k = clamp(b + m.r, 0.05, 1); c.globalAlpha = m.o * k; put(c, a, glow(m.c, 0.12), m.x, m.y, m.s * (0.55 + 0.45 * k)); }, poke(m, x, y, d) { away(m, x, y, d, 230, 330); if (d < 230) m.r = 1; } },
  bubble: rising(9, ['#e9fbff'], [9, 30], 54, 15, (c, m, a) => { const s = (m.s / 2) * Math.min(1, m.age * 2 + 0.3), j = 1 + 0.07 * Math.sin(m.p * 3); c.globalAlpha = m.o; c.setTransform(a.ratio * j, 0, 0, a.ratio / j, m.x * a.ratio, m.y * a.ratio); c.strokeStyle = '#e9fbff'; c.fillStyle = '#dff8ff2e'; c.lineWidth = Math.max(1, s * 0.13); c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill(); c.stroke(); c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, s * 0.62, 3.5, 4.5); c.stroke(); }),
  ember: rising(16, ['#ffb13c', '#ffd166', '#ff8a4a'], [10, 26], 78, 26, (c, m, a) => { c.globalAlpha = m.o * (0.55 + 0.45 * Math.sin(m.age * 7 + m.seed * 9)) * clamp(m.y / (a.h * 0.55), 0, 1); put(c, a, glow(m.c, 0.18), m.x, m.y, m.s); }, { still: true }),
  spark: rising(8, ['#fff3b0', '#cdbbff'], [12, 24], 13, 9, (c, m, a) => { c.globalAlpha = m.o * Math.max(0, Math.sin(m.age * 1.2 + m.seed * 9)); put(c, a, glow(m.c, 0.1), m.x, m.y, m.s); }, { still: true }),
  lamp: rising(5, ['#ffd98a'], [15, 38], 17, 7, (c, m, a) => { c.globalAlpha = m.o * (0.6 + 0.12 * Math.sin(m.age * 6 + m.seed * 8)); put(c, a, glow('#ffb75a', 0.05), m.x, m.y, m.s * 2.9); c.globalAlpha = 1; put(c, a, lampPic(), m.x, m.y, m.s, Math.sin(m.p) * 0.09); }, { still: true }),
  dust: { n: 14, c: ['#fff6d0'], size: [3, 8], still: true, born(m, a) { m.x = rnd(a.w); m.y = rnd(a.h); m.p = rnd(TAU); m.q = rnd(9, 5); }, move(m, _a, dt) { m.x += (windAt(m.x) * 26 + drift(m.age * 0.5, m.seed) * 9) * dt; m.y += drift(m.age * 0.4, m.seed + 3) * 9 * dt - 3 * dt; return m.age < m.q; }, draw(c, m, a) { c.globalAlpha = m.o * 0.75 * Math.sin((clamp(m.age / m.q, 0, 1)) * Math.PI); put(c, a, soft(m.c, 0.35), m.x, m.y, m.s); }, poke(m, x, y, d) { away(m, x, y, d, 120, 200); } },
  star: { n: 12, c: ['#ffffff', '#fff3c4', '#dfe8ff'], size: [7, 17], still: true, born(m, a) { m.x = rnd(a.w); m.y = rnd(a.h * 0.42); m.q = rnd(1.3, 0.5); m.p = rnd(TAU); }, move() { /* it only twinkles */ }, draw(c, m, a) { const k = 0.35 + 0.65 * Math.sin(m.age * m.q + m.p) ** 2; c.globalAlpha = k; c.fillStyle = m.c; const s = (m.s / 2) * (0.7 + 0.3 * k); c.setTransform(a.ratio, 0, 0, a.ratio, m.x * a.ratio, m.y * a.ratio); c.beginPath(); for (let i = 0; i < 4; i++) { const g = (i * Math.PI) / 2; c.lineTo(Math.cos(g) * s, Math.sin(g) * s); c.lineTo(Math.cos(g + 0.785) * s * 0.2, Math.sin(g + 0.785) * s * 0.2); } c.fill(); }, poke(m, _x, _y, d) { if (d < 140) m.p += 1.6; } },
  comet: { n: 1, c: ['#ffffff'], size: [90, 150], every: [7, 16], born(m, a) { m.x = rnd(a.w * 0.95, a.w * 0.35); m.y = rnd(a.h * 0.16); m.vx = -rnd(330, 230); m.vy = rnd(150, 105); }, move(m, _a, dt) { m.x += m.vx * dt; m.y += m.vy * dt; return m.age < 1.15; }, draw(c, m, a) { const k = Math.sin(clamp(m.age / 1.15, 0, 1) * Math.PI), l = (m.s * Math.min(1, m.age * 3)) / 300, x2 = m.x - m.vx * l, y2 = m.y - m.vy * l; c.setTransform(a.ratio, 0, 0, a.ratio, 0, 0); const g = c.createLinearGradient(m.x, m.y, x2, y2); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ffffff00'); c.globalAlpha = k; c.strokeStyle = g; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(x2, y2); c.stroke(); put(c, a, glow('#fff3c4', 0.14), m.x, m.y, 26); } },
  rain: { n: 26, c: ['#d8f2ff'], size: [10, 22], born(m, a, first) { m.x = rnd(a.w * 1.1, -a.w * 0.2); m.y = first ? rnd(a.h * 0.8) : rnd(0, -a.h * 0.4); m.ty = a.h * lerp(0.6, 1, m.z) + rnd(20, -20); m.vy = lerp(330, 560, m.z); m.q = 0; }, move(m, _a, dt) { if (m.q > 0) { m.q += dt; return m.q < 0.75; } m.vx = windAt(m.x) * 130; m.x += m.vx * dt; m.y += m.vy * dt; if (m.y > m.ty) { m.y = m.ty; m.q = 0.001; } }, draw(c, m, a) { c.strokeStyle = m.c; c.lineWidth = 1.5; c.lineCap = 'round'; c.setTransform(a.ratio, 0, 0, a.ratio, m.x * a.ratio, m.y * a.ratio); c.beginPath(); if (m.q > 0) { const k = m.q / 0.75, s = m.s * (0.3 + 1.1 * ease.out(k)); c.globalAlpha = m.o * (1 - k) * 0.8; c.ellipse(0, 0, s, s * 0.3, 0, 0, 7); } else { c.globalAlpha = m.o * 0.55; c.moveTo(0, 0); c.lineTo(-m.vx * 0.03, -m.s); } c.stroke(); } },
  bird: flying(false, ['#2c3e5c']), gull: flying(false, ['#ffffff']), bat: flying(true, ['#141d3a']), swallow: flying(false, ['#4a3b6b']),
  // Flutters about, sits down for a while, opens and closes its wings, and leaves when somebody comes too near or the wind gets strong.
  butterfly: { n: 2, c: ['#ffb84d', '#c48bf0', '#6db3dd', '#ff9fc0'], size: [15, 21], born(m, a, first) { m.x = first ? rnd(a.w) : any([-20, a.w + 20]); m.y = rnd(a.h * 0.85, a.h * 0.3); a.seat(m); m.q = 0; m.r = 1; },
    move(m, a, dt) {
      if (m.q > 0) { m.q -= dt; m.p += dt * 2.1; if (Math.abs(windAt(m.x)) > 0.72) m.q = 0; if (m.q <= 0) { m.q = 0; a.seat(m); m.vy = -60; } return; }
      m.p += dt * 26; const dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy) || 1, v = Math.min(78, 22 + d); m.vx += ((dx / d) * v + drift(m.age * 2.2, m.seed) * 70 + windAt(m.x) * 40 - m.vx) * dt * 2.6; m.vy += ((dy / d) * v + drift(m.age * 2.7, m.seed + 4) * 80 - m.vy) * dt * 2.6; m.x += m.vx * dt; m.y += (m.vy + Math.sin(m.p) * 22) * dt; m.r += (Math.sign(m.vx || 1) - m.r) * dt * 6; if (d < 9) { m.q = rnd(5.5, 2.5); m.x = m.tx; m.y = m.ty; m.vx = m.vy = 0; m.p = 0; } },
    draw(c, m, a) { const f = m.q > 0 ? 0.35 + 0.6 * Math.abs(Math.cos(m.p)) : 0.25 + 0.75 * Math.abs(Math.cos(m.p * 0.5)), s = m.s / 2; c.globalAlpha = 1; const t = clamp(m.vx * 0.006, -0.5, 0.5), co = Math.cos(t) * a.ratio, si = Math.sin(t) * a.ratio; for (const d of [1, -1]) { c.setTransform(co * d * f, si * d * f, -si, co, m.x * a.ratio, m.y * a.ratio); c.fillStyle = m.c; c.strokeStyle = '#22304a'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 0.4, -s * 1.3, s * 1.5, -s * 1.1, s * 1.15, -s * 0.1); c.bezierCurveTo(s * 1.35, s * 0.6, s * 0.6, s * 1.1, 0, s * 0.2); c.closePath(); c.fill(); c.stroke(); } c.setTransform(co, si, -si, co, m.x * a.ratio, m.y * a.ratio); c.strokeStyle = '#22304a'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -s * 0.5); c.lineTo(0, s * 0.6); c.stroke(); },
    poke(m, x, y, d) { if (d < 130) { m.q = 0; m.tx += x * 2 + 60; m.ty += y - 90; away(m, x, y - 40, d, 130, 420); } } },
};
/** What is in the air of a place. The names are those of the worlds, and the times of the day at home: what is behind the tree, and what is in front of it. */
const PLACES: Record<string, string[]> = {
  day: ['leaf', 'butterfly'], dawn: ['leaf', 'seed', 'butterfly'], dusk: ['leaf', 'firefly'], night: ['firefly', 'shade'], 'day-sky': ['bird'], 'dawn-sky': ['bird'], 'dusk-sky': ['swallow', 'star'], 'night-sky': ['star', 'comet', 'bat'],
  meadow: ['seed', 'butterfly', 'leaf'], bay: ['gull', 'dust', 'gull'], marsh: ['firefly', 'rain'], clock: ['dust', 'bird', 'fall'], frost: ['snow'], library: ['bubble', 'dust'], ember: ['ember'], star: ['spark', 'star', 'comet'], sprout: ['petal', 'butterfly', 'bird'], thistle: ['firefly', 'shade', 'bat'], carnival: ['confetti', 'bird'], edge: ['lamp', 'star', 'swallow'],
};
/** The last world has the same name as a time of the day. */
export const airOf = (world: string) => (world === 'dawn' ? 'edge' : world);

class Air {
  w = 0; h = 0; ratio = 1; motes: Mote[] = []; seen = true; private cx: CanvasRenderingContext2D; private list: Weather[]; private wait: number[]; private y = 0; private owed = 0; private streaks: { t: number; y: number; d: number; s: number }[] = []; private last = 0;
  constructor(public cv: HTMLCanvasElement, public kind: string, public quiet: boolean, private seats?: () => Pt[]) {
    this.cx = cv.getContext('2d')!; this.list = (PLACES[kind] ?? [kind]).map((k) => SKY[k]).filter(Boolean); this.wait = this.list.map((k) => (k.every ? rnd(quiet ? 14 : 4, quiet ? 6 : 1) : 0)); this.y = scrollY; this.size();
  }
  size() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; const first = !this.w, r = Math.min(this.quiet ? 1.25 : 2, devicePixelRatio || 1, Math.sqrt(1.5e6 / (w * h))) * (quality.level ? 1 : 0.7);
    this.w = w; this.h = h; this.ratio = r; this.cv.width = Math.round(w * r); this.cv.height = Math.round(h * r); if (first) for (const k of this.list) if (!k.every) for (let i = this.many(k); i > 0; i--) this.add(k, true); if (calm()) this.paint(true);
  }
  many(k: Weather) { return Math.max(1, Math.round(k.n * clamp((this.w * this.h) / 340000, 0.16, 2) * [0.4, 0.65, 1][quality.level] * (this.quiet ? 0.4 : 1))); }
  add(k: Weather, first: boolean) { const z = Math.random() ** 1.6, m: Mote = { k, x: 0, y: 0, z, vx: 0, vy: 0, r: 0, p: 0, q: 0, s: lerp(k.size[0], k.size[1], z) * clamp(Math.min(this.w, this.h) / 380, 0.45, 1.25), seed: Math.random(), age: first ? 2 : 0, c: any(k.c), o: lerp(0.62, 1, z) * (this.quiet ? 0.6 : 1), tx: 0, ty: 0 }; k.born(m, this, first); this.motes.push(m); }
  /** Looks for a place where a butterfly can sit. */
  seat(m: Mote) { const r = this.cv.getBoundingClientRect(), s = this.seats?.().map((p) => ({ x: p.x - r.left, y: p.y - r.top })).filter((p) => p.x > 0 && p.x < this.w && p.y > 40 && p.y < this.h - 20) ?? [], p = s.length && Math.random() < 0.8 ? any(s) : { x: rnd(this.w * 0.95, this.w * 0.05), y: rnd(this.h * 0.95, this.h * 0.45) }; m.tx = p.x; m.ty = p.y; }
  poke(x: number, y: number) { const r = this.cv.getBoundingClientRect(); for (const m of this.motes) { const dx = m.x - (x - r.left), dy = m.y - (y - r.top); m.k.poke?.(m, dx, dy, Math.hypot(dx, dy)); } }
  /** Lines in the air, so that a gust can be seen. */
  gusty(d: number) { if (!this.quiet && this.list.some((k) => k === SKY.leaf || k === SKY.petal || k === SKY.shade || k === SKY.snow)) for (let i = 0; i < 2; i++) this.streaks.push({ t: -0.1 - i * 0.24, y: rnd(this.h * 0.62, this.h * 0.12), d, s: rnd(1.1, 0.75) }); }
  step(dt: number) {
    if (!this.w) return; const top = scrollY, dy = this.y - top; this.y = top; for (const g of gusts) if (g.at > this.last && g.power > 0.6) { this.last = g.at; this.gusty(g.dir); }
    // What is far away needs fewer pictures, and so does everything on a slow device.
    this.owed += dt; if (this.owed < (this.quiet || quality.level < 2 ? 0.03 : 0.0) && !dy) return; dt = Math.min(0.06, this.owed); this.owed = 0;
    this.list.forEach((k, i) => { let n = 0; for (const m of this.motes) if (m.k === k) n++; if (k.every) { if (!n && (this.wait[i] -= dt) < 0) { this.wait[i] = rnd(k.every[1], k.every[0]) * (this.quiet ? 2 : 1); this.add(k, false); } } else if (n < this.many(k) && Math.random() < dt * 3) this.add(k, false); });
    for (let i = this.motes.length - 1; i >= 0; i--) { const m = this.motes[i]; m.age += dt; if (dy) { const f = dy * lerp(0.35, 1.05, m.z); m.y += f; m.ty += dy; } if (m.k.move(m, this, dt) === false) this.motes.splice(i, 1); else if (dy && !m.k.every) { const h = this.h + 80; if (m.y < -50) { m.y += h; m.ty += h; } else if (m.y > this.h + 50) { m.y -= h; m.ty -= h; } } }
    for (let i = this.streaks.length - 1; i >= 0; i--) if ((this.streaks[i].t += dt) > 1.25) this.streaks.splice(i, 1);
    this.paint(false);
  }
  private blank = true;
  paint(still: boolean) {
    if (this.blank && !this.motes.length && !this.streaks.length) return; const c = this.cx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height); this.blank = !this.motes.length && !this.streaks.length;
    for (const s of this.streaks) this.streak(c, s); for (const m of this.motes) if (!still || m.k.still) { if (still && m.k === SKY.firefly) m.r = 0.8; m.k.draw(c, m, this); } c.globalAlpha = 1;
  }
  /** One line that runs along with the wind and curls up at its end. */
  private streak(c: CanvasRenderingContext2D, { t, y, d, s }: { t: number; y: number; d: number; s: number }) {
    if (t < 0) return; const k = t / 1.25, W = this.w * 0.62 * s, R = 15 * s, wave = (u: number) => Math.sin(u * 6.5) * 9;
    const at = (u: number): [number, number] => { if (u < 0.75) return [(u / 0.75) * W, wave(u)]; const v = (u - 0.75) / 0.25, q = Math.PI / 2 - v * 5.4, r = R * (1 - v * 0.5); return [W + Math.cos(q) * r, wave(0.75) - R + Math.sin(q) * r]; };
    const z = ease.out(Math.min(1, k * 1.2)), a = Math.min(z, ease.inOut(clamp(k * 1.35 - 0.35, 0, 1))); c.setTransform(this.ratio * d, 0, 0, this.ratio, this.cv.width * (d > 0 ? 0.08 + k * 0.12 : 0.92 - k * 0.12), y * this.ratio); c.globalAlpha = 0.55 * Math.min(1, (1 - k) * 4); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 26; i++) c.lineTo(...at(lerp(a, z, i / 26))); c.stroke();
  }
}

// ---- one step for everything ----
function step(dt: number, now: number): boolean {
  if (!reeds.size && !airs.size) { off = false; return false; }
  if (now - clock > 1) next = now + 1.6; clock = now; if (now > next) { gusts.push({ at: now, power: rnd(1, 0.55), dir: 1 }); next = now + rnd(14, 7); } while (gusts.length && now - gusts[0].at > 6) gusts.shift();
  for (const r of reeds.values()) if (r.seen) { r.s.to = r.free ? 0 : windAt(r.x, now); r.draw(r.s.step(dt), now); }
  for (const a of airs) if (a.seen) a.step(dt); return true;
}
/** A finger or a mouse that brushes over the page. */
let from: { x: number; y: number; t: number } | null = null;
const down = (e: PointerEvent) => { from = { x: e.clientX, y: e.clientY, t: performance.now() }; if (calm()) return; for (const a of airs) if (!a.quiet) a.poke(e.clientX, e.clientY); };
const up = (x: number, y: number) => { if (!from) return; const dx = x - from.x, dt = performance.now() - from.t; if (Math.abs(dx) > 70 && Math.abs(dx) > 1.7 * Math.abs(y - from.y) && dt < 600 && !document.querySelector('.board.live')) gust(clamp(Math.abs(dx) / dt, 0.6, 1.6), Math.sign(dx)); from = null; };
let hears = false;
function join() {
  if (!off) { off = true; run(step); } if (hears) return; hears = true; const o = { passive: true };
  document.addEventListener('pointerdown', down, o); document.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') up(e.clientX, e.clientY); }, o); document.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; if (t) up(t.clientX, t.clientY); }, o);
}
/** The weather of a place, on a canvas. `kind` is a world, a time of the day (`day`, `day-sky` ...) or one single thing (`snow`). `quiet` is for the land behind a board: few, pale, slow. `seats` are places on the screen where a butterfly may sit down. */
export function Ambience({ kind, quiet = false, class: cls = '', seats }: { kind: string; quiet?: boolean; class?: string; seats?: () => Pt[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, a = new Air(cv, kind, quiet, seats), size = new ResizeObserver(() => a.size()), see = new IntersectionObserver((e) => { a.seen = e[e.length - 1].isIntersecting; }); size.observe(cv); if (calm()) return () => size.disconnect();
    see.observe(cv); airs.add(a); join(); return () => { airs.delete(a); size.disconnect(); see.disconnect(); };
  }, [kind, quiet]);
  return h('canvas', { ref, class: `ambience ${cls}`, 'aria-hidden': 'true' });
}
