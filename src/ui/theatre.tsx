// The stage of the treetop theatre. It shows one Snap of a play (core/stageplay.ts) and moves everybody from where they were to where they are now.
// The layout is worked out here in pixels, because the camera, the bubbles and the people have to agree on it. Only transform and opacity move.
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Fx, Member, Snap } from '../core/stageplay';
import { FRIENDS } from '../core/stageplay';
import { sqOf } from '../core/chess';
import { botById } from '../content/bots';
import { Backdrop } from '../content/worlds';
import { Bird, Critter, PIP, Eyes, Brows, Mouth, P, pen, type Face, type Mood } from './critters';
import { Piece } from './pieces';
import { act, calm, useSeen } from './motion';
import { Hat, PLACES, PROPS } from './props';

// ---- where everything is ----
export interface Geo { W: number; H: number; wide: boolean; top: number; lip: number; /** Where the painted cloth meets the floor. */ back: number; sq: number; bx: number; by: number; /** Size of a friend, and the line they stand on: with the board on the stage, and without. */ size: [number, number]; line: [number, number] }
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export function geo(W: number, H: number): Geo {
  const wide = W / H > 1.12, top = Math.round(clamp(H * 0.07, 24, 46)), lip = Math.round(clamp(H * 0.05, 17, 30)), strip = wide ? clamp(H * 0.09, 14, 60) : clamp(H * 0.24, 78, 210), gap = clamp(H * 0.03, 8, 26);
  const sq = Math.floor(Math.min((W - (wide ? W * 0.38 : 26)) / 8, (H - top - gap - lip - strip) / 8)), by = Math.round(H - lip - strip - sq * 8 - (wide ? 0 : Math.max(0, H - top - gap - lip - strip - sq * 8) * 0.5));
  const wing = (W - sq * 8) / 2;
  return { W, H, wide, top, lip, back: H - lip - (wide ? H * 0.2 : strip * 0.86), sq, bx: Math.round((W - sq * 8) / 2), by, size: [wide ? Math.min(wing * 0.82, H * 0.46) : Math.min(strip * 1.04, W * 0.31), Math.min(H * 0.42, W * (wide ? 0.24 : 0.36))], line: [H - lip - (wide ? H * 0.05 : 5), H - lip - H * 0.07] };
}
interface Spot { x: number; y: number; k: number; z: number }
const middleOf = (g: Geo, sq: string, flip: boolean) => { const s = sqOf(sq), c = s & 7, r = s >> 3; return { x: g.bx + ((flip ? 7 - c : c) + 0.5) * g.sq, y: g.by + ((flip ? r : 7 - r) + 0.5) * g.sq, row: flip ? r : 7 - r }; };
/** On a wide stage the friends stand beside the board and not in front of it. */
const across = (g: Geo, x: number, size: number, board: boolean) => { if (!board || !g.wide) return clamp((x / 100) * g.W, x < 0 ? -999 : size * 0.44, x > 100 ? 9999 : g.W - size * 0.44); const h = size * 0.46, a = g.bx - h, b = g.bx + g.sq * 8 + h; return x < 50 ? Math.min(h, a) + (Math.max(a, h) - Math.min(h, a)) * (x / 46) : b + Math.max(0, g.W - h - b) * ((x - 54) / 46); };
function spotOf(m: Member, g: Geo, s: Snap): Spot {
  if (m.sq) { const c = middleOf(g, m.sq, s.flip), man = m.kind === 'man'; return { x: c.x, y: c.y + g.sq * (man ? 0.5 : 0.44), k: man ? m.big : (g.sq * (PROPS[m.kind] ? 0.9 : 1.02) / 120) * m.big, z: 20 + c.row * 2 + (man ? 0 : 1) }; }
  const n = s.board ? 0 : 1, size = g.size[n], back = m.back ? g.back + (g.H - g.back) * 0.16 : g.line[n];
  return { x: across(g, m.x, size, s.board && !m.back), y: back, k: m.kind === 'man' ? ((size * 0.86) / g.sq) * m.big : (size / 120) * m.big * (m.back && !s.board ? 1.1 : 1), z: m.back ? 4 : 40 };
}
/** Everything has its own box, with the middle of the bottom edge on the spot. */
const boxOf = (m: Member, g: Geo) => (m.kind === 'man' ? [g.sq, g.sq] : PROPS[m.kind] ? [PROPS[m.kind].w, PROPS[m.kind].h] : [120, 120]);
const css = (p: { x: number; y: number; k: number }) => `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${p.k.toFixed(3)})`;
function awayFrom(m: Member, at: Spot, g: Geo, w: number, h: number): Spot {
  const r = w * at.k; switch (m.way) {
    case 'left': return { ...at, x: -r }; case 'right': return { ...at, x: g.W + r }; case 'top': case 'lift': return { ...at, y: -12 }; case 'trap': return { ...at, y: g.H + h * at.k + 10 }; default: return { ...at, k: 0.01 };
  }
}

// ---- a piece that is alive ----
const EYES: Face[] = [[0, 0, 0, 0], [50, 34, 5.8, 5], [0, 0, 0, 0], [50, 43, 6.4, 5.4], [50, 50, 6.4, 5.6], [50, 44, 6.6, 6], [50, 44, 6.8, 6]].map(([x, y, w, d], k) => ({ x: [x - w - 0.4, x + w + 0.4], y, r: 3.3, white: w, brow: w + 3, brows: false, line: undefined, mouth: [x, y + w + (k === 1 ? 2.6 : 3.4), d, 4] }));
const INKY = ['#5a3a2e', '#2b1a48'], WHO = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
/** A chess piece with eyes that blink and look, a mouth that talks, and small hands. */
function Man({ p, mood, talk, wear, star }: { p: number; mood: Mood; talk: boolean; wear: string; star: boolean }) {
  const ref = useSeen<SVGSVGElement>(), k = p & 7, ink = INKY[p >> 3], f = { ...EYES[k], line: p > 8 ? '#fff8ea' : ink, lips: ink };
  return <svg ref={ref} viewBox="0 0 100 100" class={`rig man ${WHO[k]} bare m-${mood}`} data-cast="" data-sleep={mood === 'sleep' ? '' : undefined} data-talk={talk ? '' : undefined} aria-hidden="true"><g class="c-all"><g class="c-turn">
    <Piece p={p} set="friends" bare class={k === 2 ? 'horse' : 'plain'} />
    {star && <>{[36, 64].map((x, i) => <P c={`c-arm ${i ? 'r' : 'l'}`} o={[x, 63]}><P c="c-wave" o={[x, 63]}><path d={`M${x} 63q${i ? 9 : -9} 3 ${i ? 7 : -7} 13`} {...pen(p > 8 ? '#2b1a48' : '#5a3a2e', 8)} /><path d={`M${x} 63q${i ? 9 : -9} 3 ${i ? 7 : -7} 13`} {...pen(p > 8 ? '#8d6dbd' : '#ffe9cf', 4)} /></P></P>)}</>}
    {k === 2 ? <><P c="c-eye" o={[44, 32]}>{mood === 'sleep' || mood === 'cheer' ? <><circle cx="44" cy="32" r="5.400" fill={p > 8 ? '#7a5ca8' : '#fff6e6'} /><path d={mood === 'cheer' ? 'M39 34q5-7 10 0' : 'M39 31q5 6 10 0'} {...pen(p > 8 ? '#fff8ea' : ink, 2.8)} /></> : <><circle cx="44" cy="32" r="6.200" fill="#fff" stroke={ink} stroke-width="1.800" /><g class="c-pup"><circle cx="43" cy="32" r="3.400" fill="#22304a" /><circle cx="44" cy="30.800" r="1.200" fill="#fff" /></g></>}</P>{(mood === 'oops' || mood === 'sad') && <path d={mood === 'sad' ? 'M37 24q6-1 11-5' : 'M37 20q6-4 12-1'} {...pen(p > 8 ? '#fff8ea' : ink, 2.6)} />}<g class="c-open"><path d="M23 44q7 5 13-2-1 11-8 11-4-2-5-9z" fill="#7c2438" stroke={ink} stroke-width="2" /></g></>
      : <><Eyes f={f} m={mood} /><Brows f={f} m={mood} /><Mouth f={f} m={mood} /></>}
    {mood === 'sleep' && <g class="c-zzz" {...pen(p > 8 ? '#e9dcff' : '#4a5f94', 3)}>{[[70, 22, 9], [80, 9, 7], [88, -2, 5]].map(([x, y, s]) => <path d={`M${x} ${y}h${s}l${-s} ${s}h${s}`} />)}</g>}
    {wear && <Hat id={wear} who="" p={p} />}
  </g></g></svg>;
}
function Friend({ m, talk, walk }: { m: Member; talk: boolean; walk: boolean }) {
  const wear = m.wear ? <g key={m.wear} class="th-hat"><Hat id={m.wear} who={m.kind} /></g> : undefined;
  if (m.kind === 'pip') return <Bird outfit={PIP} size={120} round={false} mood={m.mood} talk={talk} move={walk ? 'walk' : undefined} wear={wear} />;
  const foot = FEET[m.kind] ?? '#8a6a4a';
  return <><svg class="th-feet" viewBox="0 0 120 20" width="120" height="20"><ellipse cx="42" cy="12" rx="17" ry="8" fill={foot} stroke="#22304a" stroke-width="2.400" /><ellipse cx="78" cy="12" rx="17" ry="8" fill={foot} stroke="#22304a" stroke-width="2.400" /></svg><Critter kind={botById(m.kind).animal} size={120} round={false} bare mood={m.mood} talk={talk} wear={wear} class="th-friend" /></>;
}
const FEET: Record<string, string> = { dot: '#2c3450', tumble: '#e8c9a2', waffles: '#fff3df', pebble: '#9ccf86', ziggy: '#8fdca0', marzipan: '#fff7ec', bramble: '#39404f', fizz: '#5b2c1a', juniper: '#fff', otis: '#5e3d29', maple: '#6b4326', sable: '#dfe4ee', quill: '#f2a530', ember: '#f3dba3' };

/** A thing on its own, as big as fits. */
export const Thing = ({ id, mood = 'happy', size }: { id: string; mood?: Mood; size: number | string }) => { const p = PROPS[id]; return <svg viewBox={`0 0 ${p.w} ${p.h}`} width={size} height={size} preserveAspectRatio="xMidYMax meet" aria-hidden="true">{p.art(mood)}</svg>; };

// ---- somebody on the stage ----
const DOING: Record<string, [Keyframe[], number]> = {
  hop: [[{ transform: 'scale(1.08,.86)', offset: 0.15 }, { transform: 'translateY(-26%) scale(.95,1.07)', offset: 0.5 }, { transform: 'scale(1.08,.88)', offset: 0.85 }], 520], jump: [[{ transform: 'scale(1.14,.74)', offset: 0.16 }, { transform: 'translateY(-70%) scale(.92,1.12)', offset: 0.5 }, { transform: 'scale(1.14,.78)', offset: 0.86 }], 760],
  hops: [[0.02, 0.35, 0.68].flatMap((t) => [{ transform: 'scale(1.08,.88)', offset: t }, { transform: 'translateY(-22%) scale(.96,1.06)', offset: t + 0.16 }]).concat([{ transform: 'scale(1.06,.9)', offset: 0.97 }]), 1150],
  spin: [[{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)', offset: 0.25 }, { transform: 'scaleX(1)', offset: 0.5 }, { transform: 'scaleX(-1)', offset: 0.75 }, { transform: 'scaleX(1)' }], 700], roll: [[{ transform: 'rotate(0)' }, { transform: 'translateY(-34%) rotate(180deg)', offset: 0.5 }, { transform: 'rotate(360deg)' }], 800],
  shake: [[-7, 7, -6, 6, -3].map((r, i) => ({ transform: `rotate(${r}deg)`, offset: 0.12 + i * 0.17 })), 640], nod: [[{ transform: 'scale(1.04,.92)', offset: 0.2 }, { transform: 'none', offset: 0.45 }, { transform: 'scale(1.04,.92)', offset: 0.65 }], 640],
  bow: [[{ transform: 'rotate(14deg) scale(1.03,.9)', offset: 0.35 }, { transform: 'rotate(14deg) scale(1.03,.9)', offset: 0.65 }], 1100], laugh: [[0, 1, 2, 3, 4, 5].map((i) => ({ transform: i % 2 ? 'translateY(0) scale(1.05,.94)' : 'translateY(-6%) rotate(-3deg)', offset: 0.08 + i * 0.16 })), 900],
  shiver: [Array.from({ length: 9 }, (_, i) => ({ transform: `translateX(${i % 2 ? -2.5 : 2.5}%)`, offset: 0.05 + i * 0.11 })), 620], push: [[{ transform: 'translateX(-10%) rotate(-7deg)', offset: 0.3 }, { transform: 'translateX(22%) rotate(9deg)', offset: 0.55 }], 700], pull: [[{ transform: 'translateX(10%) rotate(7deg)', offset: 0.3 }, { transform: 'translateX(-22%) rotate(-9deg)', offset: 0.55 }], 700],
  grow: [[{ transform: 'scale(.4)', offset: 0 }, { transform: 'scale(1.18)', offset: 0.6 }, { transform: 'scale(.96)', offset: 0.82 }], 620], sway: [[{ transform: 'rotate(-8deg)', offset: 0.25 }, { transform: 'rotate(8deg)', offset: 0.75 }], 1300], lean: [[{ transform: 'rotate(10deg)', offset: 0.25 }, { transform: 'rotate(10deg)', offset: 0.8 }], 1500], sigh: [[{ transform: 'scale(.97,1.05)', offset: 0.3 }, { transform: 'scale(1.05,.88)', offset: 0.7 }], 1300], bump: [[{ transform: 'translateY(-12%)', offset: 0.35 }, { transform: 'scale(1.1,.84)', offset: 0.6 }], 420],
};
export const ACTS = [...Object.keys(DOING), 'poke', 'habit'];
/** Ships take their time, and so does everything that floats in space. */
const SLOW: Record<string, number> = { ship: 2, camel: 2.2, sandwich: 1.6, woodpawn: 1.8 };
export type Orders = { current: Record<string, (what: string) => void> };
function Who({ m, g, s, talk, look, still, orders, tap }: { m: Member; g: Geo; s: Snap; talk: boolean; look: { x: number; y: number } | null; still: boolean; orders: Orders; tap: (id: string) => void }) {
  const out = useRef<HTMLDivElement>(null), inn = useRef<HTMLDivElement>(null), was = useRef<(Spot & { on: boolean; sq: string | null }) | null>(null), run = useRef<Animation | null>(null), [walk, setWalk] = useState(false);
  const [w, h] = boxOf(m, g), here = spotOf(m, g, s), to = m.on ? here : awayFrom(m, was.current ?? here, g, w, h), stand = m.on ? here : was.current ?? here;
  useLayoutEffect(() => {
    const el = out.current!, a = was.current ?? (m.on ? { ...awayFrom(m, here, g, w, h), on: false, sq: null } : null); was.current = { ...(m.on ? here : { ...stand }), on: m.on, sq: m.sq };
    el.style.transform = css(to); el.style.visibility = m.on ? '' : 'hidden'; if (!a || still || calm() || (a.on === m.on && Math.abs(a.x - here.x) + Math.abs(a.y - here.y) < 1 && Math.abs(a.k - here.k) < 0.004) || (!a.on && !m.on)) { if (still) { run.current?.cancel(); setWalk(false); } return; }
    const from = run.current?.playState === 'running' ? getComputedStyle(el).transform : css(a), end = css(to), man = m.kind === 'man', dx = to.x - a.x, dy = to.y - a.y, far = Math.hypot(dx, dy); let k: Keyframe[], ms = 500, delay = 0, step = false;
    const see = { visibility: 'visible' }, over = (up: number) => { const x = (a.x + to.x) / 2, y = Math.min(a.y, to.y) - up; return `translate(${x}px, ${y}px) scale(${Math.max(a.k, to.k)})`; };
    if (!m.on && m.way === 'taken') { ms = 720; delay = 170; const side = a.x > g.W / 2 ? 1 : -1; k = [{ transform: css(a), opacity: 1, easing: 'cubic-bezier(.2,.8,.5,1)' }, { transform: `translate(${a.x + side * g.sq * 0.9}px, ${a.y - g.sq * 1.3}px) scale(${a.k}) rotate(${side * 160}deg)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: `translate(${a.x + side * g.sq * 1.8}px, ${a.y + g.sq * 0.4}px) scale(${a.k * 0.5}) rotate(${side * 400}deg)`, opacity: 0 }]; }
    else if (m.way === 'puff' && a.on !== m.on) { ms = 420; k = m.on ? [{ transform: css({ ...to, k: 0.01 }) }, { transform: css({ ...to, k: to.k * 1.16 }), offset: 0.7 }, { transform: end }] : [{ transform: from }, { transform: end }]; }
    else if (a.on !== m.on && (m.way === 'top' || m.way === 'lift')) { if (man && m.sq) { ms = 420; delay = m.on ? (sqOf(m.sq) & 7) * 26 + (sqOf(m.sq) >> 3) * 18 + 260 : 0; } else ms = 900; k = m.on ? [{ transform: from, opacity: man ? 0 : 1, easing: 'cubic-bezier(.5,0,.9,.7)' }, { transform: end, opacity: 1, offset: 0.62, easing: 'cubic-bezier(.2,.7,.5,1)' }, { transform: `translate(${to.x}px, ${to.y - h * to.k * 0.09}px) scale(${to.k})`, offset: 0.8, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: end }] : [{ transform: from, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: end }]; }
    else if (a.on !== m.on && m.way === 'trap') { ms = 620; k = [{ transform: from, easing: m.on ? 'cubic-bezier(.3,1.5,.5,1)' : 'cubic-bezier(.5,-.4,.8,.5)' }, { transform: end }]; }
    else if (man && !!a.sq !== !!m.sq && a.on) { ms = 860; k = [{ transform: from, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: over(g.H * 0.12), offset: 0.5, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: end }]; }
    else if (man && m.sq) { const hop = (m.p & 7) === 2; ms = hop ? 560 : 240 + (far / g.sq) * 62; k = hop ? [{ transform: from, easing: 'cubic-bezier(.2,.8,.4,1)' }, { transform: over(g.sq * 0.75), offset: 0.52, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: end }] : [{ transform: from, easing: 'cubic-bezier(.45,0,.3,1)' }, { transform: end }]; }
    else { const slow = SLOW[m.kind] ?? 1; ms = clamp(far / (g.W * 0.00048), 380, 2300) * slow; step = !PROPS[m.kind]; k = [{ transform: from, easing: far > g.W * 0.12 ? 'cubic-bezier(.3,.1,.5,1)' : 'ease-in-out' }, { transform: end }]; }
    run.current?.cancel(); const an = run.current = el.animate(k.map((x) => ({ ...see, ...x })), { duration: ms, delay, fill: 'backwards' }); if (step) { setWalk(true); an.finished.then(() => setWalk(false), () => {}); }
    if (man && m.sq && a.sq && m.on && (m.p & 7) !== 2) inn.current!.animate([{ transform: 'none' }, { transform: 'translateY(-14%) scale(.96,1.05)', offset: 0.45 }, { transform: 'scale(1.09,.88)', offset: 0.88 }, { transform: 'none' }], { duration: ms + 90 });
  }, [to.x, to.y, to.k, m.on, m.sq, g]);
  useLayoutEffect(() => { orders.current[m.id] = (what) => { if (calm()) return; if (what === 'poke' || what === 'habit') { const v = out.current?.querySelector<SVGSVGElement>('svg[data-cast]'); act(v, what, what === 'poke' ? +(v?.dataset.poke ?? 1100) : +(v?.dataset.habit ?? 1800)); return; } const d = DOING[what]; if (d) inn.current?.animate([{ transform: 'none' }, ...d[0], { transform: 'none' }], { duration: d[1], easing: 'ease-in-out' }); }; return () => { delete orders.current[m.id]; }; }, [m.id]);
  const face = m.kind === 'man' || !PROPS[m.kind], turn = m.sq && m.kind === 'man' ? 1 : m.turn, dx = look ? look.x - stand.x : 0, dy = look ? look.y - (stand.y - h * stand.k * 0.6) : 0, d = Math.hypot(dx, dy) || 1, prop = PROPS[m.kind];
  return <div ref={out} class={`th-who ${face ? 'face' : 'thing'} ${m.sq ? 'on-sq' : ''}`} style={{ width: w + 'px', height: h + 'px', left: -w / 2 + 'px', top: -h + 'px', zIndex: m.on ? here.z : 60, '--lx': face && look && d > 24 ? ((dx / d) * turn).toFixed(2) : undefined, '--ly': face && look && d > 24 ? (dy / d).toFixed(2) : undefined }} onClick={face ? (e) => { e.stopPropagation(); tap(m.id); } : undefined}>
    {!m.back && <i class="th-shade" />}
    <div class="th-turn" style={{ transform: `translateY(${-m.up}%) scaleX(${turn}) rotate(${m.flat ? (stand.x > g.W * 0.72 && turn > 0 ? -82 : 82) : 0}deg)` }}><div class={`th-in ${walk && m.kind !== 'pip' ? 'walks' : ''} ${prop && talk ? 'talks' : ''} ${s.scene === 'space' && m.up && !m.sq ? 'floats' : ''}`} ref={inn}>
      {m.kind === 'man' ? <Man p={m.p} mood={m.mood} talk={talk} wear={m.wear} star={m.star} /> : prop ? <svg viewBox={`0 0 ${prop.w} ${prop.h}`} width={prop.w} height={prop.h}>{prop.art(m.mood)}</svg> : <Friend m={m} talk={talk} walk={walk} />}
    </div></div>
  </div>;
}

// ---- sparks, hearts and rain ----
const BITS: Record<string, { art: string; n: number; size: number; way: 'out' | 'up' | 'down' | 'fall'; ms: number }> = {
  sparkle: { art: '<path d="M12 1q1.500 9.500 11 11-9.500 1.500-11 11Q10.500 13.500 1 12q9.500-1.500 11-11z" fill="#fff3b0"/>', n: 12, size: 20, way: 'out', ms: 900 }, stars: { art: '<path d="M12 2l3 6.500 7 .8-5.200 4.700 1.400 7L12 17.500 5.800 21l1.400-7L2 9.300l7-.8z" fill="#ffc93c" stroke="#a86b08" stroke-width="1.300"/>', n: 9, size: 20, way: 'out', ms: 1000 },
  hearts: { art: '<path d="M12 20.500C5 15.500 3 12 3 8.700A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 9 1.700c0 3.300-2 6.800-9 11.800z" fill="#ff7d8c"/>', n: 7, size: 20, way: 'up', ms: 1500 }, notes: { art: '<path d="M9 18a3 3 0 1 1-2-2.800V5l11-2v11.500a3 3 0 1 1-2-2.800V7L9 8.300z" fill="#fff" stroke="#22304a" stroke-width="1"/>', n: 6, size: 22, way: 'up', ms: 1700 },
  puff: { art: '<circle cx="12" cy="12" r="10" fill="#fffdf4" opacity=".9"/>', n: 9, size: 22, way: 'out', ms: 620 }, confetti: { art: '<rect x="6" y="3" width="12" height="18" rx="2" fill="currentColor"/>', n: 34, size: 13, way: 'fall', ms: 2600 }, petals: { art: '<ellipse cx="12" cy="12" rx="7" ry="11" fill="#ffb8cb"/>', n: 22, size: 14, way: 'fall', ms: 3000 }, grains: { art: '<ellipse cx="12" cy="12" rx="6" ry="11" fill="#f0bd55" stroke="#a8741d" stroke-width="2"/>', n: 30, size: 11, way: 'fall', ms: 1500 },
  drops: { art: '<path d="M12 2q9 12 0 20-9-8 0-20z" fill="#7cc9ee"/>', n: 9, size: 13, way: 'out', ms: 700 }, smoke: { art: '<circle cx="12" cy="12" r="10" fill="#b9b4cc" opacity=".7"/>', n: 7, size: 30, way: 'up', ms: 1700 }, sweat: { art: '<path d="M12 2q9 12 0 20-9-8 0-20z" fill="#7cc9ee"/>', n: 4, size: 11, way: 'up', ms: 800 }, ask: { art: '<path d="M8 9c0-6 9-6 9-.5 0 3.500-4.500 3.500-4.500 7M12.500 20v.3" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/>', n: 3, size: 26, way: 'up', ms: 1500 }, zap: { art: '<path d="M13.500 2L5 13.500h6L10 22l9-12h-6z" fill="#ffe14d" stroke="#a86b08" stroke-width="1"/>', n: 8, size: 20, way: 'out', ms: 650 },
};
export const SPRAYS = Object.keys(BITS);
function spray(root: HTMLElement | null, kind: string, at: { x: number; y: number } | null, g: Geo) {
  const b = BITS[kind]; if (!root || !b || calm()) return; const paint = ['#ef6351', '#ffc93c', '#58b7e8', '#5fc3a4', '#c78bea'];
  for (let i = 0; i < b.n; i++) {
    const e = document.createElement('i'), fall = b.way === 'fall', x = fall ? (at ? at.x + (Math.random() - 0.5) * g.sq * 2 : Math.random() * g.W) : (at?.x ?? g.W / 2) + (Math.random() - 0.5) * (b.way === 'up' ? g.sq * 1.4 : 6), y = fall ? (at ? at.y - g.H * 0.3 : -14) : at?.y ?? g.H * 0.4, z = b.size * (0.7 + Math.random() * 0.6) * (g.wide ? 1.2 : 1);
    e.innerHTML = `<svg viewBox="0 0 24 24">${b.art}</svg>`; e.style.cssText = `width:${z}px;height:${z}px;left:${x - z / 2}px;top:${y - z / 2}px;color:${paint[i % paint.length]};opacity:0`; root.append(e);
    const a = (i / b.n) * Math.PI * 2, r = g.sq * (0.9 + Math.random() * 0.9), turn = (Math.random() - 0.5) * 500, end = at ? g.H * 0.3 : g.H + 20, sway = (Math.random() - 0.5) * 60;
    const k: Keyframe[] = b.way === 'out' ? [{ transform: 'scale(.2)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r * 0.8}px,${Math.sin(a) * r * 0.8}px) scale(1.100)`, opacity: 1, offset: 0.45 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 14}px) scale(0) rotate(${turn / 4}deg)`, opacity: 0.5 }] : b.way === 'up' ? [{ transform: 'scale(.3)', opacity: 0 }, { transform: `translate(${sway / 3}px,${-g.sq * 0.6}px) scale(1)`, opacity: 1, offset: 0.3 }, { transform: `translate(${sway / 2}px,${-g.sq * 1.8}px) scale(.8)`, opacity: 0 }] : [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translate(${sway}px,${end * 0.94}px) rotate(${turn}deg)`, opacity: 1, offset: 0.92 }, { transform: `translate(${sway}px,${end}px) rotate(${turn}deg)`, opacity: 0 }];
    e.animate(k, { duration: b.ms * (0.75 + Math.random() * 0.5), delay: b.way === 'out' ? 0 : Math.random() * (fall ? (at ? 700 : 1300) : 500), easing: b.way === 'out' ? 'cubic-bezier(.15,.8,.4,1)' : 'linear' }).finished.then(() => e.remove(), () => e.remove());
  }
}

/** An element that plays its entrance once, when it is new. Not after a jump, and never a second time. */
function In({ on, class: cls, style, children }: { on: boolean; class: string; style?: Record<string, string | number>; children?: ComponentChildren }) { const [k] = useState(on ? ' new' : ''); return <div class={cls + k} style={style}>{children}</div>; }

// ---- the board on its ropes ----
const FILES = 'abcdefgh';
function StageBoard({ g, s, still }: { g: Geo; s: Snap; still: boolean }) {
  const n = g.sq * 8, f = Math.max(5, Math.round(g.sq * 0.17)), at = (sq: string) => { const c = middleOf(g, sq, s.flip); return { left: c.x - g.bx - g.sq / 2 + 'px', top: c.y - g.by - g.sq / 2 + 'px', width: g.sq + 'px', height: g.sq + 'px' }; };
  const dark = useMemo(() => Array.from({ length: 64 }, (_, i) => ((i >> 3) + i) % 2 ? `M${i & 7} ${i >> 3}h1v1h-1z` : '').join(''), []);
  return <div class={`th-board ${s.board ? '' : 'away'}`} style={{ left: g.bx - f + 'px', top: g.by - f + 'px', width: n + f * 2 + 'px', height: n + f * 2 + 'px', '--f': f + 'px', '--up': -(g.by + n + f * 3) + 'px', '--rope': g.by + 'px' }}>
    <i class="rope" /><i class="rope r" />
    <div class="th-field" style={{ left: f + 'px', top: f + 'px', width: n + 'px', height: n + 'px' }}>
      <svg viewBox="0 0 8 8" width={n} height={n}><rect width="8" height="8" fill="#f6efd6" /><path d={dark} fill="#79ae7e" /><g font-size=".22" font-weight="800" font-family="inherit">{Array.from({ length: 8 }, (_, i) => <><text x={i + 0.93} y="7.930" text-anchor="end" fill={i % 2 ? '#79ae7e' : '#f6efd6'}>{FILES[s.flip ? 7 - i : i]}</text><text x=".06" y={i + 0.25} fill={i % 2 ? '#f6efd6' : '#79ae7e'}>{s.flip ? i + 1 : 8 - i}</text></>)}</g></svg>
      {s.last && [s.last.slice(0, 2), s.last.slice(2)].map((q) => <In on={!still} key={q + 'l'} class="th-sq last" style={at(q)} />)}
      {Object.entries(s.marks).map(([q, k]) => <In on={!still} key={q + k} class={`th-sq ${k}`} style={at(q)} />)}
      {Object.entries(s.things).map(([q, k]) => { const p = PROPS[k.replace(/\d+$/, '')]; return p && <In on={!still} key={q + k} class={`th-thing ${k}`} style={at(q)}><svg viewBox={`0 0 ${p.w} ${p.h}`}>{p.art()}</svg></In>; })}
      {s.arrows.length > 0 && <svg class="th-arrows" viewBox="0 0 8 8" width={n} height={n}>{s.arrows.map((a) => { const [x, y] = [a.slice(0, 2), a.slice(2, 4)].map((q) => { const c = middleOf(g, q, s.flip); return [(c.x - g.bx) / g.sq, (c.y - g.by) / g.sq]; }), L = Math.hypot(y[0] - x[0], y[1] - x[1]), u = [(y[0] - x[0]) / L, (y[1] - x[1]) / L], e = [y[0] - u[0] * 0.5, y[1] - u[1] * 0.5], t = [y[0] - u[0] * 0.12, y[1] - u[1] * 0.12]; return <g key={a} class={a.slice(5)}><path d={`M${x[0] + u[0] * 0.3} ${x[1] + u[1] * 0.3}L${e[0]} ${e[1]}`} /><path class="tip" d={`M${t[0]} ${t[1]}L${e[0] - u[1] * 0.24} ${e[1] + u[0] * 0.24}L${e[0] + u[1] * 0.24} ${e[1] - u[0] * 0.24}z`} /></g>; })}</svg>}
    </div>
  </div>;
}

// ---- scenery ----
function Scenery({ s, g, still }: { s: Snap; g: Geo; still: boolean }) {
  const p = PLACES[s.scene] ?? PLACES.stage, k = clamp(g.H / 640, 0.62, 1.25) * (g.wide ? 1.15 : 1), y = g.back + (g.H - g.back) * 0.1;
  return <>
    <In on={!still} class="th-cloth" key={s.scene} style={{ height: g.back + 2 + 'px' }}>{p.w !== undefined ? <Backdrop w={p.w} class="th-paint" lit={1} live={!calm()} /> : <svg class="th-paint" viewBox="-440 0 1680 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{p.art?.()}</svg>}</In>
    <div class="th-floor" style={{ top: g.back + 'px', '--fl': p.floor[0], '--fd': p.floor[1] }} />
    {[...(p.left ?? []).map((x) => [...x, 'l'] as const), ...(p.right ?? []).map((x) => [...x, 'r'] as const)].map(([id, x, side], i) => { const d = PROPS[id]; return d && <In on={!still} key={s.scene + i} class={`th-flat ${side}`} style={{ left: (x / 100) * g.W - (d.w * k) / 2 + 'px', top: y - d.h * k + 'px', width: d.w * k + 'px', height: d.h * k + 'px', '--i': i }}><svg viewBox={`0 0 ${d.w} ${d.h}`} width="100%" height="100%">{d.art()}</svg></In>; })}
  </>;
}
const LIGHTS = ['dusk', 'night', 'dark', 'warm', 'cold', 'alarm', 'gold'], SKY: Record<string, number> = { rain: 16, snow: 18, petals: 12, leaves: 10, flies: 10, bubbles: 9, stars: 16, bits: 18 };
export const LIGHTNAMES = ['day', ...LIGHTS], SKIES = Object.keys(SKY);

// ---- the house: frame, curtain and the friends in the front rows ----
const ROWS = ['M4 60V34Q4 12 30 12t26 22v26z M8 22L6 2l16 10zM52 22L54 2 38 12z', 'M4 60V36Q4 16 30 16t26 20v20zM18 18Q8-10 20-10q8 2 6 28zM42 18q10-28-2-28-8 2-6 28z', 'M4 60V36q0-22 26-22t26 22v24z', 'M4 60V38q0-20 26-20t26 20v22zM8 26a8 8 0 1 1 8-9zM52 26a8 8 0 1 0-8-9z', 'M4 60V36q0-22 26-22t26 22v24zM30 14l-5-12 7 4 5-6 1 14z', 'M4 60V40q0-18 26-18t26 18v20zM10 26a9 9 0 1 1 14-6zM50 26a9 9 0 1 0-14-6z'];
/** One folded half of the curtain. */
const Drape = ({ side, w, h }: { side: 'l' | 'r'; w: number; h: number }) => { const n = Math.max(4, Math.round(w / 110)), f = 100 / n; return <div class={`th-drape ${side}`} style={{ width: w / 2 + 4 + 'px', height: h + 'px' }}><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#c93a3f" />{Array.from({ length: n }, (_, i) => <><path d={`M${i * f} 0h${f * 0.36}v100h${-f * 0.36}z`} fill="#9d2733" /><path d={`M${i * f + f * 0.62} 0h${f * 0.16}v100h${-f * 0.16}z`} fill="#e65b56" /></>)}<path d="M0 94.500h100v3H0z" fill="#ffcf4a" /><path d="M0 97.500h100V100H0z" fill="#e0a02c" /></svg></div>; };
function Pelmet({ w, h }: { w: number; h: number }) {
  const n = Math.max(5, Math.round(w / 74)), d = w / n;
  return <svg class="th-pelmet" width={w} height={h * 1.9} viewBox={`0 0 ${w} ${h * 1.9}`} aria-hidden="true">
    {Array.from({ length: n }, (_, i) => <g><path d={`M${i * d} ${h * 0.7}h${d}q${-d * 0.08} ${h * 0.82}${-d / 2} ${h * 0.82}T${i * d} ${h * 0.7}z`} fill="#c93a3f" stroke="#ffcf4a" stroke-width="3" /><path d={`M${i * d + d * 0.24} ${h * 0.7}q${d * 0.04} ${h * 0.5} ${d * 0.17} ${h * 0.66}M${i * d + d * 0.76} ${h * 0.7}q${-d * 0.04} ${h * 0.5} ${-d * 0.17} ${h * 0.66}`} fill="none" stroke="#9d2733" stroke-width="3" stroke-linecap="round" /></g>)}
    <rect width={w} height={h * 0.82} fill="#8a5a34" /><path d={`M0 ${h * 0.82}H${w}`} stroke="#5c391e" stroke-width="4" /><path d={`M0 ${h * 0.24}H${w}M0 ${h * 0.55}H${w}`} stroke="#a57044" stroke-width="2.500" opacity=".7" />
    {Array.from({ length: Math.ceil(w / 58) + 1 }, (_, i) => { const x = i * 58 + (i % 2) * 9 - 6, y = (i % 3) * 3 - 2; return <g transform={`translate(${x} ${y})`}><path d="M0 0q15-9 27 1-9 13-27-1zM12 2q17-1 21 14-16 1-21-14zM4 1q9 8 4 21-12-7-4-21z" fill={i % 2 ? '#6fb05f' : '#8cc873'} stroke="#3f7a45" stroke-width="1.800" stroke-linejoin="round" /></g>; })}
  </svg>;
}

export interface StageApi { fx: (f: Fx, s: Snap) => void; freeze: (on: boolean) => void }
/** Draws one Snap. `still` puts everybody in place at once, for the picture book and for posters. */
export function Stage({ snap: s, talk, still, w: W, h: H, lamps, lit, api, onTap, people = true, bow, children }: { /** They stand in front of the curtain at the end. */ bow?: Member[]; snap: Snap; /** Who is speaking now. */ talk: string | null; still: boolean; w: number; h: number; lamps?: number; lit?: number; api?: { current: StageApi | null }; onTap?: (id: string) => void; people?: boolean; children?: ComponentChildren }) {
  const g = useMemo(() => geo(W, H), [W, H]), root = useRef<HTMLDivElement>(null), bits = useRef<HTMLDivElement>(null), rows = useRef<HTMLDivElement>(null), orders = useRef<Record<string, (what: string) => void>>({});
  const head = (id: string, z: Snap): { x: number; y: number } | null => { if (/^[a-h][1-8]$/.test(id)) return middleOf(g, id, z.flip); const m = z.cast[id]; if (!m || !m.on) return null; const p = spotOf(m, g, z), h = boxOf(m, g)[1] * p.k; return { x: p.x, y: p.y - h * (0.56 + m.up / 100) }; };
  // The camera: what it looks at comes to the middle, but it never looks past the edge of the stage.
  const inner = { x: W / 2, y: (g.top + H - g.lip) / 2 }, aim = s.cam.at === 'all' ? inner : s.cam.at === 'board' ? { x: W / 2, y: g.by + g.sq * 4 } : head(s.cam.at, s) ?? inner, z = s.cam.at === 'board' ? Math.min(Math.max(s.cam.z, 1), (H - g.top - g.lip) / (g.sq * 8 + 12), W / (g.sq * 8 + 12)) : s.cam.z;
  const lens = (k: number) => { const x = clamp(inner.x - aim.x * k, W - W * k, 0), y = clamp(inner.y - aim.y * k, H - H * k, 0); return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${k.toFixed(3)})`; };
  const seen = talk ? head(talk, s) : s.cam.z > 1.2 && s.cam.at !== 'all' && s.cam.at !== 'board' ? aim : null, spot = s.spot ? head(s.spot, s) : null, lastSpot = useRef(spot); if (spot) lastSpot.current = spot; const ls = lastSpot.current ?? { x: W / 2, y: H / 2 };
  const held = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    if (!api) return; api.current = {
      fx: (f, z) => {
        if (f.do === 'act') orders.current[f.who!]?.(f.what); else if (f.do === 'fx') { const whom = f.who ? head(f.who, z) : null; spray(bits.current, f.what, whom, g); }
        else if (f.do === 'crowd' && !calm()) rows.current?.querySelectorAll('svg').forEach((e, i) => e.animate(f.what === 'gasp' ? [{ transform: 'none' }, { transform: 'translateY(-10px) scale(1.080)', offset: 0.3 }, { transform: 'translateY(-10px) scale(1.080)', offset: 0.7 }, { transform: 'none' }] : [{ transform: 'none' }, { transform: `translateY(-7px) rotate(${i % 2 ? 6 : -6}deg)` }, { transform: 'none' }, { transform: `translateY(-7px) rotate(${i % 2 ? -5 : 5}deg)` }, { transform: 'none' }], { duration: f.what === 'gasp' ? 900 : 620, iterations: f.what === 'gasp' || f.what === 'aww' ? 1 : 3, delay: i * 55 }));
        else if (f.do === 'shake' && !calm()) root.current?.animate([0, -5, 5, -4, 4, -2, 0].map((x) => ({ transform: `translate(${x * Number(f.what)}px, ${-Math.abs(x) * 0.6}px)` })), { duration: 480 });
      },
      freeze: (on) => { if (on) { held.current = root.current?.getAnimations({ subtree: true }).filter((a) => a.playState === 'running') ?? []; held.current.forEach((a) => a.pause()); } else { held.current.forEach((a) => { try { a.play(); } catch { /* it is gone */ } }); held.current = []; } },
    };
  });
  const cast = Object.values(s.cast), tap = (id: string) => { orders.current[id]?.(s.cast[id].kind === 'man' ? 'hop' : 'poke'); onTap?.(id); };
  return <div class={`th-stage ${still ? 'still' : ''} ${s.open ? 'open' : ''}`} ref={root} style={{ width: W + 'px', height: H + 'px', '--lip': g.lip + 'px' }}>
    <div class="th-view">
      <div class="th-cam" style={{ transform: lens(1 + (z - 1) * 0.55) }}><Scenery s={s} g={g} still={still} /></div>
      <div class="th-cam" style={{ transform: lens(z) }}>
        <StageBoard g={g} s={s} still={still} />
        {cast.map((m) => <Who key={m.id} m={m} g={g} s={s} talk={talk === m.id} look={seen && talk !== m.id ? seen : null} still={still} orders={orders} tap={tap} />)}
        <div class="th-bits" ref={bits} />
        <i class={`th-spot ${spot ? 'on' : ''}`} style={{ transform: `translate(${ls.x}px, ${ls.y}px) scale(${((s.spot && (/^[a-h][1-8]$/.test(s.spot) || s.cast[s.spot]?.sq) ? g.sq * 1.3 : g.size[s.board ? 0 : 1] * 0.8) * s.wide / 100).toFixed(2)})` }} />
      </div>
      {LIGHTS.map((n) => <i key={n} class={`th-light ${n} ${s.light === n ? 'on' : ''}`} />)}
      {s.sky && !still && <div class={`th-sky ${s.sky}`} key={s.sky} style={{ '--h': H + 'px', '--w': W + 'px' }}>{Array.from({ length: SKY[s.sky] ?? 0 }, (_, i) => <i style={{ left: `${(i * 61.8) % 100}%`, top: `${(i * 38.2) % 88}%`, animationDelay: `${-(i * 0.73) % 6}s`, '--k': 0.7 + ((i * 7) % 10) / 14 }} />)}</div>}
      <div class={`th-card ${s.card ? 'on' : ''}`} style={{ paddingTop: g.top * 1.42 + 'px' }} aria-hidden={!s.card}><i /><i /><b>{useLastText(s.card)}</b></div>
      <Drape side="l" w={W} h={H - g.lip + 4} /><Drape side="r" w={W} h={H - g.lip + 4} />
      {bow && bow.length > 0 && <div class="th-bow" style={{ bottom: g.lip + 4 + 'px' }}>{bow.map((m, i) => { const z = Math.min(H * 0.34, (W * 1.2) / bow.length, 190); return <div key={m.id} style={{ width: z + 'px', height: z + 'px', '--i': i }}><div style={{ transform: `scale(${z / 120})` }}>{m.kind === 'man' ? <div class="th-in" style={{ width: '108px', height: '108px', margin: '12px 6px 0' }}><Man p={m.p} mood="cheer" talk={false} wear={m.wear} star /></div> : PROPS[m.kind] ? <Thing id={m.kind} mood="cheer" size={118} /> : <Friend m={{ ...m, mood: 'cheer' }} talk={false} walk={false} />}</div></div>; })}</div>}
      {children}
    </div>
    <div class="th-lip" style={{ height: g.lip + 'px' }}>{lamps ? Array.from({ length: lamps }, (_, i) => <i class={i < (lit ?? 0) ? 'on' : ''} />) : null}</div>
    <Pelmet w={W} h={g.top} />
    {people && <div class="th-rows" ref={rows} aria-hidden="true">{Array.from({ length: Math.max(5, Math.round(W / 66)) }, (_, i) => <svg viewBox="0 -12 60 72" style={{ '--i': i }}><path d={ROWS[(i * 5 + 1) % ROWS.length]} /></svg>)}</div>}
  </div>;
}
/** Keeps the words while the sign goes up again. */
function useLastText(t: string | null) { const r = useRef(''); if (t) r.current = t; return r.current; }
/** Where somebody's head is, in hundredths of the width, for the little tail of the words. */
export function headAt(id: string | null, s: Snap, W: number, H: number): number | null { if (!id) return null; const m = s.cast[id]; if (!m?.on) return null; const g = geo(W, H), aimed = s.cam.z !== 1; return aimed ? null : clamp((spotOf(m, g, s).x / W) * 100, 6, 94); }
export const isFriend = (k: string) => k in FRIENDS;
