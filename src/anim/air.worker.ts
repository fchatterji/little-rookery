// Draws the weather in a worker. See ambience.ts, which sends the orders.
import { Air, type Look } from './air';
import { gusts, seconds, type Gust } from './wind';
import type { Pt } from './particles';
/** An order for one canvas, or with id 0 for all of them. */
export interface Order { id: number; make?: Look & { cv: OffscreenCanvas }; size?: [number, number]; seen?: boolean; poke?: Pt; seats?: Pt[]; end?: true; gusts?: Gust[]; top?: number; q?: number; rest?: boolean }
const all = new Map<number, Air>(); let id = 0, last = 0, rest = false;
const next = (f: (t: number) => void): number => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : (setTimeout(() => f(performance.now()), 16) as unknown as number));
const frame = (t: number) => { id = 0; const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016, now = seconds(); last = t; let on = false; for (const a of all.values()) if (a.seen) { a.step(dt, now); on = true; } if (on && !rest) id = next(frame); else last = 0; };
const wake = () => { if (!id && !rest) id = next(frame); };
onmessage = ({ data: m }: MessageEvent<Order>) => {
  if (m.id === 0) { if (m.gusts) gusts.splice(0, 9, ...m.gusts); if (m.top !== undefined) for (const a of all.values()) a.top = m.top; if (m.q !== undefined) for (const a of all.values()) a.q = m.q; if (m.rest !== undefined) rest = m.rest; wake(); return; }
  if (m.make) all.set(m.id, new Air(m.make.cv, m.make)); const a = all.get(m.id); if (!a) return;
  if (m.end) all.delete(m.id); if (m.size) a.size(...m.size); if (m.seen !== undefined) a.seen = m.seen; if (m.poke) a.poke(m.poke.x, m.poke.y); if (m.seats) a.seats = m.seats; wake();
};
