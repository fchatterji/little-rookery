// The big tree with all the lessons: seven heights from the egg in the roots to the crown. In every height a way of boards goes from lesson to lesson,
// and a gate with somebody at it leads to the next one. The bird of the child sits on the way where it is, and hops on when a lesson is done.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { RANKS, LESSONS } from '../content/lessons';
import type { Lesson } from '../content/lesson-types';
import { Bird, Critter } from './critters';
import { Icon } from './icons';
import { NestEgg, mix } from './small';
import { Bar, Btn, Stars } from './common';
import { Trail } from './trail';
import { calm } from '../anim/loop';
import { glide, pose } from '../anim/keys';
import { Body, beats, hush, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { Ambience, blow, rustle } from '../anim/ambience';
import { burst, mid } from '../anim/particles';
import { nextLesson, nextTest, rankOpen } from '../core/pace';
import { sfx } from '../core/sound';
import { today, useMe, type Profile } from '../state/store';
import '../styles/climb.css';

type C = ComponentChildren; type Known = (typeof LESSONS)[number];
const O = { stroke: '#22304a', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
/** The light at each height, from the roots to the stars. */
const AIR = ['#9cc987', '#b6dc9a', '#a9dbb0', '#aee2d8', '#a8dcf2', '#93bdf0', '#7b8bdc', '#3d4390'];
/** Who stands at each gate, the shy ones at the bottom. */
const GUARD = ['hedgehog', 'puppy', 'frog', 'otter', 'deer', 'owl', 'dragon'];
export interface Chapter { name?: string; lessons: Lesson[] }
const doneOf = (p: Profile, L: Lesson[]) => L.filter((l) => p.lessons[l.id]).length;
/** Rows of about the same length: seven become three, two and two. */
function rowsOf<T>(L: T[], most: number): T[][] { const n = Math.ceil(L.length / most), out: T[][] = []; let i = 0; for (let k = 0; k < n; k++) { const m = Math.ceil((L.length - i) / (n - k)); out.push(L.slice(i, i + m)); i += m; } return out; }

/** Where the bird is: at a lesson, at the gate of a rank, or up in the crown. */
export interface Place { key: string; rank: number; lesson?: Known; gate?: boolean }
export function placeOf(p: Profile): Place { const l = nextLesson(p), t = l ? -1 : nextTest(p); return l ? { key: l.id, rank: l.rank, lesson: l } : t >= 0 ? { key: 'gate' + t, rank: t, gate: true } : { key: 'crown', rank: RANKS.length }; }
/** What this child saw here the last time: which height was open, and where the bird was. */
const kept = new Map<string, { open: number; key: string }>();

export function Climb({ parts }: { /** The lessons of a rank, chapter by chapter. */ parts: (L: Lesson[]) => Chapter[] }) {
  const p = useMe(), at = placeOf(p), was = useMemo(() => kept.get(p.id), [p.id]), moved = !!was && was.key !== at.key, [open, setOpen] = useState(() => (was && !moved ? was.open : Math.min(at.rank, RANKS.length - 1)));
  const ref = useRef<HTMLDivElement>(null), old = useRef<{ i: number; tops: Map<Element, number> } | null>(null); kept.set(p.id, { open, key: at.key });
  const from = moved && !at.lesson && !at.gate ? undefined : was?.key;
  // The page opens where the bird is.
  useLayoutEffect(() => {
    const main = ref.current!.closest('main')!, go = () => { const y = aim(ref.current!); main.dataset.y = String(y); if (moved) main.dataset.mine = ''; return y; }; let y = go();
    if (!main.closest('.pg-lock') && !document.documentElement.classList.contains('turning')) scrollTo(0, y); const again = () => { if (!main.closest('.pg-lock') && Math.abs(scrollY - y) > 4 && main.dataset.y) scrollTo(0, go()); delete main.dataset.y; };
    // The page around it may still have to come: see anim/turn.ts.
    if (was && !moved) return; addEventListener('page-here', again, { once: true }); const f = requestAnimationFrame(() => { if (Math.abs(scrollY - y) < 2) { const n = go(); if (n !== y) scrollTo(0, (y = n)); } }); return () => { cancelAnimationFrame(f); removeEventListener('page-here', again); };
  }, []);
  /** Opens a height. What was tapped stays under the finger or goes down to make room, and the tree grows up from it. */
  const toggle = (i: number, to?: 'bird') => { const L = [...ref.current!.querySelectorAll('.height')]; old.current = { i: to ? -1 - i : i, tops: new Map(L.map((e) => [e, e.firstElementChild!.getBoundingClientRect().top])) }; setOpen((o) => (o === i && !to ? -1 : i)); sfx('tap'); hush(1.4); if (open === i && to) settle(); };
  const settle = () => {
    const o = old.current; old.current = null; if (!o) return; const bird = o.i < 0, i = bird ? -1 - o.i : o.i, sec = ref.current!.querySelector<HTMLElement>(`.height[data-i="${i}"]`)!, head = sec.firstElementChild!, was = o.tops.get(sec)!, H = innerHeight, bar = matchMedia('(min-width: 900px)').matches ? 0 : 66;
    const goal = bird && sec.querySelector('.my-stand') ? null : sec.classList.contains('open') ? Math.min(H - bar - head.getBoundingClientRect().height - 26, Math.max(was, H * 0.62)) : was; scrollTo(0, goal === null ? aim(ref.current!) : scrollY + head.getBoundingClientRect().top - goal); if (calm()) return;
    for (const [e, top] of o.tops) { const d = Math.max(-H, Math.min(H, top - e.firstElementChild!.getBoundingClientRect().top)); if (Math.abs(d) > 2) glide(e, (k) => ({ translate: `0 ${(d * (1 - k)).toFixed(1)}px` }), { hz: 2.2, z: 0.86 }); }
    if (!sec.classList.contains('open')) return; const things = [...sec.querySelectorAll('.knot, .chap, .passage, .my-stand')], T = things.map((e) => ({ e, r: e.getBoundingClientRect() })).filter((x) => x.r.bottom > 0 && x.r.top < H).sort((a, b) => b.r.top - a.r.top); T.forEach(({ e }, n) => glide(e, (k) => ({ scale: String(+Math.max(0.01, k).toFixed(3)) }), { hz: 3.1, z: 0.5, delay: 90 + n * 34 }));
  };
  useLayoutEffect(settle, [open]);
  useEffect(() => { const el = ref.current!, down = (e: PointerEvent) => { if (calm() || (e.target as Element).closest('a, button')) return; rustle({ x: e.clientX, y: e.clientY }, 6, 230); }; el.addEventListener('pointerdown', down, { passive: true }); return () => el.removeEventListener('pointerdown', down); }, []);
  return <div class="tree-page" ref={ref}><Ambience kind="day" class="in-climb" />
    <Lift open={open} at={at.rank} go={(i) => toggle(i, i === Math.min(at.rank, 6) ? 'bird' : undefined)} />
    <div class="heights"><Roots />
      {RANKS.map((r, i) => <Height key={r.id} i={i} on={open === i} at={at} from={from} parts={parts} toggle={() => toggle(i)} />)}
      <Crown at={at} /></div></div>;
}
/** How far to scroll so that the bird stands a little below the middle. */
function aim(box: HTMLElement): number { const e = box.querySelector<HTMLElement>('.my-stand') ?? box.querySelector<HTMLElement>('.height.open') ?? box, r = e.getBoundingClientRect(); return Math.max(0, Math.round(r.top - box.closest('main')!.getBoundingClientRect().top + r.height / 2 - innerHeight * 0.5)); }

/** All seven heights at a glance, always at hand. */
function Lift({ open, at, go }: { open: number; at: number; go: (i: number) => void }) {
  const p = useMe(); return <nav class="lift" aria-label="Ranks"><div class="lift-in">{RANKS.map((r, i) => { const ok = rankOpen(p, i), all = !!p.tests[r.id]; return <button type="button" key={r.id} class={`${open === i ? 'on' : ''} ${ok ? '' : 'closed'}`} aria-label={`Go to ${r.name}${ok ? '' : ', locked'}`} aria-pressed={open === i} style={{ '--c': r.color }} onClick={() => go(i)}><NestEgg i={i} size={36} /><b>{r.name}</b>{all ? <i class="mark"><Icon n="crown" size={13} /></i> : !ok ? <i class="mark no"><Icon n="lock" size={12} /></i> : null}{Math.min(at, 6) === i && <i class="here-dot" />}</button>; })}</div></nav>;
}

// ---- one height ----
function Height({ i, on, at, from, parts, toggle }: { i: number; on: boolean; at: Place; from?: string; parts: (L: Lesson[]) => Chapter[]; toggle: () => void }) {
  const p = useMe(), r = RANKS[i], ok = rankOpen(p, i), done = doneOf(p, r.lessons), left = r.lessons.length - done, passed = !!p.tests[r.id], here = at.rank === i;
  return <section class={`height h${i} ${on ? 'open' : ''} ${ok ? '' : 'locked'}`} data-i={i} style={{ '--c': r.color, '--a0': AIR[i], '--a1': AIR[i + 1], '--w0': `${196 - i * 19}px`, '--w1': `${196 - (i + 1) * 19}px` }}>
    <div class="deck"><button type="button" class="rank-head" aria-expanded={on} onClick={toggle}><NestEgg i={i} size={54} /><span><b>{r.name}</b><small>{r.about}</small>{ok && done > 0 && left > 0 && <Bar v={done} max={r.lessons.length} color={r.color} />}</span>
      <em>{passed ? <><Icon n="crown" size={26} class="gold" />{done > 0 && left > 0 && <small>{left} new</small>}</> : ok ? `${done} / ${r.lessons.length}` : <Icon n="lock" size={24} />}</em></button>{here && !on && <span class="perched" aria-hidden="true"><Bird outfit={p.outfit} round={false} size="100%" /></span>}</div>
    {on && <Path i={i} ok={ok} at={at} from={from} parts={parts} />}
    <i class="stem" />{on && <Hole i={i} />}<Leafs i={i} on={on} />
  </section>;
}
type Row = { t: 'chap'; c: Chapter } | { t: 'row'; L: Lesson[] } | { t: 'here' } | { t: 'gate' };
function Path({ i, ok, at, from, parts }: { i: number; ok: boolean; at: Place; from?: string; parts: (L: Lesson[]) => Chapter[] }) {
  const p = useMe(), r = RANKS[i], ref = useRef<HTMLDivElement>(null), [cols, setCols] = useState(() => colsFor(document.documentElement.clientWidth - 66)), mine = at.rank === i, bird = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => { const f = () => setCols(colsFor(ref.current!.clientWidth)); f(); const o = new ResizeObserver(f); o.observe(ref.current!); return () => o.disconnect(); }, []);
  const rows: Row[] = []; for (const c of parts(r.lessons)) { rows.push({ t: 'chap', c }); const k = mine && at.lesson ? c.lessons.findIndex((l) => l.id === at.lesson!.id) : -1; if (k < 0) rows.push(...rowsOf(c.lessons, cols).map((L) => ({ t: 'row', L }) as Row)); else rows.push(...rowsOf(c.lessons.slice(0, k), cols).map((L) => ({ t: 'row', L }) as Row), { t: 'here' }, ...rowsOf(c.lessons.slice(k + 1), cols).map((L) => ({ t: 'row', L }) as Row)); }
  if (mine && at.gate) rows.push({ t: 'here' }); rows.push({ t: 'gate' });
  // Stops are counted along the way: the deck, every lesson, the bird, the gate.
  let stop = 0, right = false; const stopOf = new Map<string, number>(); let last = 0, birdAt = -1;
  const body = rows.map((row, n) => {
    if (row.t === 'chap') { const d = doneOf(p, row.c.lessons), all = d === row.c.lessons.length; return <h3 key={'c' + n} class={`chap ${all ? 'all' : ''}`}><span>{row.c.name ?? r.name}</span><em>{all ? <Icon n="check" size={20} /> : ok ? `${d} / ${row.c.lessons.length}` : ''}</em></h3>; }
    if (row.t === 'row') { const back = right; right = !right; return <div key={row.L[0].id} class={`knots ${back ? 'back' : ''} ${row.L.length === 1 ? 'one' : ''}`}>{row.L.map((l, j) => { const s = ++stop; stopOf.set(l.id, s); if (p.lessons[l.id]) last = s; return <Knot key={l.id} l={l} stop={s} ok={ok} up={j % 2 > 0} isNew={!!p.tests[r.id] && !p.lessons[l.id]} />; })}</div>; }
    if (row.t === 'here') { const s = ++stop, back = right; stopOf.set(at.key, s); birdAt = s; return <Here key="here" at={at} back={back} stop={s} bird={bird} />; }
    return <Gate key="gate" i={i} ok={ok} stop={++stop} busy={mine && !!at.gate} />;
  });
  // The part of the way that shines: up to the bird, or up to the last lesson that was done.
  const lit = birdAt > 0 ? birdAt : p.tests[r.id] ? stop : last, start = birdAt > 0 && from && from !== at.key ? stopOf.get(from) : undefined;
  const there = () => { const b = bird.current; if (!b) return; perform(b, 'cheer'); sfx('put'); glide(ref.current!.querySelector('.my-stand .sign'), (k) => ({ scale: String(+(1.09 - 0.09 * k).toFixed(3)) }), { hz: 3.4, z: 0.3, early: false }); };
  const passed = (s: number) => { const e = ref.current!.querySelector(`[data-stop="${s}"]`); if (e?.closest('.knot')) { glide(e, (k) => ({ scale: String(+(1.3 - 0.3 * k).toFixed(3)) }), { hz: 3.6, z: 0.3, early: false }); burst(mid(e), { kind: 'star', n: 4, speed: 210, size: 15 }); } };
  return <div class="path" ref={ref}><Trail look="boards" lit={lit} sig={`${cols}${i}${at.key}${ok}`} rider={birdAt > 0 ? { from: start ?? birdAt, to: birdAt, el: () => bird.current, passed, there } : undefined} spark={birdAt > 0 ? () => bird.current : undefined} />
    <i class="way-foot" data-stop="0" />{!ok && <p class="note">Pass the {RANKS[i - 1].name} test to open these lessons.</p>}{body}</div>;
}
const colsFor = (w: number) => (w < 292 ? 2 : w < 470 ? 3 : w < 680 ? 4 : w < 860 ? 5 : 6);
/** One lesson on the way. */
function Knot({ l, stop, ok, up, isNew }: { l: Lesson; stop: number; ok: boolean; up: boolean; isNew: boolean }) {
  const p = useMe(), n = p.lessons[l.id], inner = <><span class="pin" data-stop={stop}><Icon n={l.icon} size={/^p\d/.test(l.icon) ? 31 : 32} /></span>{n ? <Stars n={n} size={19} /> : null}<b>{l.name}</b><small>{l.about}</small>{isNew && <i class="new">New</i>}</>;
  return ok ? <a class={`knot ${n ? 'done' : ''} ${up ? 'up' : ''}`} href={`#/lesson/${l.id}`} title={l.about} aria-label={`${l.name}. ${l.about}${n ? `. ${n} of 3 stars` : ''}`} onClick={() => sfx('tap')}>{inner}</a> : <div class={`knot closed ${up ? 'up' : ''}`}>{inner}</div>;
}
/** The bird, and beside it the sign with what comes next. */
function Here({ at, back, stop, bird }: { at: Place; /** The way comes from the right. */ back: boolean; stop: number; bird: { current: HTMLSpanElement | null } }) {
  const p = useMe(), l = at.lesson, r = RANKS[at.rank], carry = !!l && p.place?.id === l.id, to = l ? `#/lesson/${l.id}` : `#/test/${r.id}`;
  return <div class={`my-stand ${back ? 'back' : ''}`}><Climber bird={bird} stop={stop} /><div class="signs"><a class="sign next" href={to} onClick={() => sfx('tap')}><small>{l ? (carry ? 'Carry on' : 'Next lesson') : 'All lessons done'}</small><b>{l ? l.name : `${r.name} test`}</b><i>{l ? l.about : 'Show what you can do!'}</i><span class="btn gold"><span>{carry ? 'Carry on' : 'Start'}</span></span>{l && <span class="pic"><Icon n={l.icon} size={26} /></span>}</a><Tags /></div></div>;
}
/** Warm-up and notebook hang where the bird is. */
export function Tags() {
  const p = useMe(); if (!Object.keys(p.lessons).length) return null; const n = LESSONS.filter((l) => l.page && p.lessons[l.id]).length, warm = p.warmDay === today();
  return <div class="tags"><a href="#/warmup" class={warm ? 'did' : ''} aria-label={`Warm-up. ${warm ? 'Done for today' : 'Five quick questions from your lessons'}`} onClick={() => sfx('tap')}><Icon n="fire" size={22} /><span><b>Warm-up</b><small>{warm ? 'Done for today' : 'Five questions'}</small></span>{warm && <Icon n="check" size={18} class="ok" />}</a><a href="#/notebook" onClick={() => sfx('tap')}><Icon n="pencil" size={22} /><span><b>My notebook</b><small>{n} page{n === 1 ? '' : 's'}</small></span></a></div>;
}
/** The bird of the child on the way: glad to see it, looks at what comes next, and does little things. */
function Climber({ bird, stop }: { bird: { current: HTMLSpanElement | null }; stop: number }) {
  const p = useMe(), body = useRef<Body | null>(null), box = useRef<HTMLButtonElement>(null), nr = useRef(Math.floor(Math.random() * 3));
  useLayoutEffect(() => { body.current = new Body(box.current!); if (calm()) return; const T = beats([[0.9, () => { perform(box.current, 'wave'); lookAt(box.current, null); }]]); return () => { T(); body.current?.free(); }; }, []);
  useTurn(() => box.current, () => {
    const b = body.current!, el = box.current!, sign = el.closest('.my-stand')?.querySelector('.sign'), side = el.closest('.back') ? -1 : 1, k = nr.current++ % 3, S = el.offsetWidth;
    if (k === 0) { beats([[0, () => { lookAt(el, sign ?? null, 2600); b.to({ r: 5 * side }); }], [0.5, () => perform(el, 'point', { at: sign })], [0.7, () => b.hop(S * 0.13, 0.34)], [1.12, () => { b.hop(S * 0.08, 0.28); glide(sign, (q) => ({ rotate: `${(-1.6 * side * (1 - q)).toFixed(2)}deg` }), { hz: 3, z: 0.22, early: false }); }], [2.3, () => { b.to({ r: 0 }); lookAt(el, null); }]]); return 2.6; }
    if (k === 1) { beats([[0, () => { b.to({ r: -6 * side, y: 2 }); lookAt(el, { x: el.getBoundingClientRect().left + S / 2, y: 0 }, 1700); }], [0.9, () => b.to({ s: 0.07 })], [1.5, () => { b.to({ r: 0, y: 0, s: 0 }); perform(el, 'spin'); }], [1.7, () => burst(mid(el, 0.5, 0.3), { kind: 'leaf', n: 4, speed: 150, dir: -90, fan: 160, w: 60 })]]); return 2.7; }
    beats([[0, () => { perform(el, 'scratch'); b.to({ r: -8 * side, y: 3 }); }], [1.1, () => b.to({ r: 6 * side })], [1.7, () => { b.to({ r: 0, y: 0 }).kick({ r: 130 }); burst(mid(el, 0.5, 0.6), { kind: 'feather', n: 3, speed: 110, fan: 200, size: 13 }); }]]); return 2.4;
  }, 1.5);
  const tap = () => { sfx('tap'); hush(2.5); if (calm()) return; const b = body.current!; b.to({ x: 0, y: 0, r: 0, s: 0 }).hop(box.current!.offsetWidth * 0.24, 0.42); perform(box.current, 'giggle'); burst(mid(box.current, 0.5, 0.3), { kind: 'heart', n: 2, speed: 90, dir: -90, fan: 80, size: 17 }); };
  return <span class="me-here" ref={bird}><i class="feet" data-stop={stop} /><button type="button" ref={box} aria-label="My bird" onClick={tap}><Bird outfit={p.outfit} round={false} size="100%" /></button></span>;
}

// ---- the gate to the next height ----
const LEAF = 'M0 0q14-14 30-2-14 16-30 2z';
function Gate({ i, ok, stop, busy }: { i: number; ok: boolean; stop: number; /** The bird is here already. */ busy: boolean }) {
  const p = useMe(), r = RANKS[i], passed = !!p.tests[r.id], all = doneOf(p, r.lessons) === r.lessons.length, can = ok || i === 0 || rankOpen(p, i - 1), ref = useRef<HTMLDivElement>(null), who = useRef<Body | null>(null), turn = useRef(0), asleep = !can;
  useLayoutEffect(() => { who.current = new Body(ref.current!.querySelector<HTMLElement>('.guard > span')!); return () => who.current?.free(); }, []);
  useTurn(() => (asleep ? null : ref.current), () => {
    const b = who.current!, el = b.el, S = (el as HTMLElement).offsetWidth, k = turn.current++ % 3, door = ref.current!.querySelector('.doors');
    if (k === 0) { beats([[0, () => { b.to({ y: S * 0.5 }); }], [0.7, () => b.to({ y: S * 0.12, r: -7 })], [1.3, () => { b.to({ y: 0, r: 0 }).kick({ s: 1.8 }); perform(el, 'wave'); }]]); return 2.4; }
    if (k === 1) { beats([[0, () => { lookAt(el, door!, 1500); b.to({ r: -9, x: -S * 0.08 }); }], [0.5, () => { perform(el, 'tap'); pose(door, [{ transform: 'none' }, { transform: 'translateX(-1.2px) rotate(-.6deg)' }, { transform: 'translateX(1.2px) rotate(.6deg)' }, { transform: 'none' }], 160, { iterations: 3 }); }], [1.5, () => { b.to({ r: 0, x: 0 }); lookAt(el, null); perform(el, passed ? 'proud' : 'nod'); }]]); return 2.3; }
    void perform(el, 'habit'); return 2;
  }, 0.9, [asleep]);
  const poke = () => { sfx('tap'); hush(2); who.current?.hop(18, 0.36); perform(who.current?.el, 'wave'); };
  return <div class={`passage ${passed ? 'opened' : ''} ${all && !passed ? 'ready' : ''}`} ref={ref}>
    <div class="arch" data-stop={stop}><svg viewBox="0 0 170 150" aria-hidden="true"><path d="M42 146V72a43 43 0 0 1 86 0v74z" fill={passed ? '#fff3b8' : '#3b2a4a'} />{passed && <path d="M85 146V60M60 146l14-84M110 146L96 62" stroke="#ffd54a" stroke-width="10" opacity=".45" />}</svg>
      <svg class="doors" viewBox="0 0 170 150" aria-hidden="true"><g {...O} fill="#b87a42">{passed ? <><path d="M42 146V72l-16-6v84z" /><path d="M128 146V72l16-6v84z" /></> : <><path d="M42 146V72a43 43 0 0 1 43-43v117z" /><path d="M128 146V72a43 43 0 0 0-43-43v117z" /><path d="M56 144V46M70 144V34M100 144V34M114 144V46" stroke="#8a5628" stroke-width="2.400" /><circle cx="77" cy="96" r="3.500" fill="#ffc93c" stroke-width="2" /><circle cx="93" cy="96" r="3.500" fill="#ffc93c" stroke-width="2" /></>}</g></svg>
      <svg viewBox="0 0 170 150" aria-hidden="true"><g {...O}><path d="M30 148V74a55 55 0 0 1 110 0v74h-14V74a41 41 0 0 0-82 0v74z" fill="#8a5a34" /><path d="M36 128q4-4 8 0M36 104q4-4 8 0M126 118q4-4 8 0M126 92q4-4 8 0M50 40l8 9M120 40l-8 9" stroke="#5f3b1e" stroke-width="2.400" fill="none" /><circle cx="85" cy="20" r="17" fill={mix(r.color, 85)} /><path d="M75 15l5 5 5-8 5 8 5-5-2 14H77z" fill="#fff" stroke="none" /></g><g fill="#5fa352"><path d={LEAF} transform="translate(26 74) rotate(-60)" /><path d={LEAF} transform="translate(34 44) rotate(-20)" /><path d={LEAF} transform="translate(142 78) rotate(-110)" /><path d={LEAF} transform="translate(130 40) rotate(-140)" /><path d={LEAF} transform="translate(116 26) rotate(-170)" /></g></svg>
      <button type="button" class="guard" tabIndex={-1} aria-hidden="true" onClick={poke}><span><Critter kind={GUARD[i]} bare size="100%" mood={asleep ? 'sleep' : 'happy'} /></span></button>
      <svg class="fence" viewBox="0 0 170 150" aria-hidden="true"><g {...O} fill="#d9a866"><path d="M106 148v-34l7-7 7 7v34zM124 148v-36l7-7 7 7v36zM142 148v-34l7-7 7 7v34z" /><path d="M100 122h62v9h-62z" fill="#c08a4a" /></g></svg></div>
    {can && <div class="gate-does">{!busy && <Btn kind={all && !passed ? 'gold' : 'soft'} icon="crown" href={`#/test/${r.id}`}>{passed ? 'Try the test again' : ok ? `${r.name} test` : `Skip ahead: ${r.name} test`}</Btn>}{passed && <Btn kind="soft" icon="print" href={`#/certificate/${r.id}`}>Certificate</Btn>}</div>}
    {!can && <p class="gate-does closed-word">{r.name} test</p>}</div>;
}

// ---- what grows on the tree ----
const Puff = ({ d, k, l }: { d: [number, number, number][]; k: string; l: string }) => <><g fill={k}>{d.map(([x, y, r]) => <circle cx={x} cy={y} r={r} />)}</g><g fill={l} opacity=".7">{d.map(([x, y, r]) => <circle cx={x - r * 0.2} cy={y - r * 0.28} r={r * 0.36} />)}</g></>;
const TINT: [string, string][] = [['#5f9a4c', '#86bd66'], ['#5fa552', '#93cf74'], ['#58a457', '#8fd07c'], ['#4aa070', '#83cf9d'], ['#4b9f8c', '#8ad4c2'], ['#6a86d2', '#a5b9f0'], ['#7a62bd', '#ac98e4']];
/** Leaves on both sides that hang into the picture and bend in the wind. */
function Leafs({ i, on }: { i: number; on: boolean }) {
  const ref = useRef<HTMLDivElement>(null), n = on ? 7 : 1, [k, l] = TINT[i];
  // Only what can be seen moves.
  useEffect(() => {
    if (calm()) return; const T = new Map<Element, () => void>(), L = [...ref.current!.querySelectorAll('.puff')], o = new IntersectionObserver((E) => { for (const { target: e, isIntersecting: near } of E) { const j = L.indexOf(e as SVGElement); e.classList.toggle('near', near); if (near && !T.has(e)) T.set(e, blow(e, (w, now) => `rotate(${(w * (e.classList.contains('r') ? 5 : -5) + Math.sin(now * 0.8 + j * 2) * 1.4).toFixed(2)}deg)`, { hz: 0.8 + (j % 3) * 0.08, z: 0.22 })); else if (!near) { T.get(e)?.(); T.delete(e); } } }, { rootMargin: '30px' });
    L.forEach((e) => o.observe(e)); return () => { o.disconnect(); T.forEach((f) => f()); };
  }, [on]);
  return <div class="leafs" ref={ref} aria-hidden="true">{Array.from({ length: n }, (_, j) => <svg key={j} class={`puff ${(i + j) % 2 ? 'r' : 'l'}`} viewBox="0 0 160 130" style={{ top: on ? `${((j + 0.35) / n) * 100}%` : '-8px', '--z': 0.8 + ((j * 37 + i * 13) % 5) * 0.1 }}><Puff d={[[50, 60, 44], [98, 52, 46], [70, 88, 34], [120, 84, 30]]} k={k} l={l} />{i < 5 && (i + j) % 3 === 0 && <g><circle cx="112" cy="70" r="9" fill="#e2503f" /><circle cx="109" cy="67" r="2.500" fill="#fff" opacity=".7" /></g>}</svg>)}</div>;
}
/** A hole in the bark. Two eyes come up in it, look to both sides and are gone. */
function Hole({ i }: { i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useTurn(() => ref.current, () => { const e = ref.current!.querySelector('.eyes'), q = ref.current!.querySelectorAll('.eyes circle.pupil'); pose(e, [{ transform: 'translateY(26px)', opacity: 1, easing: 'cubic-bezier(.3, 1.4, .5, 1)' }, { transform: 'none', opacity: 1, offset: 0.16 }, { transform: 'none', opacity: 1, offset: 0.36 }, { transform: 'scaleY(.1)', opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1, offset: 0.84, easing: 'ease-in' }, { transform: 'translateY(26px)', opacity: 1 }], 2700); q.forEach((c) => pose(c, [{ transform: 'none' }, { transform: 'none', offset: 0.2 }, { transform: 'translateX(-3px)', offset: 0.26 }, { transform: 'translateX(-3px)', offset: 0.5 }, { transform: 'translateX(3px)', offset: 0.58 }, { transform: 'translateX(3px)', offset: 0.8 }, { transform: 'none' }], 2700)); return 2.8; }, 0.55);
  return <div class="knothole" ref={ref} style={{ top: `${[38, 30, 46, 34, 42, 36, 40][i]}%` }}><svg viewBox="0 0 60 60"><ellipse cx="30" cy="31" rx="24" ry="27" fill="#5d3f26" /><ellipse cx="30" cy="33" rx="19" ry="22" fill="#2c1d18" /></svg><span><svg class="eyes" viewBox="0 0 60 60"><g fill="#ffe9a0"><circle cx="21" cy="32" r="7.500" /><circle cx="39" cy="32" r="7.500" /></g><g fill="#22304a"><circle class="pupil" cx="21" cy="32" r="3.600" /><circle class="pupil" cx="39" cy="32" r="3.600" /></g></svg></span></div>;
}
/** The ground the tree stands on. */
const Roots = () => <div class="roots" aria-hidden="true"><svg viewBox="0 0 600 190" preserveAspectRatio="xMidYMin slice"><path d="M-200 60Q80 10 300 26T800 54V200H-200z" fill="#6fae58" /><path d="M206 0q-2 46-40 66-60 26-150 30 70 14 134 0-24 26-70 44 76-6 116-50 6 40-10 78 40-30 46-76 24 40 66 60-20-34-20-66 40 36 104 46-46-26-58-54 60 14 118-4-80-6-112-36-26-22-26-38z" fill="#8a5f3a" /><path d="M232 6q0 40-24 62M282 6q4 38 0 66M330 6q6 34 30 54" fill="none" stroke="#6d4828" stroke-width="5" stroke-linecap="round" />
  {[[70, 92, 1], [500, 86, 1.25], [462, 104, 0.8], [118, 118, 0.7]].map(([x, y, s]) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-6 0q2-12 0-20h12q-2 8 0 20z" fill="#fff3dc" /><path d="M-22-17q3-26 22-26t22 26q-22 8-44 0z" fill="#e2564a" /><circle cx="-8" cy="-26" r="4" fill="#fff" /><circle cx="8" cy="-30" r="3.500" fill="#fff" /><circle cx="12" cy="-20" r="2.500" fill="#fff" /></g>)}<g fill="#4f8d42">{[30, 170, 420, 560].map((x, k) => <path d={`M${x} ${116 + (k % 2) * 14}q-4-24-16-30 12 0 18 14 0-22 10-32-2 20 0 32 8-14 20-14-12 8-14 30z`} />)}</g></svg></div>;
/** The top of the tree: a nest of gold for whoever has learned it all. */
function Crown({ at }: { at: Place }) {
  const p = useMe(), up = at.key === 'crown', bird = useRef<HTMLSpanElement>(null), again = LESSONS.find((l) => !p.lessons[l.id]) ?? LESSONS.find((l) => p.lessons[l.id] < 3);
  return <div class={`crown-top ${up ? 'mine' : ''}`} style={{ '--a0': AIR[7] }}><svg class="stars-up" viewBox="0 0 400 260" preserveAspectRatio="xMidYMin slice" aria-hidden="true">{Array.from({ length: 26 }, (_, k) => <circle cx={(k * 137.5) % 400} cy={(k * 61.7) % 190} r={1 + (k % 3) * 0.7} fill="#fff" opacity={0.45 + (k % 3) * 0.25} />)}<circle cx="330" cy="56" r="25" fill="#fbefc0" /><circle cx="322" cy="50" r="5" fill="#e6d59a" /><circle cx="338" cy="64" r="4" fill="#e6d59a" /></svg>
    <div class="top-nest"><svg viewBox="0 0 220 120" aria-hidden="true"><path d="M110 120V84" stroke="#7a5238" stroke-width="26" /><Puff d={[[42, 84, 34], [178, 84, 34], [80, 96, 34], [140, 96, 34]]} k={TINT[6][0]} l={TINT[6][1]} />{!up && <g {...O}><path d="M88 60l-8-34 16 14 14-22 14 22 16-14-8 34z" fill="#ffc93c" /><path d="M88 60h44" /></g>}</svg>{up && <Climber bird={bird} stop={0} />}<svg class="rim" viewBox="0 0 220 120" aria-hidden="true"><path d="M36 58q74 30 148 0-2 44-74 46T36 58z" fill="#e6b23c" {...O} /><path d="M44 72q66 24 132 0M58 88q50 14 104 0" fill="none" stroke="#a86b08" stroke-width="3" stroke-linecap="round" /></svg></div>
    {up && <div class="my-stand crowned-here"><div class="signs"><a class="sign next" href={again ? `#/lesson/${again.id}` : '#/warmup'} onClick={() => sfx('tap')}><small>{again ? (p.lessons[again.id] ? 'Three stars are waiting' : 'Still new for you') : 'You know it all!'}</small><b>{again?.name ?? 'Warm-up'}</b><i>{again?.about ?? 'Five quick questions from your lessons'}</i><span class="btn gold"><span>Start</span></span></a><Tags /></div></div>}</div>;
}
