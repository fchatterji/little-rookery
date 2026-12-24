import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Btn, Bar, Sheet, Confetti, Pip, Say, ReadPage } from '../ui/common';
import { Icon } from '../ui/icons';
import { Piece } from '../ui/pieces';
import { act, useCount, useScript, useSeen, burst, fly, middle, calm } from '../ui/motion';
import { Bird, Critter, BODIES } from '../ui/critters';
import { WORLDS, Backdrop, Spot } from '../content/worlds';
import { RANKS } from '../content/lessons';
import { NestEgg } from '../ui/small';
import { nextLesson, nextTest, currentWorld, suggested, pawnsFirst, playLink, eggReady, nextUp, piecesKnown } from '../core/pace';
import { useMe, useStore, update, updateSave, getSave, newProfile, keepStorage, streak, level, GOALS, goalCount, goalsDone, today, type Profile } from '../state/store';
import { botById as BOT } from '../content/bots';
import { sfx, canSpeak, say, sayList } from '../core/sound';
import { canInstall, install, useInstall, isIos, standalone, saveBackup } from '../pwa';

/** Stars and gems. The numbers count up from where the child last saw them. */
const shownAt: Record<string, [number, number]> = {};
export function Purse({ p, nav }: { p: Profile; /** The one in the menu, which is always there. */ nav?: boolean }) {
  const [a] = useState(() => (nav ? null : shownAt[p.id]) ?? [p.stars, p.gems]), s = useCount(p.stars, a[0], 800, nav ? 700 : 500), g = useCount(p.gems, a[1], 800, nav ? 700 : 500);
  useEffect(() => { if (!nav) shownAt[p.id] = [p.stars, p.gems]; }, [p.stars, p.gems]);
  return <span class="purse"><span title="Stars" aria-label={`${p.stars} stars`} class={s < p.stars ? 'up' : ''}><Icon n="star" size={20} class="gold" />{s}</span><a href="#/shop" aria-label={`${p.gems} gems. Open the shop`} class={g < p.gems ? 'up' : ''}><Icon n="gem" size={20} class="blue" />{g}</a></span>;
}

// ---- the rook tree ----
type Dots = [number, number, number][];
const Leaves = ({ d, f, o }: { d: Dots; f: string; o?: number }) => <g fill={f} opacity={o}>{d.map(([x, y, r]) => <circle cx={x} cy={y} r={r} />)}</g>;
const BACK: Dots = [[600, 112, 92], [505, 124, 84], [698, 122, 86], [415, 158, 78], [788, 156, 80], [322, 186, 70], [880, 184, 74], [228, 202, 64], [974, 200, 66], [132, 212, 58], [1070, 210, 60], [44, 224, 50], [1158, 220, 54], [560, 205, 88], [648, 204, 88], [455, 226, 58], [752, 224, 58]];
const MID: Dots = [[588, 104, 66], [492, 112, 58], [686, 112, 60], [402, 146, 54], [778, 144, 56], [308, 174, 48], [868, 172, 50], [214, 190, 44], [962, 188, 46], [118, 202, 38], [1058, 200, 40], [600, 176, 70]];
const LIGHT: Dots = [[566, 82, 24], [474, 92, 20], [668, 90, 22], [386, 128, 18], [762, 124, 20], [292, 158, 16], [852, 156, 17], [200, 176, 14], [946, 174, 15], [640, 66, 12], [520, 74, 10]];
/** The top of the tree: a fork with branches to both sides, and leaves. */
const CROWN = <svg class="crown" viewBox="0 0 1200 460" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><Leaves d={BACK} f="var(--leaf-d)" />
  <path d="M524 462C531 404 512 348 412 308 300 264 150 264-20 244V222C150 236 320 230 432 268 502 292 540 300 566 288 560 252 520 212 468 170L482 158C542 196 590 236 600 286 612 236 660 196 718 158L732 170C680 212 640 252 634 288 660 300 698 292 768 268 880 230 1050 236 1220 222V244C1050 264 900 264 788 308 688 348 669 404 676 462Z" fill="var(--bark)" /><path d="M556 462q8-90-24-120M620 462q-6-80 26-124M588 462q2-60-4-110M300 254q60 6 110 30M900 254q-60 6-110 30" fill="none" stroke="var(--bark-d)" stroke-width="5" stroke-linecap="round" />
  <Leaves d={MID} f="var(--leaf)" /><Leaves d={LIGHT} f="var(--leaf-l)" o={0.75} />
  <g fill="var(--apple)">{[[440, 176], [742, 176], [350, 206], [840, 210], [250, 226], [1000, 220], [532, 60], [716, 74]].map(([x, y]) => <g><circle cx={x} cy={y} r="9" /><circle cx={x - 3} cy={y - 3} r="2.500" fill="#fff" opacity=".6" /></g>)}</g></svg>;
const Tuft = ({ c }: { c: string }) => <svg class={`tuft ${c}`} viewBox="0 0 160 130" aria-hidden="true"><Leaves d={[[50, 60, 44], [98, 52, 48], [70, 88, 36], [120, 84, 32]]} f="var(--leaf)" /><Leaves d={[[42, 46, 16], [92, 34, 20]]} f="var(--leaf-l)" o={0.75} /></svg>;
const Cloud = ({ c }: { c: string }) => <svg class={`cloud ${c}`} viewBox="0 0 160 60" aria-hidden="true"><path d="M22 54Q2 54 4 40q2-12 18-11Q28 6 52 10q12-14 32-6 14 6 16 18 14-8 26 2 8 8 6 14 20-2 20 10 0 8-12 8z" fill="#fff" /></svg>;
const Sky = ({ time }: { time: string }) => <div class="heaven" aria-hidden="true"><i class="sun" />{(time === 'night' || time === 'dusk') && <svg class="stars-bg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice">{Array.from({ length: 34 }, (_, i) => <circle cx={(i * 137.5) % 400} cy={(i * 61.7) % 290} r={0.8 + (i % 3) * 0.5} fill="#fff" opacity={0.4 + (i % 3) * 0.25} />)}</svg>}<Cloud c="a" /><Cloud c="b" /><Cloud c="d" /><svg class="far" viewBox="0 0 1200 300" preserveAspectRatio="none"><path d="M0 120Q150 20 330 90T680 70 980 60 1200 110V300H0z" fill="var(--far)" /><path d="M0 190Q220 90 460 160T860 130 1200 180V300H0z" fill="var(--mid)" /></svg></div>;

const O = { stroke: '#22304a', 'stroke-width': 2.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
/** The school in the tree. The board shows what the next lesson is about. */
function School({ rank, icon }: { rank: number; icon: string }) {
  return <svg viewBox="0 0 200 172" class="art school" aria-hidden="true"><g {...O}>
    <path d="M22 158l22 14M178 158l-22 14" stroke-width="6" stroke="#7a5238" />
    <path d="M36 152V86h100v66z" fill="#f7e3c2" /><path d="M36 102h100M36 120h100M36 136h100" stroke="#e0c396" stroke-width="2" /><path d="M66 52V26h34v26z" fill="#f2d6a8" /><g class="bell" style={{ transformOrigin: '83px 30px' }}><path d="M75 47q2-4 2-9 0-7 6-7t6 7q0 5 2 9z" fill="#f5b52e" /><circle cx="83" cy="49" r="2.500" fill="#c98612" /></g><path d="M58 28L83 6l25 22z" fill="#c5432f" /><path d="M83 6V-4" /><path class="flag" style={{ transformOrigin: '83px 0px' }} d="M83-5q8-4 14 0t10-1v9q-6 3-11 0t-13 1z" fill="#ffc93c" />
    <path d="M22 90L86 42l64 48z" fill="#d9482f" /><path d="M52 90q8 8 16 0 8 8 16 0 8 8 16 0 8 8 16 0" fill="none" stroke="#a83423" /><path d="M22 90h128" />
    <path class="pane" d="M100 152v-28a11 11 0 0 1 22 0v28z" fill="#7a4a2a" /><circle cx="117" cy="138" r="1.800" fill="#ffc93c" /><circle cx="68" cy="118" r="21" fill="var(--lamp)" /></g><g class="peek" transform="translate(50 100)"><NestEgg i={rank} size={36} /></g><circle cx="68" cy="118" r="21" fill="none" {...O} />
    <g {...O}><path d="M150 152l8-52M192 152l-8-52" stroke="#9a6331" stroke-width="5" /><path d="M148 98h46v34h-46z" fill="#2f5d55" /><path d="M148 98h46v34h-46z" fill="none" stroke="#c98a45" stroke-width="3.500" /></g><g class="chalk" style={{ color: '#fff' }}><svg x="157" y="101" width="28" height="28" viewBox="0 0 24 24">{/^p[1-6]$/.test(icon) ? <Piece p={+icon[1]} set="storybook" /> : <Icon n={icon} size={24} />}</svg></g>
    <g {...O}><path d="M4 152h192v10H4z" fill="#b98049" /><path d="M40 152v10M84 152v10M128 152v10M166 152v10" stroke-width="2" /></g></svg>;
}
/** A round gate. Through it you see the world where the journey goes on. */
const Gate = ({ w, i, lit, done = false }: { w: number; i: number; lit: number; done?: boolean }) => <div class="art port" aria-hidden="true"><div class="hole"><Backdrop w={w} lit={lit} class="view" /><Spot w={w} i={i} lit={done} size="100%" /></div><svg viewBox="0 0 200 172"><g {...O}>
  <path d="M4 152h192v10H4zM22 162l22 10M178 162l-22 10" fill="#b98049" /><circle cx="100" cy="84" r="73" fill="none" stroke-width="16" /><circle cx="100" cy="84" r="73" fill="none" stroke="#a9795a" stroke-width="10.500" />{Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return <path d={`M${100 + c * 68} ${84 + s * 68}L${100 + c * 78} ${84 + s * 78}`} stroke="#6f4a2e" stroke-width="2.200" />; })}
  {[[24, 34], [176, 34]].map(([x, y], k) => <g class="swing" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${-k * 1.3}s` }}><path d={`M${x} ${y}v12`} /><path d={`M${x - 9} ${y + 14}h18l3 6-3 18h-18l-3-18z`} fill="var(--lamp)" class="lamp" /><path d={`M${x - 9} ${y + 14}h18l-5-6h-8zM${x - 9} ${y + 38}h18`} fill="#39435f" /></g>)}</g>
  <g fill="#6fb05a"><path d="M34 120q-14 4-16 16 14 0 16-16zM40 132q-6 12 2 20 10-10-2-20zM166 120q14 4 16 16-14 0-16-16zM160 132q6 12-2 20-10-10 2-20zM62 22q-14-6-20 4 12 8 20-4z" /></g></svg></div>;
/** A stump with a board, and a friend who is waiting behind it. */
const Table = ({ kind, mood }: { kind: string; mood?: 'think' }) => <div class="art table-art" aria-hidden="true"><Critter kind={kind} bare size="68%" mood={mood} /><svg viewBox="0 0 200 172"><g {...O}><path d="M58 138h84l10 34H48z" fill="#94653f" /><path d="M76 142l-4 28M100 142v28M124 142l4 28" stroke="#6f4a2e" stroke-width="2.400" /><path d="M38 112h124l24 28H14z" fill="#fdf3d3" /></g>
  <g fill="#6d9a57">{[0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3, 4, 5].filter((c) => (r + c) % 2).map((c) => { const y0 = 112 + r * 7, x = (cc: number, rr: number) => 38 - rr * 6 + (cc * (124 + rr * 12)) / 6; return <path d={`M${x(c, r)} ${y0}L${x(c + 1, r)} ${y0}L${x(c + 1, r + 1)} ${y0 + 7}L${x(c, r + 1)} ${y0 + 7}z`} />; }))}</g><path d="M38 112h124l24 28H14zM14 140v5h172v-5" fill="none" {...O} />
  <svg x="26" y="86" width="42" height="42"><Piece p={4} set="storybook" /></svg><svg x="66" y="98" width="38" height="38"><Piece p={1} set="storybook" /></svg><svg x="112" y="94" width="38" height="38"><Piece p={9} set="storybook" /></svg><svg x="140" y="84" width="42" height="42"><Piece p={14} set="storybook" /></svg></svg></div>;

/** The nest gets something new now and then, as the level goes up. */
const EXTRAS: [number, ComponentChildren][] = [
  [2, <g fill="#6fb05a"><path d="M28 44q-16-10-26 0 12 14 26 0zM232 44q16-10 26 0-12 14-26 0z" /></g>], [3, <g><circle cx="52" cy="58" r="8" fill="#f48fb1" /><circle cx="52" cy="58" r="3" fill="#ffd166" /></g>], [4, <g><circle cx="206" cy="60" r="8" fill="#fff" /><circle cx="206" cy="60" r="3" fill="#f5b52e" /></g>],
  [5, <g fill="none" stroke="#8a5f2c" stroke-width="3"><path d="M24 34Q130 74 236 34" /><g stroke="none">{[[58, 45, '#ef6351'], [94, 53, '#ffc93c'], [130, 55, '#3aa17e'], [166, 53, '#3a86c8'], [202, 45, '#9a62c7']].map(([x, y, c]) => <path d={`M${+x - 9} ${y}h18l-9 15z`} fill={c as string} />)}</g></g>],
  [6, <g><g fill="#d9434a"><circle cx="84" cy="80" r="5.500" /><circle cx="94" cy="84" r="5.500" /><circle cx="87" cy="90" r="5.500" /></g><path d="M90 78q2-10 12-9-2 9-12 9z" fill="#6fb05a" /></g>],
  [7, <g><path d="M22 40V-34" stroke="#7a5238" stroke-width="5" stroke-linecap="round" /><path class="flag" style={{ transformOrigin: '24px -20px' }} d="M24-34h38l-9 12 9 12H24z" fill="#1f7a70" /><path d="M32-28h3v3h3v-3h4v3h3v-3h3v6q-8 3-16 0zM35-20h10l1 5H34z" fill="#ffc93c" /></g>],
  [9, <g class="fairy">{[[40, 70], [72, 80], [104, 85], [136, 86], [168, 82], [200, 74], [224, 62]].map(([x, y], i) => <circle cx={x} cy={y} r="5" fill={['#ffe27a', '#ff9f80', '#8fe0c4'][i % 3]} />)}</g>], 
  [8, <g><path d="M250 44V6" stroke="#7a5238" stroke-width="4" stroke-linecap="round" /><g class="pinwheel" style={{ transformOrigin: '250px 4px' }}>{['#ef6351', '#ffc93c', '#3aa17e', '#3a86c8'].map((c, i) => <path d="M250 4q-4-17 12-17-1 11-12 17z" fill={c} stroke="#22304a" stroke-width="1.800" stroke-linejoin="round" transform={`rotate(${i * 90} 250 4)`} />)}</g><circle cx="250" cy="4" r="3" fill="#22304a" /></g>],
  [10, <g fill="#58a04c">{[[36, 52], [62, 60], [112, 68], [148, 68], [186, 62], [218, 54]].map(([x, y]) => <path d={`M${x} ${y}q-10-2-10-11 10 0 10 11zM${x} ${y}q10-2 10-11-10 0-10 11z`} />)}</g>], [11, <g stroke="#5e3d1e" stroke-width="1.800">{[[166, 94], [180, 90]].map(([x, y]) => <g><path d={`M${x - 6} ${y}q0 11 6 13 6-2 6-13z`} fill="#d9963f" /><path d={`M${x - 8} ${y}q8-9 16 0z`} fill="#7a5238" /></g>)}</g>],
  [12, <g><path d="M22-6H7V2" fill="none" stroke="#7a5238" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" /><g transform="translate(4 14) scale(.8)"><path d="M-8-14h24l3 7-3 20H-8l-3-20z" class="lamp" fill="var(--lamp, #ffe9a8)" stroke="#22304a" stroke-width="2.600" /><path d="M-8-14h24l-6-8H-2z" fill="#39435f" stroke="#22304a" stroke-width="2" /></g></g>], [13, <path d="M60 86c-9-6-12-10-12-14a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 4-3 8-12 14z" fill="#ff7d8c" stroke="#a83a4a" stroke-width="2" />], [14, <g class="fairy"><path d="M206 96a11 11 0 1 1 5-19 9 9 0 0 0-5 19z" fill="#ffe27a" stroke="#a86b08" stroke-width="1.800" /></g>],
  [15, <g><path d="M130 92l5 10 11 1.500-8 7.500 2 11-10-5-10 5 2-11-8-7.500 11-1.500z" transform="translate(0 -22)" fill="#ffc93c" stroke="#a86b08" stroke-width="2.500" stroke-linejoin="round" /></g>],
];
export const Twigs = ({ front, level = 1, was = 0 }: { front?: boolean; level?: number; was?: number }) => <svg class={front ? 'nest-front' : 'nest-back'} viewBox="0 0 260 110" aria-hidden="true">{front ? <><path d="M8 34q122 44 244 0-2 72-122 74T8 34z" fill="#b07a45" /><g fill="none" stroke-width="5" stroke-linecap="round"><path d="M16 46q100 44 226 0M30 70q90 34 200-2M54 90q80 20 150-4" stroke="#8a5a30" /><path d="M10 38l34 26M250 38l-34 28M92 58l40 34M178 54l-38 38M66 54l-22 30M210 60l12 20" stroke="#cf9a5c" /><path d="M4 30l22 14M256 28l-20 16M120 62l-30 38M150 60l34 34" stroke="#e0b77c" stroke-width="4" /></g>{EXTRAS.filter(([n]) => n <= level).map(([n, x]) => <g key={n} class={was && n > was ? 'grown' : ''}>{x}</g>)}{level > 15 && <path d="M34-50A112 112 0 0 1 220-50" fill="none" stroke="#ffd54a" stroke-width="1.500" opacity=".6" />}{Array.from({ length: Math.min(10, level - 15) }, (_, k) => { const a = ((90 + [-6, 6, -18, 18, -30, 30, -42, 42, -54, 54][k]) * Math.PI) / 180, x = 127 + 110 * Math.cos(a), y = 10 - 110 * Math.sin(a); return <path key={'s' + k} class={was && k + 15 >= was ? 'grown' : ''} d={`M${x} ${y - 8}l2.400 5 5.600.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.600-.8z`} fill="#ffd54a" stroke="#a86b08" stroke-width="1.300" stroke-linejoin="round" />; })}</> : <><ellipse cx="130" cy="38" rx="122" ry="24" fill="#6f4a2e" /><ellipse cx="130" cy="42" rx="104" ry="17" fill="#4f3320" /></>}</svg>;
/** The egg of the day. Every goal that is done makes a crack. */
const EggPic = ({ n, class: cls }: { n: number; class?: string }) => <svg viewBox="0 0 100 112" class={`eggpic ${cls ?? ''}`} aria-hidden="true"><path d="M50 6c22 0 36 32 36 56a36 38 0 0 1-72 0C14 38 28 6 50 6z" fill="#fff3d9" stroke="#22304a" stroke-width="3" /><path d="M72 30q12 22 8 44-4 18-20 23 14-16 12-67z" fill="#efd9ae" /><g><circle cx="38" cy="44" r="7" fill="#ef6351" /><circle cx="64" cy="62" r="9" fill="#f5a524" /><circle cx="36" cy="74" r="8" fill="#3aa17e" /><circle cx="60" cy="28" r="5" fill="#3a86c8" /><circle cx="56" cy="88" r="4" fill="#9a62c7" /></g><path d="M32 26q6-12 14-13" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" /><g fill="none" stroke="#22304a" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round">{n > 0 && <path d="M84 50l-10 4 2 8-9 3" />}{n > 1 && <path d="M15 56l10 3-1 8 10 2 2 8" />}{n > 2 && <path d="M15 56l10 6 9-7 9 8 9-8 8 8 9-8 8 6 9-7" />}</g></svg>;

/** What the child saw on the last visit, to show what has grown since. Only for looks, so it is not part of the save. */
const SEEN = 'little-rookery-seen';
function grewSince(p: Profile, lv: number): number { try { const s = JSON.parse(localStorage.getItem(SEEN) || '{}'), was = s[p.id]; if (was !== lv) localStorage.setItem(SEEN, JSON.stringify({ ...s, [p.id]: lv })); return typeof was === 'number' && was < lv ? was : 0; } catch { return 0; } }
const HEY = ['That tickles!', 'Chirp!', 'Hello there!', 'Ready to fly?', 'Hee hee!'];
const timeOf = (h: number) => (h < 5 || h >= 21 ? 'night' : h < 8 ? 'dawn' : h < 18 ? 'day' : 'dusk');

const greeted = new Set<string>();
export function Home() {
  const p = useMe(), s = useStore(), l = nextLesson(p), t = nextTest(p), w = currentWorld(p), b = suggested(p), pawns = pawnsFirst(p), lv = level(p.stars), st = streak(p), dn = goalsDone(p), ready = eggReady(p), done = p.egg === today(); const [egg, setEgg] = useState(0), out = done && !egg; useInstall(); const [ios, setIos] = useState(false);
  const h = new Date().getHours(); const hello = h < 12 ? 'Good morning' : h < 18 ? 'Hello' : 'Good evening', time = timeOf(h);
  const hatch = () => { const g = 8 + Math.floor(Math.random() * 13); update((q) => { if (q.egg === today()) return; q.egg = today(); q.gems += g; }); setEgg(g); };
  const visit = Object.keys(p.lessons).length + p.solved + p.games.length, bot = p.current ? BOT(p.current.bot) : b, n = p.worlds[w], up = nextUp(p)?.to ?? '', known = piecesKnown(p), all = n >= 30, badges = Object.keys(p.badges).length;
  // A new child starts with lessons, so they stand first, and the signs come up when there is something behind them.
  const goals = known ? GOALS : [GOALS[1], GOALS[2], GOALS[0]];
  const [hi] = useState(() => { if (greeted.has(p.id)) return ''; greeted.add(p.id); return `${hello}, ${p.name}! ${ready ? 'Your egg is ready to hatch!' : done ? 'What shall we play?' : l ? (visit ? `Your next lesson is: ${l.name}. It is in the red school.` : 'Tap the red school to start your first lesson.') : t >= 0 ? `You are ready for the ${RANKS[t].name} test. It is in the red school.` : 'What shall we play today?'}`; });
  const [air, setAir] = useState(!!hi && !calm()); useEffect(() => { if (!air) return; const t = setTimeout(() => setAir(false), 860); return () => clearTimeout(t); }, []);
  const nest = useRef<HTMLDivElement>(null), [grew] = useState(() => grewSince(p, lv.level)), [bubble, setBubble] = useState(''), [doze, setDoze] = useState(false), off = useRef(0), nap = useRef(0);
  const note = (x: string, ms = 2000) => { setBubble(x); clearTimeout(off.current); off.current = window.setTimeout(() => setBubble(''), ms); };
  // The nest shows what is new, and a bird that nobody touches for a while falls asleep.
  useEffect(() => {
    const T = grew ? [setTimeout(() => { note(`Our nest grew! Level ${lv.level}`, 4200); sfx('lantern'); const m = middle(nest.current); burst(m, { n: 16, r: 120, size: 22 }); }, 900)] : [];
    const wake = () => { setDoze(false); clearTimeout(nap.current); nap.current = window.setTimeout(() => setDoze(true), 40000); }; wake(); document.addEventListener('pointerdown', wake, { passive: true });
    return () => { T.forEach(clearTimeout); clearTimeout(nap.current); clearTimeout(off.current); document.removeEventListener('pointerdown', wake); };
  }, []);
  const goalTo = (k: string, to: string) => (k === 'games' ? (p.current ? '#/game' : `#${playLink(p)}`) : to);
  return (
    <main class={`page home ${time}`}>{hi && <Say text={hi} />}
      <Sky time={time} /><div class="tree" aria-hidden="true"><i class="trunk" />{CROWN}<Tuft c="a" /><Tuft c="b" /></div><div class="meadow" aria-hidden="true">{MEADOW}</div>
      {(time === 'night' || time === 'dusk') && <div class="flies" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</div>}
      <div class="home-land">
        <header class="hello"><h1>{hello}, {p.name}!</h1><div class="lvl"><b>Nest level {lv.level}</b><Bar v={lv.have} max={lv.need} color="var(--gold)" label="Nest level progress" /></div><div class="facts">{st > 0 && <span class="days"><Icon n="fire" size={20} class="red" /> {st} day{st > 1 ? 's' : ''}</span>}<Purse p={p} /><ReadPage /></div></header>
        <section class={`nest-spot ${ready ? 'ready' : ''}`} ref={nest} aria-label="My nest"><Twigs />
          <button type="button" class={`nest-bird ${hi ? 'lands' : ''}`} aria-label="My bird" onClick={() => note(HEY[Math.floor(Math.random() * HEY.length)])}><Bird outfit={p.outfit} round={false} size="100%" mood={doze ? 'sleep' : grew > 0 && bubble ? 'cheer' : 'happy'} talk={!!bubble} move={air ? 'fly' : undefined} /></button>
          {bubble && <span class="chirp" role="status">{bubble}</span>}
          <div class={`nest-egg ${ready ? 'ready' : ''} ${out ? 'out' : ''}`}>{out ? <Chick size="100%" /> : <EggPic n={dn} />}</div><Twigs front level={lv.level} was={grew} />
          <div class="nest-row"><a class="tag" href="#/me" onClick={() => sfx('tap')}><Icon n="gift" size={20} />My nest</a>{ready ? <Btn kind="gold" onClick={hatch}>Hatch it</Btn> : !done && <span class="tag warm" role="img" aria-label={`Egg: ${Math.min(2, dn)} of 2 done`}><Icon n="egg" size={18} />{[0, 1].map((i) => <i key={i} class={i < dn ? 'on' : ''} />)}</span>}</div>
        </section>
        <nav class="places" aria-label="Where to go">
          <a class={`place learn ${up.startsWith('/lesson') || up.startsWith('/test') ? 'next' : ''}`} href={l ? `#/lesson/${l.id}` : t >= 0 ? `#/test/${RANKS[t].id}` : '#/learn'} onClick={() => sfx('tap')}><School rank={l ? l.rank : t >= 0 ? t : RANKS.length - 1} icon={l ? l.icon : 'crown'} /><span class="sign"><small>{l ? (visit ? 'Next lesson' : 'Start here') : t >= 0 ? 'You are ready' : 'Lessons'}</small><b>{l ? l.name : t >= 0 ? `${RANKS[t].name} test` : 'You know it all!'}</b><i>{l ? l.about : t >= 0 ? 'Show what you know' : 'Play your favourites again'}</i></span></a>
          <a class={`place world ${up.startsWith('/world') ? 'next' : ''}`} href={all ? '#/worlds' : `#/world/${w}`} onClick={() => sfx('tap')}><Gate w={w} i={Math.min(5, Math.floor(n / 5))} lit={n / 30} done={all} /><span class="sign"><small>Lantern Journey</small><b>{all ? 'All 72 shine!' : WORLDS[w].name}</b><i>{all ? 'Visit your lanterns, or hear the story again' : `${Math.floor(n / 5)} of 6 lanterns lit`}</i></span></a>
          <a class={`place bot ${up.startsWith('/setup') ? 'next' : ''}`} href={p.current ? '#/game' : `#${playLink(p)}`} onClick={() => sfx('tap')}><Table kind={bot.animal} mood={p.current ? 'think' : undefined} /><span class="sign"><small>{p.current ? 'Carry on playing' : pawns ? 'Pawn race' : 'Play a game'}</small><b>{bot.name}</b><i>{p.current ? `Move ${Math.floor(p.current.moves.length / 2) + 1}` : pawns ? 'A small game with only pawns' : b.blurb}</i></span></a>
        </nav>
        <section class="today"><h2>Today</h2><ul>{goals.map((g) => { const c = goalCount(p, g.key), ok = c >= g.need; return <li key={g.key} class={ok ? 'ok' : ''}><a href={goalTo(g.key, g.to)}><span class="tick">{ok && <Icon n="check" size={20} />}</span>{g.text}{g.need > 1 && <em>{Math.min(c, g.need)} / {g.need}</em>}</a></li>; })}</ul>
          <p class="egg-note">{done ? 'Hatched! A new egg comes tomorrow. Play on or stop, both are fine.' : ready ? 'Your egg is ready!' : `Do ${2 - dn} more to hatch the egg`}</p></section>
        {(known || p.tried > 0 || badges > 0) && <nav class="planks" aria-label="More to do">{(known || p.tried > 0) && <><Plank to="#/daily" icon="star" c="#f5a524" t="Puzzle of the day" d={p.daily[today()] === undefined ? 'A fresh one every day' : 'Done for today'} done={p.daily[today()] !== undefined} /><Plank to="#/race" icon="bolt" c="#ef6351" t="Puzzle race" d="Two minutes. Go!" /></>}{badges > 0 && <Plank to="#/badges" icon="crown" c="#7d4fb0" t="My badges" d={`${badges} earned`} />}</nav>}
        {!standalone() && !s.installHint && (canInstall() || isIos()) && visit > (isIos() ? 0 : 2) && <div class="install"><p><b>Keep Little Rookery on this device.</b> {isIos() ? 'Ask a grown-up! It opens like an app, works without internet and keeps your stars safe.' : 'It opens like an app and works without internet.'}</p><div class="row">{canInstall() ? <Btn kind="soft" icon="down" onClick={() => { void install(); }}>Install</Btn> : <Btn kind="soft" onClick={() => setIos(true)}>Show me how</Btn>}<Btn kind="plain" onClick={() => updateSave((q) => { q.installHint = true; })}>Not now</Btn></div></div>}
      </div>
      {ios && <Sheet label="Add to Home Screen" onClose={() => setIos(false)}><h2>Add to your Home Screen</h2><ol class="how"><li>Tap the Share button in Safari.</li><li>Choose "Add to Home Screen".</li><li>Tap Add. Done!</li></ol><p class="note"><b>For grown-ups:</b> Safari clears a page that nobody has opened for a week. The app on the Home Screen is safe from that. It starts empty, so save a backup now. Then open it in the app: "I have a backup" on the first page.</p><Btn kind="soft" icon="down" onClick={() => { void saveBackup(); }}>Save a backup</Btn></Sheet>}
      {egg > 0 && <Hatching gems={egg} n={dn} onClose={() => { setEgg(0); const from = middle(nest.current); if (from) void fly('gem', Math.min(6, egg), from, () => middle(nest.current?.parentElement?.querySelector('.hello .purse a')), () => sfx('tap'), 180); }} />}
    </main>
  );
}
const Plank = ({ to, icon, c, t, d, done }: { to: string; icon: string; c: string; t: string; d: string; done?: boolean }) => <a class="plank" href={to} style={{ '--c': c }} onClick={() => sfx('tap')}><Icon n={icon} size={28} /><span><b>{t}</b><small>{d}</small></span>{done && <Icon n="check" class="done" />}</a>;
/** Grass, flowers and a small path in front of the tree. */
const MEADOW = <><svg class="rise" viewBox="0 0 1200 90" preserveAspectRatio="none"><path d="M0 60Q200 0 460 34T900 30 1200 50V90H0z" fill="var(--grass)" /></svg><div class="lawn">{[[6, 8, '#fff'], [14, 34, '#ffd166'], [90, 14, '#f48fb1'], [82, 46, '#fff'], [3, 62, '#f48fb1'], [95, 70, '#ffd166'], [47, 90, '#fff'], [22, 82, '#c9a5ee'], [70, 88, '#c9a5ee']].map(([x, y, c]) => <svg viewBox="0 0 24 34" style={{ left: x + '%', top: y + '%' }}><path d="M12 34V14M12 28q-7 0-8-6M12 30q7 0 8-6" stroke="var(--stem)" stroke-width="2.500" fill="none" stroke-linecap="round" /><g fill={c as string}><circle cx="12" cy="6" r="4" /><circle cx="6.500" cy="10" r="4" /><circle cx="17.500" cy="10" r="4" /><circle cx="8.500" cy="15.500" r="4" /><circle cx="15.500" cy="15.500" r="4" /></g><circle cx="12" cy="11" r="3.200" fill="#f5b52e" /></svg>)}</div></>;

const DOWN = ['#ffd84d', '#ffab8f', '#9bd8f2', '#bfe394', '#d9bdf5', '#ffc4db', '#a7e6d2'];
/** Who comes out of the egg. Every day of the week has its own colour. */
function Chick({ size, up }: { size: number | string; up?: boolean }) {
  const c = DOWN[new Date().getDay()], ref = useSeen<SVGSVGElement>();
  return <svg ref={ref} viewBox="0 0 100 112" width={size} height={size} class={`rig chick m-${up ? 'cheer' : 'happy'}`} data-cast="" data-habit="1500" aria-hidden="true"><g class="c-all"><g class="c-turn"><g class="c-body"><path d="M50 26c22 0 32 18 32 40 0 20-12 34-32 34S18 86 18 66c0-22 10-40 32-40z" fill={c} /><path d="M50 62c12 0 19 8 19 18S62 98 50 98 31 90 31 80s7-18 19-18z" fill="#fff" opacity=".55" /></g>
    <g class="c-arm l" style={{ transformOrigin: '22px 66px' }}><path d="M24 62Q8 66 8 82q10 0 18-8z" fill={c} stroke="#0002" stroke-width="1.500" /></g><g class="c-arm r" style={{ transformOrigin: '78px 66px' }}><path d="M76 62q16 4 16 20-10 0-18-8z" fill={c} stroke="#0002" stroke-width="1.500" /></g>
    {[38, 62].map((x) => <g class="c-eye" style={{ transformOrigin: `${x}px 50px` }}><g class="c-pup"><circle cx={x} cy="50" r="5" fill="#22304a" /><circle cx={x + 1.6} cy="48" r="1.700" fill="#fff" /></g></g>)}<g fill="#ff8a7a" opacity=".5"><circle cx="28" cy="58" r="5" /><circle cx="72" cy="58" r="5" /></g><path d="M44 56h12l-6 8z" fill="#f2a530" stroke="#b8730d" stroke-width="1.500" stroke-linejoin="round" />
    <path d="M24 34q4-22 26-24 22 2 26 24l-8-6-8 7-10-7-10 7-8-7z" fill="#fff3d9" stroke="#22304a" stroke-width="2.600" stroke-linejoin="round" /><circle cx="56" cy="20" r="3.500" fill="#3a86c8" /><circle cx="40" cy="22" r="3" fill="#ef6351" /></g></g></svg>;
}
const Shells = () => <svg viewBox="0 0 100 112" class="shells" aria-hidden="true"><g fill="#fff3d9" stroke="#22304a" stroke-width="3" stroke-linejoin="round"><g class="bottom"><path d="M14 60l11 4 9-8 9 8 9-8 8 8 9-8 8 7 9-5q0 1 0 4a36 38 0 0 1-72 0z" /><g stroke="none"><circle cx="36" cy="78" r="8" fill="#3aa17e" /><circle cx="62" cy="74" r="6" fill="#f5a524" /><circle cx="56" cy="90" r="4" fill="#9a62c7" /></g></g><g class="top"><path d="M14 56C16 34 30 6 50 6s34 28 36 50l-9 6-8-7-9 8-8-8-9 8-9-8-9 7z" /><g stroke="none"><circle cx="38" cy="40" r="7" fill="#ef6351" /><circle cx="60" cy="26" r="5" fill="#3a86c8" /></g></g></g></svg>;
/** The egg rocks, cracks, and opens. A tap goes straight to the end. The gems are already safe. */
function Hatching({ gems, n, onClose }: { gems: number; n: number; onClose: () => void }) {
  const [k, skip] = useScript([450, 1000, 1500, 1800]), open = k >= 4, spot = useRef<HTMLDivElement>(null), count = useCount(open ? gems : 0, 0, 900, 250);
  useEffect(() => { if (k === 1 || k === 2) sfx('move'); if (k === 3) sfx('crack'); if (open) { if (calm()) sfx('good'); const m = middle(spot.current); burst(m, { n: 14, r: 120, size: 20 }); burst(m, { n: Math.min(10, gems), r: 105, kind: 'gem', size: 24, up: 46, ms: 1150 }); } }, [k]);
  return <Sheet label="Your egg hatched" onClose={onClose}>{open && <><Confetti n={34} /><Say text={`Crack! ${gems} gems!`} /></>}
    <div ref={spot} class={`hatch k${k}`} onClick={skip}><i class="sunrays" />{open && <Chick size={130} up />}{open ? <Shells /> : <EggPic n={Math.max(k, Math.min(n, 2))} />}</div>
    {open ? <><h2>{count} gems!</h2><p>Spend them on hats, boards and pieces, or save them up.</p><div class="row center"><Btn href="#/shop" kind="gold">Go to the shop</Btn><Btn kind="soft" onClick={onClose}>Save them</Btn></div><p class="muted">This is a good place to stop for today.</p></> : <><h2>Something is moving...</h2><Btn kind="plain" onClick={skip}>Open it</Btn></>}</Sheet>;
}

const LEVELS = [['I am new to chess', 0], ['I know how the pieces move', 1], ['I can checkmate', 2], ['I know forks and pins', 3]] as const;
/** With a daily limit on, new players are added in the grown-ups' corner, or the limit would be easy to dodge. */
export function NewPlayer({ first, onDone }: { first?: boolean; onDone: () => void }) {
  const [step, setStep] = useState(first ? 0 : 1), [name, setName] = useState(''), [body, setBody] = useState('indigo'), [voice, setVoice] = useState(false), [lit, setLit] = useState(-1), nest = useRef<HTMLDivElement>(null);
  const [air, setAir] = useState(!calm()); useEffect(() => { const t = setTimeout(() => setAir(false), 950); return () => clearTimeout(t); }, []);
  const know = `Nice to meet you, ${name.trim()}! How much chess do you know?`, ask = () => sayList(know, LEVELS.map(([t]) => t), setLit);
  const bird = { body, hat: 'none', eyes: 'none', neck: 'scarf-red', bg: 'sky' };
  const make = (rank: number) => { const p = newProfile(name.trim(), body, rank, voice); updateSave((s) => { s.profiles.push(p); s.active = p.id; }); void keepStorage(); sfx('win'); location.hash = first && !rank ? '/lesson/board' : '/'; onDone(); };
  return (
    <main class="welcome"><Backdrop w={0} class="scene-bg" lit={1} />
      <div class="welcome-box">{step === 0 && <div class="peekers" aria-hidden="true">{['frog', 'fox', 'owl', 'puppy'].map((x) => <span key={x}><Critter kind={x} size="100%" bare /></span>)}</div>}<div class="welcome-card">
        {step === 0 && <><span class="lands"><Bird outfit={bird} round={false} size={170} mood={air ? 'happy' : 'cheer'} move={air ? 'fly' : undefined} /></span><h1>Little Rookery</h1><p>Learn chess with a nest full of friends.</p><Btn big kind="gold" onClick={() => setStep(1)}>Let's play</Btn>{first && <Btn kind="plain" href="#/grownups">I have a backup</Btn>}</>}
        {step === 1 && <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { sfx('tap'); setStep(canSpeak ? 2 : 3); } }}><div ref={nest}><Bird outfit={bird} size={140} mood={name.trim() ? 'cheer' : 'happy'} /></div><h2>What is your name?</h2><input class="name" value={name} maxLength={14} autocomplete="off" autocapitalize="words" aria-label="Your name" placeholder="A nickname is fine" ref={(el) => { if (el && !name) el.focus(); }} onInput={(e) => setName((e.target as HTMLInputElement).value)} /><h3>Pick your colour</h3><div class="swatches">{BODIES.filter((b) => !b.cost).map((b) => <button type="button" key={b.id} aria-label={b.name} aria-pressed={body === b.id} class={body === b.id ? 'on' : ''} style={{ background: b.f }} onClick={() => { setBody(b.id); sfx('tap'); burst(middle(nest.current), { n: 10, r: 92, size: 18 }); act(nest.current?.querySelector('svg'), 'poke', 700); }} />)}</div><button class={`btn gold big ${name.trim() ? '' : 'off'}`} disabled={!name.trim()}><span>Next</span></button>{!first && <Btn kind="plain" onClick={onDone}>Cancel</Btn>}</form>}
        {step === 3 && <><Pip text={know} speak={false} onSpeak={ask} /><div class="options">{LEVELS.map(([t, r], k) => <button type="button" key={r} class={`option pic ${lit === k ? 'hear' : ''}`} onClick={() => make(r)}><NestEgg i={r} size={44} />{t}</button>)}</div></>}
        {step === 2 && <><Pip text="Shall I read things out loud for you?" speak={false} />{canSpeak ? <div class="options"><button type="button" class="option pic" onClick={() => { setVoice(true); setStep(3); ask(); }}><Icon n="sound" size={34} />Yes, read to me</button><button type="button" class="option pic" onClick={() => { setStep(3); sfx('tap'); }}><Icon n="learn" size={34} />No, I can read</button></div> : null}{canSpeak && <Btn kind="plain" icon="sound" onClick={() => say('Hello! I am Pip. Let us play chess!')}>Hear Pip's voice</Btn>}</>}
      </div></div>
    </main>
  );
}
export const Logo = () => <svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#1f6f66" /><path d="M16 14h7v5h5v-5h8v5h5v-5h7v13q0 4-4 4H20q-4 0-4-4z" fill="#ffc93c" /><path d="M21 31h22l3 19H18z" fill="#fff3d9" /><circle cx="28" cy="39" r="2.600" fill="#22304a" /><circle cx="36" cy="39" r="2.600" fill="#22304a" /><path d="M28.500 43h7L32 48z" fill="#ef6351" /></svg>;
export function Who() {
  const s = useStore(); const [add, setAdd] = useState(false); if (add || !s.profiles.length) return <NewPlayer first={!s.profiles.length} onDone={() => setAdd(false)} />;
  return <main class="welcome"><Backdrop w={0} class="scene-bg" lit={1} /><div class="welcome-card wide"><h1>Who is playing?</h1><div class="who">{s.profiles.map((p) => <button type="button" key={p.id} onClick={() => { updateSave((q) => { q.active = p.id; }); sfx('good'); location.hash = '/'; }}><Bird outfit={p.outfit} size={120} /><b>{p.name}</b></button>)}{getSave().profiles.length < 8 && !s.limit && <button type="button" onClick={() => setAdd(true)}><span class="addbird"><Icon n="plus" size={48} /></span><b>New player</b></button>}</div><Btn kind="plain" icon="gear" href="#/grownups">Grown-ups</Btn></div></main>;
}
