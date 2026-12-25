// The stage on which the story of the Lantern Journey is told, and the two friends who live only there.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird, Critter, PIP } from './critters';
import { Btn, Pip, Say } from './common';
import { Backdrop, Spot, WORLDS } from '../content/worlds';
import { botById } from '../content/bots';
import { calm, run } from '../anim/loop';
import { ease } from '../anim/spring';
import { burst, mid } from '../anim/particles';
import { lookAt, perform } from '../anim/actor';
import { Body, beats } from '../anim/acting';
import { Ambience, gust } from '../anim/ambience';
import { airIn } from './lantern';
import { sfx } from '../core/sound';
import { me } from '../state/store';
import type { Scene, Line } from '../content/story';

const K = { stroke: '#22304a', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
/** Two eyes and a mouth. Tired, sad or happy. */
const Look = ({ x, y, d, mood, wink }: { x: number; y: number; d: number; mood?: Line['mood']; wink?: boolean }) => <g {...K} fill="none">{wink ? <><path d={`M${x - d} ${y}h.1`} stroke-width="6" /><path d={`M${x + d - 4} ${y}q4-4 8 0`} /></> : mood === 'cheer' ? <path d={`M${x - d - 3} ${y}q3-4 6 0M${x + d - 3} ${y}q3-4 6 0`} /> : <path d={`M${x - d} ${y}h.1M${x + d} ${y}h.1`} stroke-width="6" />}{mood === 'oops' ? <path d={`M${x - 4} ${y + 10}q4-4 8 0`} /> : <path d={`M${x - 4} ${y + 7}q4 ${mood === 'cheer' ? 6 : 4} 8 0`} />}</g>;
/** Wisp the moth: grey, soft and always a little sleepy. */
export const Wisp = ({ mood }: { mood?: Line['mood'] }) => <svg viewBox="0 0 100 100" width="100%" height="100%" class="moth" aria-hidden="true"><g {...K}>
  <g class="wing l"><path d="M44 52Q18 14 6 30q-6 18 12 30-10 10 0 20 14 8 26-14z" fill="#b9a7d6" /><circle cx="19" cy="38" r="6" fill="#ffe27a" /><circle cx="25" cy="70" r="4" fill="#ffe27a" /></g>
  <g class="wing r"><path d="M56 52Q82 14 94 30q6 18-12 30 10 10 0 20-14 8-26-14z" fill="#b9a7d6" /><circle cx="81" cy="38" r="6" fill="#ffe27a" /><circle cx="75" cy="70" r="4" fill="#ffe27a" /></g>
  <path d="M43 26Q36 12 26 12M57 26q7-14 17-14" fill="none" /><path d="M30 8l-5 5 7 2M70 8l5 5-7 2" fill="none" stroke-width="2" />
  <ellipse cx="50" cy="66" rx="13" ry="22" fill="#d9cdea" /><path d="M39 64q11 5 22 0M39 74q11 5 22 0" stroke="#a390c4" fill="none" /><circle cx="50" cy="38" r="17" fill="#ece4f6" /><path d="M36 50q14 9 28 0-2 9-14 9T36 50z" fill="#fff" /></g><Look x={50} y={37} d={7} mood={mood} /></svg>;
/** Glim, the little star. */
export const Glim = ({ mood, wink }: { mood?: Line['mood']; wink?: boolean }) => <svg viewBox="0 0 100 100" width="100%" height="100%" class="glim" aria-hidden="true"><radialGradient id="glim"><stop offset=".45" stop-color="#ffeaa0" stop-opacity=".95" /><stop offset="1" stop-color="#ffe27a" stop-opacity="0" /></radialGradient><circle cx="50" cy="52" r="50" fill="url(#glim)" class="halo" /><path {...K} d="M50 12q4 0 6 6l6 15 16 1q11 1 4 10L70 55l4 16q2 11-8 6l-16-9-16 9q-10 5-8-6l4-16-12-11q-7-9 4-10l16-1 6-15q2-6 6-6z" fill="#ffd84d" /><circle cx="35" cy="54" r="4" fill="#ff9f8a" /><circle cx="65" cy="54" r="4" fill="#ff9f8a" /><Look x={50} y={46} d={8} mood={mood} wink={wink} /></svg>;

const NAME: Record<string, string> = { pip: 'Pip', wisp: 'Wisp', glim: 'Glim' };
export const nameOf = (who: string) => NAME[who] ?? botById(who).name;
export function Actor({ who, mood, talk }: { who: string; mood?: Line['mood']; talk?: boolean }) {
  const face = { mood: mood ?? 'happy', talk } as const;
  return who === 'pip' ? <Bird outfit={PIP} round={false} size="100%" {...face} /> : who === 'wisp' ? <Wisp mood={mood} /> : who === 'glim' ? <Glim mood={mood} /> : <Critter kind={botById(who).animal} whole size="100%" {...face} />;
}
const FLY = new Set(['pip', 'wisp', 'glim', 'dot']);
/** Somebody on the stage. They come in from their side, on wings or in hops. Who speaks acts it out, and the others look and lean to them. */
function Player({ who, l, i, at, of }: { who: string; l: Line; /** The number of the line. */ i: number; /** The place in the row, and how many stand there. */ at: number; of: number }) {
  const ref = useRef<HTMLSpanElement>(null), body = useRef<Body | null>(null), on = l.who === who, side = at < of / 2 ? -1 : 1, flies = FLY.has(who);
  useLayoutEffect(() => {
    const el = ref.current!, b = body.current = new Body(el); if (calm()) return () => b.free(); const far = side * innerWidth * 0.6, land = () => { burst(mid(el, 0.5, 0.96), { kind: 'dust', n: 3, speed: 70, dir: -90, fan: 190, size: 12 }); }; let off = () => {};
    b.set(flies ? { x: far, y: -170, r: side * -16 } : { x: far, r: side * 7 });
    const start = beats([[0.1 + at * 0.16, () => {
      if (!flies) { b.hop(30, 0.27, far * 0.55, () => { land(); b.hop(26, 0.27, far * 0.2, () => { land(); b.to({ r: 0 }); b.hop(18, 0.25, 0, land); }); }); return; }
      let t = 0, dust = 0; perform(el, 'fly'); off = run((dt) => { t += dt; const u = Math.min(1, t / 1.05), e = ease.out(u); b.set({ x: far * (1 - e), y: -170 * (1 - e) * (1 - e * 0.4) - Math.abs(Math.sin(t * 9)) * 13 * (1 - u), r: side * -16 * (1 - e) }); if (who !== 'pip' && who !== 'dot' && (dust -= dt) < 0) { dust = 0.05; burst(mid(el, 0.5, 0.6), { kind: 'spark', n: 1, speed: 40, size: 9, life: 0.9, g: 70, colors: who === 'wisp' ? ['#e9ecff', '#cfd6f5'] : ['#ffe27a', '#fff6cf'] }); } if (u < 1) return true; b.kick({ s: -1.7, y: 60 }); land(); perform(el, 'land'); return false; });
    }]]); return () => { start(); off(); b.free(); };
  }, []);
  useEffect(() => {
    const el = ref.current!, b = body.current!; if (calm()) return; const wait = i ? 0 : 1.15;
    if (!on) {
      const row = el.closest('.cast')!, me = el.closest('.actor')!, to = row.querySelector('.actor.on'), dir = to ? Math.sign([...row.children].indexOf(to) - [...row.children].indexOf(me)) : 0;
      return beats([[wait + 0.18, () => { b.to({ r: dir * 5, x: dir * 5, y: 0, s: 0 }); lookAt(el, mid(to, 0.5, 0.3), 4200); }], ...(l.mood === 'cheer' ? [[wait + 0.55 + at * 0.1, () => b.hop(13, 0.28)] as [number, () => void]] : l.mood === 'oops' ? [[wait + 0.4, () => { perform(el, 'gasp'); b.kick({ y: 40 }); }] as [number, () => void]] : [])]);
    }
    // First down, then up: so everybody sees who is going to say something.
    const act = () => {
      if (l.mood === 'cheer') { perform(el, 'cheer'); b.hop(32, 0.34, 0, () => b.hop(18, 0.28)); burst(mid(el, 0.5, 0.15), { kind: ['spark', 'star'], n: 7, speed: 230, dir: -90, fan: 150, size: 13 }); } else if (l.mood === 'oops') { perform(el, 'sigh'); b.to({ y: 6, r: side * 5, s: -0.03 }); } else if (l.mood === 'think') { perform(el, 'tilt'); b.to({ r: -side * 8, y: 0, s: 0.02 }); } else { perform(el, 'nod'); b.hop(12, 0.26); }
    };
    return beats([[wait, () => { b.to({ x: 0, y: 5, r: 0, s: -0.07 }); lookAt(el, null); }], [wait + 0.12, () => { b.to({ y: 0, s: 0 }); act(); }], ...[0.95, 1.5, 2.15].map((t, k): [number, () => void] => [wait + t, () => b.kick({ r: (k % 2 ? -1 : 1) * 34, s: 0.5 })])]);
  }, [i]);
  return <span ref={ref} class="teller"><Actor who={who} mood={on ? l.mood : undefined} talk={on} /></span>;
}
type Telling = { w: number; scene: Scene; lit?: number; end?: string; done?: () => void; /** What to do when the scene is over: buttons that stand under its last line. */ after?: ComponentChildren };
/** The buttons under a line: back, on, and to the end. The one in the middle keeps its place, so a child can tap it again and again. */
const Turn = ({ i, last, go, end, done, after }: { i: number; last: number; go: (i: number) => void } & Pick<Telling, 'end' | 'done' | 'after'>) => <div class={i === last && after ? 'row center' : 'turn-row'}><span>{i > 0 && <Btn kind="soft" icon="back" label="One line back" onClick={() => go(i - 1)} />}</span>{i === last && after ? after : <Btn big kind="gold" onClick={() => (i === last ? done?.() : go(i + 1))}>{i === last ? end : 'Go on'}</Btn>}{i < last && <span><Btn kind="soft" onClick={() => (after ? go(last) : done?.())}>Skip</Btn></span>}</div>;
const Say1 = ({ l, i }: { l: Line; i: number }) => <Pip key={i} text={l.say} who={<Actor who={l.who} mood={l.mood} />} mood={l.mood} read={`${nameOf(l.who)}: ${l.say}`} />;
/** Tells one scene, line by line. The child goes on with a tap, back with another, and can leave at any time. */
export function Stage(t: Telling) {
  const { w, scene, lit = 1, end = 'Go on', done, after } = t, [i, setI] = useState(0), ref = useRef<HTMLDivElement>(null), l = scene.lines[i], cast = [...new Set(scene.lines.map((x) => x.who))], W = WORLDS[w];
  // The bubble points at the one who speaks.
  useLayoutEffect(() => { const el = ref.current, aim = () => { const a = el?.parentElement?.querySelector('.actor.on')?.getBoundingClientRect(), b = el?.getBoundingClientRect(); if (a && b) el!.style.setProperty('--tail', `${Math.max(26, Math.min(b.width - 26, a.left + a.width / 2 - b.left))}px`); }; aim(); addEventListener('resize', aim); return () => removeEventListener('resize', aim); }, [i]);
  if (w === 11 && scene.at === 6) return <Finale {...t} />;
  // The picture comes a little closer with every line, and leans to the side of the one who speaks.
  const lean = cast.length > 1 ? cast.indexOf(l.who) / (cast.length - 1) - 0.5 : 0;
  return <main class={`page stage ${W.dark ? 'dark' : ''}`} key={w + '-' + scene.at} style={{ '--near': (1.05 + Math.min(i, 6) * 0.022).toFixed(3), '--side': `${(-lean * 2.6).toFixed(2)}%` }}><Backdrop w={w} class="scene-bg" lit={lit} air={airIn(w, scene.at)} /><h1 class="sr">{W.name}</h1>
    <div class={`stage-set n${cast.length}`} style={{ '--hill': W.hills[1], '--dim': `rgba(29, 43, 85, ${((W.dark ? 0.28 : 0.4) * (1 - lit)).toFixed(2)})` }}><i class="set-hill" /><div class="stage-spot"><Spot w={w} i={Math.max(0, scene.at - 1)} lit={scene.at > 0} size="100%" /></div>
      <div class="cast">{cast.map((c, j) => <span key={c} class={`actor ${c === l.who ? 'on' : ''} a-${c}`}><Player who={c} l={l} i={i} at={j} of={cast.length} /><small>{nameOf(c)}</small></span>)}</div></div>
    <div class="tale" ref={ref}><Say1 l={l} i={i} /><Turn {...{ i, end, done, after }} last={scene.lines.length - 1} go={setI} /></div></main>;
}

// ---- the end of the story ----
/** Her sisters, with a gap between them, in percent of the sky. The road goes from the hill to the gap. */
const SISTERS = [[12, 17], [25, 8], [39, 13], [66, 12], [78, 6], [90, 16]], GAP = [52.5, 8];
const STEPS = Array.from({ length: 13 }, (_, k) => { const u = (k + 0.4) / 13.4, y = 66 - (66 - GAP[1] - 9) * u; return [50 + (GAP[0] - 50) * u + Math.sin(u * Math.PI * 2) * 17 * (1 - u * 0.4), y, 1.5 - u]; });
const BACK = ['ember', 'marzipan', 'quill', 'bramble', 'sable', 'maple', 'otis', 'fizz'], FRONT = ['pebble', 'ziggy', 'pip', '', 'dot', 'tumble', 'juniper', 'waffles'];
const Lamp = ({ k }: { k: number }) => <svg viewBox="0 0 30 40" class="hand-lamp" style={{ transitionDelay: `${k * 0.09}s` }}><circle cx="15" cy="23" r="15" fill="#ffe27a" class="shine" /><path d="M9 14q6-13 12 0" fill="none" {...K} /><path d="M7 14h16l2 6-2 15H7L5 20z" {...K} class="glass" /></svg>;
/** All friends stand on the last hill. With every line the picture goes on: the lanterns, the road of light, the way up, the star that winks. */
function Finale({ scene, end = 'The end', done, after }: Telling) {
  const p = me(), [i, setI] = useState(0), n = scene.lines.length, over = i === n, l = scene.lines[Math.min(i, n - 1)], k = i - (n - 4), up = k > 0, [wink, setWink] = useState(false), star = useRef<HTMLSpanElement>(null), lamps = p.worlds.reduce((a, x) => a + Math.floor(x / 5), 0);
  const bye = lamps >= 72 ? `${p.name}, you lit all 72 lanterns! Look up tonight. Maybe one star winks at you.` : `${p.name}, Glim is home, thanks to you! Some lanterns on the road still wait for their light.`;
  useEffect(() => {
    const el = star.current, sky = el?.parentElement; if (k === 0) sfx('lantern'); if (!up || !el || !sky) return;
    if (k > 1 || calm()) return;
    // She waits until the road is there, and climbs from light to light.
    const at = ([x, y]: number[]) => `translate(${((x - GAP[0]) / 100) * sky.clientWidth}px, ${((y - GAP[1]) / 100) * sky.clientHeight}px)`, T = [0, 4, 8, 12].map((j) => setTimeout(() => sfx('star'), 150 + j * 90));
    const go = el.animate([{ transform: `${at([50, 71])} scale(1)` }, ...STEPS.map((q) => ({ transform: `${at([q[0], q[1] - 6])} scale(1)` })), { transform: 'none' }], { duration: 3600, delay: 1300, fill: 'backwards', easing: 'cubic-bezier(.4,0,.35,1)' });
    const trail = run(() => { const p = mid(el, 0.5, 0.6); if (go.playState === 'running' && (go.currentTime as number) > 1300) burst(p, { kind: 'spark', n: 1, speed: 60, size: 11, life: 1, g: 60 }); return go.playState !== 'finished'; });
    // She is home: light runs over the sky, the wind goes along, and everybody jumps.
    go.onfinish = () => { sfx('win'); gust(1.3); const p = mid(el); burst(p, { kind: 'ring', n: 1, size: 260, life: 1 }); burst(p, { kind: ['star', 'spark', 'spark'], n: 34, speed: 430, size: 19, life: 1.4 }); sky.querySelectorAll('.fan').forEach((f) => { f.classList.remove('jump'); void (f as HTMLElement).offsetWidth; f.classList.add('jump'); perform(f, 'cheer'); }); };
    return () => { T.forEach(clearTimeout); trail(); go.onfinish = null; };
  }, [k]);
  useEffect(() => { if (k < 3) return; if (calm()) { setWink(true); return; } let off = 0; const T = setInterval(() => { setWink(true); off = window.setTimeout(() => setWink(false), 420); }, 1900); return () => { clearInterval(T); clearTimeout(off); }; }, [k >= 3]);
  const who = (c: string, j: number) => <span key={c} style={{ '--j': j }} class={`fan ${c === l.who && !over ? 'on' : ''} a-${c || 'mine'}`}>{c ? <Actor who={c} mood={k >= 0 ? 'cheer' : undefined} talk={c === l.who && !over} /> : <Bird outfit={p.outfit} round={false} size="100%" mood={k >= 0 ? 'cheer' : 'happy'} />}<Lamp k={j} /></span>;
  return <main class={`page stage dark finale f${Math.max(-1, k)}`}><Backdrop w={11} class="scene-bg" lit={k >= 0 ? 1 : 0.6} />{k >= 1 && <Ambience kind="lamp" />}<h1 class="sr">{WORLDS[11].name}</h1>
    <div class="last-sky" aria-hidden="true">{SISTERS.map(([x, y], j) => <span key={j} class="sister" style={{ left: x + '%', top: y + '%', animationDelay: `${-j * 0.7}s` }}><Glim mood={k > 1 ? 'cheer' : undefined} /></span>)}{STEPS.map(([x, y, s], j) => <i key={j} class="step" style={{ left: x + '%', top: y + '%', '--s': s.toFixed(2), transitionDelay: up ? `${j * 0.09}s` : '0s' }} />)}
      <span ref={star} class="climber" style={up ? { left: GAP[0] + '%', top: GAP[1] + '%' } : { left: '50%', top: '71%' }}><Glim mood={up ? 'cheer' : l.who === 'glim' ? l.mood : undefined} wink={wink} /></span><span class={`goodbye ${k >= 2 ? 'high' : ''}`}><Wisp mood={k >= 2 ? 'cheer' : undefined} /></span>
      <div class="fans back">{BACK.map(who)}</div><div class="fans">{FRONT.map((c, j) => who(c, j + 3))}</div></div>
    <div class="tale">{over ? <div class="the-end"><Say text={bye} /><h2>The end</h2><p>{bye}</p></div> : <><span class="speaker">{nameOf(l.who)}</span><Say1 l={l} i={i} /></>}<Turn {...{ i, end, done, after }} last={n} go={setI} /></div></main>;
}
