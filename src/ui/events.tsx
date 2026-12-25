// Every land has one small thing that happens there now and then, and the friend of the land takes part. Never while a puzzle is being solved: this belongs to the path only.
import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import '../styles/events.css';
import { Body, beats, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { gust } from '../anim/ambience';
import { run } from '../anim/loop';
import { clamp, ease, lerp } from '../anim/spring';
import { burst, mid } from '../anim/particles';

type El = HTMLElement; type C = ComponentChildren;
const K = { stroke: '#22304a', 'stroke-width': 2.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
/** Something that takes `sec` seconds: `f` hears how far it is, from 0 to 1, and how many seconds have gone. */
const over = (el: El, sec: number, f: (u: number, t: number) => void) => { let t = 0; run((dt) => { if (!el.isConnected) return false; t += dt; f(Math.min(1, t / sec), t); return t < sec; }); };
const part = (e: El, css: string) => e.querySelector<El>(css)!;
const show = (e: Element, on = true) => { (e as El).style.visibility = on ? 'visible' : 'hidden'; };
/** From one element to the middle of another, in pixels. */
const way = (from: El, to: Element | null, fx = 0.5, fy = 0.5) => { const a = mid(from)!, b = mid(to, fx, fy) ?? a; return { x: b.x - a.x, y: b.y - a.y }; };
interface Happening { /** Where it is on a tall and on a wide screen, in percent of the scene, and how wide. */ tall: [number, number]; wide: [number, number]; w: string; art: C; /** `who` is the friend of the land. Says how long it takes. */ play: (e: El, who: Element | null) => number }

const eyes = (x: number, y: number, d: number, r = 3) => <><circle cx={x - d} cy={y} r={r} fill="#22304a" /><circle cx={x + d} cy={y} r={r} fill="#22304a" /></>;

/** A mole looks out, sees that it is not alone, and comes up once more with an acorn. */
const mole: Happening = { tall: [74, 92], wide: [25, 76], w: 'clamp(92px, 25vw, 130px)', art: <>
  <span class="ev-hole"><span class="ev-mole"><svg viewBox="0 0 100 110"><path d="M18 110V56a32 34 0 0 1 64 0v54z" fill="#5b4a5e" {...K} /><ellipse cx="50" cy="66" rx="20" ry="15" fill="#d8c3cf" /><circle cx="50" cy="58" r="7" fill="#f28ba0" {...K} stroke-width="2.200" />{eyes(50, 44, 14, 2.6)}<circle cx="36" cy="44" r="9" fill="#fff" fill-opacity=".35" {...K} stroke-width="2.200" /><circle cx="64" cy="44" r="9" fill="#fff" fill-opacity=".35" {...K} stroke-width="2.200" /><path d="M45 44h10M43 71q7 6 14 0" fill="none" {...K} stroke-width="2.200" /><path d="M20 92q-10-4-6-14M80 92q10-4 6-14" stroke="#f28ba0" stroke-width="7" fill="none" stroke-linecap="round" /></svg><svg class="ev-acorn" viewBox="0 0 40 44"><path d="M8 18q2 20 12 24 10-4 12-24z" fill="#c98a4b" {...K} /><path d="M4 18q2-12 16-12t16 12z" fill="#7a5238" {...K} /><path d="M20 6V1" {...K} /></svg></span></span>
  <svg class="ev-mound" viewBox="0 0 120 44"><path d="M4 42q14-34 56-34t56 34z" fill="#8a6040" {...K} /><path d="M22 34q6-6 12-4M80 26q8 0 12 6M54 22h8" stroke="#6b472d" stroke-width="4" fill="none" stroke-linecap="round" /></svg></>,
  play: (e, who) => {
    const hill = new Body(part(e, '.ev-mound')), m = new Body(part(e, '.ev-mole')), nut = part(e, '.ev-acorn'), H = part(e, '.ev-hole').offsetHeight, soil = (n: number) => burst(mid(e, 0.5, 0.8), { kind: 'dust', n, speed: 130, dir: -90, fan: 130, size: 13, colors: ['#8a6040', '#a87a52'] });
    hill.set({ s: -0.4, y: 14 }); m.set({ y: H }); show(nut, false); show(e); hill.to({ s: 0, y: 0 }); soil(5);
    beats([[0.5, () => { hill.kick({ s: 2 }); soil(4); }], [0.95, () => { m.to({ y: H * 0.34 }); soil(3); lookAt(who, mid(e), 1800); }], [1.6, () => m.to({ r: -9, x: -4 })], [2.15, () => m.to({ r: 9, x: 4 })], [2.6, () => perform(who, 'wave')], [2.9, () => { m.to({ y: H, r: 0, x: 0 }); hill.kick({ s: -2 }); soil(4); }], [3.9, () => { show(nut); m.to({ y: 4 }); m.kick({ s: 1.4 }); hill.kick({ s: 2 }); soil(6); }], [4.4, () => { perform(who, 'clap'); lookAt(who, mid(e), 1500); }], [5.7, () => { m.to({ y: H }); hill.kick({ s: -2 }); }], [6.4, () => hill.to({ s: -0.4, y: 16 })], [6.9, () => { show(e, false); show(nut, false); hill.free(); m.free(); }]]); return 7;
  } };

/** A dolphin leaps out of the water, twice. */
const dolphin: Happening = { tall: [50, 85], wide: [42, 44], w: 'clamp(84px, 23vw, 124px)', art: <svg class="ev-one" viewBox="0 0 120 70"><path d="M4 40Q22 12 58 10q34 0 50 24l10 6q-8 5-16 2-18 14-46 14-22 0-34-10L8 60q2-10-4-20z" fill="#5f8fd0" {...K} /><path d="M104 42q-20 14-48 14-18 0-28-8 38 4 76-6z" fill="#dff0fb" /><path d="M54 11q2-10-8-9 0 8-2 11zM62 50q0 14 12 15 0-10-4-16z" fill="#4775b8" {...K} /><circle cx="94" cy="32" r="3" fill="#22304a" /><path d="M98 41q-6 2-11-1" fill="none" {...K} stroke-width="2" /></svg>,
  play: (e, who) => {
    const d = part(e, '.ev-one'), W = e.offsetWidth, splash = (fx: number) => burst(mid(e, fx, 0.9), { kind: 'bubble', n: 9, speed: 210, dir: -90, fan: 100, size: 12, g: 520, colors: ['#e4fbff', '#9fdcf0', '#ffffff'] });
    const leap = (dir: number, h: number) => { show(d); splash(dir > 0 ? 0.02 : 0.98); over(e, 1.15, (u) => { const a = (u - 0.5) * 2, s = u < 0.12 ? u / 0.12 : u > 0.88 ? (1 - u) / 0.12 : 1; d.style.transform = `translate(${(a * W * 0.62 * dir).toFixed(1)}px,${(-(1 - a * a) * W * h + W * 0.28).toFixed(1)}px) scale(${dir},1) rotate(${(a * 52).toFixed(1)}deg) scale(${s.toFixed(3)})`; if (u >= 1) { show(d, false); splash(dir > 0 ? 0.98 : 0.02); } }); };
    show(e); show(d, false); lookAt(who, mid(e), 3600); leap(-1, 0.95); beats([[0.7, () => perform(who, 'gasp')], [1.8, () => leap(1, 1.25)], [2.5, () => perform(who, 'clap')], [3.6, () => show(e, false)]]); return 4;
  } };

/** The fireflies come together and show a horse's head, and then a heart. */
const HORSE = [[34, 90], [70, 90], [72, 70], [70, 50], [62, 32], [50, 18], [40, 10], [36, 22], [24, 34], [14, 46], [18, 56], [32, 54], [42, 58], [36, 74]], HEART = [[50, 88], [36, 76], [22, 62], [12, 46], [12, 28], [24, 16], [40, 18], [50, 32], [60, 18], [76, 16], [88, 28], [88, 46], [78, 62], [64, 76]];
const flies: Happening = { tall: [25, 14], wide: [42, 26], w: 'clamp(110px, 30vw, 170px)', art: HORSE.map((_, k) => <i class="ev-fly" key={k} />),
  play: (e, who) => {
    const F = [...e.querySelectorAll<El>('.ev-fly')], S = e.offsetWidth / 100, from = F.map((_, k) => { const a = k * 2.4, r = 130 + (k % 4) * 30; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r * 0.7]; }); show(e); lookAt(who, mid(e), 5600);
    over(e, 7, (u, t) => F.forEach((f, k) => {
      const late = k * 0.045, a = ease.inOut(clamp((t - late) / 1.5, 0, 1)), b = ease.inOut(clamp((t - 3.2 - late * 0.6) / 0.9, 0, 1)), c = ease.in(clamp((t - 5.3 - late) / 1.1, 0, 1)), g = HORSE[k], h = HEART[k], o = from[(k * 5 + 3) % from.length];
      let x = lerp(lerp(from[k][0], g[0], a), h[0], b), y = lerp(lerp(from[k][1], g[1], a), h[1], b); x = lerp(x, o[0], c) + Math.sin(t * 2.6 + k * 1.7) * (1.2 + (1 - a) * 9); y = lerp(y, o[1], c) + Math.cos(t * 2.1 + k) * (1.2 + (1 - a) * 9); const beat = b > 0.9 ? 1 + Math.max(0, Math.sin((t - 4.1) * 6.5)) * 0.07 : 1;
      f.style.transform = `translate(${((50 + (x - 50) * beat) * S).toFixed(1)}px,${((50 + (y - 50) * beat) * S).toFixed(1)}px)`; f.style.opacity = (Math.min(1, t * 1.6) * (1 - c) * (0.72 + 0.28 * Math.sin(t * 5 + k * 2))).toFixed(2); if (u >= 1 && !k) show(e, false);
    })); beats([[1.7, () => perform(who, 'gasp')], [4.2, () => perform(who, 'cheer')]]); return 7;
  } };

/** The little train comes through the town. */
const Wheel = ({ x, r = 9 }: { x: number; r?: number }) => <g class="ev-wheel" style={{ transformOrigin: `${x}px ${70 - r}px` }}><circle cx={x} cy={70 - r} r={r} fill="#39435f" {...K} /><path d={`M${x - r + 2} ${70 - r}h${2 * r - 4}M${x} ${72 - 2 * r}v${2 * r - 4}`} stroke="#f0b23c" stroke-width="2.200" /></g>;
const train: Happening = { tall: [50, 97], wide: [50, 97], w: 'clamp(230px, 62vw, 340px)', art: <svg class="ev-one" viewBox="0 0 300 74"><path d="M8 58h84M108 58h84" {...K} stroke-width="6" /><path d="M8 26h76v32H8z" fill="#3a86c8" {...K} /><path d="M104 26h76v32h-76z" fill="#3aa17e" {...K} /><g fill="#ffe9a8" {...K} stroke-width="2.200"><path d="M16 32h18v14H16zM40 32h18v14H40zM64 32h14v14H64zM112 32h18v14h-18zM136 32h18v14h-18zM160 32h14v14h-14z" /></g><path d="M20 46v-6q5-6 10 0v6zM140 46v-7q5-6 10 0v7zM116 46v-5q5-6 10 0v5z" fill="#22304a" /><path d="M4 26h84M100 26h84" {...K} stroke-width="6" /><path d="M200 12h38v46h-38z" fill="#b9402f" {...K} /><path d="M207 19h22v16h-22z" fill="#ffe9a8" {...K} stroke-width="2.200" /><path d="M194 12h50" {...K} stroke-width="6" /><path d="M238 28h40q12 0 12 14v16h-52z" fill="#d9543f" {...K} /><path d="M262 28V12h-4l-3-6h20l-3 6h-4v16z" fill="#39435f" {...K} /><circle cx="291" cy="42" r="5" fill="#ffe27a" {...K} /><path d="M286 58l12 10h-20z" fill="#f0b23c" {...K} />{[20, 72, 116, 168].map((x) => <Wheel x={x} />)}<Wheel x={214} r={12} /><Wheel x={250} /><Wheel x={274} /></svg>,
  play: (e, who) => {
    const t0 = part(e, '.ev-one'), W = e.offsetWidth, S = e.parentElement!.clientWidth, a = -S / 2 - W * 0.75, b = S / 2 + W * 0.75, secs = clamp((b - a) / 150, 5, 9), wheels = [...e.querySelectorAll<SVGElement>('.ev-wheel')]; let puff = 0.2; show(e);
    over(e, secs, (u, t) => { t0.style.transform = `translate(${lerp(a, b, u).toFixed(1)}px,${(Math.sin(t * 17) * 0.8).toFixed(2)}px)`; wheels.forEach((w) => (w.style.transform = `rotate(${(t * 420) % 360}deg)`)); if (t > puff) { puff = t + 0.34; const p = mid(t0, 0.88, 0.02); if (p && p.x > 0 && p.x < innerWidth) burst(p, { kind: 'dust', n: 2, speed: 60, dir: -110, fan: 50, size: 17, life: 1.3, g: -40, colors: ['#ffffff', '#f3e6da'] }); } if (u >= 1) show(e, false); });
    beats([[secs * 0.3, () => lookAt(who, mid(t0), 1500)], [secs * 0.42, () => perform(who, 'wave')], [secs * 0.62, () => { lookAt(who, mid(t0), 1500); perform(who, 'cheer'); }]]); return secs;
  } };

/** A gust takes the hat of the snowman, and it lands on somebody else. */
const Hat = <svg viewBox="0 0 60 44"><path d="M14 34V6q16-6 32 0v28z" fill="#39435f" {...K} /><path d="M14 26q16 6 32 0v8q-16 6-32 0z" fill="#e5533f" /><path d="M3 35q27 12 54 0-2-5-10-4-17 5-34 0-8-1-10 4z" fill="#39435f" {...K} /></svg>;
const snowman: Happening = { tall: [49, 89], wide: [25, 73], w: 'clamp(80px, 21vw, 112px)', art: <><svg class="ev-stays" viewBox="0 0 100 126"><ellipse cx="50" cy="120" rx="42" ry="6" fill="#22304a" opacity=".16" /><circle cx="50" cy="88" r="33" fill="#fff" stroke="#a9c3df" stroke-width="3" /><circle cx="50" cy="42" r="23" fill="#fff" stroke="#a9c3df" stroke-width="3" /><path d="M30 58q20 12 40 0l3 9q-23 12-46 0zM62 62l9 24-11 2-5-22z" fill="#3aa17e" {...K} stroke-width="2.400" />{eyes(48, 38, 8, 2.8)}<path d="M48 43l20 5-19 4z" fill="#f2862c" {...K} stroke-width="2" /><path d="M40 53q6 4 11 2" fill="none" {...K} stroke-width="2.200" /><circle cx="50" cy="84" r="3" fill="#39435f" /><circle cx="50" cy="96" r="3" fill="#39435f" /><path d="M20 78L4 62M4 62l-1 9M80 78l14-20M94 58l4 8" fill="none" stroke="#7a5238" stroke-width="4" stroke-linecap="round" /></svg><span class="ev-hat ev-stays">{Hat}</span></>,
  play: (e, who) => {
    const h = part(e, '.ev-hat'), man = new Body(part(e, 'svg')), head = who, dir = way(h, head).x > 0 ? 1 : -1; gust(1.2, dir); man.kick({ r: 60 * dir }); lookAt(who, mid(h), 1600);
    const fly = (back: boolean, sec: number, end: () => void) => over(e, sec, (u) => { const q = way(e, head, 0.5, 0.1), z = way(e, e, 0.5, 0.5), T = { x: q.x - z.x, y: q.y + e.offsetHeight * 0.4 }, k = ease.inOut(back ? 1 - u : u), arc = Math.sin(u * Math.PI) * -70; h.style.transform = `translate(${(T.x * k + Math.sin(u * 9) * 16 * Math.sin(u * Math.PI)).toFixed(1)}px,${(T.y * k + arc).toFixed(1)}px) rotate(${(ease.inOut(u) * 360 * dir * (back ? -1 : 1) + (back ? 0 : u * 8)).toFixed(1)}deg)`; if (u >= 1) end(); });
    beats([[0.45, () => { burst(mid(h), { kind: 'snow', n: 8, speed: 160, dir: -90, fan: 160, size: 9 }); fly(false, 1.7, () => { perform(who, 'flinch'); burst(mid(head, 0.5, 0.15), { kind: 'snow', n: 6, speed: 110, size: 9 }); }); }], [2.9, () => perform(who, 'proud')], [4.5, () => { perform(who, 'shake'); gust(1, -dir); fly(true, 1.5, () => { h.style.transform = ''; man.kick({ s: -1.6 }); burst(mid(h), { kind: 'snow', n: 5, speed: 90, size: 8 }); }); }], [6.3, () => { perform(who, 'giggle'); man.free(); }]]); return 6.6;
  } };

/** A seed that is in a hurry. */
const sunflower: Happening = { tall: [74, 88], wide: [58, 78], w: 'clamp(80px, 22vw, 116px)', art: <><span class="ev-stem"><svg viewBox="0 0 100 150"><path d="M50 150Q42 100 50 50" stroke="#22304a" stroke-width="13" fill="none" stroke-linecap="round" /><path d="M50 150Q42 100 50 50" stroke="#5fae4c" stroke-width="8" fill="none" stroke-linecap="round" /><path d="M47 118q-30 4-40-22 32-6 40 22zM47 100q28 2 38-22-30-4-38 22z" fill="#6fc05a" {...K} /></svg></span><span class="ev-bloom"><svg viewBox="0 0 100 100">{Array.from({ length: 12 }, (_, k) => <path d="M50 50Q38 22 50 6q12 16 0 44z" fill={k % 2 ? '#ffd23f' : '#ffb62e'} {...K} stroke-width="2.200" transform={`rotate(${k * 30} 50 50)`} />)}<circle cx="50" cy="50" r="21" fill="#8a5a36" {...K} />{eyes(50, 47, 8, 2.8)}<path d="M42 54q8 8 16 0" fill="none" {...K} /><circle cx="37" cy="54" r="3.500" fill="#e58a5c" /><circle cx="63" cy="54" r="3.500" fill="#e58a5c" /></svg></span></>,
  play: (e, who) => {
    const stem = part(e, '.ev-stem'), b = part(e, '.ev-bloom'), H = e.offsetHeight, side = way(e, who).x > 0 ? 1 : -1; let h = 0, v = 0, goal = 0.34, open = 0, vo = 0, want = 0, turn = 0, bow = 0; show(e); burst(mid(e, 0.5, 0.98), { kind: 'dust', n: 6, speed: 120, dir: -90, fan: 140, size: 12, colors: ['#8a6040', '#a87a52'] }); lookAt(who, mid(e, 0.5, 0.7), 2400);
    over(e, 7.4, (u, t) => { goal = t < 1 ? 0.34 : t < 1.9 ? 0.62 : t < 6.5 ? 1 : 0; want = t > 2.3 && t < 6.3 ? 1 : 0; turn += ((t > 3.2 && t < 6 ? side * 20 : 0) - turn) * 0.06; bow += ((t > 4.7 && t < 5.3 ? 1 : 0) - bow) * 0.12; v += ((goal - h) * 110 - v * 10) / 60; h = Math.max(0, h + v / 60); vo += ((want - open) * 130 - vo * 11) / 60; open = Math.max(0, open + vo / 60);
      stem.style.transform = `rotate(${(Math.sin(t * 2.2) * 2 + turn * 0.18).toFixed(2)}deg) scale(${(0.6 + 0.4 * h).toFixed(3)},${h.toFixed(3)})`; b.style.transform = `translate(${(turn * 0.35).toFixed(1)}px,${(H * 0.66 * (1 - h) + bow * 12).toFixed(1)}px) rotate(${(turn + Math.sin(t * 2.2) * 4).toFixed(1)}deg) scale(${(0.14 + 0.86 * open).toFixed(3)})`; b.style.opacity = h > 0.12 ? '1' : '0'; if (u >= 1) show(e, false); });
    beats([[2.5, () => { burst(mid(b), { kind: 'petal', n: 8, speed: 170, size: 12, colors: ['#ffd23f', '#ffb62e'] }); perform(who, 'gasp'); lookAt(who, mid(b), 2600); }], [5, () => perform(who, 'bow')]]); return 7.4;
  } };

/** A book swims by, as a ray does. */
const book: Happening = { tall: [50, 60], wide: [50, 20], w: 'clamp(84px, 24vw, 130px)', art: <span class="ev-one ev-book"><svg class="ev-page l" viewBox="0 0 60 70"><path d="M58 8Q30-2 3 10v52q27-12 55-2z" fill="#a8433f" {...K} /><path d="M58 6Q32-2 8 9v46q25-10 50-1z" fill="#fff6dc" {...K} stroke-width="2.200" /><path d="M18 20q16-6 32-2M18 30q16-6 32-2M18 40q12-5 22-3" stroke="#a99c80" stroke-width="2.600" fill="none" stroke-linecap="round" /></svg><svg class="ev-page r" viewBox="0 0 60 70"><path d="M2 8q28-10 55 2v52Q30 50 2 60z" fill="#a8433f" {...K} /><path d="M2 6Q28-2 52 9v46Q27 45 2 54z" fill="#fff6dc" {...K} stroke-width="2.200" /><path d="M20 24l8-6 8 6-2 12h-12z" fill="#7a86a8" /></svg></span>,
  play: (e, who) => {
    const b = part(e, '.ev-book'), [l, r] = [...e.querySelectorAll<El>('.ev-page')], S = e.parentElement!.clientWidth, H = e.parentElement!.clientHeight, dir = Math.random() < 0.5 ? 1 : -1; let bub = 0; show(e);
    over(e, 7.5, (u, t) => { const x = lerp(-0.68, 0.68, u) * S * dir, y = Math.sin(u * Math.PI * 2.2) * H * 0.07 - u * H * 0.05, f = Math.sin(t * 5.4); b.style.transform = `translate(${x.toFixed(1)}px,${(y - f * 5).toFixed(1)}px) rotate(${(dir * (12 + Math.cos(u * Math.PI * 2.2) * 9)).toFixed(1)}deg)`; l.style.transform = `skewY(${(f * 15).toFixed(1)}deg) scaleX(${(0.82 + 0.18 * Math.cos(t * 5.4)).toFixed(3)})`; r.style.transform = `skewY(${(-f * 15).toFixed(1)}deg) scaleX(${(0.82 + 0.18 * Math.cos(t * 5.4)).toFixed(3)})`; if (t > bub) { bub = t + 0.42; burst(mid(b, 0.5, 0.7), { kind: 'bubble', n: 1, speed: 30, dir: -90, fan: 60, size: 11, g: -90, life: 1.5 }); } if (u >= 1) show(e, false); });
    beats([[2.2, () => lookAt(who, mid(b), 1800)], [3.4, () => { lookAt(who, mid(b), 1800); perform(who, 'point'); }], [5.4, () => perform(who, 'nod')]]); return 7.5;
  } };

/** Eyes in the bush. It is only somebody small. */
const bush: Happening = { tall: [74, 92], wide: [25, 76], w: 'clamp(104px, 28vw, 150px)', art: <><span class="ev-hole tall"><span class="ev-mole"><svg viewBox="0 0 100 100"><path d="M22 100V62a28 28 0 0 1 56 0v38z" fill="#d8b98c" {...K} /><path d="M28 42Q20 10 32 6q12 6 10 32M72 42Q80 10 68 6 56 12 58 38" fill="#d8b98c" {...K} /><path d="M32 34q-3-16 1-20M68 34q3-16-1-20" stroke="#f2a7a7" stroke-width="5" stroke-linecap="round" fill="none" />{eyes(50, 60, 11, 3.6)}<path d="M46 68h8l-4 5zM50 73q-4 6-9 3M50 73q4 6 9 3" fill="#f28ba0" {...K} stroke-width="2.200" /></svg></span></span>
  <span class="ev-bush"><svg viewBox="0 0 140 80"><g fill="#1f3a3c" {...K}><circle cx="30" cy="52" r="26" /><circle cx="110" cy="52" r="26" /><circle cx="70" cy="40" r="36" /></g><path d="M4 56h132v24H4z" fill="#1f3a3c" /><g fill="#2f5650"><circle cx="24" cy="44" r="12" /><circle cx="60" cy="24" r="16" /><circle cx="104" cy="42" r="12" /></g><g class="ev-eyes" fill="#ffe27a"><path d="M38 52q7-9 14 0-7 6-14 0z" /><path d="M60 52q7-9 14 0-7 6-14 0z" /><path d="M94 60q5-7 10 0-5 4-10 0zM110 60q5-7 10 0-5 4-10 0z" /></g></svg></span></>,
  play: (e, who) => {
    const b = new Body(part(e, '.ev-bush')), m = new Body(part(e, '.ev-mole')), ey = part(e, '.ev-eyes'), H = part(e, '.ev-hole').offsetHeight, wink = (t: number) => (t < 0.8 ? 0 : (t > 1.5 && t < 1.62) || (t > 2.2 && t < 2.32) || t > 3 ? 0 : 1); m.set({ y: H }); b.set({ y: 30, s: -0.3 }); ey.style.opacity = '0'; show(e); b.to({ y: 0, s: 0 });
    const leaves = (n: number) => burst(mid(e, 0.5, 0.6), { kind: 'leaf', n, speed: 190, dir: -90, fan: 150, size: 14, colors: ['#2f5650', '#4b7a6c', '#8a7fb0'] }); over(e, 3.2, (_, t) => { ey.style.opacity = String(wink(t)); });
    beats([[0.9, () => lookAt(who, mid(e), 2200)], [1.5, () => perform(who, 'lean')], [2.4, () => { b.kick({ r: 60 }); leaves(4); }], [2.7, () => b.kick({ r: -70 })], [3.1, () => { m.to({ y: 0 }); m.kick({ s: 2 }); b.kick({ s: -2.4 }); leaves(9); perform(who, 'flinch'); }], [4.3, () => { perform(who, 'giggle'); m.to({ r: 8 }); }], [4.8, () => m.to({ r: -8 })], [5.5, () => { m.to({ y: H, r: 0 }); b.kick({ s: -1.6 }); }], [6.2, () => b.to({ y: 60, s: -0.4 })], [6.8, () => { show(e, false); m.free(); b.free(); }]]); return 7;
  } };

/** A very small mountain has the hiccups. */
const hiccup: Happening = { tall: [74, 89], wide: [25, 74], w: 'clamp(96px, 26vw, 140px)', art: <><svg class="ev-ring" viewBox="0 0 100 50"><ellipse cx="50" cy="25" rx="40" ry="17" fill="none" stroke="#fff1e0" stroke-width="13" opacity=".9" /><ellipse cx="50" cy="22" rx="40" ry="16" fill="none" stroke="#fff" stroke-width="4" opacity=".7" /></svg><span class="ev-hill"><svg viewBox="0 0 140 96"><path d="M6 94Q34 74 48 24q22-9 44 0 14 50 42 70z" fill="#8f3f3c" {...K} /><path d="M48 24q22-9 44 0 2 8 4 14-7-3-11 4t-10 1-11 5-11-6-9 0q2-8 4-18z" fill="#ff9f3a" {...K} /><ellipse cx="70" cy="23" rx="21" ry="5" fill="#5b2127" {...K} stroke-width="2.200" />{eyes(70, 62, 12, 3.4)}<path d="M62 72q8 7 16 0" fill="none" {...K} /><circle cx="50" cy="70" r="4" fill="#ff9f8a" opacity=".7" /><circle cx="90" cy="70" r="4" fill="#ff9f8a" opacity=".7" /></svg></span></>,
  play: (e, who) => {
    const b = new Body(part(e, '.ev-hill')), ring = part(e, '.ev-ring'), W = e.offsetWidth; b.set({ y: 40, s: -0.35 }); ring.style.opacity = '0'; show(e); b.to({ y: 0, s: 0 });
    const hic = (n: number) => { b.kick({ s: 2.6, y: -90 }); burst(mid(e, 0.5, 0.36), { kind: ['ember', 'spark'], n, speed: 330, dir: -90, fan: 70, size: 13, colors: ['#ff9f3a', '#ffe27a', '#ef6351'] }); }, blow = () => over(e, 2.4, (u) => { ring.style.transform = `translate(0,${(-u * W * 1.5).toFixed(1)}px) scale(${(0.3 + ease.out(u) * 0.95).toFixed(3)})`; ring.style.opacity = (u < 0.1 ? u * 10 : 1 - ease.in(u)).toFixed(2); });
    beats([[0.8, () => { b.to({ s: -0.12 }); lookAt(who, mid(e), 2400); }], [1.2, () => { b.to({ s: 0 }); hic(5); }], [1.32, () => perform(who, 'flinch')], [2.4, () => b.to({ s: -0.2 })], [2.95, () => { b.to({ s: 0 }); hic(10); blow(); }], [3.4, () => lookAt(who, mid(e, 0.5, -0.4), 1600)], [4.1, () => perform(who, 'clap')], [5.6, () => b.to({ y: 60, s: -0.4 })], [6.1, () => { show(e, false); b.free(); }]]); return 6.3;
  } };

/** A little rocket loops the loop. */
const rocket: Happening = { tall: [40, 46], wide: [50, 44], w: 'clamp(54px, 14vw, 76px)', art: <svg class="ev-one" viewBox="0 0 100 60"><path d="M22 14L6 4l6 20zM22 46L6 56l6-20z" fill="#ef6351" {...K} /><path d="M14 18Q46-4 94 30 46 64 14 42q-6-12 0-24z" fill="#fff" {...K} /><path d="M72 17q12 5 22 13-10 8-22 13 8-13 0-26z" fill="#ef6351" {...K} /><circle cx="48" cy="30" r="10" fill="#8fd3f0" {...K} />{eyes(48, 29, 4, 1.800)}<path d="M45 34q3 3 6 0" fill="none" {...K} stroke-width="1.800" /></svg>,
  play: (e, who) => {
    const r = part(e, '.ev-one'), S = e.parentElement!.clientWidth, H = e.parentElement!.clientHeight, R = Math.min(S * 0.2, 120), dir = Math.random() < 0.5 ? 1 : -1; let puff = 0, lx = 0, ly = 0, first = true; show(e); lookAt(who, mid(e), 5200);
    /** Straight on, once around, straight on. */
    const at = (u: number) => { const a = clamp(u / 0.36, 0, 1), c = clamp((u - 0.36) / 0.3, 0, 1), z = clamp((u - 0.66) / 0.34, 0, 1), an = c * Math.PI * 2; return { x: (lerp(-0.72, 0, a) + z * 0.72) * S + Math.sin(an) * R, y: lerp(H * 0.24, 0, a) - (1 - Math.cos(an)) * R - z * H * 0.26 }; };
    over(e, 5.2, (u, t) => { const q = at(u), x = q.x * dir; if (!first) { const g = (Math.atan2(q.y - ly, (x - lx) * dir) * 180) / Math.PI; r.style.transform = `translate(${x.toFixed(1)}px,${q.y.toFixed(1)}px) scale(${dir},1) rotate(${g.toFixed(1)}deg)`; } first = false; lx = x; ly = q.y; if (t > puff) { puff = t + 0.05; const c = mid(r); if (c && c.x > -20 && c.x < innerWidth + 20) burst(c, { kind: Math.random() < 0.3 ? 'star' : 'spark', n: 1, speed: 40, size: 12, life: 0.9, colors: ['#ffe27a', '#ffb0d0', '#a9e4ff'] }); } if (u >= 1) show(e, false); });
    beats([[1.9, () => perform(who, 'gasp')], [3.9, () => perform(who, 'cheer')]]); return 5.4;
  } };

/** A balloon rises, and somebody jumps when it bursts. */
const balloon: Happening = { tall: [74, 86], wide: [58, 76], w: 'clamp(54px, 15vw, 78px)', art: <svg class="ev-one" viewBox="0 0 80 150"><path d="M40 92q-12 26 2 56" fill="none" stroke="#22304a" stroke-width="2.200" /><path d="M40 6c22 0 32 18 32 40S52 88 40 88 8 68 8 46 18 6 40 6zM35 95l5-8 6 8z" fill="#7d4fb0" {...K} /><path d="M20 32q5-14 16-16" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8" />{eyes(40, 48, 9, 3)}<path d="M33 58q7 7 14 0" fill="none" {...K} /></svg>,
  play: (e, who) => {
    const b = part(e, '.ev-one'), H = e.parentElement!.clientHeight, top = way(e, who); show(e); show(b); lookAt(who, mid(e), 4200); const X = top.x * 0.62, Y = Math.max(-H * 0.7, top.y + 10);
    over(e, 4.4, (u, t) => { const k = ease.inOut(u); b.style.transform = `translate(${(X * k + Math.sin(t * 1.9) * 11).toFixed(1)}px,${(lerp(H * 0.12, Y, k)).toFixed(1)}px) rotate(${(Math.sin(t * 1.9 + 0.8) * 7).toFixed(1)}deg) scale(${(Math.min(1, t * 2.4) * (u > 0.86 ? 1 + (u - 0.86) * 1.9 : 1)).toFixed(3)})`; b.style.opacity = Math.min(1, t * 3).toFixed(2); if (u >= 1) { const p = mid(b, 0.5, 0.32); show(e, false); show(b, false); burst(p, { kind: 'paper', n: 22, speed: 360, size: 13, life: 1.6 }); burst(p, { kind: 'ring', n: 1, size: 110, life: 0.4 }); perform(who, 'flinch'); } });
    beats([[2.6, () => lookAt(who, mid(b), 1700)], [5.6, () => perform(who, 'giggle')]]); return 6.4;
  } };

/** Sky lanterns rise, one after the other. */
const lanterns: Happening = { tall: [74, 90], wide: [42, 82], w: 'clamp(150px, 42vw, 240px)', art: [0, 1, 2, 3, 4].map((k) => <span class="ev-lantern" key={k} style={{ left: `${[42, 8, 72, 24, 58][k]}%` }}><svg viewBox="0 0 50 62"><circle cx="25" cy="30" r="25" fill="#ffd97a" opacity=".3" /><path d="M10 14q15-14 30 0l3 32q-18 8-36 0z" fill={['#ffb45e', '#ff9f8a', '#ffd166'][k % 3]} {...K} stroke-width="2.200" /><path d="M17 40q8-20 16 0-8 7-16 0z" fill="#fff3c4" /></svg></span>),
  play: (e, who) => {
    const L = [...e.querySelectorAll<El>('.ev-lantern')], H = e.parentElement!.clientHeight; show(e); beats([[0.8, () => lookAt(who, mid(L[0]), 1500)], [2.4, () => { perform(who, 'wave'); lookAt(who, mid(L[1]), 1800); }], [4.6, () => { lookAt(who, { x: (mid(who)?.x ?? 0) - 60, y: 0 }, 2600); perform(who, 'clap'); }]]);
    over(e, 8, (u, t) => { L.forEach((l, k) => { const v = clamp((t - k * 0.5) / 5.8, 0, 1), y = -(v * v * 0.35 + v * 0.65) * H * 0.92; l.style.transform = `translate(${(Math.sin(t * 0.9 + k * 1.8) * 16 * v + (k - 2) * 14 * v).toFixed(1)}px,${y.toFixed(1)}px) rotate(${(Math.sin(t * 1.4 + k) * 5).toFixed(1)}deg) scale(${(Math.min(1, v * 9) * (1 - v * 0.45)).toFixed(3)})`; l.style.opacity = (Math.min(1, v * 9) * clamp((1 - v) * 4, 0, 1)).toFixed(2); }); if (u >= 1) show(e, false); }); return 6.6;
  } };

/** In the order of the saved worlds. */
const ALL: Happening[] = [mole, dolphin, flies, train, snowman, book, hiccup, rocket, sunflower, bush, balloon, lanterns];
export function Happens({ w, wide }: { w: number; wide: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), h = ALL[w], [x, y] = wide ? h.wide : h.tall;
  useTurn(() => ref.current?.parentElement, () => h.play(ref.current!, document.querySelector('.scene .host')), 0.8, [w]);
  return <span ref={ref} class={`event ev-${w}`} style={{ left: x + '%', top: y + '%', width: h.w }} aria-hidden="true">{h.art}</span>;
}
