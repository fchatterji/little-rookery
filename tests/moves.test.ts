// Every movement of a piece: it starts where the piece was, ends exactly on its square and at rest, and every picture of it can be drawn.
import { trip, castle, victim, snap, hop, fall, march, frames, pose, place, say, HOW, type Trip, type XY } from '../src/ui/moves';
let bad = 0, n = 0; const ok = (c: unknown, ...a: unknown[]) => { n++; if (!c) { bad++; console.log('✗', ...a); } };
const clean = (k: Keyframe[], ...a: unknown[]) => ok(k.length > 2 && k.every((x) => !/NaN|Infinity|undefined|e-/.test(`${x.transform}${x.opacity ?? ''}`)), 'cannot be drawn', ...a, k.find((x) => /NaN|Infinity|undefined|e-/.test(`${x.transform}${x.opacity ?? ''}`))?.transform);
const num = (k: Keyframe) => (k.transform as string).match(/-?[\d.]+/g)!.map(Number), near = (a: Keyframe, b: XY, by: number) => { const [x, y] = num(a); return Math.hypot(x / 100 - b[0], y / 100 - b[1]) <= by; };
const whole = (t: Trip, from: XY, to: XY, rest: boolean, ...a: unknown[]) => {
  clean(t.path, ...a); clean(t.shade, ...a); clean(frames(t.body), ...a); ok(near(t.path[0], from, 0.02), 'starts somewhere else', ...a, t.path[0].transform); ok(t.path[t.path.length - 1].transform === place(to), 'ends somewhere else', ...a, t.path[t.path.length - 1].transform);
  if (rest) ok(say(t.body[t.body.length - 1]) === say(pose()), 'does not come to rest', ...a, say(t.body[t.body.length - 1])); ok(t.body.every((p) => p.h > 0.4 && p.h < 2.2 && Math.abs(p.w) < 2.4), 'is stretched too much', ...a, Math.max(...t.body.map((p) => p.h)), Math.min(...t.body.map((p) => p.h))); ok(t.hit <= t.land && t.land < t.all, 'the times are in a wrong order', ...a);
  const big = t.path.map((k, i) => (i ? Math.hypot(num(k)[0] - num(t.path[i - 1])[0], num(k)[1] - num(t.path[i - 1])[1]) / 100 : 0)), far = Math.hypot(to[0] - from[0], to[1] - from[1]); ok(Math.max(...big) < Math.max(0.6, far * 0.3), 'jumps', ...a, Math.max(...big).toFixed(2));
};
const WAYS: Record<number, XY[]> = { 1: [[0, -1], [0, -2], [0, 1], [1, -1], [-1, 1]], 2: [[1, -2], [-2, 1], [2, 1]], 3: [[1, 1], [-7, 7], [3, -3]], 4: [[0, 7], [-1, 0], [5, 0]], 5: [[7, 7], [0, -3], [-1, 0], [6, 0]], 6: [[1, 0], [-1, 1], [0, -1]] };
for (const k of [1, 2, 3, 4, 5, 6]) for (const [dx, dy] of WAYS[k]) for (const own of [true, false]) for (const prey of [undefined, 1, 5]) for (const grand of [false, true]) {
  const from: XY = [3, 3], to: XY = [3 + dx, 3 + dy], t = trip(k, from, to, { own, prey, grand, start: own ? pose(-11, 0, 1.12) : undefined }), far = Math.hypot(dx, dy); whole(t, from, to, true, 'piece', k, dx, dy, own ? 'own' : 'other', prey ?? '');
  // Character comes from the curve, not from more milliseconds (docs/PACING.md).
  if (!grand) ok(t.hit <= (own ? 165 + 22 * far + 130 : 225 + 30 * far + 130) * 1.1, 'takes too long', k, far.toFixed(1), own, t.hit);
}
// A quick child moves a piece that is still on its way: it may stand anywhere, also right on the square it goes to.
for (const k of [1, 2, 3, 4, 5, 6]) for (const at of [[4, 3], [4.02, 3], [3.9, 3.1], [4.3, 3.4]] as XY[]) for (const own of [true, false]) for (const prey of [undefined, 1, 5]) for (const plain of [true, false]) { const t = trip(k, at, [4, 3], { own, prey, plain }); ok(t.all > 0 && t.hit > 0 && t.land >= t.hit && t.all < 1600, 'has no time', k, at, own, prey, t.all, t.hit); whole(t, at, [4, 3], true, 'on its way', k, at, own, prey ?? ''); }
const held = { x: 0, y: -26, r: 24, w: 1.42, h: 1.45 };
for (const k of [1, 2, 3, 4, 5, 6]) for (const at of [[4.3, 2.6], [3.6, 3.4], [4, 3]] as XY[]) for (const prey of [undefined, 3]) whole(trip(k, at, [4, 3], { own: true, prey, drop: { pose: held, swing: -160 } }), at, [4, 3], true, 'let go', k, at);
for (const at of [[4.3, 2.6], [-1.5, 9], [3.01, 3], [3, 3]] as XY[]) for (const no of [true, false]) whole(snap(at, [3, 3], held, 90, 2, no), at, [3, 3], true, 'pulled back', at, no);
for (const [k, a, b] of [[6, 4, 6], [4, 7, 5], [6, 4, 2], [4, 0, 3]]) whole(castle(k, [a, 7], [b, 7], false), [a, 7], [b, 7], true, 'castling', k);
for (const how of new Set(HOW)) for (const k of [1, 3, 5, 13]) for (const d of [[1, 0], [0, -1], [-1, 1]] as XY[]) for (const home of [undefined, { d: [2, -5] as XY, size: 0.4 }]) { const v = victim(how, k, 200, 60, d, home); clean(v.body, 'taken', how, k); if (home) { const [x, y] = num(v.body[v.body.length - 1]); ok(Math.abs(x - 200) < 3 && Math.abs(y + 500 + 36 * 0.6) < 25, 'misses the row beside the board', how, x, y); } }
clean(hop(20).body, 'hop'); clean(fall(4, 130, 60).body, 'fall'); { const m = march(1, [2, 9], [2, 6], 120, 830); clean(m.body, 'march'); clean(m.path, 'march'); ok(near(m.path[m.path.length - 1], [2, 6], 0), 'marches past its square'); }
console.log(`movements: ${n} checks, problems ${bad}`); process.exit(bad ? 1 : 0);
