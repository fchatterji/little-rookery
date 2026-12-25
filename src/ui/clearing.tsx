// The clearing in the wood where the friends are. In front one of them waits at a table and invites. Behind it a way of stepping stones goes from friend to friend,
// from the smallest to the strongest, and each one is at home there and busy with its own things, one at a time.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BOTS, botById, type Bot } from '../content/bots';
import { news } from '../content/friends';
import { Critter } from './critters';
import { Icon } from './icons';
import { Piece } from './pieces';
import { Tokens } from './dare';
import { HOMES } from './homes';
import { Trail } from './trail';
import { useTalk } from './motion';
import { calm } from '../anim/loop';
import { Body, beats, hush, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { glide } from '../anim/keys';
import { Ambience, blow, rustle } from '../anim/ambience';
import { burst, mid, type Pt } from '../anim/particles';
import { sfx } from '../core/sound';
import { useMe } from '../state/store';
import '../styles/clearing.css';

type C = ComponentChildren;
const O = { stroke: '#22304a', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

// ---- one friend at home ----
/** What it sits in, the friend, and what is in front of it. `Body` moves the friend, and whatever goes below the front is not seen. */
export function AtHome({ id, body, talk, children }: { id: string; body?: { current: Body | null }; talk?: boolean; children?: C }) {
  const h = HOMES[id], [x, y, s, cut = 150] = h.at, H = 85 + cut, S = s * 1.32, ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => { if (!body) return; body.current = new Body(ref.current!); return () => body.current?.free(); }, [id]);
  return <span class={`in-home at-${id}`} aria-hidden="true"><svg viewBox="0 0 200 170">{h.back}</svg><span class="nook" style={{ bottom: `${(170 - cut) / 1.7}%` }}><span class="who-body" ref={ref} style={{ left: `${(x + 12 - S / 2) / 2.24}%`, width: `${S / 2.24}%`, bottom: `${((cut - y) / H) * 100}%` }}><Critter kind={botById(id).animal} bare size="100%" talk={talk} /></span></span><svg viewBox="0 0 200 170">{h.front}</svg>{children}</span>;
}
/** Starts what the friend likes to do. Says how long it takes. */
export const play = (box: Element | null | undefined, body: Body | null) => { const el = body?.el as HTMLElement | undefined; return box && el ? HOMES[(box.className.match(/at-(?!home)([a-z]+)/) ?? [])[1]]?.act({ el, b: body!, S: el.offsetWidth, box: box as HTMLElement, toy: box.querySelector('.h-toy') }) ?? 1 : 1; };

const bodies = new WeakMap<Element, Body>();
function Pal({ b, stop, next, away, tale }: { b: Bot; stop: number; /** The best one to play with now. */ next: boolean; /** It sits at the table in front. */ away: boolean; tale: boolean }) {
  const p = useMe(), ref = useRef<HTMLAnchorElement>(null), body = useRef<Body | null>(null), nr = useRef(b.level), [w, l, d] = p.bots[b.id] ?? [0, 0, 0], met = w + l + d > 0;
  useLayoutEffect(() => { if (body.current) bodies.set(ref.current!, body.current); }, []);
  useTurn(() => (away ? null : ref.current), () => (nr.current++ % 3 === 2 ? (void perform(body.current?.el, 'habit'), 2.4) : play(ref.current!.querySelector('.in-home'), body.current)), next ? 1.6 : 1, [away]);
  const tap = () => { sfx('tap'); hush(2); body.current?.hop(14, 0.3); };
  return <a ref={ref} class={`pal14 ${away ? 'not-home' : ''} ${w ? 'beaten' : ''}`} data-id={b.id} href={`#/friend/${b.id}`} onClick={tap}><i class="way-spot" data-stop={stop} /><AtHome id={b.id} body={body}>{away && <span class="at-table"><Critter kind={b.animal} size={46} /><b>At the table</b></span>}</AtHome>
    <span class="plaque"><b>{b.name}</b><small>Level {b.level}</small>{met && <Tokens bot={b.id} size={17} />}{w > 0 && <i class="won-crown" title="Beaten"><Icon n="crown" size={17} /></i>}</span>{next && !away ? <span class="flagn">Try me</span> : tale && <span class="flagn tells">New tale</span>}</a>;
}

/** How many stand side by side: on a phone three and two, so that nobody stands behind another. */
const ROWS: [number, number[]][] = [[1060, [5, 4, 5]], [640, [4, 3, 4, 3]], [0, [3, 2, 3, 2, 3, 1]]];
export function Wood({ next, away, shy }: { /** Who fits best. */ next: string; /** Who is not at home, because it sits at the table. */ away?: string; shy?: string }) {
  const p = useMe(), ref = useRef<HTMLDivElement>(null), rows = (w: number) => ROWS.find((r) => w >= r[0])![1], [R, setR] = useState(() => rows(document.documentElement.clientWidth)); let n = 0, best = 0; BOTS.forEach((b, i) => { if (p.bots[b.id]?.[0]) best = i + 1; });
  useLayoutEffect(() => { const f = () => setR((o) => { const m = rows(ref.current!.clientWidth); return m.join() === o.join() ? o : m; }); f(); const o = new ResizeObserver(f); o.observe(ref.current!); return () => o.disconnect(); }, []);
  // Whoever is nearest looks up when a finger or the mouse comes near.
  useEffect(() => {
    if (calm()) return; const el = ref.current!; let near: Element | null = null, t = 0, back = 0;
    const rest = () => { const b = near && bodies.get(near); if (b) { b.to({ r: 0, y: 0 }); lookAt(b.el, null); } near = null; };
    const see = (e: PointerEvent) => {
      if (e.timeStamp - t < 90) return; t = e.timeStamp; let d = 190, n: Element | null = null; for (const a of el.querySelectorAll('.pal14:not(.not-home)')) { const m = mid(a, 0.5, 0.35) as Pt, q = Math.hypot(m.x - e.clientX, m.y - e.clientY); if (q < d) { d = q; n = a; } }
      if (n !== near) { rest(); near = n; const b = n && bodies.get(n); if (b) { const m = mid(n) as Pt; b.to({ r: Math.max(-8, Math.min(8, (e.clientX - m.x) / 9)), y: -5 }); hush(1.2); } } if (near) lookAt(bodies.get(near)?.el, { x: e.clientX, y: e.clientY }, 1500); clearTimeout(back); back = window.setTimeout(rest, 1500);
      if (e.type === 'pointerdown' && !(e.target as Element).closest('a, button')) rustle({ x: e.clientX, y: e.clientY }, 5, 200);
    };
    el.addEventListener('pointermove', see, { passive: true }); el.addEventListener('pointerdown', see, { passive: true }); return () => { clearTimeout(back); el.removeEventListener('pointermove', see); el.removeEventListener('pointerdown', see); };
  }, []);
  // Who is far away from the screen need not be drawn.
  useEffect(() => { const o = new IntersectionObserver((E) => E.forEach((e) => e.target.classList.toggle('unseen', !e.isIntersecting)), { rootMargin: '160px 0px' }); for (const e of ref.current!.closest('main')!.querySelectorAll('.rows14, .glade-in, .lodge > div')) o.observe(e); return () => o.disconnect(); }, [R]);
  const goal = BOTS.findIndex((b) => b.id === next) + 1;
  return <section class="wood" ref={ref} aria-label="All friends"><Trail look="grass" lit={best} sig={R.join()} spark={() => ref.current?.querySelector(`[data-stop="${goal}"]`)} /><i class="way-spot start" data-stop="0" />
    {R.map((m, r) => <div key={r} class={`rows14 n${m} ${r % 2 ? 'back' : ''}`} style={{ '--n': m }}>{BOTS.slice(n, (n += m)).map((b) => <Pal key={b.id} b={b} stop={b.level} next={b.id === next} away={b.id === away} tale={b.id === shy || (!!p.friends[b.id] && !!p.bots[b.id] && news(p, b.id) >= 0)} />)}</div>)}<Bushes n={R.length} /></section>;
}
/** Trees and bushes at both sides, further up the wood is darker. */
function Bushes({ n }: { n: number }) {
  const G = ['#7cc06a', '#68b160', '#549d5c', '#3f8863', '#3a7068', '#475a78'], L = ['#a5dc8c', '#93d082', '#7dc27d', '#62ac84', '#5b9389', '#6b7ca0'];
  return <div class="bushes view" aria-hidden="true">{Array.from({ length: n * 2 + 1 }, (_, i) => { const k = Math.min(5, Math.round((i / (n * 2)) * 5)); return <span key={i} class={`brush ${i % 2 ? 'r' : 'l'}`} style={{ top: `${((i + 0.1) / (n * 2 + 1)) * 100}%` }}><svg viewBox="0 0 120 130"><path d="M52 80h16l4 46H48z" fill="#7a5232" /><g fill={G[k]}><circle cx="60" cy="42" r="38" /><circle cx="30" cy="66" r="26" /><circle cx="92" cy="66" r="26" /></g><g fill={L[k]} opacity=".7"><circle cx="50" cy="30" r="13" /><circle cx="26" cy="60" r="8" /><circle cx="86" cy="58" r="9" /></g></svg></span>; })}</div>;
}

// ---- the one who waits at the table ----
/** A stump with a board on it. */
const Stump = () => <svg class="c-stump" viewBox="0 0 320 128" aria-hidden="true"><g {...O}><path d="M14 40q2 40 6 78 140 24 280 0 4-38 6-78z" fill="#8f5f38" /><path d="M46 62l4 56M96 72l2 54M160 76v52M224 72l-2 54M274 62l-4 56" stroke="#6d4526" stroke-width="4" /><ellipse cx="160" cy="40" rx="147" ry="34" fill="#e9c58c" /><ellipse cx="160" cy="40" rx="130" ry="28" fill="none" stroke="#c8965a" stroke-width="3" /></g><path d="M84 18h152l34 40H50z" fill="#fff3dc" {...O} stroke-width="3.500" />{Array.from({ length: 32 }, (_, k) => { const r = Math.floor(k / 8), c = k % 8; if ((r + c) % 2 === 0) return null; const X = (i: number, q: number) => 84 - 34 * q + (152 + 68 * q) * (i / 8), a = r / 4, z = (r + 1) / 4; return <path key={k} fill="#6fae58" d={`M${X(c, a)} ${18 + 40 * a}H${X(c + 1, a)}L${X(c + 1, z)} ${18 + 40 * z}H${X(c, z)}z`} />; })}</svg>;
/** What stands on it: piece, middle, foot and size in the picture of the stump. The last three are the child's. */
const MEN: [number, number, number, number][] = [[14, 150, 29, 30], [10, 112, 30, 27], [9, 190, 38, 23], [6, 184, 62, 37], [2, 98, 61, 35], [1, 140, 55, 29]];
export function Glade({ b, line, kind, children }: { b: Bot; line?: string; /** In a game it thinks, before it it invites. */ kind: 'asks' | 'thinks'; children: C }) {
  const p = useMe(), ref = useRef<HTMLElement>(null), who = useRef<HTMLButtonElement>(null), body = useRef<Body | null>(null), nr = useRef(0), talk = useTalk(line ?? '');
  useLayoutEffect(() => { body.current = new Body(who.current!); if (calm()) return; body.current.set({ y: who.current!.offsetWidth * 0.8 }); const T = beats([[0.22, () => { body.current!.to({ y: 0 }).kick({ s: 1.6 }); }], [0.75, () => perform(who.current, kind === 'asks' ? 'wave' : 'nod')]]); return () => { T(); body.current?.free(); }; }, [b.id]);
  useTurn(() => ref.current, () => {
    const g = body.current!, el = who.current!, men = ref.current!.querySelectorAll('.men > span'), sign = ref.current!.querySelector('.sign.next'), S = el.offsetWidth, k = nr.current++ % 3, m = men[3 + Math.floor(Math.random() * 3)] ?? sign;
    if (k === 0) { beats([[0, () => { g.to({ r: -5, y: S * 0.03 }); lookAt(el, m, 1500); }], [0.5, () => perform(el, 'reach', { at: m })], [0.85, () => glide(m, (q) => ({ translate: `0 ${(-26 * Math.sin(Math.min(1, q) * Math.PI)).toFixed(1)}px`, rotate: `${(9 * Math.sin(q * Math.PI)).toFixed(1)}deg` }), { hz: 1.7, z: 0.9 })], [1.7, () => { g.to({ r: 0, y: 0 }); lookAt(el, null); }]]); return 2.4; }
    if (k === 1 && kind === 'asks') { beats([[0, () => { g.to({ s: 0.05 }); perform(el, 'point', { at: sign }); lookAt(el, sign, 1300); }], [0.55, () => glide(sign, (q) => ({ rotate: `${(1.7 * (1 - q)).toFixed(2)}deg` }), { hz: 3, z: 0.2, early: false })], [1.5, () => { g.to({ s: 0 }); perform(el, 'nod'); }]]); return 2.4; }
    void perform(el, kind === 'thinks' ? 'scratch' : 'habit'); return 2.6;
  }, 1.5, [b.id, kind]);
  useEffect(() => { if (!calm()) return blow(ref.current!.querySelector('.canopy')!, (w, now) => `rotate(${(w * 1.2 + Math.sin(now * 0.6) * 0.4).toFixed(2)}deg)`, { hz: 0.7, z: 0.2 }); }, []);
  const poke = () => { sfx('tap'); hush(2.5); body.current?.hop(who.current!.offsetWidth * 0.12, 0.36); perform(who.current, 'poke'); burst(mid(who.current, 0.5, 0.2), { kind: 'heart', n: 2, speed: 90, dir: -90, fan: 80, size: 18 }); };
  return <section class="clearing" ref={ref}><Scenery /><div class="glade-in"><div class="inviter">{line && <p class="inviter-says" aria-live="polite">{line}</p>}<div class="inviter-clip"><button type="button" class="inviter-who" ref={who} aria-label={`Say hi to ${b.name}`} onClick={poke}><Critter kind={b.animal} bare size="100%" talk={talk} mood={kind === 'thinks' ? 'think' : 'happy'} /></button></div>
    <Stump /><div class="men" aria-hidden="true">{MEN.map(([pc, x, y, s], i) => <span key={i} style={{ left: `${(x - s / 2) / 3.2}%`, bottom: `${(128 - y) / 1.28}%`, width: `${s / 3.2}%` }}><Piece p={pc} set={p.pieces} /></span>)}</div></div>{children}</div></section>;
}
/** Tall trees, light that falls between them, and the way that goes on into the wood. */
const Scenery = () => <><svg class="glade-bg" viewBox="0 0 600 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect x="-600" width="1800" height="460" fill="#bfe8f2" /><g fill="#a9dcc6"><circle cx="60" cy="250" r="120" /><circle cx="200" cy="230" r="100" /><circle cx="330" cy="240" r="110" /><circle cx="480" cy="226" r="120" /><circle cx="600" cy="250" r="110" /><circle cx="-90" cy="240" r="130" /><circle cx="740" cy="240" r="130" /><circle cx="-260" cy="240" r="130" /><circle cx="900" cy="240" r="130" /></g><g fill="#86c98d"><circle cx="0" cy="310" r="96" /><circle cx="120" cy="320" r="70" /><circle cx="490" cy="316" r="76" /><circle cx="610" cy="306" r="100" /><circle cx="-160" cy="310" r="110" /><circle cx="770" cy="306" r="120" /><circle cx="-320" cy="310" r="110" /><circle cx="930" cy="306" r="120" /></g><path d="M-600 330Q300 270 1200 330V460H-600z" fill="#9ed67e" /><path d="M-600 380Q300 330 1200 380V460H-600z" fill="#8bca70" />
  <g fill="#8a5f3a"><path d="M-14 0h64l12 360h-92zM548 0h70l18 370h-96z" /></g><path d="M8 0l4 350M30 0l8 350M572 0l-8 350M596 0l4 350" stroke="#6d4828" stroke-width="5" fill="none" /><g fill="#fff7c4" opacity=".34"><path d="M180-20h50L130 420H40z" /><path d="M300-20h70l30 440H250z" /><path d="M430-20h40l110 440h-90z" /></g><g fill="#ff9fb6"><circle cx="86" cy="420" r="6" /><circle cx="520" cy="400" r="6" /><circle cx="452" cy="432" r="5" /></g><g fill="#fff"><circle cx="120" cy="396" r="5" /><circle cx="494" cy="426" r="5" /><circle cx="548" cy="436" r="5" /></g></svg>
  <svg class="canopy" viewBox="0 0 600 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><g fill="#4f9a55">{[-560, -440, -320, -200, -90, 10, 90, 510, 600, 700, 800, 920, 1040, 1160].map((x, i) => <circle key={x} cx={x} cy={6 + (i % 3) * 9} r={74 - (i % 2) * 12} />)}</g><g fill="#74b96c" opacity=".75">{[-30, 60, 540, 620, -160, 760, -300, 900].map((x, i) => <circle key={x} cx={x} cy={14 + (i % 3) * 9} r={26 - (i % 2) * 7} />)}</g></svg><Ambience kind="day" class="in-glade" /></>;
