// The stage around the board. Whoever helps the child stands big on the grass below or beside it and stays there from step to step and
// from puzzle to puzzle. In a game the friend sits behind the far edge, as at a table. Here is who stands where, how they come and go,
// and what they do about the things that happen on the board. How a body moves is the business of anim/puppet.ts.
import { render, type ComponentChildren, type Ref } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird, Critter, PIP, type Mood } from './critters';
import { rich } from './common';
import { Icon } from './icons';
import { useTalk } from './motion';
import { botById } from '../content/bots';
import { on } from '../anim/bus';
import type { Event } from '../content/voices';
import { perform, lookAt, type Clip } from '../anim/actor';
import { calm } from '../anim/loop';
import { LAND, answerMs } from '../core/pace';
import { clamp, ease, lerp } from '../anim/spring';
import type { Pt } from '../anim/particles';
import { autoSay, canSpeak, say as aloud, sfx } from '../core/sound';
import { voiceSound } from '../core/stagesound';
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
/** Where the figure stands on its page: the middle of its feet, and how wide it is. */
interface Stand { x: number; y: number; w: number }
interface Part { /** One of the friends, '' for Pip, or 'me' for the bird of the child. */ who: string; mood: Mood; /** The words that are being said, so that the mouth keeps their rhythm. */ talk: string | false }
interface Figure extends Part { id: number; out?: boolean; fresh?: boolean }
let box: HTMLDivElement | undefined, holder: object | null = null, left = -1e9, stood: Stand | null = null, put: (p: Part) => void = () => {}, again: () => void = () => {}, ids = 1;
/** The drawing of the one who helps now. */
export const guide = () => (holder && box?.isConnected ? box.querySelector('.figure:not(.out) .rig') : null);

/** While somebody comes up or goes down, the ground hides what is below it. */
let T = 0; const deep = (ms: number) => { box?.classList.add('moving'); clearTimeout(T); T = window.setTimeout(() => box?.classList.remove('moving'), ms); };
function One({ f }: { f: Figure }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (f.fresh && !calm()) { deep(1000); glide(ref.current!, 820, rise, 260); } }, []);
  useLayoutEffect(() => { if (f.out && !calm()) glide(ref.current!, 300, duck, 0, 'forwards'); }, [f.out]);
  return <div ref={ref} class={`figure ${f.out ? 'out' : ''}`}>{f.who && f.who !== 'me' ? <Critter kind={botById(f.who).animal} bare size="100%" mood={f.mood} talk={f.talk} {...WHOLE} /> : <Bird outfit={f.who ? me()!.outfit : PIP} round={false} size="100%" mood={f.mood} talk={f.talk} />}</div>;
}
/** The friends stand on their own feet, as soon as their drawings have some. */
const WHOLE = { whole: true } as object;
function Troupe() {
  const [L, set] = useState<Figure[]>([]);
  put = (p) => set((all) => {
    const now = all.find((x) => !x.out); if (now && now.who === p.who) return now.mood === p.mood && now.talk === p.talk ? all : all.map((x) => (x === now ? { ...x, ...p } : x));
    if (now) setTimeout(() => set((x) => x.filter((y) => y.id !== now.id)), calm() ? 0 : 310); return [...all.filter((x) => x.out).slice(-1), ...(now ? [{ ...now, out: true, talk: false as const }] : []), { ...p, id: ids++, fresh: true }];
  });
  again = () => { const el = box?.querySelector('.figure:not(.out)'); if (el && !calm()) { deep(1060); glide(el, 820, rise, 240); } };
  return <>{L.map((f) => <One key={f.id} f={f} />)}</>;
}
const Turf = ({ back }: { back?: boolean }) => <svg class={`turf ${back ? 'back' : ''}`} viewBox="0 0 200 46" aria-hidden="true">{back ? <path d="M6 40Q24 12 100 10t94 30q-90 12-188 0z" /> : <><path d="M10 38q22-9 40-6-3-9-8-13 10 3 13 12 2-10-1-17 9 7 8 17 26-4 52-1-3-9-9-13 11 2 14 13 2-9 0-15 8 6 7 16 20 0 44 7-80 14-160 0z" /></>}</svg>;
function troupe() { if (!box) { box = document.createElement('div'); box.className = 'troupe'; box.setAttribute('aria-hidden', 'true'); render(<Troupe />, box); wire(); } return box; }

const stands = (x: string) => { who = x || 'pip'; };
/** The page has changed around the helper. Where the place is another one or has another size, the figure hops over instead of being there at once. The place is measured inside the page and as soon as it is settled: measured any later, the page before and the page after stand on top of each other. */
function stay(side: Element) {
  const el = side.querySelector('.spot-here'), page = side.closest('main'); if (!el || !page || !box) return; const r = el.getBoundingClientRect(), p = page.getBoundingClientRect(), z = { x: r.left + r.width / 2 - p.left, y: r.bottom - p.top, w: r.width }, a = stood; stood = z; if (!a || !a.w || !z.w || calm()) return;
  const dx = a.x - z.x, dy = a.y - z.y, s = a.w / z.w, far = Math.hypot(dx, dy); if (far < 5 && Math.abs(s - 1) < 0.03) return;
  box.animate(Array.from({ length: 21 }, (_, i) => { const t = i / 20, k = ease.inOut(part(t, 0.08, 0.72)), up = Math.sin(part(t, 0.08, 0.72) * Math.PI), sq = Math.sin(part(t, 0, 0.16) * Math.PI) * 0.06 + Math.sin(part(t, 0.7, 1) * Math.PI) * 0.07 * Math.min(1, far / 60), S = lerp(s, 1, k); return { transform: `translate(${(dx * (1 - k)).toFixed(1)}px, ${(dy * (1 - k) - up * Math.min(20, far * 0.16)).toFixed(1)}px) scale(${(S * (1 + sq)).toFixed(4)}, ${(S * (1 - sq + up * 0.04)).toFixed(4)})` }; }), { duration: 460 });
}
/** The place where the helper stands on this page. The figure itself moves from one place to the next and goes on with what it does. */
function Spot({ who: w, mood, talk }: Part) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const me = {}, b = troupe(), el = ref.current!; holder = me; el.insertBefore(b, el.lastChild); if (performance.now() - left > 400) { stood = null; again(); }
    return () => { if (holder === me) { holder = null; left = performance.now(); } };
  }, []);
  useLayoutEffect(() => { stands(w); put({ who: w, mood, talk }); }, [w, mood, talk]);
  return <div class="spot-here" ref={ref}><Turf back /><Turf /></div>;
}
interface Says { /** Nothing: then the helper only watches. */ text?: string; /** The friend who speaks. Pip when there is none. */ who?: string; /** The question, while the bubble talks about an answer. */ q?: string | false; mood?: Mood; /** Not read out loud by itself. */ speak?: boolean; /** What to say out loud when it is more than the text. */ read?: string; /** Reads more than one line, instead of `read`. */ onSpeak?: () => void }
/** So long old words stay when there is nothing new to say. Mostly there is something a moment later, and the bubble would only blink. */
export const QUIET = 520;
/** The words and buttons beside a board, with the one who says them. While a piece is on its way the words stay as they are: first the piece, then what is said about it. The buttons are the new ones at once.
 * `full`: what is below the bubble needs the whole width, so the helper stands beside the words and looks over its edge. `few`: there is only one small button, which fits below the helper on a small screen. */
export function Side({ who = '', q, full, few, text, children, inside, at, mood = 'happy', class: cls = '', box: out, speak = true, read, onSpeak }: Says & { children?: ComponentChildren; class?: string; box?: Ref<HTMLDivElement>; full?: boolean; few?: boolean; /** Below the words, in the bubble. */ inside?: ComponentChildren; /** The square a hint is about. */ at?: string }) {
  const ref = useRef<HTMLDivElement>(null), first = useRef(true), [felt, feel] = useState(mood), [v, show] = useState({ text, q, cls, inside }), old = v.text !== text, [again, setAgain] = useState(0), [asks, setAsks] = useState(false);
  const words = asks && v.q ? v.q : v.text, q2 = asks ? false : v.q, mute = words === undefined, talk = useTalk(mute ? '' : words + '\u200b'.repeat(again % 3));
  // The board has told by now when the piece will be down.
  useLayoutEffect(() => { if (v.text === text && v.q === q && v.cls === cls) return; const go = () => { setAsks(false); show({ text, q, cls, inside }); }, ms = lands - performance.now() + (text === undefined ? QUIET : 0); if (ms <= 0) return go(); const t = setTimeout(go, ms + 20); return () => clearTimeout(t); }, [text, q, cls]);
  useLayoutEffect(() => { fit(ref.current!, full); }, [full]);
  // Where an answer and the question do not fit on the page together, the answer comes first, and then the question once more. The buttons must not move or leave the page.
  useLayoutEffect(() => { const el = ref.current!; el.classList.remove('tight'); if (over(el)) fit(el, full); if (!full && v.q && over(el)) el.classList.add('tight'); if (!asks && full && v.q && over(el)) { el.classList.add('tight'); const t = setTimeout(() => setAsks(true), answerMs(v.text ?? '') + 1400); stay(el); return () => clearTimeout(t); } stay(el); }, [mute, words, q2, few, full, v.cls]);
  useEffect(() => { if (words !== undefined && speak && !asks && !onSpeak) autoSay(read ?? words); }, [v.text]);
  // Glad or surprised when the piece is down, not while it is still on its way.
  useEffect(() => {
    if (felt === mood) return; const go = () => { feel(mood); if (mood === 'cheer') { helperFeels('right'); /* A jump for joy goes in front of the words, not with the head behind them. */ const el = ref.current; if (el && !calm()) { el.dataset.leap = ''; setTimeout(() => { delete el.dataset.leap; }, 1000); } } else if (mood === 'oops') helperFeels(cls.includes('warn') ? 'warn' : 'wrong'); }, ms = lands - performance.now();
    if (ms <= 0) return go(); const t = setTimeout(go, ms + 30); return () => clearTimeout(t);
  }, [mood]);
  useEffect(() => { if (!at) return; const t = setTimeout(() => { const p = place(at); if (p) { lookAt(guide(), p, 2600); helperFeels('show', p); } }, first.current ? 900 : 0); return () => clearTimeout(t); }, [at]);
  // New words: the bubble gives a little, as if somebody had breathed into it.
  useEffect(() => { const b = ref.current!.querySelector('.bubble'); if (!first.current && b && !calm()) glide(b, 420, (k) => { const v = Math.exp(-6 * k) * Math.sin(k * 15) * 0.05; return { w: 1 + v, h: 1 - v * 1.3 }; }); first.current = false; }, [words]);
  return <div ref={(e) => { ref.current = e; if (out && typeof out === 'object') out.current = e; }} class={`side here ${v.cls} ${full ? 'full' : ''} ${few ? 'few' : ''} ${mute ? 'mute' : ''}`}>
    <div class="pip"><div class="pip-face"><Spot who={who} mood={felt} talk={talk && words ? words : false} /></div>
      {!mute && <div class="bubble"><p aria-live="polite"><span key={words} class="line">{rich(words)}</span></p>{q2 && <p class="q">{rich(q2)}</p>}{old ? v.inside && <div inert>{v.inside}</div> : inside}{canSpeak && <button type="button" class={`speak ${talk ? 'on' : ''}`} aria-label="Read aloud" onClick={() => { setAgain(again + 1); if (onSpeak) onSpeak(); else aloud(read ?? words); }}><Icon n="sound" size={20} /></button>}</div>}</div>
    <div class="acts">{children}</div></div>;
}
/** For a button that is pressed while the board is still busy: what was asked for comes as soon as the board is ready. No tap is lost. */
export function useWish(ready: boolean, f: () => void) { const want = useRef(false), now = useRef(f); now.current = f; useEffect(() => { if (!ready || !want.current) return; want.current = false; const t = setTimeout(() => now.current(), flight() + 160); return () => clearTimeout(t); }, [ready]); return () => { want.current = true; helperFeels('picked'); }; }
/** Milliseconds until the piece that is on its way is down. */
export const flight = () => Math.max(0, lands - performance.now());
/** Follows a value, but not before the piece that is on its way has landed: the piece comes first, then what others make of it. */
export function useAfter<T>(x: T, more = 0): T { const [v, set] = useState(x); useEffect(() => { if (x === v) return; const ms = lands - performance.now() + more; if (ms <= 0) return set(() => x); const t = setTimeout(() => set(() => x), ms + 40); return () => clearTimeout(t); }, [x]); return v; }
/** True a moment later than `on`: when the piece that made it true stands still. Until then the words and buttons beside the board stay as they are. */
export function useLanded(on: boolean) { const [v, set] = useState(false); useEffect(() => { if (!on) return set(false); const t = setTimeout(() => set(true), LAND); return () => clearTimeout(t); }, [on]); return on && v; }
/** Only this page counts: the one before may still be on its way out. */
const over = (el: Element) => { const p = el.closest('main'); return !!p && p.offsetHeight > innerHeight - 10; };
/** How big the helper and the words are on a phone: bigger where there is room, smaller when a button would be pushed off the screen. Decided once, before the first picture, so that nothing moves later. */
function fit(el: HTMLElement, full?: boolean) {
  const b = el.querySelector<HTMLElement>('.bubble'), set = (f: number, few = f) => { el.style.setProperty('--face', f + 'px'); el.style.setProperty('--few', few + 'px'); }; el.style.cssText = ''; el.classList.remove('roomy'); if (!b || el.closest('.solo, .match')) return;
  const free = () => b.getBoundingClientRect().top - el.getBoundingClientRect().top, page = el.closest('main')!;
  // The place of Next is kept free where there is room, so that the answers stay where they are and it does not come up under the finger.
  if (full) { const h = page.offsetHeight; el.style.setProperty('--next', '68px'); if (page.offsetHeight > h && over(el)) el.style.removeProperty('--next'); }
  if (!matchMedia('(max-width: 719px) and (orientation: portrait)').matches) return;
  if (over(el)) { for (const f of full ? [112, 96, 80, 68] : [160, 136, 112, 96, 80, 68]) { set(f); if (!over(el)) return; } set(innerWidth < 350 ? 68 : 88, 100); return; }
  // Room for the answer has to stay: two or three more lines. What is left makes the words easier to read, and then the helper bigger.
  if (free() > 84) { el.classList.add('roomy'); if (free() < 62 || over(el)) el.classList.remove('roomy'); }
  for (const f of full ? [172, 156, 140, 122] : [232, 216, 204]) { if (f > (full ? innerWidth * 0.36 : innerWidth - 206)) continue; set(f); if (free() >= 62 && !over(el) && !(full && b.offsetHeight > f + 40)) return; } for (const x of ['--face', '--few']) el.style.removeProperty(x);
}

// ---- the friend in a game: behind the far edge of the board, hands on it ----
/** Fur and paws, the same colours as in critters.tsx: the hands lie on the board, in front of the drawing. */
const HANDS: Record<string, [string, string]> = { dot: ['#2c3450', '#39435f'], tumble: ['#e8c9a2', '#f6dfc0'], waffles: ['#e3ab63', '#fff3df'], pebble: ['#9ccf86', '#aedd96'], ziggy: ['#4aa564', '#8fdca0'], marzipan: ['#f3e6d8', '#fffaf3'], bramble: ['#39404f', '#4c5567'], fizz: ['#d9622b', '#5b2c1a'], juniper: ['#e9e2ea', '#fbf8fb'], otis: ['#80583e', '#9a6c4c'], maple: ['#b87545', '#6b4326'], sable: ['#7d8aa1', '#dfe4ee'], quill: ['#5f3f2a', '#7a5238'], ember: ['#b8402f', '#f3dba3'] };
let seat: HTMLElement | null = null, sat = { id: '', at: -1e9 };
/** The drawing of the friend at the table. */
export const friend = () => seat?.querySelector('.rig') ?? null;
export function Seat({ id, name, mood, talk, onPoke }: { id: string; name: string; mood: Mood; /** What he is saying now. */ talk: string | false; onPoke: () => void }) {
  const ref = useRef<HTMLDivElement>(null), body = useRef<HTMLSpanElement>(null), [fur, paw] = HANDS[id] ?? HANDS.dot;
  useLayoutEffect(() => { seat = ref.current; wire(); /* Whoever sat here a moment ago, on the page before, does not come in again. */ if (!calm() && (sat.id !== id || performance.now() - sat.at > 900)) { glide(body.current!, 900, rise, 200); ref.current!.querySelectorAll('.paw').forEach((p, i) => p.animate([{ transform: 'translateY(-60%) scale(1, 0)' }, { transform: 'translateY(-60%) scale(1, 0)', offset: 0.55 }, { transform: 'translateY(8%) scale(1.12, .8)', offset: 0.8 }, { transform: 'none' }], { duration: 560, delay: i * 90, easing: 'ease-out', fill: 'backwards' })); } return () => { sat = { id, at: performance.now() }; if (seat === ref.current) seat = null; }; }, []);
  return <div class={`seat s-${mood}`} data-who={id} ref={ref}><button type="button" class="face" aria-label={`Say hi to ${name}`} onClick={() => { sfx('tap'); onPoke(); }}><span ref={body}><Critter kind={botById(id).animal} bare size="100%" mood={mood} talk={talk} /></span></button>
    <div class="paws" aria-hidden="true">{['l', 'r'].map((k) => <span key={k} class={`paw ${k}`}><svg viewBox="0 0 30 74"><path d="M6 0h18v60H6z" fill={fur} /><rect x="1.500" y="48" width="27" height="22" rx="11" fill={paw} /><path d="M10.500 62v6M19.500 62v6" stroke="#22304a" stroke-opacity=".28" stroke-width="2.200" stroke-linecap="round" /></svg></span>)}</div></div>;
}
/** Before the friend moves a piece: one hand comes off the edge, goes towards the piece and a little along its way, and lies down again. The body leans after it. */
export function reachFor(from: string, to: string) {
  const el = seat, a = place(from), b = place(to); if (!el || !a || !b || calm()) return; const box = el.getBoundingClientRect(), mid = box.left + box.width / 2, w = box.width, k = a.x < mid ? 'l' : 'r', paw = el.querySelector(`.paw.${k}`), q = QUICK[el.dataset.who!] ?? 1, home = mid + (k === 'l' ? -0.29 : 0.29) * w;
  const go = (p: Pt, far: number) => { const x = clamp((p.x - home) * 0.4, -0.42 * w, 0.3 * w), y = clamp((p.y - box.bottom) * 0.35 + 0.1 * w, 0.07 * w, far * w); return { x, y }; }, A = go(a, 0.25), B = go(b, 0.3), at = (p: Pt, r = 0) => `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${(r - p.x * 0.22).toFixed(1)}deg)`;
  // The hand may just have been at the chin.
  void perform(friend(), 'reach', { at: a, size: 0.8, speed: 1.3 * q }); paw?.animate([{ transform: getComputedStyle(paw).transform, easing: 'ease-out' }, { transform: 'translateY(-7%) scale(1.06, .97)', offset: 0.1, easing: 'cubic-bezier(.3, 0, .2, 1)' }, { transform: at({ x: A.x * 1.12, y: A.y * 1.1 }), offset: 0.32, easing: 'ease-in-out' }, { transform: at(A), offset: 0.42, easing: 'cubic-bezier(.4, 0, .2, 1)' }, { transform: at(B), offset: 0.68, easing: 'cubic-bezier(.5, 0, .4, 1)' }, { transform: 'translateY(3%) scale(1.08, .94)', offset: 0.92 }, { transform: 'none' }], { duration: 1000 / q });
  const turn = clamp((a.x - mid) / w, -2, 1) * 4.5, body = el.querySelector('.face > span'); if (body) glide(body, 1100 / q, (t) => { const pre = Math.sin(part(t, 0, 0.16) * Math.PI), on = ease.out(part(t, 0.1, 0.36)) * (1 - ease.inOut(part(t, 0.62, 1))); return { x: turn * 0.9 * on, y: -1.5 * pre + 3.5 * on, r: turn * on - turn * 0.18 * pre, h: 1 + pre * 0.02 - on * 0.025, w: 1 + on * 0.015 }; });
  lookAt(friend(), a, 420); setTimeout(() => lookAt(friend(), b, 1100), 380 / q);
}
/** The middle of a square of the board on this page. */
export const place = (sq: string): Pt | null => { const b = document.querySelector(`main .duo [data-sq="${sq}"]`)?.getBoundingClientRect(); return b?.width ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null; };

// ---- who feels what: small things often, big ones seldom ----
/** What can happen to a friend in a game (the names of what he says, see content/voices.ts), and to a helper beside a lesson or a puzzle. */
export type Happening = Event | 'picked' | 'right' | 'wrong' | 'show' | 'warn' | 'ponder' | 'waiting';
/** A movement, how big and how fast. `hide` goes behind the edge of the board, so that only the hands are left. */
type Do = Clip | 'hide' | [Clip, number, number?];
interface Way { /** One of these. */ does: Do[]; /** Milliseconds until it starts: first the thing itself is seen. */ after: number; /** Seconds until it can come again. */ every: number; /** 1 small, 2 clear, 3 big: a small one never cuts off a big one. */ rank: 1 | 2 | 3 }
const way = (does: Do[], after: number, every: number, rank: 1 | 2 | 3): Way => ({ does, after, every, rank });
/** How anybody would take it. */
const WAYS: Partial<Record<Happening, Way>> = {
  hi: way(['wave'], 1000, 0, 2), again: way(['wave'], 1000, 0, 2), after: way(['wave'], 1000, 0, 2), beat: way(['wave'], 1000, 0, 2), back: way(['wave'], 1000, 0, 2), same: way(['clap'], 300, 30, 1), book: way(['nod'], 200, 20, 1),
  take: way(['hop', 'clap'], 260, 5, 1), big: way(['cheer'], 260, 12, 3), fork: way(['proud'], 300, 12, 2), queen: way(['dance'], 500, 20, 3), castle: way(['nod'], 420, 5, 1), check: way(['lean'], 250, 5, 1), trade: way(['shrug'], 350, 10, 1),
  ouch: way(['flinch'], 120, 4, 1), gone: way(['slump'], 160, 8, 3), forked: way(['gasp'], 200, 8, 2), checked: way(['gasp'], 160, 7, 2), queened: way(['clap'], 700, 10, 2), castled: way(['nod'], 500, 10, 1), turn: way(['gasp'], 300, 30, 2),
  few: way(['look'], 200, 30, 1), idle: way(['habit'], 200, 12, 1), long: way(['yawn'], 100, 30, 1), undo: way(['nod'], 200, 6, 1), poke: way(['poke'], 0, 0, 3), win: way(['proud'], 500, 0, 3), lose: way(['bow', 'clap'], 700, 0, 3), draw: way(['bow'], 600, 0, 3),
  // Something was chosen for the game that is about to start.
  picked: way(['nod', 'clap'], 40, 0.9, 1),
  ponder: way(['scratch', 'tap', 'tilt'], 0, 2.6, 1), waiting: way(['habit', 'tap', 'look', 'tilt'], 0, 13, 1),
  // The helper. Being right is shared, being wrong is met with interest, never with a sad face.
  right: way(['hop', 'clap', 'nod', 'proud', 'clap', 'cheer'], 60, 0, 2), wrong: way(['tilt', 'scratch', ['shrug', 0.7]], 60, 0, 1), show: way(['point'], 120, 1.5, 2), warn: way(['lean'], 260, 3, 2),
};
/** How the friends take it differently. */
const TEMPER: Record<string, Partial<Record<Happening, Do[]>>> = {
  // Dot is new to everything, so everything is wonderful.
  dot: { picked: ['clap', 'hop'], take: ['hop', 'spin'], big: ['spin'], ouch: ['gasp'], castled: ['clap'], ponder: ['tilt', 'habit', 'scratch'], waiting: ['habit', ['hop', 0.6], 'look'] },
  // Tumble is shy. He is sorry when he takes something, and hides when something is taken from him.
  tumble: { hi: ['peek', ['wave', 0.6]], again: [['wave', 0.6]], picked: ['nod', 'peek'], take: ['flinch'], big: ['hide'], fork: ['peek'], queen: ['peek'], check: ['peek'], ouch: ['hide', 'flinch'], gone: ['hide'], checked: ['hide'], forked: ['hide'], ponder: ['peek', 'tilt', 'habit'], waiting: ['peek', 'habit'], win: ['peek'], lose: ['clap'] },
  waffles: { picked: ['hop', 'habit'], take: ['hop', 'clap'], big: ['dance'], ouch: ['tilt'], gone: ['slump'], castled: ['tilt'], trade: ['hop'], ponder: ['tilt', 'tap', 'habit'], waiting: ['habit', 'lean', 'tap'], lose: ['dance'] },
  pebble: { take: ['nod'], big: ['proud'], queen: ['clap'], ouch: ['sigh'], gone: ['sigh'], checked: ['habit'], forked: ['shrug'], ponder: ['yawn', 'nod', 'scratch'], waiting: ['yawn', 'habit'], turn: ['nod'] },
  ziggy: { picked: ['hop', 'habit'], take: ['hop'], big: ['spin'], check: ['hop'], ouch: ['gasp', 'hop'], ponder: ['tap', 'habit', 'look'], waiting: ['habit', ['hop', 0.7], 'tap'] },
  // Marzipan would never show that she minds.
  marzipan: { hi: ['nod'], again: ['nod'], picked: ['habit', 'nod'], take: ['habit'], big: ['proud'], queen: ['proud'], ouch: ['shrug'], gone: [['flinch', 0.6], 'habit'], checked: [['tilt', 0.7]], forked: ['shrug'], castled: ['yawn'], turn: ['habit'], ponder: [['tap', 0.7, 0.8], 'look'], waiting: ['yawn', 'habit', 'look'], lose: ['nod'] },
  bramble: { hi: ['nod'], again: ['nod'], take: ['nod'], big: ['proud'], queen: ['proud'], ouch: ['sigh'], checked: ['habit'], forked: ['scratch'], ponder: ['habit', 'scratch'], waiting: ['habit', 'nod', 'sigh'] },
  // The captain lifts his hat for everything.
  fizz: { hi: ['habit'], again: ['habit'], after: ['habit'], beat: ['habit'], back: ['habit'], take: ['clap', 'proud'], big: ['cheer'], fork: ['habit'], castled: ['habit'], ouch: ['gasp'], ponder: ['scratch', 'tap', 'lean'], waiting: ['habit', 'lean', 'look'], lose: ['habit', 'bow'] },
  juniper: { picked: ['hop', 'tap'], take: ['hop'], big: ['dance'], ouch: ['gasp'], checked: ['hop'], ponder: [['tap', 1, 1.4], ['hop', 0.4, 1.4]], waiting: ['habit', 'tap', ['hop', 0.5]] },
  otis: { picked: ['clap', 'giggle'], take: ['clap'], ouch: ['shrug'], gone: ['sigh'], checked: ['tilt'], castled: ['clap'], ponder: ['tilt', 'habit'], waiting: ['habit', 'giggle'] },
  maple: { take: ['nod'], big: ['proud'], queen: ['bow'], ouch: [['sigh', 0.7]], gone: ['sigh'], checked: ['tilt'], queened: ['bow'], ponder: ['habit', 'tilt'], waiting: ['habit', 'look'], lose: ['bow'] },
  // Sable listens and narrows his eyes. More he does not give away.
  sable: { hi: ['nod'], again: ['nod'], picked: ['nod', 'habit'], take: ['lean'], big: ['proud'], queen: ['poke'], check: ['lean'], ouch: ['habit'], gone: ['habit'], checked: ['lean'], forked: ['habit'], castled: ['habit'], ponder: ['habit', 'lean'], waiting: ['habit', 'look'], win: ['poke'], lose: ['bow'] },
  quill: { take: ['nod'], big: ['nod'], fork: ['proud'], ouch: ['tilt'], gone: ['gasp'], checked: ['tilt'], castled: ['nod'], queened: ['nod'], ponder: ['habit', 'scratch', 'nod'], waiting: ['habit', 'nod'], lose: ['bow'] },
  ember: { hi: ['nod'], again: ['nod'], take: ['nod'], big: ['proud'], ouch: ['sigh'], gone: ['habit'], checked: ['habit'], forked: ['sigh'], ponder: ['habit', 'nod'], waiting: ['habit', 'yawn'], win: ['poke'], lose: ['bow'] },
  // The bird of the child, when nobody else stands on this side.
  me: { take: ['hop'], big: ['cheer'], gone: ['slump'], ouch: ['flinch'], checked: ['gasp'], castle: ['nod'], fork: ['proud'], queen: ['dance'], win: ['dance'], lose: ['bow'], draw: ['bow'], waiting: ['look', 'tilt'] },
};
/** How quickly somebody is at it. */
const QUICK: Record<string, number> = { waffles: 1.15, pebble: 0.6, ziggy: 1.1, marzipan: 0.95, bramble: 0.8, juniper: 1.4, maple: 0.9, quill: 0.9, ember: 0.75 };
/** Raised arms take the hands off the edge. */
const LIFT = /wave|scratch|clap|shrug|cheer|dance|gasp|poke|habit|giggle|proud|spin|slump|flinch/;
/** What is also heard: glad or not, how often out of ten times, and after how many quiet seconds. Seldom, or it would soon be a nuisance. */
const HEARD: Partial<Record<Happening, [glad: 0 | 1, often: number, gap: number]>> = {
  hi: [1, 10, 3], again: [1, 10, 3], after: [1, 10, 3], beat: [1, 10, 3], back: [1, 10, 3], poke: [1, 10, 0.5], picked: [1, 4, 6], take: [1, 4, 9], big: [1, 10, 5], fork: [1, 6, 9], queen: [1, 10, 5], queened: [1, 5, 9],
  ouch: [0, 5, 9], gone: [0, 10, 5], forked: [0, 6, 9], checked: [0, 5, 9], waiting: [1, 1, 25], right: [1, 1.5, 15], warn: [0, 5, 12],
};
interface Role { rig: () => Element | null; id: () => string; till: number; rank: number; heard: Map<Happening, number>; turn: Map<Happening, number>; T: number }
const role = (rig: () => Element | null, id: () => string): Role => ({ rig, id, till: 0, rank: 0, heard: new Map(), turn: new Map(), T: 0 });
const far = role(friend, () => seat?.dataset.who ?? ''), near = role(guide, () => who);
function react(x: Role, h: Happening, at?: Pt | null) {
  const w = WAYS[h], now = performance.now(); if (!w || calm() || !x.rig()) return; if (now - (x.heard.get(h) ?? -1e9) < w.every * 1000 || (now < x.till && w.rank < x.rank)) return;
  const L = TEMPER[x.id()]?.[h] ?? w.does, i = (x.turn.get(h) ?? Math.floor(Math.random() * L.length)) % L.length, d = L[i]; x.turn.set(h, i + 1); x.heard.set(h, now); x.rank = w.rank; x.till = now + w.after + 1500; clearTimeout(x.T);
  x.T = window.setTimeout(() => {
    const el = x.rig(), c = HEARD[h]; if (!el) return; if (c && Math.random() * 10 < c[1] && (h === 'poke' || !me()?.set.voice)) { const id = x.id(); voiceSound(!id || id === 'pip' || id === 'me' ? 'bird' : botById(id).animal, c[0], c[2]); } if (d === 'hide') return hide(); const [clip, size, speed] = Array.isArray(d) ? d : [d], paws = x === far ? seat?.querySelector('.paws') : null, up = paws && LIFT.test(clip);
    if (up) paws.classList.add('up'); void perform(el, clip, { at: at ?? undefined, size, speed }).then(() => { if (up) paws.classList.remove('up'); });
  }, w.after);
}
/** What the friend at the table makes of it. */
export const friendFeels = (h: Happening, at?: Pt | null) => react(far, h, at);
/** The same for the one who stands with the child: Pip, a friend who explains, or the bird. */
export const helperFeels = (h: Happening, at?: Pt | null) => react(near, h, at);
/** Behind the edge, and after a moment carefully out again. The hands stay where they are. */
function hide() { const b = seat?.querySelector('.face > span'); if (b) glide(b, 2300, (k) => { const down = ease.inOut(part(k, 0.03, 0.15)), eye = ease.inOut(part(k, 0.42, 0.52)), up = part(k, 0.74, 1), pre = Math.sin(part(k, 0, 0.06) * Math.PI), y = 64 * down - 22 * eye - 42 * (up > 0 ? swing(up, 1, 5) : 0); return { y: y - 3 * pre, h: 1 + 0.04 * pre, x: Math.sin(k * 60) * 0.5 * down * (1 - eye) }; }); }

// ---- eyes, and what somebody does while nothing happens ----
let who = '', deed = 0, lands = 0, spot: Pt | null = null, leant = false, glance = 0, wired = false, /** The helper explains something, or the friend thinks. */ hush = false, pondering = false;
/** While Pip warns or explains, nobody does anything funny. */
export const quietly = (on: boolean) => { hush = on; }; export const thinking = (on: boolean) => { if (on !== pondering) { pondering = on; glance = 0; } };
function wire() {
  if (wired) return; wired = true; const see = (at: Pt, ms: number, both = true) => { deed = performance.now(); spot = at; leant = false; lookAt(guide(), at, ms); if (both) lookAt(friend(), at, ms); }; let last = 0;
  on('pick', (d) => see(d.at, 2500)); on('drag', (d) => { const t = performance.now(); if (t - last > 90) { last = t; see(d.at, 1200); } }); on('drop', (d) => see(d.at, 900));
  on('move', (d) => { deed = performance.now(); lands = deed + d.ms; spot = d.to; leant = false; const el = guide(), f = friend(); lookAt(el, d.from, 300); if (d.own) lookAt(f, d.from, 300); setTimeout(() => { lookAt(el, d.to, d.ms + 900); if (d.own) lookAt(f, d.to, d.ms + 900); }, Math.min(110, d.ms * 0.3)); });
  on('check', (d) => { lookAt(guide(), d.king, 1200); lookAt(friend(), d.king, 1200); }); on('mate', (d) => see(d.king, 2600)); on('promo', (d) => see(d.at, 1500));
  setInterval(() => {
    const g = guide(), f = friend(); if ((!g && !f) || calm() || document.hidden) return; const now = performance.now(), quiet = now - deed; if (quiet < (pondering ? 500 : 1800)) return;
    if (now > glance) {
      const b = document.querySelector('main .duo .board')?.getBoundingClientRect(); glance = now + (pondering ? 520 + Math.random() * 700 : 2600 + Math.random() * 2800); if (!b?.width) return;
      // Mostly at the middle of the board, sometimes at each other, sometimes at the child.
      const p = { x: b.left + b.width * (0.5 + (Math.random() - 0.5) * 0.8), y: b.top + b.height * (0.5 + (Math.random() - 0.5) * 0.7) }; if (pondering) lookAt(f, p, 900); else { const k = Math.random(); if (f) lookAt(f, k < 0.5 ? p : k < 0.7 ? g : null, 1500); if (g && !hush) lookAt(g, k < 0.55 ? spot ?? p : k < 0.7 && f ? f : null, 1600); }
    }
    if (pondering) { if (quiet > 900) friendFeels('ponder', spot); return; } if (hush) return;
    if (g && !leant && quiet > 9000) { leant = true; void perform(g, 'lean', { at: spot ?? document.querySelector('main .duo .board') }); } else if (f && quiet > 11000) friendFeels('waiting', spot);
  }, 420);
}
