// The puzzle page as a place: a clearing in the evening, under the land where the balloon stands. Everything to do there is a thing to walk up to.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import '../styles/glade.css';
import { Critter, Bird } from './critters';
import { Gondola } from './journey';
import { Pip, Top } from './common';
import { Piece } from './pieces';
import { Still } from './still';
import { ground } from '../content/atlas';
import { bush, flower, line, many, on, pine, tree, wave } from '../content/scenery';
import { WORLDS, Spot } from '../content/worlds';
import { BOTS, botById } from '../content/bots';
import { hostOf, ORDER, raceRival } from '../core/pace';
import { Body, beats, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { blow, rustle } from '../anim/ambience';
import { burst, mid } from '../anim/particles';
import { pose } from '../anim/keys';
import { calm } from '../anim/loop';
import { sfx } from '../core/sound';
import { me, today, type Profile } from '../state/store';

type C = ComponentChildren;
const K = { stroke: '#22304a', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
const all = (e: Element | null, css: string) => [...(e?.querySelectorAll<HTMLElement>(css) ?? [])];

/** One thing in the clearing: its picture, and a painted sign with what it is. */
export function Thing({ to, c, paint, t, d, art, act, often = 1, deps = [], children }: { to: string; c: string; paint: string; t: string; d: C; art: C; /** What it does by itself now and then. */ act: (el: HTMLElement) => number; often?: number; deps?: unknown[]; children?: C }) {
  const ref = useRef<HTMLAnchorElement>(null); useTurn(() => ref.current, () => act(ref.current!), often, deps);
  return <a ref={ref} class={`place stand ${c}`} style={{ '--paint': paint }} href={to} onClick={() => sfx('tap')}><span class="art" aria-hidden="true">{art}</span><span class="sign"><b>{t}</b><i>{d}</i>{children}</span></a>;
}

// ---- the land above, where the journey goes on ----
export function Journeying({ p, w }: { p: Profile; w: number }) {
  const W = WORLDS[w], i = ORDER.indexOf(w), done = p.worlds[w] >= 30, ref = useRef<HTMLAnchorElement>(null), n = Math.floor(p.worlds[w] / 5);
  useTurn(() => ref.current, () => { const g = ref.current!.querySelector('.land-host'), b = ref.current!.querySelector('.moored'); if (Math.random() < 0.5) { lookAt(g, mid(b), 1500); perform(g, 'wave'); setTimeout(() => perform(b, 'wave'), 500); } else perform(g, 'habit'); return 2.2; }, 1.2, [w]);
  return <a ref={ref} class="hero world above" href="#/worlds" onClick={() => sfx('tap')}>
    <span class="land-view" style={{ background: `linear-gradient(${W.sky[0]}, ${W.sky[1]} 60%)` }} aria-hidden="true"><Still id={['land', i, 1, n].join()}>{ground(i, 1, n)}</Still><i class="shade" />
      <span class="big-spot"><Spot w={w} i={5} lit={n >= 6} size="100%" /></span><span class="land-host"><Critter kind={botById(W.guide).animal} bare size="100%" mood={done ? 'cheer' : 'happy'} /></span><span class="moored"><Gondola bird={p.outfit} /></span></span>
    <div><small>Lantern Journey</small><h2>{done ? 'All 72 lanterns shine!' : W.name}</h2><p>{done ? 'You did that. Every world is open, to play again.' : p.worlds[w] % 5 || !p.worlds[w] ? 'Solve puzzles to light the lanterns.' : 'A new lantern is waiting.'}</p><span class="btn gold"><span>{done ? 'Visit the worlds' : p.worlds.some((x) => x) ? 'Keep going' : 'Start the journey'}</span></span></div>
    <svg class="cloud-edge" viewBox="-800 0 2800 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#7f7fc4">{Array.from({ length: 29 }, (_, k) => <circle cx={k * 100 - 800} cy={62 + ((k + 1) % 3) * 7} r={42 + ((k * 7) % 4) * 5} />)}</g><g fill="#5a5fae">{Array.from({ length: 31 }, (_, k) => <circle cx={k * 94 - 772} cy={84 + (((k + 1) * 5) % 3) * 6} r={38 + ((k * 5) % 4) * 6} />)}</g></svg></a>;
}

// ---- the clearing ----
const ridge = wave(150, 12, 88, 0.6), low = wave(196, 10, 120, 2.2);
/** Behind everything: the last light, far hills and the edge of the wood. */
const Far = <svg class="glade-far" viewBox="-400 0 1200 330"><path d={`${line(wave(70, 16, 100, 1))}V340H-440z`} fill="#8b6aa8" /><path d={`${line(wave(108, 14, 74, 3))}V340H-440z`} fill="#5b5f97" />{many(on(wave(112, 14, 74, 3), [[-380, 1], [-320, 1.3], [-210, 1.1], [-120, 1.4], [-40, 1], [30, 1.3], [96, 0.9], [180, 1.2], [260, 1], [330, 1.4], [420, 1.1], [500, 1.3], [590, 1], [670, 1.4], [760, 1.1]]), () => pine('#434a7f'))}<path d={`${line(ridge)}V340H-440z`} fill="#4c9468" />{many(on(ridge, [[-350, 1.3], [-250, 1], [-90, 1.15], [22, 1.1], [372, 1.25], [470, 1], [610, 1.3], [730, 1.1]]), (k) => (k % 3 ? tree('#3c8060', '#5fa679') : bush('#3c8060')))}<path d={`${line(low)}V340H-440z`} fill="#458b62" /><path d={line(low)} fill="none" stroke="#9fe0a6" stroke-width="4" opacity=".3" /></svg>;
/** The grass under all the things. It repeats, however long the page is. */
const Grass = <svg class="grass" viewBox="0 0 1200 760"><linearGradient id="band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#57a274" stop-opacity=".6" /><stop offset="1" stop-color="#57a274" stop-opacity="0" /></linearGradient>{[50, 240, 430, 620].map((y) => <><path d={`M0 ${y}${'q100-26 200-4t200 0'.repeat(3)}V${y + 110}H0z`} fill="url(#band)" /><path d={`M0 ${y}${'q100-26 200-4t200 0'.repeat(3)}`} fill="none" stroke="#a5e5ab" stroke-width="3.500" opacity=".22" /></>)}
  {many(Array.from({ length: 34 }, (_, k) => [(k * 211 + 30) % 1200, 40 + ((k * 137) % 690), 0.8 + (k % 3) * 0.2]), (k) => (k % 3 === 0 ? flower(['#ffd97a', '#f7a8c8', '#fff', '#b8a8ff'][k % 4]) : <path d="M-9 0q-3-9-8-13M0 0v-17M8 0q3-9 9-12" stroke="#83cf8f" stroke-width="3.500" stroke-linecap="round" fill="none" opacity=".7" />))}{many(Array.from({ length: 7 }, (_, k) => [(k * 389 + 120) % 1200, 50 + ((k * 211) % 670), 1]), () => bush('#357553'))}</svg>;
const Twinkles = <svg class="twinkles" viewBox="-400 0 1200 200">{Array.from({ length: 60 }, (_, k) => <circle cx={-390 + ((k * 137.5) % 1180)} cy={8 + ((k * 61.7) % 150)} r={0.9 + (k % 3) * 0.7} fill="#fff" opacity={0.3 + (k % 3) * 0.22} />)}</svg>;

export function Glade({ p }: { p: Profile }) {
  const day = today(), h = hostOf(day), did = p.daily[day], own = p.mine.filter((x) => !x.done).length, many = p.missed.length;
  return <div class="glade"><span class="glade-back" aria-hidden="true"><Still id="twinkles">{Twinkles}</Still><Still id="far">{Far}</Still><span class="d-lawn"><Still id="grass">{Grass}</Still><Still id="grass">{Grass}</Still></span></span>
    <DayStar host={h.who} done={did !== undefined} d={did === undefined ? `Today: ${h.name}` : did ? 'Solved! Come back tomorrow' : 'Done for today'} />
    <RiddleTree />
    <Thing to="#/practice" c="aim" paint="#1f6f66" t="Puzzle practice" d={`Just right for you. Your score: ${p.rating}`} art={<Target />} act={shoot} />
    <Thing to="#/themes" c="trick" paint="#6d3f9c" t="Pick a trick" d="Forks, pins, mates and more" art={<Hat set={p.pieces} />} act={conjure} />
    <Thing to="#/race" c="d-race" paint="#b0382a" t="Puzzle race" d={p.bestRace ? `Two minutes against a friend. Best: ${p.bestRace}` : 'Two minutes against a friend'} art={<Start p={p} />} act={ready} often={1.3} />
    <Hearts best={p.bestSurvival} />
    <Thing to="#/missed" c="d-chest" paint="#7a4a26" t="Try again box" d={many ? `${many} tricky one${many > 1 ? 's' : ''} inside` : p.tried ? 'Empty. Well done!' : 'Puzzles that went wrong wait here'} art={<Chest full={many > 0} />} act={(e) => peep(e, many > 0)} deps={[many > 0]} />
    {own > 0 && <Thing to="#/again" c="d-own" paint="#275f97" t="From your own games" d={`${own} chance${own > 1 ? 's' : ''} you missed. Can you see ${own > 1 ? 'them' : 'it'} now?`} art={<Easel set={p.pieces} />} act={gleam} />}
  </div>;
}

/** The star of the day hangs low, and the friend of this day sits on a cloud beside it. */
function DayStar({ host, done, d }: { host: string; done: boolean; d: string }) {
  const act = (e: HTMLElement) => { const f = e.querySelector('.on-cloud'), s = e.querySelector<HTMLElement>('.day-star'); lookAt(f, mid(s), 1600); pose(s, [{ transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(-14deg) scale(.94)', offset: 0.2 }, { transform: 'rotate(12deg) scale(1.1)', offset: 0.5 }, { transform: 'rotate(-5deg) scale(1.02)', offset: 0.75 }, { transform: 'rotate(0deg) scale(1)' }], 1100); setTimeout(() => { perform(f, done ? 'cheer' : 'point'); if (e.isConnected) burst(mid(s), { kind: 'spark', n: 7, speed: 120, size: 12 }); }, 420); return 2.2; };
  return <Thing to="#/daily" c="d-star" paint="#9a4a00" t="Puzzle of the day" d={d} act={act} deps={[done]} art={<>
    <span class="day-star"><svg viewBox="0 0 120 120"><circle cx="60" cy="62" r="56" fill="#ffe27a" opacity=".2" /><circle cx="60" cy="62" r="46" fill="#ffe27a" opacity=".24" /><path d="M60 14l14 30 33 4-24 23 6 33-29-16-29 16 6-33-24-23 33-4z" fill="#ffd23f" {...K} stroke-width="3.500" /><path d="M60 23l10 22-20 0z" fill="#fff" opacity=".45" />{done ? <><path d="M44 62q5 5 10 0M66 62q5 5 10 0" fill="none" {...K} /><path d="M50 73q10 9 20 0" fill="none" {...K} /></> : <><circle cx="49" cy="61" r="3.800" fill="#22304a" /><circle cx="71" cy="61" r="3.800" fill="#22304a" /><path d="M50 71q10 10 20 0" fill="#c8503c" {...K} /></>}<circle cx="42" cy="70" r="4" fill="#f59a5a" opacity=".7" /><circle cx="78" cy="70" r="4" fill="#f59a5a" opacity=".7" /></svg></span>
    <span class="on-cloud"><Critter kind={botById(host).animal} bare size="100%" mood={done ? 'cheer' : 'happy'} /></span>
    <svg class="d-cloud" viewBox="0 0 140 50"><path d="M20 46a18 18 0 0 1 2-34 26 26 0 0 1 44-6 24 24 0 0 1 40 6 17 17 0 0 1 14 34z" fill="#e9e4ff" /><path d="M20 46a18 18 0 0 1-8-28q-2 20 24 22t88-2a16 16 0 0 1-4 8z" fill="#b9b3e6" /></svg></>} />;
}

// ---- the riddle tree ----
const O = { fill: '#2b6b52' }, NEST: [string, number, number, number][] = [['quill', 200, 92, 37], ['waffles', 96, 140, 31], ['fizz', 304, 138, 31], ['dot', 148, 206, 26], ['marzipan', 252, 208, 27]];
const Crown = <svg class="crown-in-back" viewBox="0 0 400 330"><path d="M176 330q14-70 2-130h44q-12 60 4 130z" fill="#7a5238" /><path d="M176 330q14-70 2-130h12q6 70-2 130z" fill="#5f3e29" /><path d="M186 250Q140 236 110 200M214 246q46-10 74-48" stroke="#7a5238" stroke-width="13" fill="none" stroke-linecap="round" />
  <g fill="#2f7a58">{[[70, 168, 52], [120, 90, 62], [200, 66, 64], [282, 88, 62], [334, 166, 50], [200, 160, 80], [130, 200, 50], [272, 204, 50]].map(([x, y, r]) => <circle cx={x} cy={y} r={r} />)}</g><g fill="#3f9468">{[[66, 152, 38], [120, 76, 46], [204, 50, 46], [288, 76, 44], [340, 152, 34], [160, 128, 40], [248, 126, 40]].map(([x, y, r]) => <circle cx={x} cy={y} r={r} />)}</g><g fill="#63b87f" opacity=".85">{[[52, 134, 15], [104, 52, 18], [190, 26, 17], [276, 50, 16], [330, 130, 12], [150, 104, 9], [240, 104, 9]].map(([x, y, r]) => <circle cx={x} cy={y} r={r} />)}</g>
  {NEST.map(([, x, y, r]) => <><circle cx={x} cy={y} r={r + 6} {...O} /><circle cx={x} cy={y} r={r} fill="#1d4a44" /></>)}</svg>;
/** Leaves in front of the friends, so that they look out of the tree. */
const Sprigs = <svg class="crown-in-front" viewBox="0 0 400 330">{NEST.map(([, x, y, r], k) => <g>{[-0.86, -0.42, 0, 0.42, 0.86].map((a, j) => <circle cx={x + Math.sin(a) * (r + 5)} cy={y + Math.cos(a) * (r + 5)} r={r * 0.3 + (j % 2) * 3} fill={(j + k) % 2 ? '#3f9468' : '#58ad77'} />)}</g>)}</svg>;
function RiddleTree() {
  const ref = useRef<HTMLSpanElement>(null), acts = useRef<Body[]>([]);
  useEffect(() => { if (calm()) return; acts.current = all(ref.current, '.peek > span').map((e) => new Body(e)); const off = all(ref.current, '.riddle-lamp').map((e, i) => blow(e, (w, now) => `rotate(${(w * 16 + Math.sin(now * 1.3 + i * 2) * 3).toFixed(2)}deg)`, { hz: 1 + i * 0.13, z: 0.16 })); return () => { off.forEach((f) => f()); acts.current.forEach((b) => b.free()); }; }, []);
  // One of them ducks into the leaves, and comes out again with a question.
  const act = (e: HTMLElement) => { const B = acts.current, k = Math.floor(Math.random() * B.length), b = B[k], face = b?.el; if (!b) return 1; b.to({ y: 90, s: -0.1 }); const at = mid(face); if (at) rustle(at, 3); burst(mid(face), { kind: 'leaf', n: 4, speed: 120, dir: -90, fan: 160, size: 13, colors: ['#63b87f', '#3f9468'] });
    beats([[0.9, () => { b.to({ y: 0, s: 0 }); b.kick({ y: -260, s: 1.6 }); }], [1.25, () => { perform(face, k % 2 ? 'wave' : 'tilt'); all(e, '.peek').forEach((o, j) => j !== k && lookAt(o, mid(face), 1300)); }]]); return 2.8; };
  return <Thing to="#/riddles" c="d-oak" paint="#1f6f66" t="The riddle tree" d="Twelve friends, and each asks something else" act={act} often={1.4} art={<span class="d-crown" ref={ref}><Still id="crown">{Crown}</Still>
    {NEST.map(([id, x, y, r]) => <span class="peek" key={id} style={{ left: `${(x - r) / 4}%`, top: `${((y - r) / 330) * 100}%`, width: `${r / 2}%` }}><span><Critter kind={botById(id).animal} bare size="100%" /></span></span>)}
    <Still id="sprigs">{Sprigs}</Still>{[[40, 208, '#ffd97a'], [352, 204, '#ffb0a0'], [200, 226, '#bfe6ff']].map(([x, y, f]) => <svg class="riddle-lamp" viewBox="0 0 40 74" style={{ left: `${(+x - 20) / 4}%`, top: `${(+y / 330) * 100}%` }}><path d="M20 0v24" stroke="#22304a" stroke-width="2.500" /><circle cx="20" cy="45" r="19" fill={f as string} {...K} /><path d="M14 40q0-7 6-7t6 6q0 4-6 7v3" fill="none" {...K} /><circle cx="20" cy="56" r="2.200" fill="#22304a" /></svg>)}</span>} />;
}

// ---- practice: a target on a stump ----
const Target = () => <><svg viewBox="0 0 200 172"><ellipse cx="100" cy="160" rx="74" ry="10" fill="#1b2140" opacity=".25" /><path d="M52 132h96l8 26q-56 12-112 0z" fill="#8a5a36" {...K} /><ellipse cx="100" cy="132" rx="48" ry="11" fill="#dcae78" {...K} /><ellipse cx="100" cy="132" rx="27" ry="6" fill="none" stroke="#a9794a" stroke-width="2.500" /></svg>
  <svg class="round-target" viewBox="0 0 200 172"><path d="M84 122l-10 14M116 122l10 14" {...K} stroke-width="7" /><circle cx="100" cy="72" r="56" fill="#fff" {...K} stroke-width="3.500" /><circle cx="100" cy="72" r="44" fill="#e5533f" /><circle cx="100" cy="72" r="32" fill="#fff" /><circle cx="100" cy="72" r="20" fill="#e5533f" /><circle cx="100" cy="72" r="8" fill="#ffd23f" /><path d="M58 44q14-20 36-24" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8" /></svg>
  <svg class="arrow" viewBox="0 0 200 172"><path d="M100 72L170 40" stroke="#22304a" stroke-width="8" stroke-linecap="round" /><path d="M100 72L170 40" stroke="#c98a4b" stroke-width="4" stroke-linecap="round" /><path d="M156 32l8 14 22-8-9-13zM164 46l8 12 18-9-10-11z" fill="#6fc3e0" {...K} stroke-width="2.500" /></svg></>;
const shoot = (e: HTMLElement) => { const a = e.querySelector('.arrow'), t = e.querySelector('.round-target'); pose(a, [{ transform: 'translate(0,0)' }, { transform: 'translate(6%,-4%)', offset: 0.16 }, { transform: 'translate(120%,-64%)', offset: 0.34, opacity: 1 }, { transform: 'translate(120%,-64%)', offset: 0.6, opacity: 0 }, { transform: 'translate(90%,-48%)', offset: 0.62, opacity: 1 }, { transform: 'translate(0,0)', offset: 0.72 }, { transform: 'translate(0,0)' }], 2100); setTimeout(() => { pose(t, [{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)', offset: 0.2 }, { transform: 'rotate(5deg)', offset: 0.5 }, { transform: 'rotate(-2deg)', offset: 0.75 }, { transform: 'rotate(0)' }], 620); if (e.isConnected) burst(mid(t, 0.5, 0.42), { kind: 'star', n: 5, speed: 170, size: 14 }); }, 1510); return 2.4; };

// ---- tricks: the hat of a conjurer ----
const Hat = ({ set }: { set: string }) => <><svg viewBox="0 0 200 172"><ellipse cx="100" cy="162" rx="78" ry="9" fill="#1b2140" opacity=".25" /><path d="M34 122h132l12 38q-78 12-156 0z" fill="#c23b52" {...K} /><path d="M34 122h132l3 10H31z" fill="#ffd23f" {...K} /><path d="M60 134l4 26M100 135v28M140 134l-4 26" stroke="#8f2438" stroke-width="3" /><ellipse cx="100" cy="66" rx="46" ry="12" fill="#1c1a3a" {...K} /></svg>
  <span class="conjured"><Piece p={2} set={set} /></span>
  <svg viewBox="0 0 200 172"><path d="M54 66q46 24 92 0l-8 50q-38 14-76 0z" fill="#3b3470" {...K} /><path d="M61 100q39 17 78 0l-2 13q-37 13-74 0z" fill="#f5b52e" {...K} stroke-width="2.500" /><path d="M54 66C30 58 30 74 60 81q40 10 80 0c30-7 30-23 6-15q-46 24-92 0z" fill="#4c4390" {...K} /></svg>
  <svg class="wand" viewBox="0 0 200 172"><path d="M148 118l38-62" stroke="#22304a" stroke-width="10" stroke-linecap="round" /><path d="M150 114l26-42" stroke="#4b4f7a" stroke-width="5" /><path d="M180 66l7-11" stroke="#fff" stroke-width="6" stroke-linecap="round" /></svg></>;
const conjure = (e: HTMLElement) => { const c = e.querySelector('.conjured'), w = e.querySelector('.wand'); pose(w, [{ transform: 'rotate(0)' }, { transform: 'rotate(16deg)', offset: 0.14 }, { transform: 'rotate(-24deg)', offset: 0.3 }, { transform: 'rotate(-18deg)', offset: 0.42 }, { transform: 'rotate(0)' }], 1300); setTimeout(() => { if (e.isConnected) burst(mid(e.querySelector('.art'), 0.5, 0.36), { kind: ['spark', 'star'], n: 9, speed: 170, dir: -90, fan: 130, size: 14 }); }, 380); pose(c, [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(46%) rotate(0)', offset: 0.14 }, { transform: 'translateY(46%) rotate(0)', offset: 0.2 }, { transform: 'translateY(-26%) rotate(-10deg)', offset: 0.36 }, { transform: 'translateY(-14%) rotate(9deg)', offset: 0.55 }, { transform: 'translateY(-16%) rotate(-5deg)', offset: 0.72 }, { transform: 'translateY(0) rotate(0)' }], 2000); return 2.3; };

// ---- the race: two runners at the start ----
const Track = <svg class="track" viewBox="0 0 400 176"><ellipse cx="200" cy="150" rx="192" ry="26" fill="#1b2140" opacity=".16" /><path d="M8 150Q100 112 392 118v44Q200 178 30 172z" fill="#d98a5a" {...K} /><path d="M20 160q170-34 372-26M54 172q160-26 338-22" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="14 10" opacity=".8" /><path d="M86 128l26 45" stroke="#fff" stroke-width="7" />
  <path d="M318 138V30M386 140V30" {...K} stroke-width="7" /><path d="M318 138V30M386 140V30" stroke="#f2e3c8" stroke-width="3" /><path d="M308 14h88v30h-88z" fill="#fff" {...K} />{Array.from({ length: 16 }, (_, k) => <rect x={309.5 + (k % 8) * 10.6} y={15.5 + Math.floor(k / 8) * 13.5 + 0} width="10.600" height="13.500" fill={(k + Math.floor(k / 8)) % 2 ? '#22304a' : '#fff'} />)}</svg>;
/** Both runners. A new rival comes in from the side; at `go` they run off, out of the picture. */
function Start({ p, rival = BOTS[raceRival(p) - 1].animal, cd = 0 }: { p: Profile; rival?: string; /** The count: 3, 2, 1. At 1 they are off. */ cd?: number }) {
  const ra = useRef<HTMLSpanElement>(null), rb = useRef<HTMLSpanElement>(null), was = useRef(rival);
  useEffect(() => { if (was.current === rival) return; was.current = rival; if (calm()) return; const e = rb.current!, b = new Body(e), w = e.offsetWidth; b.set({ x: w * 1.6, r: -6 }); b.to({ r: 0 }); b.hop(w * 0.3, 0.34, w * 0.5, () => b.hop(w * 0.18, 0.3, 0, () => { burst(mid(e, 0.5, 0.94), { kind: 'dust', n: 4, speed: 80, dir: -90, fan: 190, size: 13 }); perform(e, 'wave'); lookAt(e, mid(ra.current), 1500); })); return () => b.free(); }, [rival]);
  useEffect(() => {
    if (!cd || calm()) return; const [a, b] = [ra, rb].map((r) => new Body(r.current!)), w = ra.current!.offsetWidth; if (cd === 3) { lookAt(a.el, mid(b.el), 900); lookAt(b.el, mid(a.el), 900); a.hop(w * 0.12, 0.3); b.hop(w * 0.16, 0.34); } else a.set({ s: -0.02 }), b.set({ s: -0.02 });
    if (cd === 2) { a.to({ r: 9, s: -0.13, x: -w * 0.05 }); b.to({ r: 9, s: -0.13, x: -w * 0.05 }); }
    let off = () => {}; if (cd === 1) { a.set({ r: 9, s: -0.13, x: -w * 0.05 }); b.set({ r: 9, s: -0.13, x: -w * 0.05 }); off = beats([[0, () => { a.to({ r: 4, s: 0 }); a.hop(w * 0.26, 0.3, w * 1.2, () => a.hop(w * 0.22, 0.28, w * 2.6)); burst(mid(a.el, 0.4, 0.95), { kind: 'dust', n: 6, speed: 150, dir: 200, fan: 70, size: 15 }); }], [0.07, () => { b.to({ r: 4, s: 0 }); b.hop(w * 0.3, 0.32, w * 1.1, () => b.hop(w * 0.2, 0.28, w * 2.4)); }]]); }
    return () => { off(); if (cd !== 1) { a.free(); b.free(); } };
  }, [cd]);
  return <><Still id="track">{Track}</Still><span class="runs rb" ref={rb}><Critter key={rival} kind={rival} whole size="100%" mood={cd === 1 ? 'cheer' : 'happy'} /></span><span class="runs ra" ref={ra}><Bird outfit={p.outfit} size="100%" round={false} mood={cd === 1 ? 'cheer' : 'happy'} /></span></>;
}
const ready = (e: HTMLElement) => {
  const [b, a] = all(e, '.runs').map((x) => new Body(x)); lookAt(a.el, mid(b.el), 900); lookAt(b.el, mid(a.el), 900); const h = a.el.getBoundingClientRect().height * 0.2;
  const off = beats([[0.7, () => { a.to({ r: 9, s: -0.12, x: -3 }); }], [0.86, () => { b.to({ r: 9, s: -0.12, x: -3 }); }], [1.5, () => { a.to({ r: 0, s: 0, x: 0 }).hop(h, 0.42); }], [1.66, () => { b.to({ r: 0, s: 0, x: 0 }).hop(h * 1.2, 0.46); }], [2.2, () => { perform(a.el, 'cheer'); perform(b.el, 'giggle'); }]]); setTimeout(() => { off(); a.free(); b.free(); }, 4200); return 3.2;
};

// ---- three hearts: balloons at a fence ----
const Heart = ({ k }: { k: number }) => <svg class={`heart-balloon h${k}`} viewBox="0 0 80 176"><path d="M40 72q-7 46 2 104" fill="none" stroke="#22304a" stroke-width="2" /><path d="M40 74C6 52 0 34 8 20 16 8 34 8 40 24 46 8 64 8 72 20c8 14 2 32-32 54z" fill={['#f0587e', '#ff7f6a', '#d6478a'][k]} {...K} /><path d="M17 26q3-8 11-8" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8" /><circle cx="31" cy="38" r="3" fill="#22304a" /><circle cx="50" cy="38" r="3" fill="#22304a" /><path d="M34 47q7 6 13 0" fill="none" {...K} stroke-width="2.500" /></svg>;
const Fence = <svg viewBox="0 0 200 172"><path d="M24 142h152M24 158h152" {...K} stroke-width="11" /><path d="M24 142h152M24 158h152" stroke="#e2b07a" stroke-width="6" stroke-linecap="round" />{[46, 100, 154].map((x) => <path d={`M${x - 7} 168v-36l7-8 7 8v36z`} fill="#c98f58" {...K} />)}</svg>;
const beat = (e: HTMLElement) => { all(e, '.heart-balloon').forEach((b, i) => { const beat = [{ scale: '1' }, { scale: '1.12', offset: 0.18 }, { scale: '.98', offset: 0.36 }, { scale: '1.08', offset: 0.52 }, { scale: '1' }]; setTimeout(() => pose(b, beat, 760), i * 480); }); return 2.3; };
function Balloons() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (calm()) return; const off = all(ref.current, '.heart-balloon').map((e, i) => blow(e, (w, now) => `rotate(${(w * 13 + Math.sin(now * 0.9 + i * 1.9) * 3.4).toFixed(2)}deg)`, { hz: 0.6 + i * 0.08, z: 0.26 })); return () => off.forEach((f) => f()); }, []);
  return <span ref={ref}><svg viewBox="0 0 200 172"><ellipse cx="100" cy="162" rx="80" ry="9" fill="#1b2140" opacity=".22" /></svg>{[0, 1, 2].map((k) => <Heart k={k} key={k} />)}{Fence}</span>;
}
const Hearts = ({ best }: { best: number }) => <Thing to="#/survival" c="d-hearts" paint="#a83069" t="Three hearts" d={best ? `How far can you go? Best: ${best}` : 'How far can you go?'} act={beat} art={<Balloons />} />;

// ---- the box, and who is in it ----
const Chest = ({ full }: { full: boolean }) => <><svg viewBox="0 0 200 172"><ellipse cx="100" cy="160" rx="80" ry="10" fill="#1b2140" opacity=".25" /><path d="M36 82h128v30H36z" fill="#2a1a16" {...K} /></svg>
  {full && <span class="inside"><span><Critter kind="hedgehog" bare size="100%" mood="think" /></span></span>}
  <svg viewBox="0 0 200 172"><path d="M32 98h136v52q0 8-8 8H40q-8 0-8-8z" fill="#a5693a" {...K} /><path d="M32 118h136M32 138h136" stroke="#7f4c26" stroke-width="3" /><path d="M46 98h14v60H46zM140 98h14v60h-14z" fill="#f0b23c" {...K} stroke-width="2.500" /><rect x="88" y="104" width="24" height="26" rx="6" fill="#f0b23c" {...K} /><circle cx="100" cy="114" r="3.500" fill="#22304a" /><path d="M100 115v8" {...K} /></svg>
  <svg class={`box-lid ${full ? 'ajar' : ''}`} viewBox="0 0 200 172"><path d="M30 98q0-36 34-36h72q34 0 34 36z" fill="#b97a45" {...K} /><path d="M46 98q0-32 14-35M154 98q0-32-14-35" stroke="#f0b23c" stroke-width="11" fill="none" /><path d="M66 74h60" stroke="#e0a56c" stroke-width="5" stroke-linecap="round" /><path d="M30 98q0-36 34-36h72q34 0 34 36z" fill="none" {...K} /></svg></>;
const peep = (e: HTMLElement, full: boolean) => {
  const lid = e.querySelector('.box-lid'), who = e.querySelector<HTMLElement>('.inside > span'); if (!full || !who) { pose(lid, [{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg)', offset: 0.3 }, { transform: 'rotate(2deg)', offset: 0.6 }, { transform: 'rotate(0)' }], 500); return 1; }
  const at = 'translateY(0) rotate(-7deg)', up = 'translateY(-15%) rotate(-15deg)'; pose(lid, [{ transform: at }, { transform: up, offset: 0.12 }, { transform: up, offset: 0.72 }, { transform: 'translateY(4%) rotate(0deg)', offset: 0.78 }, { transform: at }], 2600); pose(who, [{ transform: 'translateY(0)' }, { transform: 'translateY(-30%)', offset: 0.16 }, { transform: 'translateY(-27%)', offset: 0.66 }, { transform: 'translateY(26%)', offset: 0.75 }, { transform: 'translateY(0)' }], 2600);
  setTimeout(() => { const m = mid(e); if (!m) return; lookAt(who, { x: m.x - 200, y: m.y + 40 }, 600); setTimeout(() => lookAt(who, { x: m.x + 200, y: m.y + 40 }, 700), 700); }, 400); setTimeout(() => { if (e.isConnected) burst(mid(lid, 0.5, 0.56), { kind: 'dust', n: 5, speed: 90, fan: 200, dir: -90, size: 12 }); }, 2010); return 3;
};
/** A picture of one of the child's own games. */
const Easel = ({ set }: { set: string }) => <><svg viewBox="0 0 200 172"><ellipse cx="100" cy="162" rx="70" ry="9" fill="#1b2140" opacity=".22" /><path d="M66 62L44 164M134 62l22 102M100 40v118" {...K} stroke-width="9" /><path d="M66 62L44 164M134 62l22 102M100 40v118" stroke="#c98f58" stroke-width="4.500" stroke-linecap="round" /><path d="M42 12h116v112H42z" fill="#f0b23c" {...K} /><path d="M52 22h96v92H52z" fill="#fbe9c8" />{Array.from({ length: 16 }, (_, k) => ((k + Math.floor(k / 4)) % 2 ? <rect x={52 + (k % 4) * 24} y={22 + Math.floor(k / 4) * 23} width="24" height="23" fill="#86b0c9" /> : null))}</svg><span class="on-picture"><Piece p={5} set={set} /></span><span class="on-picture d-two"><Piece p={14} set={set} /></span><svg class="lens" viewBox="0 0 200 172"><path d="M150 104l20 26" {...K} stroke-width="12" /><path d="M152 107l16 21" stroke="#e5533f" stroke-width="6" stroke-linecap="round" /><circle cx="134" cy="84" r="25" fill="#cfeefa" fill-opacity=".45" {...K} stroke-width="5" /><path d="M120 76q6-10 16-9" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" /></svg></>;
const gleam = (e: HTMLElement) => { pose(e.querySelector('.lens'), [{ transform: 'translate(0,0)' }, { transform: 'translate(-24%,-14%)', offset: 0.3 }, { transform: 'translate(-26%,10%)', offset: 0.6 }, { transform: 'translate(0,0)' }], 2200); return 2.5; };

// ---- up in the riddle tree ----
/** Leaves all around, and the trunk with a bough on every side. It repeats down the page. */
const Inside = <svg class="grass" viewBox="0 0 1200 760"><path d="M0 0h1200v760H0z" fill="#1f5a49" />{Array.from({ length: 46 }, (_, k) => <circle cx={(k * 233 + 40) % 1200} cy={(k * 149 + 30) % 760} r={52 + (k % 4) * 14} fill={['#256653', '#1b5142', '#2b705a'][k % 3]} />)}<path d="M548 0q14 190 0 380t0 380h104q-14-190 0-380T652 0z" fill="#6b4630" /><path d="M548 0q14 190 0 380t0 380h26q-10-190 0-380T574 0z" fill="#553625" /><path d="M596 40q10 60 0 130M622 260q-10 70 2 150M590 470q10 60-2 120M620 640q-6 40 0 90" stroke="#4a2e1f" stroke-width="5" fill="none" stroke-linecap="round" />
  <g fill="none" stroke="#6b4630" stroke-linecap="round" stroke-width="22"><path d="M560 150Q430 170 300 110T40 130M640 340Q780 350 900 290T1170 310M560 560Q420 560 290 510T20 540M640 700Q760 690 880 660T1180 690" /></g>{Array.from({ length: 30 }, (_, k) => { const left = k % 2, x = left ? (k * 97) % 500 : 700 + ((k * 97) % 500), y = 40 + ((k * 173) % 690); return <g transform={`translate(${x} ${y}) rotate(${(k * 47) % 360})`}><path d="M0 0q14-16 30 0-16 16-30 0z" fill={['#3f9468', '#58ad77', '#2f7a58'][k % 3]} /></g>; })}</svg>;
export const TreeBack = () => <span class="glade-back tree-back" aria-hidden="true"><span class="d-lawn"><Still id="inside">{Inside}</Still><Still id="inside">{Inside}</Still><Still id="inside">{Inside}</Still><Still id="inside">{Inside}</Still></span></span>;
const Rim = <svg class="rim" viewBox="0 0 100 100">{[-1.5, -1.1, -0.72, -0.34, 0, 0.34, 0.72, 1.1, 1.5].map((a, j) => <circle cx={(50 + Math.sin(a) * 45).toFixed(1)} cy={(50 + Math.cos(a) * 45).toFixed(1)} r={j % 2 ? 13 : 10} fill={j % 2 ? '#3f9468' : '#58ad77'} />)}</svg>;
/** A hollow with leaves around it, and a friend who looks out and now and then ducks. */
export function Hollow({ id, sleepy }: { id: string; sleepy?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), body = useRef<Body | null>(null);
  useTurn(() => ref.current, () => { const e = ref.current!.querySelector<HTMLElement>('.peek > span')!; if (Math.random() < 0.4) { perform(e, sleepy ? 'yawn' : 'habit'); return 1.8; } const b = (body.current ??= new Body(e)), at = mid(ref.current!); b.to({ y: 70, s: -0.1 }); if (at) burst(at, { kind: 'leaf', n: 3, speed: 110, dir: -90, fan: 160, size: 12, colors: ['#63b87f', '#3f9468'] }); beats([[0.8, () => { b.to({ y: 0, s: 0 }); b.kick({ y: -200, s: 1.5 }); }], [1.1, () => perform(e, 'wave')]]); return 2.4; });
  return <span class="hollow" ref={ref} aria-hidden="true"><span class="peek"><span><Critter kind={botById(id).animal} bare size="100%" mood={sleepy ? 'think' : 'happy'} /></span></span>{Rim}</span>;
}

// ---- where tricks are shown ----
const Stage = <svg class="grass" viewBox="0 0 1200 760"><path d="M0 0h1200v760H0z" fill="#3a2568" />{Array.from({ length: 13 }, (_, k) => <path d={`M${k * 100 - 50} 0q26 380 0 760h50q-22-380 0-760z`} fill="#46307c" />)}{Array.from({ length: 36 }, (_, k) => { const x = (k * 197 + 30) % 1200, y = (k * 131 + 40) % 740, r = 4 + (k % 3) * 3; return <path d={`M${x} ${y - r * 2}q${r * 0.4} ${r * 1.6} ${r * 2} ${r * 2}-${r * 1.6} ${r * 0.4}-${r * 2} ${r * 2}-${r * 0.4}-${r * 1.6}-${r * 2}-${r * 2} ${r * 1.6}-${r * 0.4} ${r * 2}-${r * 2}z`} fill="#ffe27a" opacity={0.16 + (k % 3) * 0.1} />; })}</svg>;
export const StageBack = () => <span class="glade-back stage-back" aria-hidden="true"><span class="d-lawn">{[0, 1, 2, 3, 4].map((k) => <Still id="stage" key={k}>{Stage}</Still>)}</span></span>;
/** Two who sit on the branch and wait for somebody to shake it. */
export function Sitters() {
  const ref = useRef<HTMLSpanElement>(null); useTurn(() => ref.current, () => { const [q, d] = all(ref.current, 'span'); lookAt(q, mid(d), 1500); lookAt(d, mid(q), 1500); perform(d, 'hop'); setTimeout(() => perform(q, 'nod'), 500); return 2; });
  return <span class="on-branch" ref={ref} aria-hidden="true"><span class="sit-q"><Critter kind="owl" whole size="100%" /></span><span class="sit-d"><Critter kind="ladybird" whole size="100%" /></span></span>;
}
export function Conjurer() { const p = me(), ref = useRef<HTMLSpanElement>(null); useTurn(() => ref.current, () => conjure(ref.current!)); return <span class="d-trick hat-show" ref={ref} aria-hidden="true"><span class="art"><Hat set={p.pieces} /></span></span>; }

// ---- one thing of the clearing, big, on a page of its own ----
export const DayBack = () => <span class="day-back" aria-hidden="true"><Still id="twinkles">{Twinkles}</Still><Still id="far">{Far}</Still><span class="d-lawn"><Still id="grass">{Grass}</Still><Still id="grass">{Grass}</Still></span></span>;
/** Where something begins: the thing itself stands in the grass, and under it Pip says what to do. */
function Beside({ title, onBack, c, text, art, act, deps = [], children }: { title: string; onBack?: () => void; c: string; text: string; art: C; act: (el: HTMLElement) => number; deps?: unknown[]; children: C }) {
  const ref = useRef<HTMLSpanElement>(null); useTurn(() => ref.current, () => act(ref.current!), 1, deps);
  return <main class={`page beside ${c}`}><DayBack /><Top title={title} back="#/puzzles" onBack={onBack} /><div class="stand b-art"><span class="art" ref={ref} aria-hidden="true">{art}</span></div><div class="b-say"><Pip text={text} />{children}</div></main>;
}
const still = () => 1;
export const RaceStart = ({ rival, cd, stop, children }: { rival: number; cd: number; stop?: () => void; children: C }) => <Beside c={`b-race ${cd ? 'counting' : ''}`} title="Puzzle race" onBack={stop} text="Solve more puzzles than your rival in two minutes! Wrong moves cost you time, so look carefully." art={<Start p={me()} rival={BOTS[rival - 1].animal} cd={cd} />} act={cd ? still : ready} deps={[cd > 0, rival]}>{children}</Beside>;
export const HeartsStart = ({ text, children }: { text: string; children: C }) => <Beside c="b-hearts" title="Three hearts" text={text} art={<Balloons />} act={beat}>{children}</Beside>;
export const BoxStart = ({ text, children }: { text: string; children: C }) => <Beside c="b-box" title="Try again box" text={text} art={<Chest full />} act={(e) => peep(e, true)}>{children}</Beside>;
