// The room of the bird: a hollow in the tree with its nest in it. Everything the child has collected hangs or stands here and can be touched.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Alone } from './alone';
import { Bird, HATS } from './critters';
import { NestBird, useNest } from './nestbird';
import { Twigs } from './nest';
import { NestTop } from './hometree';
import { Medal } from './notes';
import { Token } from './tokens';
import { Bar } from './common';
import { Bush, useBreeze } from './roosts';
import { calm } from '../anim/loop';
import { burst, mid } from '../anim/particles';
import { nudge, rustle } from '../anim/ambience';
import { beats, hush } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { pose } from '../anim/keys';
import { feel, jump } from '../anim/joy';
import { BADGES } from '../content/badges';
import { DARES } from '../content/dares';
import { botById } from '../content/bots';
import { level, update, type Profile } from '../state/store';
import { sfx } from '../core/sound';
import '../styles/room.css';

const INK = '#22304a';
export type Hour = 'dawn' | 'day' | 'dusk' | 'night';
export const hourOf = (h = new Date().getHours()): Hour => (h < 5 || h >= 21 ? 'night' : h < 8 ? 'dawn' : h < 18 ? 'day' : 'dusk');
const VIEW: Record<Hour, string[]> = { dawn: ['#9cc9ea', '#ffe3c4', '#c9cfb0', '#9cbf8a', '#ffb65c'], day: ['#8fd0ee', '#d9f1f2', '#a5d4b4', '#84c18c', '#ffd54a'], dusk: ['#51508f', '#f7b184', '#a27e93', '#6f7a72', '#ffcf6e'], night: ['#18244f', '#3a5a8c', '#2f4f78', '#284a62', '#fbefc0'] };

/** The walls: old wood with rings, and boards on the floor. */
const Walls = () => <svg class="walls" viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-400-100h1200v800H-400z" fill="#b9824e" /><g fill="none" stroke="#a97242" stroke-width="7" stroke-linecap="round">{[[330, 300], [262, 236], [402, 372], [478, 446], [560, 520]].map(([a, b], i) => <ellipse cx={200 + (i % 2 ? 6 : -4)} cy={250 + i * 3} rx={a} ry={b} stroke-dasharray={`${a * 1.300} ${20 + i * 9} ${a * 0.700} 34`} transform={`rotate(${i * 7 - 8} 200 250)`} />)}</g></svg>;
/** The round window. The sky in it is the sky outside. */
function Pane({ t }: { t: Hour }) {
  const [a, b, c, d, s] = VIEW[t], night = t === 'night';
  return <svg class="pane" viewBox="0 0 160 160" aria-hidden="true"><defs><clipPath id="pane"><circle cx="80" cy="80" r="64" /></clipPath><linearGradient id="pane-sky" x2="0" y2="1"><stop stop-color={a} /><stop offset="1" stop-color={b} /></linearGradient></defs><g clip-path="url(#pane)"><path d="M0 0h160v160H0z" fill="url(#pane-sky)" />{(night || t === 'dusk') && [[34, 40], [58, 30], [96, 44], [122, 62], [70, 58], [44, 70]].map(([x, y], i) => <circle cx={x} cy={y} r={i % 2 ? 1.300 : 1.900} fill="#fff" opacity=".85" />)}<circle cx={night ? 108 : 104} cy={t === 'day' ? 48 : 66} r="14" fill={s} />{night && <circle cx="114" cy="62" r="12" fill={a} />}<g class="pane-cloud" fill="#fff" opacity={night ? 0.2 : 0.85}><path d="M22 66q2-11 13-9 7-10 18-2 11 0 9 11z" /></g><path d="M0 108Q40 80 82 102T160 92v70H0z" fill={c} /><path d="M0 126q50-22 90-6t70-8v50H0z" fill={d} /></g><g fill="none" stroke-linecap="round"><path d="M80 16v128M16 80h128" stroke="#7a4f2a" stroke-width="7" /><path d="M78 18v124M18 78h124" stroke="#a9743f" stroke-width="2.500" /><circle cx="80" cy="80" r="67" stroke={INK} stroke-width="17" /><circle cx="80" cy="80" r="67" stroke="#8d5c31" stroke-width="12" /><path d="M31 34a67 67 0 0 1 98 0" stroke="#c08c52" stroke-width="4" /></g></svg>;
}
/** A flower on the window sill. It is watered by nobody and does very well. */
const Pot = () => <svg class="pot" viewBox="0 0 170 60" aria-hidden="true"><path d="M8 48h154v8H8z" fill="#9a6838" stroke={INK} stroke-width="2.500" stroke-linejoin="round" /><g stroke={INK} stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"><g class="hangs bloom"><path d="M36 30V14" stroke="#3f7f33" stroke-width="4" /><path d="M36 26q-12 0-13-9 11 0 13 9zM36 24q11-1 12-9-10 1-12 9z" fill="#74bf55" stroke-width="1.600" />{[0, 72, 144, 216, 288].map((r) => <ellipse cx="36" cy="3" rx="4.500" ry="6" fill="#ff9fb5" stroke-width="1.600" transform={`rotate(${r} 36 9)`} />)}<circle cx="36" cy="9" r="3.800" fill="#ffd166" stroke-width="1.600" /></g><path d="M23 28h26l-4 20H27z" fill="#d9713f" /><path d="M21 26h30v7H21z" fill="#ee8d58" /></g></svg>;
/** A book with the games that were played, and a pawn on it. */
const Book = () => <svg viewBox="0 0 110 100" aria-hidden="true"><g stroke={INK} stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"><path d="M10 66q0-9 9-9h78v31H19q-9 0-9-9z" fill="#3a86c8" /><path d="M19 62h76v20H19q-6 0-6-10t6-10z" fill="#fff8e8" /><path d="M24 68h66M24 74h66" stroke="#d9c7a0" stroke-width="2" /><path d="M10 72q0-15 9-15h78v5H20q-5 1-5 10t5 11h77v5H19q-9 0-9-16z" fill="#4f9fe0" /><path d="M16 45q0-7 7-7h69v19H23q-7 0-7-7z" fill="#ef6351" /><path d="M23 42h67v11H23q-4 0-4-5.500T23 42z" fill="#fff8e8" stroke-width="2" /><g class="on-book"><path d="M44 38q0-5 6-7 3-6 3-10h-6q0-4 5-5a10 10 0 1 1 12 0q5 1 5 5h-6q0 4 3 10 6 2 6 7z" fill="#fff" /><path d="M58 4a9 9 0 0 1 6 8" stroke="#cfd8e2" stroke-width="3" fill="none" /></g></g></svg>;
/** The last medals on blue velvet. */
function Pins({ p }: { p: Profile }) {
  const got = BADGES.filter((b) => p.badges[b.id]).sort((a, b) => p.badges[b.id] - p.badges[a.id]).slice(0, 3);
  return <span class="pins"><svg viewBox="0 0 110 92" aria-hidden="true"><path d="M5 5h100v82H5z" fill="#c08c52" stroke={INK} stroke-width="2.800" stroke-linejoin="round" /><path d="M13 13h84v66H13z" fill="#34446f" stroke={INK} stroke-width="2" stroke-linejoin="round" /></svg><i>{got.length ? got.map((b) => <Medal key={b.id} icon={b.icon} color={b.color} size={36} />) : [0, 1].map((i) => <em key={i} />)}</i></span>;
}

const HEY = ['This is my home!', 'What shall we wear?', 'I like it here.', 'Look what we found!'];
export function Room({ p, chip }: { p: Profile; chip: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null), rocker = useRef<HTMLDivElement>(null), lv = level(p.stars), t = hourOf(), [says, setSays] = useState(''), off = useRef(0), said = useRef(0); useNest(rocker); useBreeze(ref); useEffect(() => () => clearTimeout(off.current), []);
  const bird = () => ref.current?.querySelector('.nb') ?? null, say = (x: string, ms = 2400) => { setSays(x); clearTimeout(off.current); off.current = window.setTimeout(() => setSays(''), ms); };
  // The hats: the ones that came last, and always the one on its head.
  const mine = HATS.filter((h) => h.id !== 'none' && p.owned.includes('hat:' + h.id)).sort((a, b) => p.owned.indexOf('hat:' + b.id) - p.owned.indexOf('hat:' + a.id)), hats = mine.slice(0, 4); const on = mine.find((h) => h.id === p.outfit.hat); if (on && !hats.includes(on)) hats[hats.length - 1] = on;
  const things = DARES.filter((d) => p.tokens[d.id]).sort((a, b) => p.tokens[b.id] - p.tokens[a.id]).slice(0, 8);
  /** From the hook onto the head, or from the head back to its hook. */
  const hat = (id: string, hook: Element) => {
    const worn = p.outfit.hat === id, put = () => update((q) => { q.outfit = { ...q.outfit, hat: worn ? 'none' : id }; }), b = bird(), a = mid(hook.querySelector('.alone') ?? hook), h = mid(b, 0.5, 0.12); hush(3); sfx('lift'); feel('take'); if (calm() || !a || !h) { put(); return; }
    if (worn) { put(); lookAt(b, a, 1200); void perform(b, 'nod'); burst(h, { n: 5, speed: 170 }); return; }
    const own = hook.querySelector<SVGElement>('.alone')!, was = ref.current?.querySelector('.hook.worn .hangs'), g = own.cloneNode(true) as SVGElement, s = 74; own.style.visibility = 'hidden'; Object.assign(g.style, { position: 'fixed', left: `${a.x - s / 2}px`, top: `${a.y - s / 2}px`, width: `${s}px`, height: `${s}px`, zIndex: '40', pointerEvents: 'none' }); document.body.append(g); lookAt(b, a, 420);
    const dx = h.x - a.x, dy = h.y - a.y; pose(g, [{ transform: 'scale(.8)', easing: 'cubic-bezier(.3, 0, .6, 1)' }, { transform: `translate(${dx * 0.45}px, ${Math.min(0, dy) - 60}px) rotate(${dx < 0 ? -200 : 200}deg) scale(1.15)`, offset: 0.55, easing: 'cubic-bezier(.5, 0, .9, .6)' }, { transform: `translate(${dx}px, ${dy}px) rotate(${dx < 0 ? -360 : 360}deg)` }], 520, { fill: 'forwards' });
    beats([[0.5, () => { g.remove(); own.style.visibility = ''; put(); nudge(was, 20); sfx('put'); feel('drop'); burst(mid(b, 0.5, 0.2), { kind: ['spark', 'feather'], n: 9, speed: 260, dir: -90, fan: 200, size: 15 }); jump(b?.querySelector('.rig'), 14); nudge(rocker.current, 3); }], [0.72, () => { lookAt(b, null); void perform(b, 'proud'); }]]);
  };
  const touch = (e: Element, words: string, clip: 'giggle' | 'clap' | 'point' = 'clap') => { hush(3); sfx('put'); feel('pick'); say(words); jump(e.querySelector('svg'), 16, 0, 2, 460); burst(mid(e, 0.5, 0.3), { n: 5, speed: 190 }); lookAt(bird(), e, 1700); void perform(bird(), clip, clip === 'point' ? { at: e } : undefined); };
  /** A gust comes in and brings a few leaves along. */
  const blowIn = (e: Element) => { hush(3); const m = mid(e)!; sfx('lift'); feel('slide'); rustle(m, 13, 700); burst(m, { kind: t === 'night' ? 'spark' : ['leaf', 'petal'], n: 9, speed: 330, dir: 25, fan: 70, w: 60, size: 14, life: 1.5 }); lookAt(bird(), m, 1600); nudge(rocker.current, 5); };
  const go = (c: string, to: string, art: ComponentChildren, name: string, small: string) => <a class={`stand ${c}`} href={to} onPointerDown={(e) => { jump((e.currentTarget as Element).querySelector('.stand-art'), 9, 0, 1, 380); }} onClick={() => sfx('tap')}><span class="stand-art">{art}</span><span class="tab"><b>{name}</b><small>{small}</small></span></a>;
  return <section class={`room ${t}`} ref={ref} aria-label="My nest"><Walls /><Bush c="l" /><Bush c="r" flip /><i class="lamp-glow" />
    <button type="button" class="window" tabIndex={-1} aria-hidden="true" onClick={(e) => blowIn(e.currentTarget)}><Pane t={t} /><Pot /></button>
    <div class="hooks"><i class="rail" />{hats.map((h) => <button type="button" key={h.id} class={`hook ${p.outfit.hat === h.id ? 'worn' : ''}`} aria-pressed={p.outfit.hat === h.id} aria-label={p.outfit.hat === h.id ? `Take off: ${h.name}` : `Put on: ${h.name}`} onClick={(e) => hat(h.id, e.currentTarget)}><i class="peg" /><span class="hangs"><Alone slot="hat" id={h.id} /></span></button>)}{Array.from({ length: Math.max(0, 3 - hats.length) }, (_, i) => <span key={i} class="hook free"><i class="peg" /></span>)}{!hats.length && <small>Your hats will hang here</small>}</div>
    <div class={`board-of ${things.length > 4 ? 'two' : ''}`}><div>{things.map((d) => <button type="button" key={d.id} aria-label={`${d.token} from ${botById(d.bot).name}`} onClick={(e) => touch(e.currentTarget, `${d.token[0].toUpperCase()}${d.token.slice(1)} from ${botById(d.bot).name}!`)}><Token id={d.id} size="100%" /></button>)}{!things.length && <small>Presents from your friends will stand here</small>}</div></div>
    <div class={`nest-spot in-room ${lv.level > 15 ? 'starry' : ''}`}><i class="stump" /><div class="rocker" ref={rocker}><Twigs lining={p.outfit.nest} /><NestBird outfit={p.outfit} lands={false} talk={!!says} night={t === 'night'} egg={false} onTap={() => say(HEY[said.current++ % HEY.length])} /><Twigs front level={lv.level} lining={p.outfit.nest} /><NestTop level={lv.level} /></div>{says && <span class="chirp" role="status">{says}</span>}</div>
    <div class="nameboard"><span><h2>{p.name}</h2><b>Nest level {lv.level}</b><Bar v={lv.have} max={lv.need} color="var(--gold)" label="Nest level progress" /><small>{lv.need - lv.have} stars to level {lv.level + 1}</small></span>{chip}</div>
    <nav class="stands" aria-label="In my nest">{go('to-shop', '#/shop', <span class="looking"><Bird outfit={p.outfit} size="100%" /></span>, 'Dress up and shop', 'Hats, nests and more')}{go('to-badges', '#/badges', <Pins p={p} />, 'Badges', `${Object.keys(p.badges).length} of ${BADGES.length}`)}{go('to-games', '#/games', <Book />, 'My games', `${p.games.length} saved`)}</nav></section>;
}
