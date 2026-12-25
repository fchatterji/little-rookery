// The tree at home and everything that lives in it. What bends in the wind is a drawing of its own, so that only its place changes and nothing is painted again.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Critter } from './critters';
import { Icon } from './icons';
import { Piece } from './pieces';
import { NestEgg } from './small';
import { calm, run } from '../anim/loop';
import { clamp, lerp } from '../anim/spring';
import { burst, mid } from '../anim/particles';
import { Ambience, airOf, blow, nudge, rustle } from '../anim/ambience';
import { Body, beats, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { WORLDS, Backdrop, Spot } from '../content/worlds';

export type Hour = 'dawn' | 'day' | 'dusk' | 'night';
type C = ComponentChildren; type Box = [number, number, number, number]; type Dots = [number, number, number][];
const O = { stroke: '#22304a', 'stroke-width': 2.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
/** A piece of a drawing that is `W` wide and `H` high, on a layer of its own. `o` is the point around which it turns. */
function Part({ vb: [x, y, w, h], of: [W, H] = [200, 172], o, c = '', el, children }: { vb: Box; of?: [number, number]; o?: [number, number]; c?: string; el?: (e: SVGSVGElement | null) => void; children: C }) {
  return <svg ref={el} class={`part ${c}`} viewBox={`${x} ${y} ${w} ${h}`} style={{ left: (x / W) * 100 + '%', top: (y / H) * 100 + '%', width: (w / W) * 100 + '%', height: (h / H) * 100 + '%', transformOrigin: o && `${((o[0] - x) / w) * 100}% ${((o[1] - y) / h) * 100}%` }}>{children}</svg>;
}
/** Lets all parts with a name bend, each in its own way. */
type Way = [css: string, bend: (w: number, now: number, i: number) => string, how?: { hz?: number; z?: number; free?: boolean; fine?: boolean }];
function useWind(ref: { current: Element | null }, list: Way[]) {
  useEffect(() => { if (calm()) return; const T = list.flatMap(([css, bend, how]) => [...ref.current!.querySelectorAll(css)].map((e, i) => blow(e, (w, now) => bend(w, now, i), { ...how, hz: (how?.hz ?? 1.2) * (1 + (i % 3) * 0.09) }))); return () => T.forEach((f) => f()); }, []);
}
/** A flag of four pieces that hang on each other: it droops when it is still, stands out in the wind, and waves run through it. */
const Cloth = ({ c }: { c: string }) => <span class="cloth" style={{ '--f': c }}><i><i><i><i /></i></i></i></span>;
const CLOTH: Way[] = [0, 1, 2, 3].map((k) => [`.cloth ${'> i '.repeat(k + 1)}`, (w, now) => { const up = clamp(Math.abs(w) * 1.5 + 0.1, 0, 1); return `rotate(${(lerp(k ? 7 : 47, k ? 0 : -5, up) + Math.sin(now * 7 - k * 1.25) * (k ? 15 : 5) * (0.35 + 0.75 * up)).toFixed(2)}deg)`; }, { hz: 1.3, z: 0.4 }]);

// ---- the tree ----
const Leaves = ({ d, f, o }: { d: Dots; f: string; o?: number }) => <g fill={f} opacity={o}>{d.map(([x, y, r]) => <circle cx={x} cy={y} r={r} />)}</g>;
const BACK: Dots[] = [[[44, 224, 50], [132, 212, 58], [228, 202, 64]], [[322, 186, 70], [415, 158, 78], [455, 226, 58]], [[788, 156, 80], [880, 184, 74], [752, 224, 58]], [[974, 200, 66], [1070, 210, 60], [1158, 220, 54]], [[505, 124, 84], [600, 112, 92], [698, 122, 86], [560, 205, 88], [648, 204, 88]]];
const MID: Dots[] = [[[118, 202, 38], [214, 190, 44]], [[308, 174, 48], [402, 146, 54]], [[868, 172, 50], [962, 188, 46], [1058, 200, 40]], [[686, 112, 60], [778, 144, 56]], [[492, 112, 58], [588, 104, 66], [600, 176, 70]]];
/** Where the sun falls on each of them. */
const LIGHT: Dots[] = [[[200, 176, 14]], [[292, 158, 16], [386, 128, 18]], [[852, 156, 17], [946, 174, 15]], [[668, 90, 22], [762, 124, 20]], [[474, 92, 20], [566, 82, 24], [520, 74, 10], [640, 66, 12]]];
const APPLES = [[], [[350, 206], [250, 226], [440, 176]], [[840, 210], [1000, 220]], [[742, 176], [716, 74]], [[532, 60]]] as number[][][];
/** The leaves of one bough. It turns around the place where it grows out of the tree. */
const Bough = ({ d, f, c, more, i }: { d: Dots; f: string; c: string; more?: C; i: number }) => { const x0 = Math.min(...d.map((q) => q[0] - q[2])) - 6, x1 = Math.max(...d.map((q) => q[0] + q[2])) + 6, y0 = Math.min(...d.map((q) => q[1] - q[2])) - 6, y1 = Math.max(...d.map((q) => q[1] + q[2])) + 8; return <Part of={[1200, 460]} vb={[x0, y0, x1 - x0, y1 - y0]} o={[lerp((x0 + x1) / 2, 600, 0.35), y1 + 30]} c={`bough ${c}`} key={c + i}><Leaves d={d} f={f} />{more}</Part>; };
/** The way along the big branch, for whoever runs over it. */
const ALONG = 'M-20 224C150 238 320 232 432 270 502 294 540 302 566 292Q600 280 634 292C660 302 698 294 768 270 880 232 1050 238 1220 224';
const swayBough = (push: number, lift: number, turn: number) => (w: number, now: number, i: number) => { const b = Math.sin(now * 0.9 + i * 1.7); return `translate(${(w * push + b * push * 0.07).toFixed(2)}px,${(-Math.abs(w) * lift + b * lift * 0.18).toFixed(2)}px) rotate(${(w * turn).toFixed(3)}deg) scale(${(1 + b * 0.006 + w * 0.012).toFixed(4)},${(1 - b * 0.005 - Math.abs(w) * 0.012).toFixed(4)})`; };
const Tuft = ({ c }: { c: string }) => <svg class={`tuft ${c}`} viewBox="0 0 160 130"><Leaves d={[[50, 60, 44], [98, 52, 48], [70, 88, 36], [120, 84, 32]]} f="var(--leaf)" /><Leaves d={[[42, 46, 16], [92, 34, 20]]} f="var(--leaf-l)" o={0.75} /></svg>;
export function Tree() {
  const ref = useRef<HTMLDivElement>(null);
  useWind(ref, [['.b-back', swayBough(11, 3, 0.7), { hz: 0.62, z: 0.34 }], ['.b-mid', swayBough(19, 5, 1.5), { hz: 0.85, z: 0.26 }], ['.tuft', (w, now, i) => `rotate(${(w * (i ? 5 : 6) + Math.sin(now * 0.8 + i * 2) * 0.9).toFixed(2)}deg)`, { hz: 0.8, z: 0.22 }]]);
  // Who touches the leaves shakes them, and some fall.
  useEffect(() => {
    const page = ref.current!.parentElement!, tap = (e: PointerEvent) => {
      if (calm() || (e.target as Element).closest('a, button, .today, .install, .veil')) return; const p = { x: e.clientX, y: e.clientY };
      const on = [...ref.current!.querySelectorAll('.b-mid, .b-back, .tuft')].some((b) => { const r = b.getBoundingClientRect(); return p.x > r.left && p.x < r.right && p.y > r.top + 10 && p.y < r.bottom - 14; });
      if (on) { rustle(p, 7); burst(p, { kind: 'leaf', n: 7, speed: 190, dir: -90, fan: 200, w: 60, h: 30, colors: ['#6fb45c', '#a3d77d', '#4b9150'] }); }
    };
    page.addEventListener('pointerdown', tap, { passive: true }); return () => page.removeEventListener('pointerdown', tap);
  }, []);
  return <div class="tree" ref={ref} aria-hidden="true"><i class="trunk" /><div class="crown"><div class="crown-in">
    <Bough d={BACK.flat()} f="var(--leaf-d)" c="b-back" i={0} />
    <svg class="branch" viewBox="0 0 1200 460"><path d="M524 462C531 404 512 348 412 308 300 264 150 264-20 244V222C150 236 320 230 432 268 502 292 540 300 566 288 560 252 520 212 468 170L482 158C542 196 590 236 600 286 612 236 660 196 718 158L732 170C680 212 640 252 634 288 660 300 698 292 768 268 880 230 1050 236 1220 222V244C1050 264 900 264 788 308 688 348 669 404 676 462Z" fill="var(--bark)" /><path d="M556 462q8-90-24-120M620 462q-6-80 26-124M588 462q2-60-4-110M300 254q60 6 110 30M900 254q-60 6-110 30" fill="none" stroke="var(--bark-d)" stroke-width="5" stroke-linecap="round" /><path class="along" d={ALONG} fill="none" /></svg>
    <Squirrel />
    {MID.map((d, i) => <Bough key={i} d={d} f="var(--leaf)" c="b-mid" i={i} more={<><Leaves d={LIGHT[i]} f="var(--leaf-l)" o={0.75} /><g fill="var(--apple)">{APPLES[i].map(([x, y]) => <g><circle cx={x} cy={y} r="9" /><circle cx={x - 3} cy={y - 3} r="2.500" fill="#fff" opacity=".6" /></g>)}</g></>} />)}</div></div><Tuft c="a" /><Tuft c="b" /></div>;
}
/** Points along the big branch. Asking the drawing for them is slow, so it is done once. */
let track: [number, number][] = [];
const onTrack = (u: number): [number, number] => { const f = clamp(u, 0, 1) * (track.length - 1), i = Math.min(track.length - 2, Math.floor(f)); return [lerp(track[i][0], track[i + 1][0], f - i), lerp(track[i][1], track[i + 1][1], f - i)]; };
/** Runs along the branch in little leaps, stops, sits up, looks around, and is gone. Each piece of it is a drawing of its own, and all of the way is worked out before it starts. */
function Squirrel() {
  const ref = useRef<HTMLSpanElement>(null), runs = useRef<Animation[]>([]);
  useTurn(() => ref.current?.closest('.home')?.querySelector('.nest-spot'), () => {
    const el = ref.current!, box = el.parentElement!, view = box.parentElement!.clientWidth / box.clientWidth, dir = Math.random() < 0.5 ? 1 : -1, k = box.clientWidth / 1200, a = 0.5 - view / 2 - 0.05, z = 0.5 + view / 2 + 0.05, sit = dir > 0 ? lerp(0.66, z - 0.05, 0.35) : lerp(0.34, a + 0.05, 0.35);
    if (!track.length) { const path = box.querySelector<SVGPathElement>('.along')!, len = path.getTotalLength(); track = Array.from({ length: 65 }, (_, i) => { const p = path.getPointAtLength((i / 64) * len); return [p.x, p.y]; }); }
    let u = dir > 0 ? a : z, t = 0, rest = 0, sat = 0, ph = 0, v = 0, last = -1; const goal = dir > 0 ? z : a, speed = 250 / (1200 * k), dt = 1 / 60, S = el.clientWidth / 64, film: [number, string[]][] = [];
    while ((dir > 0 ? u < goal : u > goal) && t < 14) {
      t += dt; const near = !rest && (dir > 0 ? u >= sit : u <= sit); if (near) rest = 2.3;
      if (rest > 0.01 && rest < 99) { rest -= dt; if (rest <= 0.01) rest = 99; } const running = !(rest > 0.01 && rest < 99);
      v += ((running ? speed : 0) - v) * Math.min(1, dt * 9); u += dir * v * dt; ph += v * dt * 1200 * k * 0.105; sat += ((running ? 0 : 1) - sat) * Math.min(1, dt * 8); const m = v / speed; if (m < 0.03 && t - last < 0.06) continue; last = t;
      const p = onTrack(u), q = onTrack(u + 0.01), slope = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, leap = Math.abs(Math.sin(ph)) * m, flick = sat * (Math.sin(t * 5) * 5 + (Math.sin(t * 2.1) > 0.9 ? 14 : 0));
      film.push([t, [`translate(${(p[0] * k).toFixed(1)}px,${(p[1] * k - leap * 8).toFixed(1)}px) scale(${dir},1) rotate(${((slope * dir) + Math.cos(ph) * -11 * m * Math.sign(Math.sin(ph) || 1)).toFixed(1)}deg)`, `rotate(${(Math.cos(ph * 2 - 1.1) * 13 * m - 22 * m + flick).toFixed(1)}deg)`, `rotate(${(Math.sin(ph * 2) * 34 * m).toFixed(1)}deg)`, `rotate(${(-46 * sat).toFixed(1)}deg)`,
        `translate(${(-9 * sat * S).toFixed(1)}px,${(-13 * sat * S).toFixed(1)}px) rotate(${(Math.sin(ph * 2 + 2.4) * 38 * m - 50 * sat).toFixed(1)}deg)`, `translate(${(-13 * sat * S).toFixed(1)}px,${(-13 * sat * S).toFixed(1)}px) rotate(${(Math.sin(t * 2.6) * 9 * sat).toFixed(1)}deg)`]]);
    }
    if (film.length < 2) return 0.5; const t0 = film[0][0], T = film[film.length - 1][0] - t0; el.style.visibility = 'visible'; runs.current = [el, ...el.children].map((e, i) => e.animate(film.map(([s, f]) => ({ transform: f[i], offset: Math.min(1, (s - t0) / T) })), T * 1000)); runs.current[0].onfinish = () => { el.style.visibility = 'hidden'; };
    return ((z - a) / speed) + 2.6;
  }, 0.45);
  const P = ({ o, children }: { o: [number, number]; children: C }) => <svg viewBox="0 0 64 50" style={{ transformOrigin: `${(o[0] / 64) * 100}% ${o[1] * 2}%` }}><g {...O} stroke-width="2.2">{children}</g></svg>;
  return <span ref={ref} class="squirrel" aria-hidden="true"><P o={[20, 40]}><path d="M22 41Q2 42 4 24 6 6 20 7q9 1 7 9-3 6-8 3 5 9 4 22z" fill="#c9703a" /><path d="M17 36Q8 32 11 21" fill="none" stroke="#e8a36c" stroke-width="3" /></P><P o={[25, 40]}><path d="M25 38q-4 4-3 8h9" fill="#a9562a" /></P><P o={[23, 42]}><path d="M18 40q0-14 14-14 12 0 13 9-2 9-14 9-12 1-13-4z" fill="#c9703a" /><path d="M29 43q8 1 13-5-6-3-10 0t-3 5z" fill="#f6dfbf" stroke="none" /></P><P o={[40, 37]}><path d="M39 36q2 5 1 10h5" fill="none" stroke="#22304a" stroke-width="6.500" /><path d="M39 36q2 5 1 10h5" fill="none" stroke="#a9562a" stroke-width="3" /></P><P o={[43, 27]}><path d="M38 17l1-9 6 6z" fill="#a9562a" /><path d="M34 26q0-12 11-12 9 0 13 10 1 4-4 5-6 5-13 3-7-1-7-6z" fill="#c9703a" /><path d="M46 32q8 0 11-5-7-1-11 5z" fill="#f6dfbf" stroke="none" /><circle cx="48" cy="21.500" r="1.900" fill="#22304a" stroke="none" /><circle cx="58" cy="24.500" r="1.200" fill="#22304a" /></P></span>;
}

// ---- the sky and the grass ----
const Cloud = ({ c }: { c: string }) => <div class={`cloud ${c}`}><svg viewBox="0 0 160 60"><path d="M22 54Q2 54 4 40q2-12 18-11Q28 6 52 10q12-14 32-6 14 6 16 18 14-8 26 2 8 8 6 14 20-2 20 10 0 8-12 8z" fill="#fff" /><path d="M22 54Q8 54 5 45q24 5 46 1 20 5 44-1 26 5 55-1-1 8-12 8z" fill="#cfe4f2" opacity=".7" /></svg></div>;
/** Where the sun or the moon stands: it rises on one side and sinks on the other, all day long. */
const arc = (h: number, from: number, to: number) => { const k = clamp((h - from) / (to - from), 0, 1); return { '--sx': (1 - k).toFixed(3), '--sy': (1 - Math.sin(k * Math.PI)).toFixed(3) }; };
export function Sky({ time, hour }: { time: Hour; /** With the minutes after the point. */ hour: number }) {
  const night = time === 'night', h = night && hour < 12 ? hour + 24 : hour;
  return <div class="heaven" aria-hidden="true">{(night || time === 'dusk') && <svg class="stars-bg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice">{Array.from({ length: 34 }, (_, i) => <circle cx={(i * 137.5) % 400} cy={(i * 61.7) % 290} r={0.8 + (i % 3) * 0.5} fill="#fff" opacity={0.4 + (i % 3) * 0.25} />)}</svg>}
    <div class="sun-way"><div class="sun" style={night ? arc(h, 20, 30) : arc(h, 4, 21)}><i class="aura" />{night ? <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37" fill="var(--sun)" /><g fill="#e4d08c"><circle cx="28" cy="28" r="7" /><circle cx="52" cy="46" r="9" /><circle cx="50" cy="20" r="4" /><circle cx="30" cy="54" r="5" /></g></svg> : <><svg class="rays" viewBox="-60 -60 120 120">{Array.from({ length: 12 }, (_, k) => <path d={k % 2 ? 'M-4-45L0-56 4-45z' : 'M-5-45L0-60 5-45z'} fill="var(--sun)" transform={`rotate(${k * 30})`} opacity=".85" />)}</svg><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37" fill="var(--sun)" /><circle cx="33" cy="31" r="20" fill="#fff" opacity=".22" /></svg></>}</div></div>
    <Cloud c="a" /><Cloud c="b" /><Cloud c="d" /><Cloud c="e" /><Ambience kind={`${time}-sky`} class="in-sky" />
    <svg class="far one" viewBox="0 0 1200 300" preserveAspectRatio="none"><path d="M0 120Q150 20 330 90T680 70 980 60 1200 110V300H0z" fill="var(--far)" /></svg><svg class="far two" viewBox="0 0 1200 300" preserveAspectRatio="none"><path d="M0 190Q220 90 460 160T860 130 1200 180V300H0z" fill="var(--mid)" /></svg></div>;
}
const FLOWERS = [[6, 8, '#fff'], [14, 34, '#ffd166'], [90, 14, '#f48fb1'], [82, 46, '#fff'], [3, 62, '#f48fb1'], [95, 70, '#ffd166'], [47, 90, '#fff'], [22, 82, '#c9a5ee'], [70, 88, '#c9a5ee']] as const;
/** Grass, flowers and tufts in front of the tree. */
export function Meadow() {
  const ref = useRef<HTMLDivElement>(null);
  useWind(ref, [['.lawn svg', (w, now, i) => `rotate(${(w * 13 + Math.sin(now * 1.3 + i) * 2).toFixed(2)}deg)`, { hz: 1.1, z: 0.2, fine: true }], ['.blades', (w, now, i) => `skewX(${(-w * 17 + Math.sin(now * 1.5 + i * 2) * 1.6).toFixed(2)}deg)`, { hz: 1.3, z: 0.24, fine: true }]]);
  return <div class="meadow" ref={ref} aria-hidden="true"><svg class="rise" viewBox="0 0 1200 90" preserveAspectRatio="none"><path d="M0 60Q200 0 460 34T900 30 1200 50V90H0z" fill="var(--grass)" /></svg><div class="lawn">{[[4, -34], [27, -46], [68, -44], [90, -36], [12, 120], [86, 260], [5, 420]].map(([x, y], i) => <svg key={'b' + i} class="blades" viewBox="0 0 60 34" style={{ left: x + '%', top: y + 'px' }}><path d="M4 34Q6 14 0 6q12 8 12 28zM14 34Q16 10 12 0q12 12 13 34zM26 34q2-20 12-28-3 14-1 28zM38 34q4-14 16-18-7 8-6 18z" fill="var(--grass2)" /></svg>)}{FLOWERS.map(([x, y, c], i) => <svg key={i} viewBox="0 0 24 34" style={{ left: x + '%', top: y + '%' }}><path d="M12 34V14M12 28q-7 0-8-6M12 30q7 0 8-6" stroke="var(--stem)" stroke-width="2.500" fill="none" stroke-linecap="round" /><g fill={c}><circle cx="12" cy="6" r="4" /><circle cx="6.500" cy="10" r="4" /><circle cx="17.500" cy="10" r="4" /><circle cx="8.500" cy="15.500" r="4" /><circle cx="15.500" cy="15.500" r="4" /></g><circle cx="12" cy="11" r="3.200" fill="#f5b52e" /></svg>)}</div></div>;
}

// ---- the four places ----
/** A lamp that is lit when it gets dark, one after the other. */
const Lit = ({ vb, k, children }: { vb: Box; k: number; children: C }) => <Part vb={vb} c="lights-up">{<g style={{ '--k': k }}>{children}</g>}</Part>;
/** The school in the tree. The board shows what the next lesson is about. */
export function School({ rank, icon }: { rank: number; icon: string }) {
  const ref = useRef<HTMLDivElement>(null), peek = useRef<Body | null>(null), one = (c: string) => ref.current?.querySelector<SVGElement>(c);
  useWind(ref, [['.h-bell', (w) => `rotate(${(w * 9).toFixed(2)}deg)`, { hz: 1.25, z: 0.05, free: true }], ['.h-clap', (w) => `rotate(${(w * 15).toFixed(2)}deg)`, { hz: 1.12, z: 0.06, free: true }], ...CLOTH]);
  useLayoutEffect(() => { peek.current = new Body(ref.current!.querySelector<HTMLElement>('.porthole > *')!); return () => peek.current?.free(); }, []);
  const ring = (v = 26) => { nudge(one('.h-bell'), v); beats([[0.05, () => nudge(one('.h-clap'), v * 0.9)]]); };
  useTurn(() => ref.current, () => { ring(); return 1.8; }, 0.8);
  // Whoever lives there slips down, and comes up again to see who is outside.
  useTurn(() => ref.current, () => { const b = peek.current!, u = ref.current!.clientWidth / 200; beats([[0, () => b.to({ s: -0.1 })], [0.16, () => b.to({ y: 44 * u, s: 0 })], [0.52, () => b.to({ y: 12 * u, r: -8 })], [1.0, () => b.to({ y: 0, r: 13, x: 4 * u }).kick({ s: 1.4 })], [1.8, () => b.to({ r: -11, x: -4 * u })], [2.6, () => b.to({ r: 0, x: 0 })]]); return 2.9; }, 0.7);
  return <div class="art house" ref={ref} aria-hidden="true" onPointerDown={() => ring(34)}><svg viewBox="0 0 200 172"><g {...O}>
    <path d="M22 158l22 14M178 158l-22 14" stroke-width="6" stroke="#7a5238" />
    <path d="M36 152V86h100v66z" fill="#f7e3c2" /><path d="M36 102h100M36 120h100M36 136h100" stroke="#e0c396" stroke-width="2" /><path d="M66 52V26h34v26z" fill="#8a5a3c" /><path d="M66 52V26h6v26zM94 52V26h6v26z" fill="#f2d6a8" /><path d="M58 28L83 6l25 22z" fill="#c5432f" /><path d="M83 6V-6" />
    <path d="M22 90L86 42l64 48z" fill="#d9482f" /><path d="M52 90q8 8 16 0 8 8 16 0 8 8 16 0 8 8 16 0" fill="none" stroke="#a83423" /><path d="M22 90h128" />
    <path d="M100 152v-28a11 11 0 0 1 22 0v28z" fill="#7a4a2a" /><circle cx="117" cy="138" r="1.800" fill="#ffc93c" /><circle cx="68" cy="118" r="21" fill="#fff" /></g>
    <g {...O}><path d="M150 152l8-52M192 152l-8-52" stroke="#9a6331" stroke-width="5" /><path d="M148 98h46v34h-46z" fill="#2f5d55" /><path d="M148 98h46v34h-46z" fill="none" stroke="#c98a45" stroke-width="3.500" /></g><g class="chalk" style={{ color: '#fff' }}><svg x="157" y="101" width="28" height="28" viewBox="0 0 24 24">{/^p[1-6]$/.test(icon) ? <Piece p={+icon[1]} set="storybook" /> : <Icon n={icon} size={24} />}</svg></g>
    <g {...O}><path d="M4 152h192v10H4z" fill="#b98049" /><path d="M40 152v10M84 152v10M128 152v10M166 152v10" stroke-width="2" /></g></svg>
    <Part vb={[68, 28, 30, 28]} o={[83, 30]} c="h-clap"><circle cx="83" cy="50" r="2.800" fill="#c98612" {...O} stroke-width="2" /></Part><Part vb={[68, 26, 30, 28]} o={[83, 30]} c="h-bell"><path d="M74 47q2-4 2-9 0-7 7-7t7 7q0 5 2 9z" fill="#f5b52e" {...O} /><path d="M80 44q-1-6 1-9" stroke="#fff3c4" stroke-width="2.400" fill="none" stroke-linecap="round" /></Part>
    <Cloth c="#ffc93c" />
    <span class="porthole" style={{ left: '24.5%', top: '57.6%', width: '19%', height: '22%' }}><span><NestEgg i={rank} size={100} /></span></span><Part vb={[44, 94, 48, 48]} c="ring"><circle cx="68" cy="118" r="21" fill="none" {...O} /><path d="M56 108q5-7 12-7" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8" /></Part>
    <Lit vb={[24, 74, 88, 88]} k={0}><circle cx="68" cy="118" r="44" fill="url(#ringglow)" /></Lit><Lit vb={[94, 104, 34, 50]} k={1}><path d="M103 151v-27a8 8 0 0 1 16 0v27z" fill="#ffd978" opacity=".55" /></Lit></div>;
}
/** A round gate. Through it you see the world where the journey goes on, with its own weather. */
export function Gate({ w, i, lit, done = false }: { w: number; i: number; lit: number; done?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useWind(ref, [['.h-lamp', (v) => `rotate(${(v * 21).toFixed(2)}deg)`, { hz: 0.92, z: 0.07 }], ['.h-sprig', (v, now, j) => `rotate(${(v * (j ? -14 : 14) + Math.sin(now * 1.4 + j) * 2.4).toFixed(2)}deg)`, { hz: 1.3, z: 0.2, fine: true }]]);
  return <div class="art port" ref={ref} aria-hidden="true" onPointerDown={() => ref.current?.querySelectorAll('.h-lamp').forEach((e, j) => nudge(e, j ? 12 : -12))}><div class="hole"><div class="view"><Backdrop w={w} lit={lit} /></div><Ambience kind={airOf(WORLDS[w].id)} class="in-gate" /><Spot w={w} i={i} lit={done} size="66%" /></div><svg viewBox="0 0 200 172"><g {...O}>
    <path d="M4 152h192v10H4zM22 162l22 10M178 162l-22 10" fill="#b98049" /><circle cx="100" cy="84" r="73" fill="none" stroke-width="16" /><circle cx="100" cy="84" r="73" fill="none" stroke="#a9795a" stroke-width="10.500" />{Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return <path d={`M${100 + c * 68} ${84 + s * 68}L${100 + c * 78} ${84 + s * 78}`} stroke="#6f4a2e" stroke-width="2.200" />; })}</g></svg>
    {[[24, 34], [176, 34]].map(([x, y], k) => <Part key={k} vb={[x - 16, y - 2, 32, 46]} o={[x, y]} c="h-lamp"><g {...O}><path d={`M${x} ${y}v12`} /><path d={`M${x - 9} ${y + 14}h18l3 6-3 18h-18l-3-18z`} fill="var(--lamp-off)" /><path class="lamp-in" style={{ '--k': 2 + k }} d={`M${x - 9} ${y + 14}h18l3 6-3 18h-18l-3-18z`} fill="var(--lamp)" /><path d={`M${x - 9} ${y + 14}h18l-5-6h-8zM${x - 9} ${y + 38}h18`} fill="#39435f" /></g></Part>)}
    {[[24, 58], [176, 58]].map(([x, y], k) => <Lit key={k} vb={[x - 38, y - 38, 76, 76]} k={2 + k}><circle cx={x} cy={y} r="38" fill="url(#lampglow)" /></Lit>)}
    <Part vb={[14, 112, 36, 44]} o={[40, 124]} c="h-sprig"><path d="M34 120q-14 4-16 16 14 0 16-16zM40 132q-6 12 2 20 10-10-2-20z" fill="#6fb05a" /></Part><Part vb={[150, 112, 36, 44]} o={[160, 124]} c="h-sprig"><path d="M166 120q14 4 16 16-14 0-16-16zM160 132q6 12-2 20-10-10 2-20z" fill="#5a9a4a" /></Part><Part vb={[38, 12, 28, 20]} o={[62, 22]} c="h-sprig"><path d="M62 22q-14-6-20 4 12 8 20-4z" fill="#6fb05a" /></Part></div>;
}
/** Where a square of the table is in the drawing: column 0 to 5, row 0 (far) to 3 (near). */
const sq = (c: number, r: number) => { const rr = r + 0.5; return { x: 38 - rr * 6 + ((c + 0.5) * (124 + rr * 12)) / 6, y: 112 + rr * 7 }; };
/** A stump with a board, and a friend who is waiting behind it. While nobody comes, the friend tries a move and looks up. */
export function Table({ kind, mood }: { kind: string; mood?: 'think' }) {
  const ref = useRef<HTMLDivElement>(null), at = useRef([[4, 0], [1, 2]]), P = [14, 1], q = (c: string) => ref.current?.querySelector<HTMLElement>(c);
  const man = useRef<Body | null>(null), who = useRef<Body | null>(null), turn = useRef(0);
  useLayoutEffect(() => { who.current = new Body(q('.gate-sits')!); return () => who.current?.free(); }, []);
  useTurn(() => ref.current, () => {
    const i = turn.current++ % 2, e = q(`.man-${i}`)!, u = ref.current!.clientWidth / 200, f = who.current!, b = new Body(e); man.current?.free(); man.current = b; const [c, r] = at.current[i], to = i ? [[1, 2], [2, 1], [3, 2]] : [[4, 0], [3, 1], [2, 0]], n = to[(to.findIndex((x) => x[0] === c && x[1] === r) + 1) % 3], A = sq(c, r), Z = sq(n[0], n[1]), side = Math.sign(A.x - 100);
    beats([[0, () => { lookAt(f.el, e, 1500); f.to({ r: side * 4, y: 3 * u }); }], [0.55, () => { perform(f.el, 'reach', { at: e }); f.to({ r: side * 7, y: 6 * u, s: -0.03 }); }],
      [0.8, () => { at.current[i] = n; b.hop(24 * u, 0.4, (Z.x - A.x) * u, () => { b.set({ x: 0, y: 0 }); e.style.left = `${Z.x / 2}%`; e.style.top = `${Z.y / 1.72}%`; f.kick({ y: 40 * u }); burst(mid(e, 0.5, 1), { kind: 'dust', n: 4, speed: 34, size: 9, life: 0.4 }); }); beats([[0.11, () => b.to({ y: (Z.y - A.y) * u })]]); f.to({ r: Math.sign(Z.x - 100) * 4 }); }],
      [1.55, () => { f.to({ r: 0, y: 0, s: 0 }); lookAt(f.el, null); perform(f.el, 'nod'); }], [1.75, () => f.hop(5 * u, 0.26)], [2.3, () => f.to({ r: -5 })], [2.9, () => f.to({ r: 0 })]]); return 3.1;
  }, 1.1, [kind]);
  return <div class="art table-art" ref={ref} aria-hidden="true" onPointerDown={() => { const f = who.current; if (f) { f.hop(ref.current!.clientWidth * 0.07, 0.36); perform(f.el, 'wave'); } }}><span class="gate-sits"><Critter kind={kind} bare size="100%" mood={mood} /></span><svg viewBox="0 0 200 172"><g {...O}><path d="M58 138h84l10 34H48z" fill="#94653f" /><path d="M76 142l-4 28M100 142v28M124 142l4 28" stroke="#6f4a2e" stroke-width="2.400" /><path d="M38 112h124l24 28H14z" fill="#fdf3d3" /></g>
    <g fill="#6d9a57">{[0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3, 4, 5].filter((c) => (r + c) % 2).map((c) => { const y0 = 112 + r * 7, x = (cc: number, rr: number) => 38 - rr * 6 + (cc * (124 + rr * 12)) / 6; return <path d={`M${x(c, r)} ${y0}L${x(c + 1, r)} ${y0}L${x(c + 1, r + 1)} ${y0 + 7}L${x(c, r + 1)} ${y0 + 7}z`} />; }))}</g><path d="M38 112h124l24 28H14zM14 140v5h172v-5" fill="none" {...O} /></svg>
    {([[4, 0, 0, 40], [9, 5, 0, 36]] as const).map(([p, c, r, s]) => <Man key={p} p={p} at={sq(c, r)} s={s} />)}{P.map((p, i) => <Man key={p} p={p} at={sq(at.current[i][0], at.current[i][1])} s={i ? 38 : 40} c={`man-${i}`} />)}</div>;
}
const Man = ({ p, at, s, c = '' }: { p: number; at: { x: number; y: number }; s: number; c?: string }) => <span class={`gate-man ${c}`} style={{ left: `${at.x / 2}%`, top: `${at.y / 1.72}%`, width: `${s / 2}%`, marginLeft: `${-s / 4}%`, marginTop: `${-s * 0.47}%` }}><svg viewBox="0 0 45 45"><Piece p={p} set="storybook" /></svg></span>;

/** The small theatre: a stage on a branch. The curtain is closed, but somebody behind it cannot wait. */
export function Playhouse() {
  const ref = useRef<HTMLDivElement>(null), king = useRef<Body | null>(null), q = (c: string) => ref.current!.querySelector<HTMLElement>(c)!;
  useLayoutEffect(() => { king.current = new Body(q('.star-of-it')); return () => king.current?.free(); }, []);
  const open = (l: number, r: number) => { q('.cur.l').style.setProperty('--open', String(l)); q('.cur.r').style.setProperty('--open', String(r)); };
  useTurn(() => ref.current, () => { const k = king.current!, u = ref.current!.clientWidth / 200, side = Math.random() < 0.5 ? 1 : -1; beats([[0, () => k.set({ x: side * 6 * u, r: 0 })], [0.05, () => open(0.1, 0.1)], [0.5, () => { open(side > 0 ? 0.18 : 0.36, side > 0 ? 0.36 : 0.18); k.to({ x: side * 15 * u, r: side * 9 }); }], [1.3, () => k.hop(9 * u, 0.32)], [1.8, () => k.to({ r: side * -5, x: side * 9 * u })], [2.5, () => { open(0.03, 0.03); k.to({ x: 0, r: 0 }); }]]); return 2.9; }, 0.9);
  const cur = (d: string, folds: string) => <><path d={d} fill="#d23f45" {...O} /><path d={folds} fill="none" stroke="#9d2733" stroke-width="2.600" stroke-linecap="round" /></>;
  return <div class="art playhouse" ref={ref} aria-hidden="true" onPointerDown={() => { open(0.8, 0.8); king.current?.hop(ref.current!.clientWidth * 0.07, 0.4); setTimeout(() => ref.current && open(0.03, 0.03), 1500); }}><svg viewBox="0 0 200 172"><g {...O}><path d="M4 152h192v10H4zM24 162l22 10M176 162l-22 10" fill="#b98049" /><path d="M28 50h144v102H28z" fill="#3a2f6b" /><path d="M100 50L58 146h84z" fill="#ffe9a8" stroke="none" opacity=".55" /><ellipse cx="100" cy="145" rx="46" ry="6" fill="#ffe9a8" stroke="none" opacity=".85" /></g></svg>
    <span class="star-of-it"><svg viewBox="0 0 45 45"><Piece p={6} set="friends" /></svg></span>
    <Part vb={[26, 48, 78, 104]} o={[28, 60]} c="cur l">{cur('M28 50h73v95q-8 4-14 0-8 4-16 0-8 4-15 0-8 4-14 0-8 4-14 0z', 'M44 56v82M58 56q3 42-2 84M74 56q-3 44 1 84M88 56q4 40 0 82')}</Part><Part vb={[96, 48, 78, 104]} o={[172, 60]} c="cur r">{cur('M172 50H99v95q8 4 14 0 8 4 16 0 8 4 15 0 8 4 14 0 8 4 14 0z', 'M156 56v82M142 56q-3 42 2 84M126 56q3 44-1 84M112 56q-4 40 0 82')}</Part>
    <svg viewBox="0 0 200 172"><g {...O}><path d="M28 50v102M172 50v102" stroke-width="4" /><path d="M16 54Q100-14 184 54z" fill="#6d3f9c" /><path d="M20 52h160v6q-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0z" fill="#d23f45" stroke="#22304a" /><path d="M100 24l4 8 9 1-6.500 6 1.600 9-8.100-4.400-8.100 4.400 1.600-9-6.500-6 9-1z" fill="#ffc93c" stroke-width="2" /><path d="M20 152v-9h160v9" fill="#8a5a34" /></g><g fill="#6fb05a"><path d="M22 50q-16-4-20 8 14 6 20-8zM30 38q-12-10-20-2 8 12 20 2zM178 50q16-4 20 8-14 6-20-8zM170 38q12-10 20-2-8 12-20 2z" /></g></svg>
    {[36, 62, 88, 112, 138, 164].map((x, i) => <i key={x} class="foot" style={{ left: x / 2 + '%', top: `${148 / 1.72}%`, '--k': i }} />)}</div>;
}
/** The light around a lamp, used by all of them. */
export const Glow = () => <svg class="defs" width="0" height="0" aria-hidden="true"><radialGradient id="lampglow"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".95" /><stop offset=".35" stop-color="#ffd978" stop-opacity=".5" /><stop offset="1" stop-color="#ffd978" stop-opacity="0" /></radialGradient><radialGradient id="ringglow"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".18" /><stop offset=".44" stop-color="#ffd978" stop-opacity=".3" /><stop offset=".5" stop-color="#ffd978" stop-opacity=".62" /><stop offset="1" stop-color="#ffd978" stop-opacity="0" /></radialGradient></svg>;

/** The flag, the pinwheel and the light of the fairy lamps of a nest of a high level. They move, so here they are layers of their own; the ones in the drawing (ui/nest.tsx) are hidden at home. */
export function NestTop({ level }: { level: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useWind(ref, [['.t-flag', (w, now) => { const up = clamp(Math.abs(w) * 1.4 + 0.2, 0, 1); return `skewY(${(lerp(9, -2, up) + Math.sin(now * 6.6) * 6 * up).toFixed(2)}deg) scaleX(${(0.9 + 0.1 * up + 0.03 * Math.sin(now * 6.6 + 1.6)).toFixed(3)})`; }, { hz: 1.3, z: 0.4 }], ['.t-wheel', (w, now) => `rotate(${(now * 70 + w * 50).toFixed(1)}deg)`, { hz: 0.7, z: 0.8 }]]);
  return <span ref={ref} class="nest-tops" aria-hidden="true">{level >= 7 && <svg class="nest-front t-flag" viewBox="0 0 260 110"><path d="M24-34h38l-9 12 9 12H24z" fill="#1f7a70" stroke="#22304a" stroke-width="1.600" stroke-linejoin="round" /><path d="M32-28h3v3h3v-3h4v3h3v-3h3v6q-8 3-16 0zM35-20h10l1 5H34z" fill="#ffc93c" /></svg>}
    {level >= 8 && <svg class="nest-front t-wheel" viewBox="0 0 260 110">{['#ef6351', '#ffc93c', '#3aa17e', '#3a86c8'].map((c, i) => <path d="M250 4q-4-17 12-17-1 11-12 17z" fill={c} stroke="#22304a" stroke-width="1.800" stroke-linejoin="round" transform={`rotate(${i * 90} 250 4)`} />)}<circle cx="250" cy="4" r="3" fill="#22304a" /></svg>}
    {level >= 9 && [0, 1].map((k) => <svg key={k} class="nest-front t-glow" viewBox="0 0 260 110">{[[40, 70], [72, 80], [104, 85], [136, 86], [168, 82], [200, 74], [224, 62]].filter((_, i) => i % 2 === k).map(([x, y]) => <g fill="#fff3b8"><circle cx={x} cy={y} r="9.500" opacity=".34" /><circle cx={x} cy={y} r="3.200" opacity=".9" /></g>)}</svg>)}</span>;
}
