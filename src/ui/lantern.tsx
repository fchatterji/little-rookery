// The biggest moment of the journey: the dark, five sparks that become one, a flame that catches, and light that spreads over the land and wakes it.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Bird, Critter } from './critters';
import { Say } from './common';
import { WORLDS, Backdrop, Spot } from '../content/worlds';
import { botById } from '../content/bots';
import { Ambience, airOf, gust } from '../anim/ambience';
import { Body, beats } from '../anim/acting';
import { calm, run } from '../anim/loop';
import { clamp, ease, lerp } from '../anim/spring';
import { burst, mid, type Pt } from '../anim/particles';
import { lookAt, perform } from '../anim/actor';
import { feel } from '../anim/haptics';
import { air, awake, bar, sfx, tone } from '../core/sound';
import { me, type Profile } from '../state/store';

/** The air of a world. In the marsh the fireflies are dark until two lanterns shine: the story says so. */
export const airIn = (w: number, lanterns: number) => (w === 2 && lanterns < 2 ? 'rain' : airOf(WORLDS[w].id));
/** Lights that go on in the land when the wave of light reaches them, in percent of the screen. */
const HUTS = [[9, 58], [91, 53], [22, 74], [80, 70], [6, 88], [94, 86], [36, 93], [66, 95], [30, 50], [73, 47]];
/** The seconds of the scene: the sparks gather, the bird sends them off, the flame catches, everybody is glad. */
const GATHER = 0.85, SEND = 1.05, THERE = 1.75, CATCH = 2.15, GLAD = 2.6;
const FIVE = [0, 1, 2, 3, 4], hear = (f: () => void) => { if (me().set.sound !== false) awake(f); };
const arc = (a: Pt, b: Pt, up: number, u: number): Pt => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - up * 4 * u * (1 - u) });

/** The buttons (children) are there from the start, and a tap goes straight to the end. */
export function LanternLit({ w, i, first, bird, line, children }: { w: number; i: number; /** The first time, so not when playing it again. */ first: boolean; bird: Profile['outfit']; /** What stands under the last lantern of a world. */ line: string; children: ComponentChildren }) {
  const W = WORLDS[w], last = i === W.spots.length - 1 && first, name = W.spots[i].name;
  // 0 dark, 1 the flame tries, 2 it burns, 3 everybody is glad.
  const [k, setK] = useState(() => (calm() ? 3 : 0)), lit = k >= 2, box = useRef<HTMLDivElement>(null), night = useRef<HTMLCanvasElement>(null), stop = useRef<(() => void)[]>([]), cast = useRef<{ own: Body; guide: Body; spot: Body } | null>(null);
  const get = (css: string) => box.current?.querySelector<HTMLElement>(css) ?? null, lamp = () => mid(get('.spot-art .glow') ?? get('.spot-art'));
  const skip = () => { if (k >= 3) return; stop.current.forEach((f) => f()); stop.current = []; const c = cast.current; c?.own.to({ x: 0, y: 0, r: 0, s: 0 }); setK(3); };
  useEffect(() => {
    if (k) return; const own = new Body(get('.kindle-bird')!), guide = new Body(get('.kindle-guide')!), spot = new Body(get('.kindle-spot')!); cast.current = { own, guide, spot }; guide.set({ x: innerWidth * 0.6, r: 12 });
    const sparks = [...document.querySelectorAll<HTMLElement>('.lantern .ember')], dark = night.current!, W = innerWidth, H = innerHeight, big = (4 * Math.max(W, H)) / 400;
    // The dark is a small picture with a soft hole, made very big. Moving it costs nothing.
    const c = dark.getContext('2d')!, g = c.createRadialGradient(256, 256, 0, 256, 256, 256); [[0.019, 0], [0.034, 0.16], [0.05, 0.4], [0.068, 0.62], [0.09, 0.78], [0.12, 0.88], [0.16, 0.92], [1, 0.92]].forEach(([at, a]) => g.addColorStop(at, `rgba(11,18,48,${a})`)); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    // Where the five lights of the puzzles stood, the place over the bird's head, and the lantern.
    const from = FIVE.map((j) => ({ x: W / 2 + (j - 2) * 34, y: 104 })), over = () => mid(own.el, 0.62, -0.32)!; let t = 0, shed = 0, rung = 0;
    const put = (e: HTMLElement, p: Pt, s: number) => { e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${s.toFixed(3)})`; }, hole = (p: Pt, s: number) => { dark.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${(big * s).toFixed(3)})`; };
    const all = [run((dt) => {
      t += dt; const G = over(), T = lamp(); if (!G || !T) return false;
      if (t < SEND) {
        // They wake up one by one, circle down and become one. It gets bigger with each.
        let far = 0; sparks.forEach((e, j) => { const u = clamp((t - 0.2 - j * 0.06) / 0.5, 0, 1), q = ease.inOut(u), p = arc(from[j], G, -26 + j * 13, q), a = (1 - q) * q * 4; p.x += Math.sin(q * 5 + j * 1.3) * 34 * a; p.y += Math.cos(q * 5 + j * 1.3) * 20 * a; far += q / 5; put(e, p, clamp((t - j * 0.05) / 0.16, 0, 1) * (1 + 0.16 * Math.sin(t * 21 + j * 2)) * (j ? (u >= 1 ? 0 : 1) : 1 + 0.75 * far)); if (u >= 1 && rung <= j) { rung = j + 1; burst(G, { kind: 'spark', n: 3, speed: 110, size: 9, life: 0.4 }); hear(() => bar([523, 587, 698, 784, 1047][j], 0, 0.4, 0.09)); } });
        hole(arc(from[2], G, 0, ease.inOut(far)), 0.62 + 0.3 * far);
      } else if (t < THERE) {
        const u = (t - SEND) / (THERE - SEND), q = lerp(u, ease.inOut(u), 0.7), p = arc(G, T, Math.min(150, H * 0.17), q); put(sparks[0], p, 1.75 - 0.55 * q); hole(p, 0.92 + 0.16 * Math.sin(u * Math.PI));
        if ((shed -= dt) < 0) { shed = 0.028; burst(p, { kind: 'ember', n: 1, speed: 46, size: 7, life: 0.7, g: 40 }); }
      } else if (t < CATCH) {
        // It nearly goes out before it catches: that is the moment to hold your breath.
        const u = (t - THERE) / (CATCH - THERE), low = u < 0.2 ? 1 - u * 2.5 : u < 0.62 ? 0.5 - 0.34 * Math.sin((u - 0.2) * 7.5) : 0.2 + 0.4 * (u - 0.62); put(sparks[0], T, 1.3 * low * (1 + 0.2 * Math.sin(t * 46))); hole(T, 0.42 + 0.5 * low);
      } else { const u = clamp((t - CATCH) / 1.05, 0, 1); put(sparks[0], T, 0); hole(T, 0.6 + 14 * ease.inOut(u) * u); if (u >= 1) return false; }
    }), beats([
      [0.12, () => { own.to({ r: -7, y: 3 }); FIVE.forEach((j) => lookAt(own.el, sparks[j], 900)); }], [GATHER - 0.1, () => { own.to({ s: -0.17, y: 7, r: 6 }); lookAt(own.el, mid(get('.kindle-spot')), 2600); }],
      [SEND - 0.09, () => { own.to({ s: 0, y: 0, r: 0 }); own.hop(34, 0.44, 12); perform(own.el, 'reach', { at: mid(get('.kindle-spot')) }); hear(() => { air(0, 0.62, 500, 2600, 0.12, 0.9, 0.5); tone(392, 0.02, 0.5, 0.06, 2.6); }); feel('pick'); }],
      [THERE, () => { setK(1); spot.kick({ r: 26, s: -0.9 }); own.to({ x: 10, y: -5, s: 0.05 }); hear(() => { air(0, 0.16, 2600, 900, 0.14, 1.2, 0.1); tone(220, 0.05, 0.26, 0.05, 0.8); }); }],
      [CATCH, () => { setK(2); spot.to({ s: 0 }).kick({ s: 4.6, y: -60 }); own.to({ x: 0, y: 0, s: 0 }).kick({ s: -1.8, r: -60 }); guide.to({ x: 0, r: 0 }); feel('big'); gust(1.2, 1); const T = lamp(); burst(T, { kind: ['spark', 'star', 'spark'], n: 22, speed: 430, size: 17, life: 1.1 }); burst(T, { kind: 'ember', n: 16, speed: 240, life: 1.5 }); }],
      [CATCH + 0.16, () => guide.hop(44, 0.36)], [CATCH + 0.22, () => { own.hop(46, 0.4); perform(own.el, 'cheer'); }],
      [GLAD, () => { setK(3); guide.hop(30, 0.34); perform(guide.el, 'cheer'); lookAt(guide.el, lamp(), 1800); }], [GLAD + 0.5, () => own.hop(26, 0.34)], [GLAD + 0.95, () => { guide.hop(18, 0.3); own.to({ r: 5 }); }], [GLAD + 1.3, () => own.to({ r: 0 })],
    ])]; stop.current = all; return () => { all.forEach((f) => f()); own.free(); guide.free(); spot.free(); };
  }, []);
  useEffect(() => { if (!lit) return; sfx('lantern'); if (k === 3 && !calm()) cast.current?.guide.to({ x: 0, r: 0 }); }, [lit]);
  // The last lantern of a world: the other five send their light, and lanterns rise into the sky.
  useEffect(() => { if (k < 3 || !last || calm()) return; const T = W.spots.map((_, j) => setTimeout(() => { sfx('star'); burst(mid(document.querySelectorAll('.six .spot-art')[j]), { kind: ['spark', 'star'], n: 9, speed: 260, dir: -90, fan: 120, size: 14 }); }, 250 + j * 150)); T.push(setTimeout(() => { sfx('win'); feel('win'); [[0.2, 0.2], [0.8, 0.16], [0.5, 0.1]].forEach(([x, y], j) => burst({ x: innerWidth * x, y: innerHeight * y }, { kind: ['star', 'spark', 'spark'], n: 22, speed: 330, delay: j * 0.28, life: 1.3 })); }, 1250)); return () => T.forEach(clearTimeout); }, [k >= 3]);
  return <main class={`page finish lantern ${W.dark ? 'dark' : ''} l${k} ${lit ? 'is-lit' : ''} ${last ? 'whole' : ''}`} onClick={(e) => { if (!(e.target as Element).closest('a, button')) skip(); }}>
    <Backdrop w={w} class="scene-bg" lit={lit ? 1 : i / 12} />{lit && <div class="huts" aria-hidden="true">{HUTS.map(([x, y], j) => <i key={j} style={{ left: x + '%', top: y + '%', animationDelay: `${(Math.hypot((x - 50) * 0.6, y - 36) * 0.011).toFixed(2)}s` }}><svg viewBox="0 0 22 32"><path d="M8 6q0-5 3-5t3 5M3 10L11 4l8 6-2 17H5z" fill="#fff3b8" stroke="#22304a" stroke-width="2" stroke-linejoin="round" /><path d="M3 10L11 4l8 6zM5 27h12v4H5z" fill="#d9583f" stroke="#22304a" stroke-width="2" stroke-linejoin="round" /></svg></i>)}</div>}
    {lit && <Ambience kind={airIn(w, i + 1)} class="in-front" />}{last && k >= 3 && <Ambience kind="lamp" class="in-front" />}{k < 3 && <canvas class="gloom" ref={night} width="512" height="512" aria-hidden="true" />}{k < 2 && FIVE.map((j) => <i key={j} class="ember" aria-hidden="true"><i /></i>)}
    {k >= 3 && <Say text={`${name} is glowing! ${last ? line : ''}`} />}
    <div class="kindle" ref={box}><i class="warm" /><i class="sunrays" /><i class="hoop" /><i class="hoop b" /><span class="kindle-spot"><Spot w={w} i={i} lit={lit} size="100%" /></span><i class="flash" />
      <span class="kindle-bird"><Bird outfit={bird} round={false} size="100%" mood={lit ? 'cheer' : 'happy'} /></span><span class="kindle-guide"><Critter kind={botById(W.guide).animal} bare size="100%" mood={lit ? 'cheer' : 'happy'} /></span></div>
    <h1 class="late">{name} is glowing!</h1>
    {last ? <><div class="six" aria-hidden="true">{W.spots.map((_, j) => <Spot key={j} w={w} i={j} lit={k >= 3} size="min(54px, 11.5vw)" />)}</div><p class="late">{line}</p></> : <p class="late">{first ? 'One more lantern shines in the dark.' : 'It shines as bright as ever.'}</p>}
    <div class="row center">{children}</div></main>;
}
