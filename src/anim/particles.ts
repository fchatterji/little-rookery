// All the small things that fly: feathers, leaves, paper, sparks, dust. One canvas over the page, one clock, real falling.
import { calm, quality, run } from './loop';
import { drift } from './spring';

export type Kind = 'spark' | 'star' | 'gem' | 'heart' | 'feather' | 'leaf' | 'paper' | 'dust' | 'bubble' | 'ember' | 'note' | 'snow' | 'petal' | 'ring' | 'shard';
export interface Pt { x: number; y: number }
interface Bit { k: Kind; x: number; y: number; vx: number; vy: number; g: number; /** How much the air holds it back. */ air: number; r: number; vr: number; flip: number; vf: number; size: number; end: number; age: number; life: number; c: string; seed: number; to?: () => Pt | null; hit?: (n: number) => void; n: number; from: Pt; wait: number }
/** How each kind falls: gravity, air, turning, seconds to live, size, colours. */
const HOW: Record<Kind, { g: number; air: number; spin: number; life: number; size: number; c: string[] }> = {
  spark: { g: 160, air: 2.6, spin: 3, life: 0.7, size: 13, c: ['#fff6cf', '#ffe27a', '#ffd23f'] }, star: { g: 520, air: 0.9, spin: 5, life: 1.1, size: 20, c: ['#ffc93c'] }, gem: { g: 620, air: 0.7, spin: 4, life: 1.2, size: 20, c: ['#58b7e8'] }, heart: { g: -70, air: 1.8, spin: 0.8, life: 1.3, size: 18, c: ['#ff7d8c', '#ff9fae'] },
  feather: { g: 120, air: 3.2, spin: 1.2, life: 2.6, size: 22, c: ['#5563a8', '#8f9ad6', '#3e4a86'] }, leaf: { g: 130, air: 2.8, spin: 2, life: 2.8, size: 17, c: ['#6fb05a', '#8cc26a', '#e0a33c', '#d9722e'] }, paper: { g: 330, air: 2.3, spin: 4, life: 2.6, size: 13, c: ['#ef6351', '#ffc93c', '#3aa17e', '#3a86c8', '#9a62c7', '#ff9fc0'] },
  dust: { g: -20, air: 5, spin: 0.6, life: 0.55, size: 20, c: ['#fffdf4'] }, bubble: { g: -90, air: 2.2, spin: 0, life: 1.8, size: 17, c: ['#bfe9ff'] }, ember: { g: -120, air: 1.6, spin: 0, life: 1.4, size: 7, c: ['#ffb347', '#ffe27a', '#ff8a3c'] }, note: { g: -60, air: 1.6, spin: 0.5, life: 1.6, size: 20, c: ['#22304a', '#1f6f66', '#9a62c7'] },
  snow: { g: 60, air: 2.6, spin: 1, life: 3, size: 9, c: ['#ffffff'] }, petal: { g: 110, air: 2.9, spin: 1.8, life: 2.8, size: 13, c: ['#f9b7cc', '#fbd3e0', '#f48fb1'] }, ring: { g: 0, air: 0, spin: 0, life: 0.5, size: 60, c: ['#fff6cf'] }, shard: { g: 900, air: 0.6, spin: 9, life: 0.9, size: 13, c: ['#fff3d9'] },
};
let cv: HTMLCanvasElement | null = null, cx: CanvasRenderingContext2D | null = null, ratio = 1, off: (() => void) | null = null; const bits: Bit[] = [];
function sheet() {
  if (!cv?.isConnected) { cv = document.createElement('canvas'); cv.className = 'bits'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); cx = cv.getContext('2d'); }
  const d = Math.min(2, devicePixelRatio || 1) * (quality.level ? 1 : 0.6), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } ratio = d;
}
/** Draws one thing around 0,0. `s` is half its size. */
function draw(c: CanvasRenderingContext2D, b: Bit, s: number) {
  c.fillStyle = b.c; c.strokeStyle = b.c;
  switch (b.k) {
    case 'spark': c.beginPath(); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; c.lineTo(Math.cos(a) * s, Math.sin(a) * s); c.lineTo(Math.cos(a + 0.785) * s * 0.26, Math.sin(a + 0.785) * s * 0.26); } c.fill(); break;
    case 'star': c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? s * 0.48 : s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.lineWidth = s * 0.13; c.lineJoin = 'round'; c.strokeStyle = '#a86b08'; c.stroke(); break;
    case 'gem': c.beginPath(); c.moveTo(-s * 0.5, -s * 0.7); c.lineTo(s * 0.5, -s * 0.7); c.lineTo(s, -s * 0.1); c.lineTo(0, s); c.lineTo(-s, -s * 0.1); c.closePath(); c.fill(); c.lineWidth = s * 0.12; c.lineJoin = 'round'; c.strokeStyle = '#1d5f8a'; c.stroke(); c.fillStyle = '#e2f6ffb0'; c.beginPath(); c.moveTo(-s * 0.5, -s * 0.7); c.lineTo(0, -s * 0.7); c.lineTo(-s * 0.3, -s * 0.1); c.lineTo(-s, -s * 0.1); c.fill(); break;
    case 'heart': c.beginPath(); c.moveTo(0, s * 0.9); c.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.7, -s * 1.2, 0, -s * 0.4); c.bezierCurveTo(s * 0.7, -s * 1.2, s * 1.5, -s * 0.2, 0, s * 0.9); c.fill(); break;
    case 'feather': c.beginPath(); c.moveTo(0, s); c.quadraticCurveTo(-s * 0.62, 0, 0, -s); c.quadraticCurveTo(s * 0.62, 0, 0, s); c.fill(); c.strokeStyle = '#ffffff8c'; c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(0, s * 1.15); c.lineTo(0, -s * 0.7); c.stroke(); break;
    case 'leaf': case 'petal': c.beginPath(); c.moveTo(0, s); c.quadraticCurveTo(-s * (b.k === 'leaf' ? 0.95 : 1.1), 0, 0, -s); c.quadraticCurveTo(s * (b.k === 'leaf' ? 0.95 : 1.1), 0, 0, s); c.fill(); if (b.k === 'leaf') { c.strokeStyle = '#0003'; c.lineWidth = s * 0.12; c.beginPath(); c.moveTo(0, s); c.lineTo(0, -s * 0.6); c.stroke(); } break;
    case 'paper': c.fillRect(-s, -s * 0.6, s * 2, s * 1.2); break;
    case 'shard': c.beginPath(); c.moveTo(-s, s * 0.5); c.lineTo(s * 0.2, -s); c.lineTo(s, s * 0.7); c.closePath(); c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#22304a'; c.stroke(); break;
    case 'bubble': c.globalAlpha *= 0.85; c.lineWidth = Math.max(1, s * 0.14); c.beginPath(); c.arc(0, 0, s, 0, 7); c.stroke(); c.fillStyle = '#ffffffb0'; c.beginPath(); c.arc(-s * 0.35, -s * 0.35, s * 0.22, 0, 7); c.fill(); break;
    case 'ring': c.lineWidth = Math.max(1, s * 0.16 * (1 - b.age / b.life)); c.beginPath(); c.arc(0, 0, s, 0, 7); c.stroke(); break;
    case 'note': c.beginPath(); c.ellipse(-s * 0.3, s * 0.6, s * 0.42, s * 0.3, -0.4, 0, 7); c.fill(); c.lineWidth = s * 0.18; c.beginPath(); c.moveTo(s * 0.06, s * 0.55); c.lineTo(s * 0.06, -s * 0.8); c.quadraticCurveTo(s * 0.7, -s * 0.6, s * 0.6, 0); c.stroke(); break;
    default: c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill();
  }
}
function step(dt: number, now: number): boolean {
  const c = cx!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv!.width, cv!.height);
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i]; if (b.wait > 0) { b.wait -= dt; continue; } b.age += dt; const k = b.age / b.life, goal = b.to?.();
    if (k >= 1 || (b.to && !goal)) { bits.splice(i, 1); if (goal) b.hit?.(b.n); continue; }
    if (goal && k > 0.32) { const q = (k - 0.32) / 0.68, e = q * q * (3 - 2 * q) * q, a = 1 - Math.exp(-dt * (2 + e * 60)); b.x += (goal.x - b.x) * a + b.vx * dt * (1 - q); b.y += (goal.y - b.y) * a + b.vy * dt * (1 - q); }
    else { b.x += b.vx * dt; b.y += b.vy * dt; }
    const hold = Math.exp(-b.air * dt); b.vx *= hold; b.vy = b.vy * hold + b.g * dt; if (b.k === 'leaf' || b.k === 'feather' || b.k === 'petal' || b.k === 'snow') b.vx += drift(now * 2.2, b.seed) * 260 * dt;
    b.r += b.vr * dt; b.flip += b.vf * dt; const grow = b.k === 'ring' ? 0.2 + 0.8 * (1 - (1 - k) ** 3) : b.k === 'dust' ? 0.4 + 0.7 * (1 - (1 - k) ** 2) : Math.min(1, b.age / 0.09) * (goal ? 1 - 0.35 * k : k > 0.75 && b.g > 0 && (b.k === 'spark' || b.k === 'star' || b.k === 'gem') ? (1 - k) * 4 : 1), s = (b.size / 2) * grow; if (s < 0.3) continue;
    c.setTransform(ratio, 0, 0, ratio, b.x * ratio, b.y * ratio); c.rotate(b.r); if (b.vf) c.scale(1, Math.cos(b.flip) * 0.92 + 0.08); c.globalAlpha = goal ? 1 : Math.min(1, (1 - k) * (b.k === 'dust' || b.k === 'ring' ? 0.9 : 3.5)); draw(c, b, s);
  }
  c.globalAlpha = 1; if (bits.length) return true; off = null; cv!.remove(); cv = cx = null; return false;
}
export interface Burst { kind?: Kind | Kind[]; n?: number; /** How fast they leave, in pixels a second. */ speed?: number; /** The direction, in degrees, 0 is right and -90 is up, and how wide the fan is. */ dir?: number; fan?: number; /** They start anywhere in a box of this size around the point. */ w?: number; h?: number; size?: number; life?: number; colors?: string[]; g?: number; /** Seconds to wait, and the time between one and the next. */ delay?: number; every?: number }
/** Lets small things burst out of a place on the screen. On a weak device there are fewer. */
export function burst(at: Pt | null | undefined, { kind = 'spark', n = 10, speed = 260, dir = -90, fan = 360, w = 0, h = 0, size, life, colors, g, delay = 0, every = 0 }: Burst = {}): void {
  if (!at || calm()) return; sheet(); const K = Array.isArray(kind) ? kind : [kind], many = Math.max(1, Math.round(n * [0.35, 0.65, 1][quality.level]));
  for (let i = 0; i < many && bits.length < 260; i++) {
    const k = K[i % K.length], H = HOW[k], a = ((dir + (many > 1 && fan === 360 ? (i / many) * 360 + Math.random() * 30 : (Math.random() - 0.5) * fan)) * Math.PI) / 180, v = k === 'ring' ? 0 : speed * (0.55 + Math.random() * 0.7), C = colors ?? H.c, x = at.x + (Math.random() - 0.5) * w, y = at.y + (Math.random() - 0.5) * h;
    bits.push({ k, x, y, from: { x, y }, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: g ?? H.g, air: H.air, r: k === 'star' || k === 'gem' || k === 'heart' || k === 'note' || k === 'ring' ? 0 : Math.random() * 6.3, vr: (Math.random() - 0.5) * 2 * H.spin, flip: Math.random() * 6, vf: k === 'paper' ? 7 + Math.random() * 8 : k === 'leaf' || k === 'petal' || k === 'feather' ? 2 + Math.random() * 2 : 0, size: (size ?? H.size) * (k === 'ring' ? 1 : 0.7 + Math.random() * 0.6), end: 0, age: 0, life: (life ?? H.life) * (k === 'ring' ? 1 : 0.75 + Math.random() * 0.5), c: C[Math.floor(Math.random() * C.length)], seed: Math.random() * 9, n: i, wait: delay + i * every });
  }
  off ??= run(step);
}
/** Sends things from one place to another: first they burst out, then they are pulled in. `hit` hears each one arrive, with its number from 1. Without movement all arrive at once. */
export function send(kind: Kind, n: number, from: Pt | null | undefined, to: () => Pt | null, hit?: (k: number, of: number) => void, { delay = 0, size }: { delay?: number; size?: number } = {}): void {
  const of = Math.max(1, Math.min(10, n)); if (!from || calm() || !to()) { hit?.(of, of); return; } sheet(); const H = HOW[kind]; let done = 0;
  for (let i = 0; i < of; i++) { const a = Math.PI * (1.12 + (0.76 * (i + 0.5)) / of), v = 300 + Math.random() * 160; bits.push({ k: kind, x: from.x, y: from.y, from, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 240, air: 2.4, r: 0, vr: (Math.random() - 0.5) * 7, flip: 0, vf: 0, size: size ?? H.size * 1.15, end: 0, age: 0, life: 0.86 + i * 0.045, c: H.c[0], seed: 0, to, hit: () => hit?.(++done, of), n: i, wait: delay + i * 0.05 }); }
  off ??= run(step);
}
/** Where something is on the screen. */
export const mid = (e?: Element | null, fx = 0.5, fy = 0.5): Pt | null => { const r = e?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width * fx, y: r.top + r.height * fy } : null; };
