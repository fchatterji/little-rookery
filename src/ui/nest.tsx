// The nest of the child, and the two nests that show how a game or a race ended.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Bird, Critter, type Mood } from './critters';
import { Icon } from './icons';
import { burst, calm, fly, middle, useTalk } from './motion';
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
export const Twigs = ({ front, level = 1, was = 0 }: { front?: boolean; level?: number; was?: number }) => <svg class={front ? 'nest-front' : 'nest-back'} viewBox="0 0 260 110" aria-hidden="true">{front ? <><path d="M8 34q122 44 244 0-2 72-122 74T8 34z" fill="#b07a45" /><g fill="none" stroke-width="5" stroke-linecap="round"><path d="M16 46q100 44 226 0M30 70q90 34 200-2M54 90q80 20 150-4" stroke="#8a5a30" /><path d="M10 38l34 26M250 38l-34 28M92 58l40 34M178 54l-38 38M66 54l-22 30M210 60l12 20" stroke="#cf9a5c" /><path d="M4 30l22 14M256 28l-20 16M120 62l-30 38M150 60l34 34" stroke="#e0b77c" stroke-width="4" /></g>{EXTRAS.filter(([n]) => n <= level).map(([n, x]) => <g key={n} class={was && n > was ? 'grown' : ''}>{x}</g>)}{level > 15 && <path d="M34-50A112 112 0 0 1 220-50" fill="none" stroke="#ffd54a" stroke-width="1.500" opacity=".6" />}{Array.from({ length: Math.min(10, level - 15) }, (_, k) => { const a = ((90 + [-6, 6, -18, 18, -30, 30, -42, 42, -54, 54][k]) * Math.PI) / 180, x = 127 + 110 * Math.cos(a), y = 10 - 110 * Math.sin(a); return <path key={'s' + k} class={was && k + 15 >= was ? 'grown' : ''} d={`M${x} ${y - 8}l2.400 5 5.600.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.600-.8z`} fill="#ffd54a" stroke="#a86b08" stroke-width="1.300" stroke-linejoin="round" />; })}</> : <><ellipse cx="130" cy="38" rx="122" ry="24" fill="#6f4a2e" /><ellipse cx="130" cy="42" rx="104" ry="17" fill="#4f3320" /></>}</svg>;

/** Two nests high up in the trees: the one of the child and the one of the friend. Whoever won has the higher one, and both are glad. */
export function Perches({ won, outfit, kind, text = '', me, them, crown }: { /** Who is higher up: 1 the child, -1 the friend. */ won: number; outfit: Outfit; kind: string; text?: string; me: Mood; them: Mood; /** The first win against this friend. */ crown?: boolean }) {
  const t = useTalk(text), ref = useRef<HTMLElement>(null);
  useEffect(() => { if (won < 1 || calm()) return; const T = [620, crown ? 1250 : 0].filter(Boolean).map((ms, i) => setTimeout(() => burst(middle(ref.current?.querySelector(i ? '.crowned' : '.nest-front')), { n: 14, r: 96, size: 20, up: 20 }), ms)); return () => T.forEach(clearTimeout); }, []);
  const nest = (x: number, who: ComponentChildren) => <div class={`perch ${x > 0 ? 'high' : x < 0 ? 'low' : ''}`}><Twigs />{who}<Twigs front /><i class="pole" /></div>;
  return <figure ref={ref} class="perches" aria-hidden="true">{won > 0 && <i class="sunrays" />}{nest(won, <><Bird outfit={outfit} round={false} size="100%" mood={me} />{crown && <span class="crowned"><Icon n="crown" size={24} /></span>}</>)}{nest(-won, <Critter kind={kind} size="100%" bare mood={them} talk={t} />)}</figure>;
}
/** What was earned: the stars and gems fly out of the nest of the child, and the numbers grow with each one that lands. */
export function Loot({ stars, gems, delay = 0 }: { stars: number; gems: number; delay?: number }) {
  const ref = useRef<HTMLParagraphElement>(null), [n, setN] = useState(() => (calm() ? [stars, gems] : [0, 0]));
  useEffect(() => {
    if (calm()) return; let on = true; const el = (k: string) => () => middle(ref.current?.querySelector(k)), all = [stars, gems];
    const go = (kind: 'star' | 'gem', i: number, wait: number) => fly(kind, all[i], middle(document.querySelector('.perches .rig.bird')) ?? { x: innerWidth / 2, y: innerHeight / 2 }, el(`.l-${kind} .icon`), (k, of) => { if (!on) return; if (k === 1 || k === of) sfx('star'); setN((x) => x.map((v, j) => (j === i ? Math.max(v, Math.round((all[i] * k) / of)) : v))); }, wait);
    const T = setTimeout(() => { if (stars) void go('star', 0, 0); if (gems) void go('gem', 1, stars ? 420 : 0); }, delay), end = setTimeout(() => setN(all), delay + 3200); return () => { on = false; clearTimeout(T); clearTimeout(end); };
  }, []);
  return <p ref={ref} class="loot"><span class="sr">{`${stars} star${stars === 1 ? '' : 's'} and ${gems} gem${gems === 1 ? '' : 's'}`}</span>{stars > 0 && <span class={`l-star ${n[0] ? 'in' : ''}`} aria-hidden="true"><Icon n="star" size={26} class="gold" />{n[0]}</span>}{gems > 0 && <span class={`l-gem ${n[1] ? 'in' : ''}`} aria-hidden="true"><Icon n="gem" size={26} class="blue" />{n[1]}</span>}</p>;
}
