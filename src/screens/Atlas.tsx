// The map of the Lantern Journey: one tall picture that goes up from the meadow to the edge of the sky, with one road through twelve lands.
// It scrolls by itself inside the page, so the way back and the title stay in reach. The painted land is in content/atlas.tsx.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import '../styles/atlas.css';
import { DOWN, HIGH, Ground, hub, picture, road, UP } from '../content/atlas';
import { WORLDS, Spot } from '../content/worlds';
import '../content/worlds2';
import { botById } from '../content/bots';
import { ORDER, BEFORE, worldOpen, currentWorld } from '../core/pace';
import { Top } from '../ui/common';
import { Critter } from '../ui/critters';
import { Icon } from '../ui/icons';
import { Gondola } from '../ui/journey';
import { Glim } from '../ui/story';
import { useSeen } from '../ui/motion';
import { Ambience, airOf } from '../anim/ambience';
import { useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { calm, run } from '../anim/loop';
import { clamp, drift, ease, lerp } from '../anim/spring';
import { burst, mid } from '../anim/particles';
import { pose } from '../anim/keys';
import { air, awake, sfx } from '../core/sound';
import { me, useMe, type Profile } from '../state/store';

/** The sky above the last land, and the grass below the first one. */
const SKY = 300, FOOT = 96, TALL = SKY + 12 * HIGH + FOOT;
const top = (i: number) => SKY + (11 - i) * HIGH;
const lit = (p: Profile, i: number) => Math.floor(p.worlds[ORDER[i]] / 5);
/** How big one step of the drawing is on this screen, and how far the road swings. */
function measure(W: number) { const u = Math.max(Math.min(W / 400, 1.5), W / 1200); return { W, u, k: clamp((W / u / 400) * 0.96, 1, 1.75) }; }
const guess = () => measure(innerWidth - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav')) || 0));
/** How far to scroll so that a land with its name and the balloon can be seen. */
function view(B: HTMLElement, n: number, ways: Way[], u: number) { const i = Math.floor(n / 6), y = (ways[i].lamps[n % 6][1] + top(i)) * u, H = B.clientHeight; return clamp(clamp(top(i) * u - 62, y - H + 80, y - H * 0.4), 0, B.scrollHeight - H); }
/** Which lantern the balloon was at the last time, and how far each child had scrolled when it left. */
const stood = new Map<string, number>(), left = new Map<string, number>();

/** The painted ground. It starts as a drawing in the page and becomes one picture as soon as that is ready. */
function Painted({ i, k, n, near, wait }: { i: number; k: number; n: number; near: boolean; wait: number }) {
  const [src, setSrc] = useState(''); useEffect(() => { let on = true; const t = setTimeout(() => picture(i, k, n).then((u) => on && setSrc(u), () => {}), 700 + wait * 130); return () => { on = false; clearTimeout(t); }; }, [i, k, n]);
  return src ? <img class="realm-art" src={src} alt="" decoding="sync" draggable={false} /> : near ? <Ground i={i} k={k} n={n} /> : null;
}
/** Soft mist that lies over the land. */
const Fog = ({ y, s, back }: { y: number; s: number; back?: boolean }) => <svg class={`fog ${back ? 'back' : ''}`} viewBox="0 0 1700 150" style={{ top: `calc(${y} * var(--u))` }}><defs><radialGradient id="fog"><stop offset="0" stop-color="#e8ecff" stop-opacity=".95" /><stop offset=".55" stop-color="#d9e0fb" stop-opacity=".5" /><stop offset="1" stop-color="#cfd8fa" stop-opacity="0" /></radialGradient></defs>{Array.from({ length: 11 }, (_, k) => <ellipse cx={60 + k * 158} cy={75 + ((k * 37 + s * 13) % 34) - 17} rx={150 + ((k * 53) % 60)} ry={38 + ((k * 29 + s * 7) % 26)} fill="url(#fog)" />)}</svg>;

/** What lives in a land: its big building, its friend, and its sign. */
function Land({ i, p, here, asleep, near, k }: { i: number; p: Profile; here: boolean; /** Not open yet, or just about to wake up. */ asleep: boolean; near: boolean; k: number }) {
  const w = ORDER[i], W = WORLDS[w], ok = worldOpen(p, w), n = lit(p, i), ref = useRef<HTMLAnchorElement>(null), fresh = ok && !p.worlds[w] && i > 0, before = WORLDS[BEFORE[w]]?.name;
  const who = () => ref.current?.querySelector('.guide') ?? null;
  // Now and then the friend looks who is on the road, or does what this friend does.
  useTurn(who, () => { if (asleep) return 0.4; const e = who(); if (Math.random() < 0.5) { lookAt(e, mid(document.querySelector('.gondola')), 1800); perform(e, 'wave'); } else perform(e, 'habit'); return 1.9; }, 1, [near, asleep]);
  const stir = () => { sfx('tap'); const e = who(); perform(e, 'yawn'); pose(e, [{ rotate: '0deg' }, { rotate: i % 2 ? '-7deg' : '7deg', scale: '1.05 .94', offset: 0.3 }, { rotate: '0deg', scale: '1 1' }], 900); pose(ref.current!.querySelector('.plate'), [{ translate: '0 0' }, { translate: '-6px 0', offset: 0.2 }, { translate: '5px 0', offset: 0.45 }, { translate: '-3px 0', offset: 0.7 }, { translate: '0 0' }], 460); };
  return <a ref={ref} class={`world-card land ${i % 2 ? 'west' : 'east'} ${ok ? '' : 'locked'} ${asleep ? 'asleep' : ''} ${here ? 'here-now' : ''}`} style={{ top: `calc(${top(i) - 70} * var(--u))` }} href={ok ? `#/world/${w}` : undefined} aria-disabled={!ok} aria-current={here ? 'location' : undefined} onClick={ok ? () => sfx('tap') : stir}>
    <span class="hub" style={{ left: `calc(50% + ${(hub(i, k) - 200).toFixed(1)} * var(--u))` }}>{asleep && <i class="moonlight" />}<Spot w={w} i={5} lit={n >= 6 && !asleep} size="100%" />
      {near && <span class="guide" aria-hidden="true"><Critter kind={botById(W.guide).animal} bare size="100%" mood={asleep ? 'sleep' : n >= 6 ? 'cheer' : 'happy'} /></span>}
      <span class="plate"><b>{W.name}</b><small>{!ok ? `Light 4 lanterns in ${before} first` : asleep ? 'Shh! Still asleep.' : W.theme}</small><span class="lights">{ok && !asleep ? W.spots.map((_, j) => <i key={j} class={j < n ? 'on' : ''} />) : <Icon n="lock" size={18} />}</span>{here && !asleep && <span class="btn gold"><span>{p.worlds[w] >= 30 ? 'Visit again' : p.worlds[w] ? 'Keep going' : 'Start here'}</span></span>}{fresh && !asleep && <span class="new">New place</span>}</span></span></a>;
}

export function Worlds() {
  const p = useMe(), here = ORDER.indexOf(currentWorld(p)), box = useRef<HTMLDivElement>(null), [m, setM] = useState(guess), open = ORDER.findIndex((w) => !worldOpen(p, w)), sleeps = open < 0 ? 12 : open;
  // The balloon stands at the lantern that comes next. A land that has just opened is still asleep until the balloon is there.
  const key = p.id, spot = here * 6 + Math.min(5, lit(p, here)), [from] = useState(() => stood.get(key) ?? (here && !p.worlds[ORDER[here]] ? spot - 3 : spot)), [waking, setWaking] = useState(() => (!calm() && Math.floor(from / 6) < here && !p.worlds[ORDER[here]] ? here : -1));
  const veil = useRef(waking), ways = useMemo(() => ORDER.map((_, i) => road(i, m.k)), [m.k]), [near, setNear] = useState<Set<number>>(() => new Set([here, here + 1, Math.floor(from / 6)])), [away, setAway] = useState(0);
  useLayoutEffect(() => { const el = box.current!, f = () => setM((o) => (o.W === el.clientWidth ? o : measure(el.clientWidth))); f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, []);
  // What is far away is not there: friends, weather and mist come when their land comes near.
  useEffect(() => {
    const el = box.current!, o = new IntersectionObserver((es) => setNear((s) => { const n = new Set(s); for (const e of es) { const i = +(e.target as HTMLElement).dataset.i!; if (e.isIntersecting) n.add(i); else n.delete(i); } return n; }), { root: el, rootMargin: '18% 0px' });
    el.querySelectorAll('.realm').forEach((e) => o.observe(e)); return () => { o.disconnect(); left.set(key, el.scrollTop / Math.max(1, el.scrollHeight)); };
  }, []);
  const home = () => box.current!.scrollTo({ top: view(box.current!, spot, ways, m.u), behavior: calm() ? 'auto' : 'smooth' });
  // The friends come one after the other while nobody is waiting, so that scrolling does not have to wait for them.
  const [came, setCame] = useState(0); useEffect(() => { if (came > 11) return; const t = setTimeout(() => setCame(came + 1), came ? 170 : 1500); return () => clearTimeout(t); }, [came]);
  const live = [...near].sort((a, b) => a - b);
  return <main class="page scene-page map-page" style={{ '--u': m.u.toFixed(4) + 'px' }}>
    <Top title="Lantern Journey" back="#/puzzles" read><a class="btn soft to-story" href="#/story" aria-label="The story so far" onClick={() => sfx('tap')}><Icon n="learn" size={24} /><span>Story</span></a></Top>
    <div class="atlas" ref={box}><div class="atlas-in worlds" style={{ height: `calc(${TALL} * var(--u))` }}>
      {near.has(11) && <LastSky done={p.worlds[11] >= 30} />}
      {ORDER.map((w, i) => <div key={w} class="realm" data-i={i} style={{ top: `calc(${top(i) - UP} * var(--u))`, height: `calc(${HIGH + UP + (i ? DOWN : FOOT)} * var(--u))`, zIndex: 12 - i }}><Painted i={i} k={m.k} n={lit(p, i)} near={near.has(i)} wait={Math.abs(i - here)} /></div>)}
      {sleeps < 12 && <i class="nightfall" style={{ height: `calc(${top(sleeps) + HIGH + 34} * var(--u))` }} />}{veil.current >= 0 && <i class={`nightfall veiled ${waking < 0 ? 'gone' : ''}`} style={{ top: `calc(${top(veil.current) - 60} * var(--u))`, height: `calc(${HIGH + 94} * var(--u))` }} />}
      {live.filter((i) => i < sleeps && i !== waking).slice(0, 2).map((i) => <div key={'air' + i} class="land-air" style={{ top: `calc(${top(i)} * var(--u))` }}><Ambience kind={airOf(WORLDS[ORDER[i]].id)} quiet /></div>)}
      {live.filter((i) => i >= sleeps || i === waking).map((i) => <Mist key={'fog' + i} i={i} first={i === sleeps || i === waking} />)}
      {ORDER.map((w, i) => <Land key={w} i={i} p={p} here={i === here} asleep={i >= sleeps || i === waking} near={near.has(i) || i < came} k={m.k} />)}
      <Flight box={box} at={spot} from={from} ways={ways} u={m.u} bird={p.outfit} save={() => stood.set(key, spot)} woke={() => setWaking(-1)} back={left.get(key)} see={setAway} />
    </div></div>
    {away !== 0 && <button type="button" class="to-me" onClick={() => { sfx('tap'); home(); }}><Icon n="next" size={20} class={away > 0 ? 'down' : 'up'} /><span>My balloon</span></button>}
  </main>;
}
/** Mist lies over a land that sleeps. */
const Mist = ({ i, first }: { i: number; first: boolean }) => { const ref = useSeen<HTMLDivElement>(); return <div ref={ref} class="mist" aria-hidden="true">{first && <Fog y={top(i) + HIGH - 96} s={1} />}<Fog y={top(i) + 60} s={2 + i} back={i % 2 > 0} /><Fog y={top(i) + 268} s={5 + i} back={i % 2 === 0} /></div>; };
/** Above the last land there is only the sky, with the seven sisters. One place is empty until Glim is home. */
const LastSky = ({ done }: { done: boolean }) => <div class="last-of-all" style={{ height: `calc(${SKY + 120} * var(--u))` }} aria-hidden="true"><svg viewBox="-400 0 1200 420">{Array.from({ length: 90 }, (_, k) => <circle cx={-390 + ((k * 137.5) % 1180)} cy={(k * 61.7) % 330} r={0.9 + (k % 3) * 0.7} fill="#fff" opacity={0.4 + (k % 3) * 0.22} />)}<path d="M62 150q40-52 88-34t92-40 98 60" fill="none" stroke="#ffe9a8" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round" opacity=".7" /></svg>{[[62, 150], [106, 118], [150, 116], [242, 76], [292, 96], [340, 136]].map(([x, y]) => <span class="sis" style={{ left: `calc(50% + ${x - 200} * var(--u))`, top: `calc(${y} * var(--u))` }}><Glim /></span>)}<span class={`sis ${done ? 'glim-home' : 'gap'}`} style={{ left: 'calc(50% - 4 * var(--u))', top: 'calc(86 * var(--u))' }}>{done && <Glim mood="cheer" />}</span></div>;

type Way = ReturnType<typeof road>;
/** The balloon. It hangs over the road at the next lantern. When the child has come further it flies there along the road, the map goes along, and a new land wakes up under it. */
function Flight({ box, at, from, ways, u, bird, save, woke, back, see }: { box: { current: HTMLDivElement | null }; at: number; from: number; ways: Way[]; u: number; bird: Profile['outfit']; save: () => void; woke: () => void; back?: number; see: (away: number) => void }) {
  const ref = useRef<HTMLSpanElement>(null), sh = useRef<HTMLElement>(null), flown = useRef(false), POST = [9, 20, 32, 43, 54, 65];
  /** A place on the whole road, counted in small steps from the start, in pixels of the map. */
  const place = (s: number) => { const i = clamp(Math.floor(s / 72), 0, 11), f = clamp(s - i * 72, 0, 72), j = Math.min(71, Math.floor(f)), a = ways[i].at[j], b = ways[i].at[j + 1], y0 = top(i); return { x: lerp(a[0], b[0], f - j) * u, y: (lerp(a[1], b[1], f - j) + y0) * u }; };
  const step = (n: number) => Math.floor(n / 6) * 72 + POST[n % 6];
  useLayoutEffect(() => {
    const el = ref.current!, B = box.current!, S = el.offsetWidth, H = el.offsetHeight, mid0 = B.clientWidth / 2 - 200 * u; let off: (() => void) | null = null, free = false;
    const put = (q: { x: number; y: number }, up = 0, r = 0, s = 1) => { el.style.transform = `translate(${(q.x + mid0 - S / 2).toFixed(1)}px,${(q.y - H - up).toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(3)})`; sh.current!.style.transform = `translate(${(q.x + mid0 - S * 0.3 + up * 0.22).toFixed(1)}px,${(q.y - S * 0.07).toFixed(1)}px) scale(${(1 / (1 + up / 90)).toFixed(3)})`; };
    const goal = place(step(at)), rest = view(B, at, ways, u), fly = !flown.current && from !== at && !calm(); put(goal, 3);
    if (!flown.current) B.scrollTop = fly ? view(B, from, ways, u) : back !== undefined && Math.abs(back * B.scrollHeight - rest) < B.clientHeight * 2 ? back * B.scrollHeight : rest; flown.current = true;
    let was = 0; const seen = () => { const y = goal.y - B.scrollTop, n = off ? 0 : y < 30 ? -1 : y - H > B.clientHeight - 20 ? 1 : 0; if (n !== was) see(was = n); }; B.addEventListener('scroll', seen, { passive: true }); seen(); if (!fly) { save(); return () => B.removeEventListener('scroll', seen); }
    const a = step(from), b = step(at), far = Math.abs(b - a), secs = clamp(1.7 + far / 16, 2, 6.4), lift = Math.min(74, 22 + far * 1.1) * u; let t = -0.75, last = 0, up = false; const mine = () => { free = true; }; for (const e of ['wheel', 'touchmove']) B.addEventListener(e, mine, { passive: true });
    /** The balloon does not take every little bend. */
    const soft = (s: number, w: number) => { let x = 0, y = 0; for (let j = -4; j <= 4; j++) { const q = place(clamp(s + j * w, Math.min(a, b), Math.max(a, b))); x += q.x; y += q.y; } return { x: x / 9, y: y / 9 }; };
    const wake = () => { if (up) return; up = true; woke(); const land = B.querySelectorAll('.world-card')[Math.floor(at / 6)]; sfx('star'); setTimeout(() => { const g = land?.querySelector('.guide'), h = land?.querySelector('.hub .spot-art'); perform(g, 'cheer'); burst(mid(h, 0.5, 0.6), { kind: ['spark', 'star'], n: 16, speed: 320, size: 17 }); pose(h, [{ scale: '1 1' }, { scale: '1.1 .86', offset: 0.22 }, { scale: '.95 1.12', offset: 0.5 }, { scale: '1 1' }], 700); pose(land?.querySelector('.plate'), [{ scale: '1 1' }, { scale: '.9 .8', offset: 0.2 }, { scale: '1.08 1.1', offset: 0.55 }, { scale: '1 1' }], 640); }, 260); };
    put(place(a), 3); last = place(a).x; let tilt = 0; const y0 = B.scrollTop;
    off = run((dt) => {
      t += dt; if (t < 0) { const d = ease.inOut(clamp((t + 0.75) / 0.5, 0, 1)) * (t > -0.25 ? 1 - (t + 0.25) * 4 : 1); put(place(a), 3 - 0 * d, Math.sin(t * 9) * 1.6 * d, 1 - 0.05 * d); return true; }
      const v = Math.min(1, t / secs), e = v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2, h = Math.min(ease.out(clamp(v / 0.24, 0, 1)), 1 - ease.inOut(clamp((v - 0.74) / 0.26, 0, 1))), q = soft(lerp(a, b, e), 2.6 * h);
      const vx = (q.x - last) / Math.max(dt, 0.001); last = q.x; tilt += (clamp(vx * 0.05, -13, 13) - tilt) * Math.min(1, dt * 3.2); put({ x: q.x + drift(t, 5) * 6 * h, y: q.y }, 3 + h * lift + Math.sin(t * 2.3) * 5 * h, tilt, 1 + 0.2 * h);
      if (!free) B.scrollTop = lerp(y0, rest, ease.inOut(clamp(v * 1.12 - 0.06, 0, 1))); if (v > 0.8 || far < 30) wake();
      if (v < 1) return true; off = null; put(goal, 3); save(); wake(); perform(el, 'cheer'); pose(el.firstElementChild, [{ scale: '1 1' }, { scale: '1.07 .9', offset: 0.3 }, { scale: '.98 1.04', offset: 0.6 }, { scale: '1 1' }], 620); burst(mid(el, 0.5, 0.96), { kind: 'dust', n: 6, speed: 110, dir: -90, fan: 200, size: 14 }); sfx('put'); seen(); return false;
    });
    if (me().set.sound !== false) awake(() => air(0.5, 1.1, 300, 900, 0.09, 0.8, 0.5));
    return () => { off?.(); off = null; B.removeEventListener('scroll', seen); for (const e of ['wheel', 'touchmove']) B.removeEventListener(e, mine); };
  }, [at, ways, u]);
  return <><i ref={sh} class="air-shadow" /><span ref={ref} class="gondola" aria-hidden="true"><Gondola bird={bird} /></span></>;
}
