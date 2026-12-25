// The nest of the child, and the two nests that show how a game or a race ended.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird, Critter, type Mood, type Wear } from './critters';
import { Icon } from './icons';
import { calm, fly, middle, useTalk } from './motion';
import { burst } from '../anim/particles';
import { glide, pose } from '../anim/keys';
import { lookAt, perform } from '../anim/actor';
import { feel, jump, mark, plop } from '../anim/joy';
import { sfx } from '../core/sound';
import type { Outfit } from '../state/store';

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
/** The rim of the nest in the drawing below. */
const rim = (x: number) => { const t = (x - 8) / 244; return +(34 + 88 * t * (1 - t)).toFixed(1); }, along = (from: number, to: number, n: number) => Array.from({ length: n }, (_, k) => +(from + ((to - from) * k) / (n - 1)).toFixed(1));
const INK = '#22304a';
/** What makes the nest soft. `draw` hangs over the rim, `back` lies inside. These are presents, see content/gifts.ts. */
export const NESTS: Wear[] = [
  { id: 'none', name: 'Just twigs', cost: 0, draw: () => null },
  { id: 'moss', name: 'Glowing moss', cost: 0, gift: true, back: () => <><ellipse cx="130" cy="36" rx="118" ry="23" fill="#4d8a4b" /><g fill="#6fae5d">{along(26, 234, 12).map((x, k) => <circle cx={x} cy={(k % 2 ? 24 : 29) - 9 * Math.sin((k / 11) * Math.PI)} r={k % 2 ? 10 : 8} />)}</g></>,
    draw: () => <><g fill="#4d8a4b">{along(16, 244, 17).map((x, k) => <circle cx={x} cy={rim(x) + (k % 2 ? 6 : 2)} r={k % 2 ? 12 : 10} />)}</g><g fill="#7dbb5c">{along(20, 240, 14).map((x, k) => <circle cx={x} cy={rim(x) - 1} r={k % 3 ? 7 : 9} />)}</g><g class="fairy" fill="#ffe98a" stroke="#d9b02e" stroke-width="1.200">{[34, 78, 120, 164, 208, 234].map((x, k) => <circle cx={x} cy={rim(x) + (k % 2 ? 12 : 4)} r="4.200" />)}</g></> },
  { id: 'patchwork', name: 'Patchwork blanket', cost: 0, gift: true, back: () => <><ellipse cx="130" cy="36" rx="118" ry="23" fill="#e9b27a" /><path d="M30 26q100-26 200 0M22 38q108-20 216 0" fill="none" stroke="#fff3dc" stroke-width="3" stroke-dasharray="7 6" /></>,
    draw: () => <g stroke={INK} stroke-width="1.800" stroke-linejoin="round">{along(22, 206, 9).map((x, k) => { const b = x + 23, d = k % 2 ? 24 : 19; return <g><path d={`M${x} ${rim(x) - 5}L${b} ${rim(b) - 5}V${rim(b) + d}Q${x + 11.5} ${rim(x + 11.5) + d + 5} ${x} ${rim(x) + d}z`} fill={['#e4574a', '#ffd166', '#5fb07f', '#fbf3e4', '#f28fa4', '#6db3dd', '#fbf3e4', '#a97fd0', '#f5a04c'][k]} /><path d={`M${x + 4} ${rim(x + 4) + d - 4}L${b - 4} ${rim(b - 4) + d - 4}`} stroke="#fff" stroke-width="2" stroke-dasharray="3 3" />{k === 4 && <path d={`M${x + 11.5} ${rim(x + 11) + 13}q-7-5-7-9a3.500 3.500 0 0 1 7-1 3.500 3.500 0 0 1 7 1q0 4-7 9z`} fill="#fff" stroke="none" />}</g>; })}</g> },
  { id: 'cushion', name: 'Velvet cushion', cost: 0, gift: true, back: () => <><path d="M10 40Q4 8 50 9q80-13 160 0 46-1 40 31-120 30-240 0z" fill="#8a5cc2" /><path d="M26 28q18-12 44-11" fill="none" stroke="#b792e0" stroke-width="6" stroke-linecap="round" /></>,
    draw: () => <><path d="M8 33q122 46 244 0 5 20-14 25-108 42-216 0Q3 53 8 33z" fill="#7a4db4" /><path d="M12 36q118 43 236 0" fill="none" stroke="#ffcf4a" stroke-width="4.500" stroke-linecap="round" /><path d="M34 53q40 16 84 18" fill="none" stroke="#a67fd6" stroke-width="5" stroke-linecap="round" />{[17, 243].map((x) => <g fill="#ffcf4a" stroke="#c98d12" stroke-width="1.600" stroke-linejoin="round"><path d={`M${x - 6} 58h12l4 22q-10 5-20 0z`} /><circle cx={x} cy="54" r="6" /></g>)}</> },
];
export const Twigs = ({ front, level = 1, was = 0, lining }: { front?: boolean; level?: number; was?: number; /** One of NESTS. */ lining?: string }) => <svg class={front ? 'nest-front' : 'nest-back'} viewBox="0 0 260 110" aria-hidden="true">{front ? <><path d="M8 34q122 44 244 0-2 72-122 74T8 34z" fill="#b07a45" /><g fill="none" stroke-width="5" stroke-linecap="round"><path d="M16 46q100 44 226 0M30 70q90 34 200-2M54 90q80 20 150-4" stroke="#8a5a30" /><path d="M10 38l34 26M250 38l-34 28M92 58l40 34M178 54l-38 38M66 54l-22 30M210 60l12 20" stroke="#cf9a5c" /><path d="M4 30l22 14M256 28l-20 16M120 62l-30 38M150 60l34 34" stroke="#e0b77c" stroke-width="4" /></g>{soft(lining)?.draw()}{EXTRAS.filter(([n]) => n <= level).map(([n, x]) => <g key={n} class={was && n > was ? 'grown' : ''}>{x}</g>)}{level > 15 && <path d="M34-50A112 112 0 0 1 220-50" fill="none" stroke="#ffd54a" stroke-width="1.500" opacity=".6" />}{Array.from({ length: Math.min(10, level - 15) }, (_, k) => { const a = ((90 + [-6, 6, -18, 18, -30, 30, -42, 42, -54, 54][k]) * Math.PI) / 180, x = 127 + 110 * Math.cos(a), y = 10 - 110 * Math.sin(a); return <path key={'s' + k} class={was && k + 15 >= was ? 'grown' : ''} d={`M${x} ${y - 8}l2.400 5 5.600.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.600-.8z`} fill="#ffd54a" stroke="#a86b08" stroke-width="1.300" stroke-linejoin="round" />; })}</> : <><ellipse cx="130" cy="38" rx="122" ry="24" fill="#6f4a2e" /><ellipse cx="130" cy="42" rx="104" ry="17" fill="#4f3320" />{soft(lining)?.back?.(true)}</>}</svg>;

const soft = (id?: string) => NESTS.find((x) => x.id === id);

/** Two nests high up in the trees: the one of the child and the one of the friend. Whoever won has the higher one, and both are glad. */
export function Perches({ won, outfit, kind, text = '', me, them, crown }: { /** Who is higher up: 1 the child, -1 the friend. */ won: number; outfit: Outfit; kind: string; text?: string; me: Mood; them: Mood; /** The first win against this friend. */ crown?: boolean }) {
  const t = useTalk(text), ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (calm()) return; const el = ref.current!, P = [...el.querySelectorAll('.perch')], [mine, other] = P, T: number[] = [], soon = (ms: number, f: () => void) => T.push(window.setTimeout(f, ms));
    // The nests come up out of the wood, the higher one later and with more swing.
    P.forEach((e, i) => { const high = (i ? -won : won) > 0; glide(e, (k) => ({ translate: `0 ${(108 * (1 - k)).toFixed(1)}%`, scale: `1 ${(1 + 0.1 * (1 - k)).toFixed(3)}` }), { hz: high ? 2.1 : 2.7, z: high ? 0.42 : 0.62, delay: high ? 250 : 120 }); });
    const bird = mine.querySelector('.rig'), friend = other.querySelector('.rig'), nest = () => middle(mine.querySelector('.nest-front')); lookAt(bird, friend, 1500); lookAt(friend, bird, 1500);
    if (won > 0) { jump(bird, 34, 640, 3, 580); soon(700, () => { perform(bird, 'cheer'); perform(friend, 'clap'); }); soon(780, () => { burst(nest(), { kind: ['spark', 'feather'], n: 14, speed: 430, fan: 200, size: 19 }); feel('win'); }); }
    else if (won < 0) { jump(friend, 20, 760, 2, 560); soon(760, () => perform(friend, 'cheer')); soon(1500, () => perform(bird, 'bow')); } else { jump(bird, 16, 700); jump(friend, 16, 840); soon(720, () => { perform(bird, 'nod'); perform(friend, 'nod'); }); }
    // The crown for the first win falls onto the nest, and the nest feels it.
    const c = el.querySelector('.crowned'); if (c) { pose(c, [{ translate: '0 -230px', rotate: '-40deg', opacity: 0, easing: 'cubic-bezier(.5, 0, .9, .6)' }, { translate: '0 -205px', rotate: '-36deg', opacity: 1, offset: 0.12, easing: 'cubic-bezier(.5, .1, .9, .7)' }, { translate: '0 0', rotate: '0deg', scale: '1.2 .78', offset: 0.5, easing: 'cubic-bezier(.1, .7, .4, 1)' }, { translate: '0 -22px', rotate: '9deg', scale: '.96 1.07', offset: 0.68, easing: 'cubic-bezier(.6, 0, .9, .5)' }, { translate: '0 0', rotate: '0deg', scale: '1.1 .9', offset: 0.86 }, { translate: '0 0', scale: '1 1' }], 840, { delay: 1180, fill: 'backwards' }); soon(1600, () => { mark(middle(c), 46, true); feel('big'); sfx('lantern'); glide(mine, (k) => ({ translate: `0 ${(13 * (1 - k)).toFixed(1)}px` }), { hz: 3.6, z: 0.24, early: false }); }); }
    return () => T.forEach(clearTimeout);
  }, []);
  const nest = (x: number, who: ComponentChildren, lining?: string) => <div class={`perch ${x > 0 ? 'high' : x < 0 ? 'low' : ''}`}><Twigs lining={lining} />{who}<Twigs front lining={lining} /><i class="pole" /></div>;
  return <figure ref={ref} class="perches" aria-hidden="true">{won > 0 && <i class="sunrays" />}{nest(won, <><Bird outfit={outfit} round={false} size="100%" mood={me} />{crown && <span class="crowned"><Icon n="crown" size={24} /></span>}</>, outfit.nest)}{nest(-won, <Critter kind={kind} size="100%" bare mood={them} talk={t} />)}</figure>;
}
/** What was earned: the stars and gems fly out of the nest of the child, and the numbers grow with each one that lands. */
export function Loot({ stars, gems, delay = 0 }: { stars: number; gems: number; delay?: number }) {
  const ref = useRef<HTMLParagraphElement>(null), [n, setN] = useState(() => (calm() ? [stars, gems] : [0, 0]));
  useEffect(() => {
    if (calm()) return; let on = true; if (document.querySelector('.crowned')) delay += 900; /* the crown first */ const el = (k: string) => () => middle(ref.current?.querySelector(k)), all = [stars, gems];
    const go = (kind: 'star' | 'gem', i: number, wait: number) => fly(kind, all[i], middle(document.querySelector('.perches .rig.bird')) ?? { x: innerWidth / 2, y: innerHeight / 2 }, el(`.l-${kind} .icon`), (k, of) => { if (!on) return; if (k === 1 || k === of) sfx('star'); feel('slide'); plop(ref.current?.querySelector(`.l-${kind}`), k / 2); if (k === of) mark(el(`.l-${kind} .icon`)(), 24); setN((x) => x.map((v, j) => (j === i ? Math.max(v, Math.round((all[i] * k) / of)) : v))); }, wait);
    const T = setTimeout(() => { if (stars) void go('star', 0, 0); if (gems) void go('gem', 1, stars ? 420 : 0); }, delay), end = setTimeout(() => setN(all), delay + 3200); return () => { on = false; clearTimeout(T); clearTimeout(end); };
  }, []);
  return <p ref={ref} class="loot"><span class="sr">{`${stars} star${stars === 1 ? '' : 's'} and ${gems} gem${gems === 1 ? '' : 's'}`}</span>{stars > 0 && <span class={`l-star ${n[0] ? 'in' : ''}`} aria-hidden="true"><Icon n="star" size={26} class="gold" />{n[0]}</span>}{gems > 0 && <span class={`l-gem ${n[1] ? 'in' : ''}`} aria-hidden="true"><Icon n="gem" size={26} class="blue" />{n[1]}</span>}</p>;
}
