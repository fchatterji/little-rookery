// Every character in the game, drawn as SVG on a 120 x 120 canvas. The parts have names (c-head, c-ear, c-arm ...), so that styles/motion.css can move them.
import type { ComponentChildren } from 'preact';
import type { Outfit } from '../state/store';
import { useSeen } from './motion';

const INK = '#22304a';
/** How somebody feels. `sad` is sad but brave. */
export type Mood = 'happy' | 'think' | 'cheer' | 'oops' | 'sad' | 'sleep';

// ---- parts ----
/** A part that turns or stretches around the point `o`. */
export const P = ({ c, o = [60, 92], children }: { c: string; o?: [number, number]; children: ComponentChildren }) => <g class={c} style={{ transformOrigin: `${o[0]}px ${o[1]}px` }}>{children}</g>;
export interface Face {
  x: [number, number]; y: number; r?: number; /** White around the pupil: radius. */ white?: number; /** Lines around closed eyes and brows, where the fur is dark. */ line?: string;
  /** How far above the eye the brow sits. */ brow?: number; /** Brows that are always there. */ brows?: boolean; slit?: boolean; shape?: (x: number, k: number) => ComponentChildren;
  /** Middle, height, half the width and the bend of the mouth. */ mouth?: [number, number, number, number]; lips?: string; own?: (m: Mood) => ComponentChildren; blush?: [number, number, number];
}
export const pen = (c: string, w = 2.8) => ({ fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const);
export function Eyes({ f, m }: { f: Face; m: Mood }) {
  const r = f.r ?? 5, c = f.line ?? INK, w = f.white ?? r * 1.25;
  if (m === 'cheer' || m === 'sleep') return <g {...pen(c, 3.2)}>{f.x.map((x) => <path d={m === 'cheer' ? `M${x - w} ${f.y + w * 0.4}q${w}-${w * 1.6} ${w * 2} 0` : `M${x - w} ${f.y}q${w} ${w * 1.1} ${w * 2} 0`} />)}</g>;
  const p = m === 'oops' ? 0.82 : m === 'sad' ? 1.06 : 1;
  return <>{f.x.map((x, k) => <P c="c-eye" o={[x, f.y]}>
    {f.shape ? f.shape(x, k) : f.white && <circle cx={x} cy={f.y} r={f.white * (m === 'oops' ? 1.1 : 1)} fill="#fff" stroke={INK} stroke-width="2.500" />}
    <g class="c-pup">{f.slit ? <ellipse cx={x} cy={f.y} rx={m === 'oops' ? 1.6 : m === 'happy' ? 2.3 : 2.8} ry={r} fill={INK} /> : <circle cx={x} cy={f.y} r={r * p} fill={INK} />}<circle cx={x + r * 0.3} cy={f.y - r * 0.36} r={f.slit ? 1.2 : r * 0.34} fill="#fff" />{m === 'sad' && !f.slit && <circle cx={x - r * 0.35} cy={f.y + r * 0.4} r={r * 0.24} fill="#fff" />}</g></P>)}</>;
}
export function Brows({ f, m }: { f: Face; m: Mood }) {
  if (!f.brows && (m === 'happy' || m === 'cheer' || m === 'sleep')) return null;
  const y = f.y - (f.brow ?? (f.white ?? f.r ?? 5) + 5), [a, b] = f.x, w = 6;
  const d = m === 'think' ? `M${a - w} ${y + 1}q${w}-2 ${w * 2} 0M${b - w} ${y - 3}q${w}-5 ${w * 2}-1` : m === 'oops' ? `M${a - w} ${y}q${w - 1}-5 ${w * 2} -3M${b + w} ${y}q${1 - w}-5 ${-w * 2} -3` : m === 'sad' ? `M${a - w} ${y + 2}q${w}-1 ${w * 2}-5M${b + w} ${y + 2}q${-w}-1 ${-w * 2}-5` : `M${a - w} ${y + 1}q${w}-4 ${w * 2} 0M${b - w} ${y + 1}q${w}-4 ${w * 2} 0`;
  return <path class="c-brow" d={d} {...pen(f.line ?? INK)} />;
}
export function Mouth({ f, m }: { f: Face; m: Mood }) {
  if (f.own) return <>{f.own(m)}</>; if (!f.mouth) return null;
  const [x, y, w, d] = f.mouth, c = f.lips ?? INK, h = Math.max(7, w * 0.95);
  const open = <g><path d={`M${x - w} ${y - 1}q${w} ${d * 0.5} ${w * 2} 0q0 ${h} ${-w} ${h}t${-w} ${-h}z`} fill="#7c2438" stroke={c} stroke-width="2" stroke-linejoin="round" /><ellipse cx={x} cy={y + h * 0.72} rx={w * 0.5} ry={h * 0.2} fill="#f2748a" /></g>;
  const line = m === 'think' ? `M${x - w * 0.6} ${y + 1}q${w * 0.7} ${d * 0.5} ${w * 1.3}-${d * 0.4}` : m === 'sad' ? `M${x - w * 0.8} ${y + 2}q${w * 0.4}-${d * 0.6} ${w * 0.8}-${d * 0.1}t${w * 0.8}-${d * 0.3}` : `M${x - w} ${y}q${w} ${d} ${w * 2} 0`;
  return <><g class="c-mouth">{m === 'cheer' ? open : m === 'oops' || m === 'sleep' ? <ellipse cx={x} cy={y + 2} rx={m === 'oops' ? 3.6 : 2.4} ry={m === 'oops' ? 4.6 : 2} fill="#7c2438" stroke={c} stroke-width="1.600" /> : <path d={line} {...pen(c)} />}</g><P c="c-open" o={[x, y - 1]}>{open}</P></>;
}
const Blush = ({ at: [a, b, y] }: { at: [number, number, number] }) => <g fill="#ff8a7a" opacity=".5"><ellipse cx={a} cy={y} rx="6" ry="3.600" /><ellipse cx={b} cy={y} rx="6" ry="3.600" /></g>;
/** Paws or wings. They hang down, and swing up when there is something to cheer about. */
const Arms = ({ c, w = 13, y = 107, x = 33, tip }: { c: string; w?: number; y?: number; x?: number; tip?: string }) => <>{[x, 120 - x].map((a, k) => { const s = k ? 1 : -1, d = `M${a} ${y}l${s * 7} 24`; return <P c={`c-arm ${k ? 'r' : 'l'}`} o={[a, y]}><P c="c-wave" o={[a, y]}><path d={d} {...pen(c, w)} />{tip && <circle cx={a + s * 7} cy={y + 24} r={w * 0.42} fill={tip} />}</P></P>; })}</>;
/** What floats around somebody: Z z z, or a drop of sweat. */
const Air = ({ f, m }: { f: Face; m: Mood }) => m === 'sleep' ? <g class="c-zzz" {...pen('#4a5f94', 3.2)}>{[[84, 34, 9], [94, 20, 7], [102, 9, 5]].map(([x, y, s]) => <path d={`M${x} ${y}h${s}l${-s} ${s}h${s}`} />)}</g> : m === 'oops' ? <path class="c-drop" d={`M${f.x[1] + 17} ${f.y - 24}q7 9 0 12-7-3 0-12z`} fill="#6cc4ec" stroke="#2f7fa8" stroke-width="1.600" /> : null;
/** A ring of spikes. */
const spikes = (x: number, y: number, n: number, R: number, r: number, turn = 0) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI + turn, d = i % 2 ? r : R; return `${(x + Math.sin(a) * d).toFixed(1)} ${(y - Math.cos(a) * d).toFixed(1)}`; }).join('L') + 'z';

/** Too small for the slow movements to be seen, so they are left out. */
const wee = (size: number | string) => (typeof size === 'number' && size < 60 ? 'wee' : '');

// ---- the fourteen friends ----
interface Animal { bg: string; face: Face; /** Where the head turns. */ neck?: [number, number]; /** How long the little habit lasts, and the answer to a touch. */ habit: number; poke?: number; back?: () => ComponentChildren; body: () => ComponentChildren; head: () => ComponentChildren; /** On top of the face. */ over?: (m: Mood) => ComponentChildren; /** In front of the head. */ front?: () => ComponentChildren; arms?: Parameters<typeof Arms>[0] }
const A: Record<string, Animal> = {
  ladybird: { bg: '#cfe8b8', habit: 1700, neck: [60, 84], face: { x: [48, 72], y: 54, white: 11, r: 5.5, line: '#dfe6f5', brow: 15, mouth: [60, 71, 8, 6], lips: '#fff' }, arms: { c: '#2c3450', w: 8, x: 28 },
    back: () => <g fill="#f4fbff" stroke="#9fb6cc" stroke-width="1.500" opacity=".85"><P c="x-wing l" o={[58, 78]}><path d="M58 80Q20 74 1 104q12 24 57 4z" /></P><P c="x-wing r" o={[62, 78]}><path d="M62 80q38-6 57 24-12 24-57 4z" /></P></g>,
    body: () => <><path d="M36 140V118q0-44 24-46t24 46V140z" fill="#2c3450" /><path d="M42 92q18 8 36 0M40 106q20 8 40 0" stroke="#4a5674" stroke-width="3" fill="none" /><P c="x-case l" o={[59, 70]}><path d="M60 68v74H18q-6-10-6-22 0-52 48-52z" fill="#e4483a" /><path d="M20 104q4-22 24-28" stroke="#ff8a74" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7" /><circle cx="36" cy="98" r="8" fill={INK} /><circle cx="52" cy="112" r="5" fill={INK} /><path d="M60 70v72" stroke={INK} stroke-width="2.500" /></P><P c="x-case r" o={[61, 70]}><path d="M60 68v74h42q6-10 6-22 0-52-48-52z" fill="#d93f33" /><circle cx="84" cy="98" r="8" fill={INK} /><circle cx="68" cy="112" r="5" fill={INK} /><path d="M60 70v72" stroke={INK} stroke-width="2.500" /></P></>,
    head: () => <><P c="c-ear l" o={[48, 34]}><path d="M48 36Q42 16 28 18" {...pen(INK, 4)} /><circle cx="27" cy="18" r="5" fill="#e4483a" /></P><P c="c-ear r" o={[72, 34]}><path d="M72 36q6-20 20-18" {...pen(INK, 4)} /><circle cx="93" cy="18" r="5" fill="#e4483a" /></P><circle cx="60" cy="56" r="30" fill="#39435f" /><path d="M36 44q8-14 24-14" {...pen('#6b7798', 4)} opacity=".6" /></> },
  hedgehog: { bg: '#f7dcae', habit: 1900, poke: 1900, neck: [60, 96], face: { x: [47, 73], y: 67, mouth: [60, 86, 6, 5], blush: [38, 82, 78] }, arms: { c: '#e8c9a2', w: 11 },
    body: () => <><path d={spikes(60, 106, 16, 48, 38)} fill="#6d4f3b" /><path d="M35 140V120q2-24 25-24t25 24V140z" fill="#f6dfc0" /></>,
    head: () => <><path d={spikes(60, 58, 17, 53, 42, 0.09)} fill="#7b5a43" /><path d={spikes(60, 60, 15, 43, 34)} fill="#94705a" /><P c="c-ear l" o={[34, 54]}><circle cx="32" cy="50" r="7.500" fill="#d9a987" /><circle cx="32" cy="51" r="3.500" fill="#c08463" /></P><P c="c-ear r" o={[86, 54]}><circle cx="88" cy="50" r="7.500" fill="#d9a987" /><circle cx="88" cy="51" r="3.500" fill="#c08463" /></P><ellipse cx="60" cy="72" rx="31" ry="27" fill="#f6dfc0" /></>,
    over: () => <P c="c-nose" o={[60, 77]}><ellipse cx="60" cy="77" rx="6.500" ry="5" fill={INK} /><ellipse cx="58" cy="75" rx="2" ry="1.200" fill="#fff" opacity=".7" /></P>,
    front: () => <P c="x-ball" o={[60, 116]}><path d={spikes(60, 72, 19, 52, 42)} fill="#6d4f3b" /><path d={spikes(60, 72, 17, 41, 33, 0.1)} fill="#7b5a43" /><path d={spikes(60, 72, 13, 29, 22)} fill="#94705a" /></P> },
  puppy: { bg: '#bfe3ee', habit: 1700, neck: [60, 92], face: { x: [47, 75], y: 56, r: 5.5, mouth: [61, 78, 9, 6] }, arms: { c: '#e3ab63', w: 14, tip: '#fff3df' },
    back: () => <P c="c-tail" o={[86, 114]}><path d="M84 116q22-2 22-26" {...pen('#c98a45', 11)} /><path d="M106 94v-4" {...pen('#fff3df', 11)} /></P>,
    body: () => <><path d="M26 140V120q2-30 34-30t34 30V140z" fill="#d9a05b" /><path d="M48 140V120q0-18 12-18t12 18V140z" fill="#fff3df" /><path d="M46 96q14 12 28 0v8q-14 10-28 0z" fill="#ef6351" /><circle cx="60" cy="109" r="6" fill="#f5b52e" /><path d="M60 107v4" stroke="#a86b08" stroke-width="2" /></>,
    head: () => <><ellipse cx="60" cy="58" rx="34" ry="33" fill="#e9b872" /><path d="M60 25q30 0 33 24-20 2-20 22-13-10-13-46z" fill="#fff3df" /><P c="c-ear l" o={[30, 36]}><path d="M32 33Q10 32 12 62q2 18 13 16 11-4 10-28z" fill="#9a6331" /></P><P c="c-ear r" o={[90, 36]}><path d="M88 33q22-1 20 29-2 18-13 16-11-4-10-28z" fill="#9a6331" /></P><ellipse cx="61" cy="75" rx="20" ry="15" fill="#fff8ea" /></>,
    over: (m) => <>{m === 'happy' && <P c="x-tongue" o={[61, 80]}><path d="M55 80.500q0 14 6.500 14t6.500-14z" fill="#f2748a" /><path d="M61.500 83v6" stroke="#c94f68" stroke-width="1.600" /></P>}<P c="c-nose" o={[61, 70]}><path d="M53 65h16q-2 8-8 8t-8-8z" fill={INK} /><path d="M56 67h5" stroke="#fff" stroke-width="1.600" opacity=".7" /></P></> },
  turtle: { bg: '#f5e3a1', habit: 3000, poke: 1900, neck: [60, 96], face: { x: [46, 74], y: 46, brows: true, brow: 9, mouth: [60, 59, 10, 6], blush: [37, 83, 57] }, arms: { c: '#9ccf86', w: 14 },
    body: () => <><path d="M8 140V120q4-46 52-46t52 46V140z" fill="#3f7549" /><ellipse cx="60" cy="90" rx="26" ry="11" fill="#28502f" /></>,
    head: () => <><path d="M45 104V62h30v42z" fill="#93c77d" /><ellipse cx="60" cy="48" rx="31" ry="28" fill="#aedd96" /><path d="M38 32q9-9 22-9" {...pen('#cdeebb', 5)} /><circle cx="57" cy="53" r="1.400" fill={INK} /><circle cx="63" cy="53" r="1.400" fill={INK} /><path d="M80 32l4 4M76 27l2 2" {...pen('#86bd7a', 3)} /></>,
    front: () => <><path d="M8 140V120q2-34 27-41 25 20 50 0 25 7 27 41V140z" fill="#5a9a62" /><path d="M35 79q25 20 50 0" {...pen('#86bd7a', 5)} /><path d="M60 92v28M36 86l-9 34M84 86l9 34M20 104q40-12 80 0" {...pen('#3f7549', 3.5)} /></> },
  frog: { bg: '#f6c9d6', habit: 1500, neck: [60, 92], face: { x: [36, 84], y: 33, white: 12, r: 6.5, brow: 18, blush: [30, 90, 76],
      own: (m) => <><g class="c-mouth">{m === 'cheer' ? <><path d="M28 64q32 10 64 0-4 28-32 28T28 64z" fill="#7c2438" stroke={INK} stroke-width="2.600" /><ellipse cx="60" cy="85" rx="15" ry="6" fill="#f2748a" /></> : m === 'oops' ? <ellipse cx="60" cy="74" rx="6" ry="7" fill="#7c2438" stroke={INK} stroke-width="2.400" /> : <path d={m === 'think' ? 'M40 72q22 6 42-5' : m === 'sad' ? 'M38 75q11-9 22-2t24-5' : m === 'sleep' ? 'M38 70q22 10 44 0' : 'M27 66q33 26 66 0'} {...pen(INK, 3.2)} />}</g><P c="c-open" o={[60, 68]}><path d="M34 67q26 8 52 0-4 20-26 20T34 67z" fill="#7c2438" stroke={INK} stroke-width="2.600" /><ellipse cx="60" cy="82" rx="12" ry="4" fill="#f2748a" /></P></> }, arms: { c: '#4aa564', w: 11, x: 30, tip: '#8fdca0' },
    body: () => <><path d="M22 140V120q2-32 38-32t38 32V140z" fill="#4aa564" /><path d="M42 140V120q2-20 18-20t18 20V140z" fill="#d9f0b4" /></>,
    head: () => <><P c="x-bubble" o={[60, 88]}><ellipse cx="60" cy="98" rx="24" ry="15" fill="#b9ecb0" stroke="#4aa564" stroke-width="2" /></P><circle cx="36" cy="34" r="17" fill="#5dbb74" /><circle cx="84" cy="34" r="17" fill="#5dbb74" /><ellipse cx="60" cy="64" rx="42" ry="31" fill="#5dbb74" /><path d="M50 41q10-5 20 0" {...pen('#86d797', 4)} /><circle cx="54" cy="56" r="1.800" fill={INK} /><circle cx="66" cy="56" r="1.800" fill={INK} /></> },
  cat: { bg: '#d7c8ee', habit: 2300, poke: 1600, neck: [60, 92], face: { x: [43, 77], y: 57, r: 4.6, slit: true, white: 8, brow: 13, shape: (x) => <path d={`M${x - 9} 57q9-9 18 0-9 8-18 0z`} fill="#8fc66b" stroke={INK} stroke-width="2.600" />,
      own: (m) => <><g class="c-mouth">{m === 'cheer' ? <path d="M51 74q9 3 18 0-1 11-9 11t-9-11z" fill="#7c2438" stroke={INK} stroke-width="2" /> : m === 'oops' ? <ellipse cx="60" cy="79" rx="3.600" ry="4.400" fill="#7c2438" stroke={INK} stroke-width="1.800" /> : <path d={m === 'sad' ? 'M60 74q-5 0-7 4M60 74q5 0 7 4' : m === 'think' ? 'M60 74q-3 5-7 3M60 74q5 5 10 0' : 'M60 74q-4 6-9 3M60 74q4 6 9 3'} {...pen(INK, 2.6)} />}</g><P c="c-open" o={[60, 74]}><path d="M52 74q8 3 16 0-1 9-8 9t-8-9z" fill="#7c2438" stroke={INK} stroke-width="2" /></P></> }, arms: { c: '#f3e6d8', w: 13 },
    back: () => <P c="c-tail" o={[86, 118]}><path d="M84 118q24-4 20-30t8-22" {...pen('#efe1d3', 10)} /><path d="M107 72q2-4 5-6" {...pen('#e7a469', 10)} /></P>,
    body: () => <><path d="M28 140V120q2-30 32-30t32 30V140z" fill="#efe1d3" /><path d="M42 94q18 12 36 0" {...pen('#7d4fb0', 6)} /><P c="x-bell" o={[60, 99]}><path d="M60 98l6 8-6 8-6-8z" fill="#f5b52e" /></P></>,
    head: () => <><P c="c-ear l" o={[36, 38]}><path d="M24 48l2-34 26 16z" fill="#efe1d3" /><path d="M31 40l1-16 13 9z" fill="#f3a6a6" /></P><P c="c-ear r" o={[84, 38]}><path d="M96 48l-2-34-26 16z" fill="#e7a469" /><path d="M89 40l-1-16-13 9z" fill="#f3a6a6" /></P><ellipse cx="60" cy="60" rx="38" ry="32" fill="#f8eee3" /><path d="M60 28q-10 0-14 3l6 14 8-10 8 10 6-14q-4-3-14-3z" fill="#e7a469" /></>,
    over: () => <><path d="M55 69h10l-5 5z" fill="#e5727f" /><g class="c-whisk" {...pen(INK, 2)}><path d="M18 66l16 3M18 76l16-2M102 66l-16 3M102 76l-16-2" /></g></> },
  badger: { bg: '#cfe0c0', habit: 1900, neck: [60, 96], face: { x: [41, 79], y: 58, r: 4.4, line: '#f3efe6', white: 6.5, shape: (x) => <circle cx={x} cy="58" r="6.500" fill="#fff" />, brows: true, brow: 11, mouth: [60, 88, 7, 4] }, arms: { c: '#39404f', w: 14 },
    body: () => <path d="M22 140V120q2-30 38-30t38 30V140z" fill="#5d6472" />,
    head: () => <><P c="c-ear l" o={[34, 42]}><circle cx="29" cy="36" r="11" fill="#39404f" /><circle cx="29" cy="37" r="5" fill="#e9dcd0" /></P><P c="c-ear r" o={[86, 42]}><circle cx="91" cy="36" r="11" fill="#39404f" /><circle cx="91" cy="37" r="5" fill="#e9dcd0" /></P><path d="M60 24q38 0 38 34 0 20-20 32-18 8-36 0-20-12-20-32 0-34 38-34z" fill="#faf5ec" /><path d="M40 28q10 24 8 58-24-10-25-30 0-20 17-28zM80 28q-10 24-8 58 24-10 25-30 0-20-17-28z" fill="#39404f" /></>,
    over: () => <P c="c-nose" o={[60, 77]}><ellipse cx="60" cy="77" rx="9" ry="6.500" fill={INK} /><ellipse cx="57" cy="74.500" rx="2.600" ry="1.400" fill="#fff" opacity=".7" /></P>,
    front: () => <><path d="M34 97l26 10 26-10v11l-26 10-26-10z" fill="#c9583c" /><path d="M66 110l12 10H64z" fill="#a8432b" /><path d="M42 101v10M52 105v10M69 105v10M79 101v10" stroke="#f1c9a0" stroke-width="2.600" opacity=".8" /></> },
  fox: { bg: '#bcd6ea', habit: 1800, poke: 1800, neck: [60, 96], face: { x: [44, 76], y: 55, brow: 9,
      own: (m) => <><g class="c-mouth">{m === 'cheer' ? <path d="M62 77q10 2 17-5 0 12-9 12-7 0-8-7z" fill="#7c2438" stroke={INK} stroke-width="2" /> : m === 'oops' ? <ellipse cx="70" cy="77" rx="3.400" ry="4.200" fill="#7c2438" stroke={INK} stroke-width="1.800" /> : <path d={m === 'sad' ? 'M65 78q7-3 12-1' : m === 'think' ? 'M65 77l12-1' : 'M66 76q8 3 12-3'} {...pen(INK)} />}</g><P c="c-open" o={[70, 74]}><path d="M63 76q9 2 15-4 0 11-8 11-6 0-7-7z" fill="#7c2438" stroke={INK} stroke-width="2" /></P></> }, arms: { c: '#d9622b', w: 13, tip: '#5b2c1a' },
    back: () => <P c="c-tail" o={[84, 116]}><path d="M80 140V120q34-8 24-52 20 26 4 52V140z" fill="#d9622b" /><path d="M104 68q14 18 10 30-8-4-7-14 0-8-3-16z" fill="#fff4e4" /></P>,
    body: () => <><path d="M26 140V120q2-30 34-30t34 30V140z" fill="#d9622b" /><path d="M46 92h28l-14 24z" fill="#fff4e4" /></>,
    head: () => <><P c="c-ear l" o={[34, 34]}><path d="M20 46l4-34 26 20z" fill="#e8743b" /><path d="M28 36l2-14 12 9z" fill="#5b2c1a" /></P><P c="c-ear r" o={[86, 34]}><path d="M100 46l-4-34-26 20z" fill="#e8743b" /><path d="M92 36l-2-14-12 9z" fill="#5b2c1a" /></P><path d="M60 26q42 0 42 28-4 14-20 22l-22 18-22-18Q22 68 18 54q0-28 42-28z" fill="#e8743b" /><path d="M18 54q20-6 30 12l12 28-22-18Q22 68 18 54zM102 54q-20-6-30 12L60 94l22-18q16-8 20-22z" fill="#fff4e4" /></>,
    over: () => <><circle cx="60" cy="88" r="5.500" fill={INK} /><P c="x-patch" o={[45, 42]}><path d="M27 47l34-9" stroke={INK} stroke-width="3" /><path d="M34 47q11-5 20 2 0 13-10 13T34 47z" fill={INK} /><path d="M38 50q4-2 8-1" {...pen('#5b6a8c', 2)} /></P><P c="c-hat" o={[60, 32]}><path d="M22 32Q60 0 98 32q-38-10-76 0z" fill="#2c3f6b" /><path d="M34 26Q60 4 86 26" {...pen('#f5b52e', 3)} /><path d="M84 22q14-14 22-8-6 12-20 12z" fill="#ef6351" /></P></> },
  rabbit: { bg: '#ffe09a', habit: 1300, neck: [60, 94], face: { x: [46, 74], y: 64, r: 5.6, blush: [36, 84, 76],
      own: (m) => <><g class="c-mouth">{m === 'cheer' ? <><path d="M50 80q10 3 20 0 0 14-10 14t-10-14z" fill="#7c2438" stroke={INK} stroke-width="2.200" /><path d="M55 81h10v6q-5 2-10 0z" fill="#fff" /></> : m === 'oops' ? <ellipse cx="60" cy="85" rx="4" ry="5" fill="#7c2438" stroke={INK} stroke-width="2" /> : <><path d={m === 'sad' ? 'M60 78v4M52 85q8-5 16 0' : 'M60 78v4M52 81q8 5 16 0'} {...pen(INK, 2.4)} />{m !== 'sad' && <><path d="M54.500 83h11v7q-5.500 3-11 0z" fill="#fff" stroke={INK} stroke-width="2" /><path d="M60 83v8" stroke={INK} stroke-width="1.600" /></>}</>}</g><P c="c-open" o={[60, 80]}><path d="M51 80q9 3 18 0 0 13-9 13t-9-13z" fill="#7c2438" stroke={INK} stroke-width="2.200" /><path d="M55 81h10v5q-5 2-10 0z" fill="#fff" /></P></> }, arms: { c: '#e9e2ea', w: 13 },
    body: () => <><path d="M28 140V120q2-28 32-28t32 28V140z" fill="#e9e2ea" /><path d="M46 140V120q0-14 14-14t14 14V140z" fill="#fff" /></>,
    head: () => <><P c="c-ear l" o={[48, 48]}><path d="M44 50Q24 8 38 4q14-2 18 40z" fill="#e9e2ea" /><path d="M46 42Q34 14 41 12q7 0 9 28z" fill="#f4b3c0" /></P><P c="c-ear r" o={[72, 48]}><path d="M76 50Q96 8 82 4 68 2 64 44z" fill="#e9e2ea" /><path d="M74 42q12-28 5-30-7 0-9 28z" fill="#f4b3c0" /></P><ellipse cx="60" cy="68" rx="33" ry="30" fill="#f7f2f6" /></>,
    over: () => <P c="c-nose" o={[60, 75]}><path d="M55.500 73h9l-4.500 5z" fill="#e5727f" /></P>,
    front: () => <><path d="M40 98q20 10 40 0l4 8q-24 12-48 0z" fill="#3aa17e" /><path d="M72 106l14 12-12 2-8-12z" fill="#2a8064" /></> },
  otter: { bg: '#a9dcd6', habit: 2200, neck: [60, 92], face: { x: [45, 75], y: 52, mouth: [60, 75, 9, 6] }, arms: { c: '#80583e', w: 12 },
    body: () => <><path d="M26 140V120q0-34 34-34t34 34V140z" fill="#80583e" /><path d="M42 140V120q2-22 18-22t18 22V140z" fill="#e7cfae" /></>,
    head: () => <><P c="c-ear l" o={[33, 42]}><circle cx="29" cy="40" r="9" fill="#80583e" /><circle cx="29" cy="41" r="4" fill="#5e3d29" /></P><P c="c-ear r" o={[87, 42]}><circle cx="91" cy="40" r="9" fill="#80583e" /><circle cx="91" cy="41" r="4" fill="#5e3d29" /></P><ellipse cx="60" cy="56" rx="36" ry="32" fill="#9a6c4c" /><ellipse cx="60" cy="70" rx="25" ry="17" fill="#f0dcc0" /><path d="M42 32q8-6 18-6" {...pen('#b98a66', 4)} /></>,
    over: () => <><P c="c-nose" o={[60, 64]}><path d="M51 61q9-5 18 0-2 8-9 8t-9-8z" fill={INK} /><path d="M55 62q3-1.500 6-1" stroke="#fff" stroke-width="1.500" opacity=".7" fill="none" /></P><g class="c-whisk" {...pen(INK, 2)}><path d="M24 66l13 2M23 74l14-1M96 66l-13 2M97 74l-14-1" /></g></>,
    front: () => <P c="x-shell" o={[60, 108]}><path d="M60 98q-14-2-16 10l16 10 16-10q-2-12-16-10z" fill="#f59f86" stroke="#c9583c" stroke-width="2.400" stroke-linejoin="round" /><path d="M60 98v20M52 100l5 16M68 100l-5 16" stroke="#c9583c" stroke-width="1.800" /></P> },
  deer: { bg: '#f3c79f', habit: 2600, poke: 2200, neck: [60, 96], face: { x: [44, 76], y: 58, r: 5.6, mouth: [60, 86, 6, 4] }, arms: { c: '#b87545', w: 12, tip: '#6b4326' },
    body: () => <><path d="M28 140V120q2-28 32-28t32 28V140z" fill="#b87545" /><path d="M46 140V120q2-18 14-18t14 18V140z" fill="#fbeedb" /></>,
    head: () => <><path d="M42 30Q24 26 24 6M34 25q-12 0-16-10M78 30q18-4 18-24M86 25q12 0 16-10" {...pen('#8a5a34', 5.5)} /><g class="x-bloom">{[[24, 7, '#f48fb1'], [18, 15, '#fff'], [96, 7, '#fff'], [102, 15, '#f48fb1'], [36, 26, '#ffd166'], [84, 26, '#ffd166']].map(([x, y, c]) => <P c="x-petal" o={[+x, +y]}><circle cx={x} cy={y} r="5.500" fill={c as string} stroke="#d9789a" stroke-width="1" /><circle cx={x} cy={y} r="2" fill="#f5b52e" /></P>)}</g><P c="c-ear l" o={[32, 54]}><path d="M34 50Q10 44 8 56q10 14 28 10z" fill="#c98653" /><path d="M28 54q-10-2-13 2 6 6 14 4z" fill="#f3c9a8" /></P><P c="c-ear r" o={[88, 54]}><path d="M86 50q24-6 26 6-10 14-28 10z" fill="#c98653" /><path d="M92 54q10-2 13 2-6 6-14 4z" fill="#f3c9a8" /></P><path d="M60 26q30 0 30 30 0 14-10 26-6 14-20 14t-20-14Q30 70 30 56q0-30 30-30z" fill="#d79a66" /><ellipse cx="60" cy="82" rx="16" ry="12" fill="#fbeedb" /><circle cx="54" cy="36" r="2.600" fill="#fbeedb" /><circle cx="66" cy="36" r="2.600" fill="#fbeedb" /><circle cx="60" cy="43" r="2.600" fill="#fbeedb" /></>,
    over: (m) => <>{m !== 'cheer' && m !== 'sleep' && <path class="c-lash" d="M37 53l-4-4M83 53l4-4" {...pen(INK, 2.6)} />}<P c="c-nose" o={[60, 77]}><ellipse cx="60" cy="77" rx="7" ry="5" fill={INK} /><ellipse cx="58" cy="75" rx="2" ry="1.100" fill="#fff" opacity=".7" /></P></>,
    front: () => <path d="M46 105l14 6 14-6-3 12-11-4-11 4z" fill="#3f7f5a" stroke="#2c5f42" stroke-width="1.500" stroke-linejoin="round" /> },
  wolf: { bg: '#4b5d8c', habit: 1900, poke: 1800, neck: [60, 96], face: { x: [45, 75], y: 61, r: 2.9, white: 7, line: '#26304a', brow: 13, shape: (x, k) => <path d={k ? 'M84 56l-16 5q3 7 9 6t7-11z' : 'M36 56l16 5q-3 7-9 6t-7-11z'} fill="#ffd166" stroke={INK} stroke-width="2.400" />,
      own: (m) => <><g class="c-mouth">{m === 'cheer' ? <path d="M52 91q8 2 16 0-1 9-8 9t-8-9z" fill="#7c2438" stroke={INK} stroke-width="2" /> : m === 'oops' ? <ellipse cx="60" cy="94" rx="3" ry="3.600" fill="#7c2438" stroke={INK} stroke-width="1.600" /> : <path d={m === 'sad' ? 'M60 89v2M53 95q7-4 14 0' : 'M60 89v2M53 92q7 5 14 0'} {...pen(INK, 2.4)} />}</g><P c="c-open" o={[60, 91]}><path d="M52 91q8 2 16 0-1 9-8 9t-8-9z" fill="#7c2438" stroke={INK} stroke-width="2" /></P></> }, arms: { c: '#7d8aa1', w: 13, tip: '#dfe4ee' },
    back: () => <><circle class="x-moon" cx="94" cy="24" r="13" fill="#fbe7a8" /><circle cx="90" cy="21" r="2.500" fill="#e8cf86" /><circle cx="98" cy="28" r="1.800" fill="#e8cf86" /><circle cx="16" cy="20" r="1.500" fill="#fff" /><circle cx="30" cy="8" r="1.200" fill="#fff" /></>,
    body: () => <><path d="M20 140V120l8-28 32-4 32 4 8 28V140z" fill="#6f7c93" /><path d="M44 140V120l6-18 10 6 10-6 6 18V140z" fill="#dfe4ee" /></>,
    head: () => <><P c="c-ear l" o={[36, 40]}><path d="M22 48l2-38 26 22z" fill="#7d8aa1" /><path d="M30 36l1-15 12 11z" fill="#3a4358" /></P><P c="c-ear r" o={[84, 40]}><path d="M98 48l-2-38-26 22z" fill="#7d8aa1" /><path d="M90 36l-1-15-12 11z" fill="#3a4358" /></P><path d="M60 26q36 0 40 26l8 14-16 4 2 10-16 0-18 18-18-18-16 0 2-10-16-4 8-14q4-26 40-26z" fill="#8f9cb3" /><path d="M22 60q22-4 30 14l8 24-18-18-16 0 2-10-10-4zM98 60q-22-4-30 14l-8 24 18-18 16 0-2-10 10-4z" fill="#eef1f6" /><path d="M53 74h14l-3 24h-8z" fill="#eef1f6" /></>,
    over: () => <P c="c-nose" o={[60, 84]}><path d="M53 81h14l-7 8z" fill={INK} /></P>,
    front: () => <g class="x-howl" {...pen('#cdd9f5', 3)}><path d="M42 20q-8-8-4-16M34 26q-14-10-8-24M52 14q-4-6 0-11" /></g> },
  owl: { bg: '#f0d6a2', habit: 2200, neck: [60, 78], face: { x: [44, 76], y: 55, r: 6.5, white: 9, brow: 18, shape: (x) => <circle cx={x - (x < 60 ? 1 : -1)} cy="54" r="14" fill="#fff" />,
      own: (m) => <><P c="c-low" o={[60, 68]}><path d={m === 'cheer' ? 'M54 68h12l-6 15z' : 'M55 68h10l-5 9z'} fill="#c97c14" /></P><path d="M53 65q7-3 14 0l-7 11z" fill="#f2a530" stroke="#b8730d" stroke-width="1.500" stroke-linejoin="round" /></> }, arms: { c: '#5f3f2a', w: 17, x: 25, y: 94 },
    body: () => <><path d="M22 140V120q-4-50 38-50t38 50V140z" fill="#7a5238" /><path d="M42 140V120q0-34 18-34t18 34V140z" fill="#e8cfa4" /><path d="M48 98l6 5 6-5 6 5 6-5M48 110l6 5 6-5 6 5 6-5" {...pen('#a87a4e', 3)} /></>,
    head: () => <><P c="c-ear l" o={[34, 34]}><path d="M22 52q0-26 2-36 14 4 22 14z" fill="#7a5238" /></P><P c="c-ear r" o={[86, 34]}><path d="M98 52q0-26-2-36-14 4-22 14z" fill="#7a5238" /></P><path d="M22 60q-2-30 38-32 40 2 38 32-6 28-38 28T22 60z" fill="#8f6545" /><circle cx="43" cy="54" r="19" fill="#f6e4c0" /><circle cx="77" cy="54" r="19" fill="#f6e4c0" /></>,
    over: () => <><g fill="none" stroke="#c9962f" stroke-width="4"><circle cx="43" cy="54" r="14" /><circle cx="77" cy="54" r="14" /><path d="M57 52q3-3 6 0" /></g><path class="x-glint" d="M35 60l12-14M69 60l12-14" {...pen('#fff', 4)} /><P c="c-hat" o={[60, 30]}><path d="M44 22v9q16 8 32 0v-9z" fill="#2c3450" /><path d="M60 6l32 11-32 11-32-11z" fill="#39435f" /><path d="M60 17l24 5v11" {...pen('#f5b52e', 2.5)} /><circle cx="84" cy="35" r="3.500" fill="#f5b52e" /></P></>,
    front: () => <><path d="M46 90l14 6 14-6v11l-14-5-14 5z" fill="#b23a48" /><circle cx="60" cy="96" r="3" fill="#8b2a37" /></> },
  dragon: { bg: '#3d2b56', habit: 2600, poke: 1300, neck: [60, 94], face: { x: [44.5, 75.5], y: 57, r: 4, slit: true, white: 8, line: '#4a1712', brow: 14, brows: true, shape: (x, k) => <path d={k ? 'M86 50l-18 5q2 9 9 8t9-13z' : 'M34 50l18 5q-2 9-9 8t-9-13z'} fill="#ffe27a" stroke={INK} stroke-width="2.600" />, mouth: [60, 80, 13, 7] }, arms: { c: '#b8402f', w: 14, tip: '#f3dba3' },
    back: () => <g fill="#8e2c24" stroke="#6d1f1a" stroke-width="2" stroke-linejoin="round"><P c="x-wing l" o={[34, 96]}><path d="M34 100Q24 70 2 60q4 12 0 20 6 2 6 12 8 0 10 10z" /></P><P c="x-wing r" o={[86, 96]}><path d="M86 100q10-30 32-40-4 12 0 20-6 2-6 12-8 0-10 10z" /></P></g>,
    body: () => <><path d="M20 140V120q2-36 40-36t40 36V140z" fill="#b8402f" /><path d="M42 140V120q0-26 18-26t18 26V140z" fill="#f6c667" /><path d="M46 104h28M45 113h30" stroke="#cf8a35" stroke-width="3" /></>,
    head: () => <><path d="M36 32Q18 26 20 4q14 6 26 22zM84 32q18-6 16-28-14 6-26 22z" fill="#f3dba3" /><path d="M24 14l6-2M27 20l7-3M96 14l-6-2M93 20l-7-3" {...pen('#cfae6c', 2.4)} /><P c="c-ear l" o={[26, 54]}><path d="M26 50L8 44l6 14-8 8 18 4z" fill="#8e2c24" /></P><P c="c-ear r" o={[94, 54]}><path d="M94 50l18-6-6 14 8 8-18 4z" fill="#8e2c24" /></P><path d="M60 20q38 0 38 34 0 12-10 18-2 20-28 20T32 72Q22 66 22 54q0-34 38-34z" fill="#d4553f" /><path d="M60 14l7 13H53zM60 26l6 11H54z" fill="#f3a93c" /><path d="M49 88q11 22 22 0-11 6-22 0z" fill="#f3dba3" /><ellipse cx="60" cy="76" rx="24" ry="14" fill="#e88163" /></>,
    over: () => <><circle cx="51" cy="71" r="2.600" fill={INK} /><circle cx="69" cy="71" r="2.600" fill={INK} /><path d="M48 82l3 6 3-4M72 82l-3 6-3-4" fill="#fff" /><g class="x-smoke" fill="#d9cfe8"><P c="x-puff" o={[50, 66]}><circle cx="48" cy="64" r="5" /></P><P c="x-puff" o={[70, 66]}><circle cx="72" cy="64" r="5" /></P><P c="x-puff" o={[60, 60]}><circle cx="60" cy="60" r="4" /></P></g></>,
    front: () => <P c="x-flame" o={[60, 84]}><path d="M60 82q22 6 14 30-4-6-7-4 0 8-7 12-7-4-7-12-3-2-7 4-8-24 14-30z" fill="#ff9a3c" /><path d="M60 88q11 5 7 18-3-3-7 6-4-9-7-6-4-13 7-18z" fill="#ffe27a" /></P> },
};
/** One of the friends. `mood` changes face and posture, `talk` moves the mouth, `bare` leaves out the coloured tile so that it can stand in a scene. Whoever jumps may look out over the top of the tile. */
export function Critter({ kind, size = 72, round = true, class: cls, mood = 'happy', talk, bare, wear }: { kind: string; size?: number | string; round?: boolean; class?: string; mood?: Mood; talk?: boolean; bare?: boolean; /** Something on the head, for the theatre. */ wear?: ComponentChildren }) {
  const a = A[kind] ?? A.ladybird, f = a.face, ref = useSeen<SVGSVGElement>();
  return (
    <svg ref={ref} viewBox="0 0 120 120" width={size} height={size} class={`rig ${kind} m-${mood} ${bare ? 'bare' : ''} ${wee(size)} ${cls ?? ''}`} data-cast="" data-habit={mood === 'happy' || mood === 'think' ? a.habit : undefined} data-poke={a.poke} data-sleep={mood === 'sleep' ? '' : undefined} data-talk={talk ? '' : undefined} aria-hidden="true" style={{ ...(round && !bare ? { overflow: 'visible', clipPath: 'inset(-36% 0 0 round 0 0 28% 28%)' } : {}), flex: 'none', display: 'block', '--neck': a.neck ? `${a.neck[0]}px ${a.neck[1]}px` : undefined }}>
      {!bare && <><rect width="120" height="120" rx={round ? 33.6 : 0} fill={a.bg} /><circle cx="60" cy="76" r="54" fill="#fff" opacity=".16" /></>}
      <g class="c-all"><g class="c-turn">{a.back?.()}<g class="c-body">{a.body()}</g>
        <g class="c-head"><g class="c-nod"><g class="c-bob">{a.head()}{f.blush && <Blush at={f.blush} />}<Eyes f={f} m={mood} /><Brows f={f} m={mood} /><Mouth f={f} m={mood} />{a.over?.(mood)}{wear}</g></g></g>
        {a.front?.()}{a.arms && <Arms {...a.arms} />}</g><Air f={f} m={mood} /></g>
    </svg>
  );
}

// ---- the player's bird ----
export const BODIES: { id: string; name: string; f: string; s: string; belly: string; cost: number }[] = [
  { id: 'indigo', name: 'Indigo', f: '#4d5f9a', s: '#36457a', belly: '#c9d4f2', cost: 0 },
  { id: 'teal', name: 'Teal', f: '#2f9488', s: '#1f6f66', belly: '#c9eee2', cost: 0 },
  { id: 'coral', name: 'Coral', f: '#ee7b62', s: '#cc5a42', belly: '#ffe2d3', cost: 0 },
  { id: 'plum', name: 'Plum', f: '#8a5fb5', s: '#68428f', belly: '#ecdcf8', cost: 0 },
  { id: 'gold', name: 'Sunny', f: '#f3b434', s: '#d08f16', belly: '#fff3cd', cost: 0 },
  { id: 'leaf', name: 'Leaf', f: '#71a84d', s: '#527f33', belly: '#e5f3cf', cost: 0 },
  { id: 'coal', name: 'Coal', f: '#40404e', s: '#2a2a36', belly: '#b9bac8', cost: 50 },
  { id: 'snow', name: 'Snow', f: '#eef3f7', s: '#c3d2de', belly: '#ffffff', cost: 50 },
];
interface Wear { id: string; name: string; cost: number; stars?: number; draw: () => ComponentChildren }
export const HATS: Wear[] = [
  { id: 'none', name: 'No hat', cost: 0, draw: () => null },
  { id: 'cap', name: 'Cap', cost: 15, draw: () => <><path d="M34 32q2-24 28-24t26 24z" fill="#ef6351" /><path d="M58 32h42q4 0 2-4-6-6-20-4z" fill="#c94634" /><circle cx="62" cy="8" r="3.4" fill="#fff" /></> },
  { id: 'beanie', name: 'Bobble hat', cost: 20, draw: () => <><path d="M34 30q0-24 27-24t27 24z" fill="#3a86c8" /><path d="M44 12q6 8 6 18M61 7v23M78 12q-6 8-6 18" stroke="#a7d4f5" stroke-width="4" fill="none" /><rect x="30" y="26" width="62" height="10" rx="5" fill="#f4f7fb" /><circle cx="61" cy="5" r="7" fill="#f4f7fb" /></> },
  { id: 'flower', name: 'Flower crown', cost: 25, draw: () => <><path d="M32 32q29-14 58 0" stroke="#4f9e55" stroke-width="6" fill="none" />{[36, 49, 62, 75, 88].map((x, i) => <g><circle cx={x} cy={[29, 24, 22, 24, 29][i]} r="7" fill={['#f48fb1', '#fff', '#ffd166', '#fff', '#f48fb1'][i]} /><circle cx={x} cy={[29, 24, 22, 24, 29][i]} r="2.8" fill={['#fff', '#f5b52e', '#ef6351', '#f5b52e', '#fff'][i]} /></g>)}</> },
  { id: 'party', name: 'Party hat', cost: 30, draw: () => <><path d="M44 32L62 0l18 32q-18 6-36 0z" fill="#7d4fb0" /><circle cx="60" cy="16" r="3" fill="#ffd166" /><circle cx="54" cy="27" r="3" fill="#5fe3c0" /><circle cx="69" cy="26" r="3" fill="#ff8fa3" /><circle cx="62" cy="1" r="5" fill="#ffd166" /></> },
  { id: 'explorer', name: 'Explorer', cost: 40, draw: () => <><ellipse cx="61" cy="30" rx="42" ry="8" fill="#b98a4c" /><path d="M38 29q0-24 23-24t23 24z" fill="#d6a865" /><path d="M38 25h46v5H38z" fill="#6b4a24" /></> },
  { id: 'chef', name: 'Chef', cost: 45, draw: () => <><path d="M40 32V18q-12-2-8-12 6-8 15-3 5-7 14-6 9-1 14 6 9-5 15 3 4 10-8 12v14z" fill="#fff" stroke="#c9d3df" stroke-width="2" /><path d="M40 26h42" stroke="#c9d3df" stroke-width="2.5" /></> },
  { id: 'pirate', name: 'Pirate', cost: 60, draw: () => <><path d="M22 32Q30 4 61 4t39 28q-39-12-78 0z" fill="#2b2f42" /><path d="M24 31q37-12 74 0" stroke="#f5b52e" stroke-width="3" fill="none" /><circle cx="61" cy="15" r="5" fill="#fff" /><path d="M54 24l14-5M54 19l14 5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" /></> },
  { id: 'wizard', name: 'Wizard', cost: 80, draw: () => <><path d="M40 30Q50 4 78-4q-4 16 6 34z" fill="#3b4cad" /><ellipse cx="62" cy="31" rx="38" ry="6.5" fill="#2c3a8a" /><path d="M58 15l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z" fill="#ffd166" /><circle cx="72" cy="12" r="2" fill="#ffd166" /></> },
  { id: 'astronaut', name: 'Astronaut', cost: 100, draw: () => <><circle cx="60" cy="48" r="44" fill="#cfe9ff" opacity=".28" /><circle cx="60" cy="48" r="44" fill="none" stroke="#f2f5fa" stroke-width="6" /><path d="M28 30q8-14 22-18" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8" /><path d="M96 14l10-10" stroke="#9fb0c6" stroke-width="3" /><circle cx="107" cy="4" r="4" fill="#ef6351" /></> },
  { id: 'crown', name: 'Golden crown', cost: 150, draw: () => <><path d="M36 32L32 6l14 12L61 0l15 18L90 6l-4 26q-25 6-50 0z" fill="#ffcf4a" stroke="#c98d12" stroke-width="2.4" stroke-linejoin="round" /><circle cx="61" cy="23" r="4.4" fill="#e5484d" /><circle cx="47" cy="25" r="3" fill="#3aa17e" /><circle cx="75" cy="25" r="3" fill="#3a86c8" /></> },
];
export const GLASSES: Wear[] = [
  { id: 'none', name: 'Nothing', cost: 0, draw: () => null },
  { id: 'round', name: 'Round specs', cost: 15, draw: () => <g fill="none" stroke="#6b4310" stroke-width="3.4"><circle cx="45" cy="48" r="13.5" /><circle cx="76" cy="48" r="13.5" /><path d="M58.500 47q2-2 4 0" /></g> },
  { id: 'star', name: 'Star shades', cost: 35, draw: () => <g fill="#f5b52e" stroke="#a86b08" stroke-width="2.4" stroke-linejoin="round" fill-opacity=".45">{[45, 76].map((x) => <path d={`M${x} 32l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z`} />)}</g> },
  { id: 'cool', name: 'Sunglasses', cost: 40, draw: () => <><path d="M31 42h28q0 18-14 18T31 42zM62 42h28q0 18-14 18T62 42z" fill="#1d2333" /><path d="M31 42h59" stroke="#1d2333" stroke-width="4" /><path d="M37 46l6 6M68 46l6 6" stroke="#8fa3cf" stroke-width="3" stroke-linecap="round" /></> },
  { id: 'mask', name: 'Hero mask', cost: 50, draw: () => <path d="M26 46q10-14 35-6 25-8 35 6-4 18-20 18-10 0-15-9-5 9-15 9-16 0-20-18z M45 41a8.500 8.500 0 1 0 .1 0z M76 41a8.500 8.500 0 1 0 .1 0z" fill="#e5484d" fill-rule="evenodd" /> },
  { id: 'goggles', name: 'Flying goggles', cost: 60, draw: () => <><path d="M22 44h76" stroke="#6b4310" stroke-width="7" /><circle cx="45" cy="48" r="14" fill="#a7e3f0" fill-opacity=".45" stroke="#c9962f" stroke-width="5" /><circle cx="76" cy="48" r="14" fill="#a7e3f0" fill-opacity=".45" stroke="#c9962f" stroke-width="5" /></> },
];
export const NECKS: Wear[] = [
  { id: 'none', name: 'Nothing', cost: 0, draw: () => null },
  { id: 'scarf-red', name: 'Red scarf', cost: 0, draw: () => <><path d="M30 82q30 16 60 0l3 9q-33 18-66 0z" fill="#e5533f" /><path d="M74 90l14 26-14 2-8-24z" fill="#c43f2d" /></> },
  { id: 'scarf-stripe', name: 'Stripy scarf', cost: 15, draw: () => <><path d="M30 82q30 16 60 0l3 9q-33 18-66 0z" fill="#3aa17e" /><path d="M42 88l-3 9M56 91l-1 10M70 90l2 10M82 86l4 8" stroke="#fff" stroke-width="4" /><path d="M74 90l14 26-14 2-8-24z" fill="#2a8064" /></> },
  { id: 'bow', name: 'Bow tie', cost: 20, draw: () => <><path d="M60 92l-20-10v20zM60 92l20-10v20z" fill="#7d4fb0" /><circle cx="60" cy="92" r="5" fill="#5b3585" /></> },
  { id: 'bandana', name: 'Bandana', cost: 25, draw: () => <><path d="M28 82q32 16 64 0L62 116z" fill="#f5a524" /><circle cx="50" cy="95" r="2.6" fill="#fff" /><circle cx="62" cy="103" r="2.6" fill="#fff" /><circle cx="72" cy="94" r="2.6" fill="#fff" /></> },
  { id: 'medal', name: 'Medal', cost: 50, draw: () => <><path d="M38 84l22 20 22-20" stroke="#3a86c8" stroke-width="6" fill="none" /><circle cx="60" cy="107" r="10" fill="#ffcf4a" stroke="#c98d12" stroke-width="2.5" /><path d="M60 101l1.800 4 4.200.4-3 3 1 4-4-2-4 2 1-4-3-3 4.200-.4z" fill="#c98d12" /></> },
  { id: 'cape', name: 'Hero cape', cost: 90, draw: () => <><path d="M30 82q30 14 60 0l4 7q-34 16-68 0z" fill="#e5484d" /><circle cx="60" cy="94" r="6" fill="#ffcf4a" /></> },
];
export const SCENES: { id: string; name: string; cost: number; draw: () => ComponentChildren }[] = [
  { id: 'sky', name: 'Blue sky', cost: 0, draw: () => <><rect width="120" height="120" fill="#bfe3f2" /><path d="M8 34q2-10 12-8 6-10 16-2 10 0 8 10zM84 22q2-8 10-6 8-6 14 2 8 0 6 8z" fill="#fff" opacity=".85" /></> },
  { id: 'meadow', name: 'Meadow', cost: 15, draw: () => <><rect width="120" height="120" fill="#d9efc6" /><path d="M0 84q30-22 60-6t60-8v50H0z" fill="#8cc36c" /><circle cx="16" cy="94" r="4" fill="#fff" /><circle cx="104" cy="88" r="4" fill="#ffd166" /></> },
  { id: 'sunset', name: 'Sunset', cost: 20, draw: () => <><rect width="120" height="120" fill="#ffcf9e" /><circle cx="92" cy="40" r="20" fill="#ff8f5e" /><path d="M0 90q40-20 120-6v36H0z" fill="#d76a6a" /></> },
  { id: 'snowy', name: 'Snowy hill', cost: 25, draw: () => <><rect width="120" height="120" fill="#b7d0ea" /><path d="M0 88q50-24 120 0v32H0z" fill="#fff" />{[[14, 20], [40, 12], [100, 18], [108, 54], [12, 60]].map(([x, y]) => <circle cx={x} cy={y} r="3" fill="#fff" />)}</> },
  { id: 'night', name: 'Starry night', cost: 40, draw: () => <><rect width="120" height="120" fill="#2c3666" /><circle cx="98" cy="22" r="10" fill="#fbe7a8" />{[[14, 18], [30, 44], [12, 72], [104, 56], [60, 6], [110, 90]].map(([x, y]) => <circle cx={x} cy={y} r="2" fill="#fff" />)}</> },
  { id: 'rainbow', name: 'Rainbow', cost: 60, draw: () => <><rect width="120" height="120" fill="#dff2fb" />{['#ef6351', '#f5a524', '#ffe066', '#71a84d', '#3a86c8', '#7d4fb0'].map((c, i) => <circle cx="60" cy="96" r={78 - i * 7} fill="none" stroke={c} stroke-width="7.500" />)}</> },
  { id: 'castle', name: 'Castle', cost: 80, draw: () => <><rect width="120" height="120" fill="#cfd8f0" /><path d="M4 120V40h8v8h8v-8h8v80zM92 120V40h8v8h8v-8h8v80z" fill="#8b96bd" /><path d="M16 40V22l12 6-12 6M104 40V22l12 6-12 6" fill="#ef6351" stroke="#5c6791" stroke-width="2" /></> },
];
const BIRD: Face = { x: [45, 76], y: 48, r: 6, brow: 11 };
/** Pip, and every player's own bird. Without the round picture it stands on its own feet, and can walk and fly. */
export function Bird({ outfit, size = 96, round = true, mood = 'happy', class: cls, talk, move, wear }: { outfit: Outfit; size?: number | string; round?: boolean; mood?: Mood; class?: string; talk?: boolean; move?: 'walk' | 'fly'; wear?: ComponentChildren }) {
  const b = BODIES.find((x) => x.id === outfit.body) ?? BODIES[0], ref = useSeen<SVGSVGElement>();
  const get = (l: Wear[], id: string) => (l.find((x) => x.id === id) ?? l[0]).draw();
  const bg = SCENES.find((x) => x.id === outfit.bg) ?? SCENES[0], pale = b.id === 'snow' ? '#a9bccc' : '';
  return (
    <svg ref={ref} viewBox="0 0 120 120" width={size} height={size} class={`rig bird m-${mood} ${round ? '' : 'bare'} ${move ? 'v-' + move : ''} ${wee(size)} ${cls ?? ''}`} data-cast="" data-habit={(mood === 'happy' || mood === 'think') && !move ? 1700 : undefined} data-sleep={mood === 'sleep' || move ? '' : undefined} data-talk={talk ? '' : undefined} aria-hidden="true" style={{ borderRadius: round ? '28%' : 0, overflow: round ? 'hidden' : 'visible', flex: 'none', display: 'block', '--neck': '60px 88px' }}>
      {round && bg.draw()}
      <g transform={round ? 'translate(0 6)' : 'translate(9.600 6) scale(.84)'}><g class="c-all"><g class="c-turn">
        {outfit.neck === 'cape' && <P c="c-cape" o={[60, 84]}><path d={round ? 'M30 84L8 116h104L90 84z' : 'M32 82Q22 108 6 122q18 6 30-2 24 10 48 0 12 8 30 2Q98 108 88 82z'} fill="#c23338" /></P>}
        {!round && <><P c="c-tail" o={[34, 112]}><path d="M38 106L14 114q-3 3 1 5-5 2-2 6l30-3z" fill={b.s} /></P><g class="c-feet" {...pen('#e0901f', 5)}><g class="c-foot l"><path d="M48 122v8M40 133l8-4 8 4M48 129v5" /></g><g class="c-foot r"><path d="M73 122v8M65 133l8-4 8 4M73 129v5" /></g></g></>}
        <g class="c-body">{round ? <><path d="M24 140V120q-4-46 36-46t36 46V140z" fill={b.f} /><path d="M40 140V120q0-32 20-32t20 32V140z" fill={b.belly} /></> : <><path d="M60 72c24 0 37 16 37 34 0 15-15 22-37 22s-37-7-37-22c0-18 13-34 37-34z" fill={b.f} /><path d="M60 88c15 0 22 10 22 21 0 11-9 16-22 16s-22-5-22-16c0-11 7-21 22-21z" fill={b.belly} /></>}<path d="M52 104q4 4 8 0 4 4 8 0M56 113q4 4 8 0" {...pen(pale || b.f, 2)} opacity=".35" /></g>
        <g class="c-head"><g class="c-nod"><g class="c-bob">
          <P c="c-crest" o={[62, 18]}><path d="M52 20q2-14 14-16-4 6-2 10 6-4 12 0-8 2-10 8z" fill={b.s} /></P>
          <circle cx="60" cy="50" r="36" fill={b.f} /><path d="M60 14a36 36 0 0 1 0 72q26-34 0-72z" fill={b.s} opacity=".35" /><path d="M36 30q6-9 16-11" {...pen('#fff', 4)} opacity=".22" /><path d="M60 82q-26 0-27-26 0-16 13-16 10 0 14 10 4-10 14-10 13 0 13 16-1 26-27 26z" fill={b.belly} />
          <g class="c-cheek" fill="#ff8a7a"><ellipse cx="39" cy="63" rx="5" ry="3.200" /><ellipse cx="82" cy="63" rx="5" ry="3.200" /></g>
          <Eyes f={BIRD} m={mood} /><Brows f={BIRD} m={mood} />
          <path d="M51 60h19l-5 14h-9z" fill="#7c2438" /><P c="c-low" o={[60, 62]}><path d="M50 61q10.500 7 21 0L60.500 77z" fill="#d98a1c" stroke="#b8730d" stroke-width="2" stroke-linejoin="round" /></P><path d="M47 59q13-8 27 0-5 7-13.500 9.500Q52 66 47 59z" fill="#f2a530" stroke="#b8730d" stroke-width="2" stroke-linejoin="round" />
          <g class="w-eyes" key={'e' + outfit.eyes}>{get(GLASSES, outfit.eyes)}</g><g class="w-hat" key={'h' + outfit.hat}>{get(HATS, outfit.hat)}{wear}</g><Air f={BIRD} m={mood} /></g></g></g>
        <g class="w-neck" key={'n' + outfit.neck}>{get(NECKS, outfit.neck)}</g>
        {[0, 1].map((k) => <P c={`c-arm ${k ? 'r' : 'l'}`} o={[k ? 89 : 31, 88]}><P c="c-wave" o={[k ? 89 : 31, 88]}><g transform={k ? 'translate(120 0) scale(-1 1)' : undefined}><path d="M34 84Q14 92 14 116q0 7 7 5 16-6 20-28z" fill={b.s} /><path d="M20 113q8-5 12-14M17 105q8-4 12-10" {...pen(b.f, 2.4)} opacity=".6" /></g></P></P>)}
      </g></g></g>
    </svg>
  );
}
export const PIP: Outfit = { body: 'indigo', hat: 'none', eyes: 'none', neck: 'scarf-red', bg: 'sky' };
