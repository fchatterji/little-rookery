// The stage around the board. Whoever helps the child stands big on the grass below or beside it and stays there from step to step and
// from puzzle to puzzle. In a game the friend sits behind the far edge, as at a table. Here is who stands where, how they come and go,
// and what they do about the things that happen on the board. How a body moves is the business of anim/puppet.ts.
import { render, type ComponentChildren, type Ref } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird, Critter, PIP, type Mood } from './critters';
import { Pip, rich } from './common';
import { botById } from '../content/bots';
import { on, type Deeds } from '../anim/bus';
import { perform, lookAt, type Clip } from '../anim/actor';
import { calm, run } from '../anim/loop';
import { Spring, clamp, ease, lerp } from '../anim/spring';
import type { Pt } from '../anim/particles';
import { sfx } from '../core/sound';
import { me } from '../state/store';

// ---- movements of a whole figure: they run on the graphics chip, so a busy page does not hold them up ----
interface Pose { x?: number; y?: number; r?: number; /** Wide and high: 1.1, .9 is squashed. */ w?: number; h?: number }
const css = (p: Pose) => `translate(${(p.x ?? 0).toFixed(2)}%, ${(p.y ?? 0).toFixed(2)}%) rotate(${(p.r ?? 0).toFixed(2)}deg) scale(${(p.w ?? 1).toFixed(4)}, ${(p.h ?? 1).toFixed(4)})`;
/** Plays a movement that is given as a function of the time from 0 to 1. */
function glide(el: Element, ms: number, at: (k: number) => Pose, delay = 0, fill: FillMode = 'backwards') { const n = Math.max(8, Math.round(ms / 22)); return el.animate(Array.from({ length: n + 1 }, (_, i) => ({ transform: css(at(i / n)) })), { duration: ms, delay, fill }); }
/** Between a and b, 0 before and 1 after. */
const part = (k: number, a: number, b: number) => clamp((k - a) / (b - a), 0, 1);
/** Swings into place: 0 at the start, past 1, and back to it. */
const swing = (k: number, turns = 1.5, soft = 5) => 1 - Math.exp(-soft * k) * Math.cos(k * turns * Math.PI * 2);
/** Up from behind the grass: first only the eyes, a short look, then all the way with a stretch, too far, and settle. */
const rise = (k: number): Pose => { const peek = ease.out(part(k, 0, 0.2)), up = part(k, 0.34, 1), s = up > 0 ? swing(up, 1.25, 5.5) : 0, v = up > 0 && up < 0.5 ? Math.sin(Math.min(1, up / 0.24) * Math.PI) : 0, wob = up > 0.24 ? Math.exp(-6 * (up - 0.24)) * Math.sin((up - 0.24) * 16) : 0, dip = part(k, 0.24, 0.34) * (1 - part(k, 0.34, 0.4));
  return { y: lerp(lerp(104, 58, peek) + dip * 7, 0, s), h: 1 + v * 0.13 - wob * 0.09 - dip * 0.08, w: 1 - v * 0.09 + wob * 0.07 + dip * 0.06, r: (1 - s) * -3 * peek }; };
/** Down again: a little up to take a run, then away. */
const duck = (k: number): Pose => { const a = Math.sin(part(k, 0, 0.36) * Math.PI), d = ease.in(part(k, 0.28, 1)); return { y: -5 * a + 112 * d, h: 1 + 0.06 * a - 0.1 * d, w: 1 - 0.04 * a + 0.08 * d }; };

// ---- who helps: one figure for all pages with a board ----
interface Part { /** One of the friends, '' for Pip, or 'me' for the bird of the child. */ who: string; mood: Mood; talk: boolean }
interface Figure extends Part { id: number; out?: boolean; fresh?: boolean }
let box: HTMLDivElement | undefined, holder: object | null = null, left = { at: -1e9, r: null as DOMRect | null }, put: (p: Part) => void = () => {}, again: () => void = () => {}, ids = 1;
/** The drawing of the one who helps now. */
export const guide = () => (holder && box?.isConnected ? box.querySelector('.figure:not(.out) .rig') : null);

function One({ f }: { f: Figure }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (f.fresh && !calm()) glide(ref.current!, 820, rise, f.id === 1 ? 260 : 170); }, []);
  useLayoutEffect(() => { if (f.out && !calm()) glide(ref.current!, 300, duck, 0, 'forwards'); }, [f.out]);
  return <div ref={ref} class={`figure ${f.out ? 'out' : ''}`}>{f.who && f.who !== 'me' ? <Critter kind={botById(f.who).animal} bare size="100%" mood={f.mood} talk={f.talk} {...WHOLE} /> : <Bird outfit={f.who ? me()!.outfit : PIP} round={false} size="100%" mood={f.mood} talk={f.talk} />}</div>;
}
/** The friends stand on their own feet, as soon as their drawings have some. */
const WHOLE = { whole: true } as object;
function Troupe() {
  const [L, set] = useState<Figure[]>([]);
  put = (p) => set((all) => {
    const now = all.find((x) => !x.out); if (now && now.who === p.who) return now.mood === p.mood && now.talk === p.talk ? all : all.map((x) => (x === now ? { ...x, ...p } : x));
    if (now) setTimeout(() => set((x) => x.filter((y) => y.id !== now.id)), calm() ? 0 : 310); return [...all.filter((x) => x.out).slice(-1), ...(now ? [{ ...now, out: true, talk: false }] : []), { ...p, id: ids++, fresh: true }];
  });
  again = () => { const el = box?.querySelector('.figure:not(.out)'); if (el && !calm()) glide(el, 820, rise, 240); };
  return <>{L.map((f) => <One key={f.id} f={f} />)}</>;
}
const Turf = ({ back }: { back?: boolean }) => <svg class={`turf ${back ? 'back' : ''}`} viewBox="0 0 200 46" aria-hidden="true">{back ? <path d="M6 40Q24 12 100 10t94 30q-90 12-188 0z" /> : <><path d="M10 38q22-9 40-6-3-9-8-13 10 3 13 12 2-10-1-17 9 7 8 17 26-4 52-1-3-9-9-13 11 2 14 13 2-9 0-15 8 6 7 16 20 0 44 7-80 14-160 0z" /></>}</svg>;
function troupe() { if (!box) { box = document.createElement('div'); box.className = 'troupe'; box.setAttribute('aria-hidden', 'true'); render(<Troupe />, box); wire(); } return box; }

/** The place where the helper stands on this page. The figure itself moves from one place to the next and goes on with what it does. */
function Spot({ who, mood, talk }: Part) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const me = {}, b = troupe(), el = ref.current!, away = performance.now() - left.at; holder = me; el.insertBefore(b, el.lastChild);
    if (away > 400) again();
    // The place can be bigger or smaller than on the step before. Then the figure hops over instead of jumping there.
    else if (left.r?.width && !calm()) { const a = left.r, z = b.getBoundingClientRect(), dx = a.left + a.width / 2 - z.left - z.width / 2, dy = a.bottom - z.bottom, s = a.width / (z.width || 1); if (Math.hypot(dx, dy) > 6 || Math.abs(s - 1) > 0.04) b.animate(Array.from({ length: 21 }, (_, i) => { const t = i / 20, k = ease.inOut(part(t, 0.08, 0.72)), up = Math.sin(part(t, 0.08, 0.72) * Math.PI), sq = Math.sin(part(t, 0, 0.16) * Math.PI) * 0.06 + Math.sin(part(t, 0.7, 1) * Math.PI) * 0.07 * Math.min(1, Math.hypot(dx, dy) / 60), S = lerp(s, 1, k); return { transform: `translate(${(dx * (1 - k)).toFixed(1)}px, ${(dy * (1 - k) - up * Math.min(26, 6 + Math.hypot(dx, dy) * 0.2)).toFixed(1)}px) scale(${(S * (1 + sq)).toFixed(4)}, ${(S * (1 - sq + up * 0.04)).toFixed(4)})` }; }), { duration: 460 }); }
    return () => { if (holder === me) { holder = null; left = { at: performance.now(), r: b.isConnected ? b.getBoundingClientRect() : null }; } };
  }, []);
  useLayoutEffect(() => { put({ who, mood, talk }); }, [who, mood, talk]);
  return <div class="spot-here" ref={ref}><Turf back /><Turf /></div>;
}
type Says = Omit<Parameters<typeof Pip>[0], 'who' | 'text'> & { /** Nothing: then the helper only watches. */ text?: string; /** The friend who speaks. Pip when there is none. */ who?: string; /** The question, while the bubble talks about an answer. */ q?: string | false };
/** The words and buttons beside a board, with the one who says them.
 * `full`: what is below the bubble needs the whole width, so the helper stands beside the words and looks over its edge. `few`: there is only one small button, which fits below the helper on a small screen. */
export function Side({ who = '', q, full, few, text, children, inside, mood = 'happy', class: cls = '', box: out, ...say }: Says & { class?: string; box?: Ref<HTMLDivElement>; full?: boolean; few?: boolean; /** Below the words, in the bubble. */ inside?: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null), mute = text === undefined; useLayoutEffect(() => { fit(ref.current!, full); }, [full]);
  return <div ref={(e) => { ref.current = e; if (out && typeof out === 'object') out.current = e; }} class={`side here ${cls} ${full ? 'full' : ''} ${few ? 'few' : ''} ${mute ? 'mute' : ''}`}>
    {mute ? <div class="pip"><div class="pip-face"><Spot who={who} mood={mood} talk={false} /></div></div> : <Pip {...say} text={text} mood={mood} who={(talk: boolean, m: Mood) => <Spot who={who} mood={m} talk={talk} />}>{!full && q && <p class="q">{rich(q)}</p>}{inside}</Pip>}
    <div class="acts">{full && q && <p class="q">{rich(q)}</p>}{children}</div></div>;
}
/** How big the helper is on a phone: bigger beside short answers, smaller when a button would be pushed off the screen. Decided once, before the first picture, so that nothing moves later. */
function fit(el: HTMLElement, full?: boolean) {
  const b = el.querySelector<HTMLElement>('.bubble'), set = (f: number) => el.style.setProperty('--face', f + 'px'); el.style.removeProperty('--face'); if (!b || el.closest('.solo') || !matchMedia('(max-width: 719px) and (orientation: portrait)').matches) return;
  const free = () => b.getBoundingClientRect().top - el.getBoundingClientRect().top, over = () => document.documentElement.scrollHeight > innerHeight + 2;
  if (over()) { for (const f of [96, 80, 68]) { set(f); if (!over()) return; } set(innerWidth < 350 ? 68 : 88); return; }
  // Room for two more lines, for the answer.
  if (!full || free() < 60) return; for (const f of [164, 142, 122]) { set(f); if (free() >= 60) return; } el.style.removeProperty('--face');
}

// ---- the friend in a game: behind the far edge of the board, hands on it ----
/** Fur and paws, the same colours as in critters.tsx: the hands lie on the board, in front of the drawing. */
const HANDS: Record<string, [string, string]> = { dot: ['#2c3450', '#39435f'], tumble: ['#e8c9a2', '#f6dfc0'], waffles: ['#e3ab63', '#fff3df'], pebble: ['#9ccf86', '#aedd96'], ziggy: ['#4aa564', '#8fdca0'], marzipan: ['#f3e6d8', '#fffaf3'], bramble: ['#39404f', '#4c5567'], fizz: ['#d9622b', '#5b2c1a'], juniper: ['#e9e2ea', '#fbf8fb'], otis: ['#80583e', '#9a6c4c'], maple: ['#b87545', '#6b4326'], sable: ['#7d8aa1', '#dfe4ee'], quill: ['#5f3f2a', '#7a5238'], ember: ['#b8402f', '#f3dba3'] };
let seat: HTMLElement | null = null;
/** The drawing of the friend at the table. */
export const friend = () => seat?.querySelector('.rig') ?? null;
export function Seat({ id, name, mood, talk, onPoke }: { id: string; name: string; mood: Mood; talk: boolean; onPoke: () => void }) {
  const ref = useRef<HTMLDivElement>(null), body = useRef<HTMLSpanElement>(null), [fur, paw] = HANDS[id] ?? HANDS.dot;
  useLayoutEffect(() => { seat = ref.current; wire(); if (!calm()) { glide(body.current!, 900, rise, 200); ref.current!.querySelectorAll('.paw').forEach((p, i) => p.animate([{ transform: 'translateY(-60%) scale(1, 0)' }, { transform: 'translateY(-60%) scale(1, 0)', offset: 0.55 }, { transform: 'translateY(8%) scale(1.12, .8)', offset: 0.8 }, { transform: 'none' }], { duration: 560, delay: i * 90, easing: 'ease-out', fill: 'backwards' })); } return () => { if (seat === ref.current) seat = null; }; }, []);
  return <div class={`seat s-${mood}`} data-who={id} ref={ref}><button type="button" class="face" aria-label={`Say hi to ${name}`} onClick={() => { sfx('tap'); onPoke(); }}><span ref={body}><Critter kind={botById(id).animal} bare size="100%" mood={mood} talk={talk} /></span></button>
    <div class="paws" aria-hidden="true">{['l', 'r'].map((k) => <span key={k} class={`paw ${k}`}><svg viewBox="0 0 30 74"><path d="M6 0h18v60H6z" fill={fur} /><rect x="1.500" y="48" width="27" height="22" rx="11" fill={paw} /><path d="M10.500 62v6M19.500 62v6" stroke="#22304a" stroke-opacity=".28" stroke-width="2.200" stroke-linecap="round" /></svg></span>)}</div></div>;
}
function wire() {}
