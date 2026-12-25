// A new bird: a big egg in a warm nest. It answers every touch, takes the colour that is chosen, listens to the name, and hatches when the name is there.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird, BODIES, Critter, PIP } from './critters';
import { Twigs } from './nest';
import { mix } from './small';
import { calm } from '../anim/loop';
import { burst, mid, send } from '../anim/particles';
import { glide, pose } from '../anim/keys';
import { nudge, rustle } from '../anim/ambience';
import { Body, beats, hush, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { feel, hit, mark } from '../anim/joy';
import { useTalk } from './motion';
import { Bush, Limb, useBreeze } from './roosts';
import type { Outfit } from '../state/store';
import { sfx } from '../core/sound';

const EGG = 'M50 6c22 0 36 32 36 56a36 38 0 0 1-72 0C14 38 28 6 50 6z', INK = '#22304a', SPOTS = [[38, 38, 7], [66, 58, 9], [32, 70, 8], [59, 24, 5], [54, 88, 5], [74, 80, 4]];
const LINE = { fill: 'none', stroke: INK, 'stroke-width': 2.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
/** The colour of the shell and of its spots for a bird of this colour. */
const coat = (id: string) => { const b = BODIES.find((x) => x.id === id) ?? BODIES[0]; return [mix(b.f, 42, '#fff8ea'), b.f, mix(b.f, 62, '#fff8ea')]; };
/** The egg. New paint runs over it from the top down; the old one is still under it. `n`: how far it is cracked, and with 3 somebody looks out. */
function Egg({ body, n }: { body: string; n: number }) {
  const was = useRef(body), old = useRef(body); if (was.current !== body) { old.current = was.current; was.current = body; } const paint = useRef<SVGGElement>(null), [a, b, c] = coat(body), [x, y] = coat(old.current);
  useLayoutEffect(() => { if (old.current !== body) pose(paint.current, [{ transform: 'translate(0, -96px)', easing: 'cubic-bezier(.4, 0, .3, 1)' }, { transform: 'translate(0, 5px)', offset: 0.82, easing: 'ease-out' }, { transform: 'translate(0, 0)' }], 520, { delay: 60, fill: 'backwards' }); }, [body]);
  const dots = (f: string) => SPOTS.map(([p, q, r]) => <circle cx={p} cy={q} r={r} fill={f} />);
  return <svg viewBox="0 0 100 112" class="egg-big" aria-hidden="true"><defs><clipPath id="in-egg"><path d={EGG} /></clipPath></defs><g clip-path="url(#in-egg)"><path d="M0 0h100v112H0z" fill={x} />{dots(y)}<g ref={paint}><path d="M0-10h100V108q-7 9-14 0t-14 0-14 0-14 0-14 0-14 0-16 0z" fill={a} />{dots(b)}</g><path d="M72 20q16 26 10 54-5 22-26 30h44V20z" fill={INK} opacity=".09" /></g><path d="M31 30q6-13 15-15" stroke="#fff" stroke-width="5.500" stroke-linecap="round" fill="none" opacity=".9" /><path d={EGG} {...LINE} stroke-width="3" />
    <g {...LINE}>{n > 0 && <path class="cr" d="M84.500 50l-10 4 2 8-9 3" />}{n > 1 && <path class="cr" d="M15 56l10 3-1 8 10 2 2 8" />}</g>
    {n > 2 && <g class="peep"><path d="M27 51l9-6 8 5 7-6 8 6 8-5 7 6-3 9-9 5-7-4-8 5-8-5-9 3z" fill="#2b2440" stroke={INK} stroke-width="2.800" stroke-linejoin="round" /><g class="peep-eyes">{[41, 60].map((e) => <><circle cx={e} cy="54.500" r="5.600" fill="#fff" /><circle class="peep-pup" cx={e} cy="55.500" r="3.500" fill={INK} /><circle cx={e + 1.200} cy="54" r="1.200" fill="#fff" /></>)}</g></g>}<path class="glow" d={EGG} fill={c} opacity="0" /></svg>;
}
const TOP = 'M14 56C16 34 30 6 50 6s34 28 36 50l-9 6-8-7-9 8-8-8-9 8-9-8-9 7z', CUP = 'M14 60l11 4 9-8 9 8 9-8 8 8 9-8 8 7 9-5q0 1 0 4a36 38 0 0 1-72 0z';
/** One half of the shell. */
const Half = ({ body, top }: { body: string; top?: boolean }) => { const [a, b] = coat(body); return <svg viewBox="0 0 100 112" class={top ? 'half-top' : 'half-cup'} aria-hidden="true"><path d={top ? TOP : CUP} fill={a} stroke={INK} stroke-width="3" stroke-linejoin="round" />{(top ? [SPOTS[0], SPOTS[3]] : [[34, 78, 6], [62, 74, 5], [54, 90, 4.500]]).map(([x, y, r]) => <circle cx={x} cy={y} r={r} fill={b} />)}</svg>; };
/** The top of the shell as the first hat: it comes out with it on the head. */
const Lid = ({ body }: { body: string }) => { const [a, b] = coat(body); return <g class="lid-hat" transform="translate(17 -10) scale(.86 .74)"><path d={TOP} fill={a} stroke={INK} stroke-width="3" stroke-linejoin="round" /><circle cx="38" cy="38" r="7" fill={b} /><circle cx="60" cy="25" r="5" fill={b} /></g>; };

/** Where a drop of paint hits the egg. */
export const paintFrom = (from: Element | null, nest: HTMLElement | null, body: string) => { if (calm()) return; const f = BODIES.find((b) => b.id === body)?.f ?? '#fff', egg = () => nest?.querySelector('.egg-hold, .hatchling') ?? null; send('bubble', 1, mid(from), () => mid(egg(), 0.5, 0.2), undefined, { size: 24 }); burst(mid(from), { kind: 'petal', n: 5, speed: 170, size: 11, colors: [f, '#ffffff'] }); };

/** The nest is full of friends when somebody opens the game for the first time. They look at the egg, and hop out of the nest when it gets serious. */
function Friends({ go }: { go: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), [air, setAir] = useState(!calm());
  useLayoutEffect(() => {
    if (calm()) return; const all = [...ref.current!.children], egg = ref.current!.closest('.cradle')!.querySelector('.egg-hold'); if (go) { all.forEach((e, i) => { const d = i === 1 || i === 2 ? 1 : -1; void perform(e, 'cheer'); pose(e, [{ translate: '0 0', scale: '1 1', easing: 'cubic-bezier(.3, 0, .6, 1)' }, { translate: '0 16%', scale: '1.12 .82', offset: 0.2, easing: 'cubic-bezier(.1, .6, .5, 1)' }, { translate: `${d * 60}% -78%`, rotate: `${d * 16}deg`, scale: '.94 1.08', offset: 0.55, easing: 'cubic-bezier(.5, 0, .9, .6)' }, { translate: `${d * 190}% 190%`, rotate: `${d * 34}deg`, scale: '1 1' }], 720, { delay: i * 70, fill: 'forwards' }); }); return; }
    const T = beats([...all.slice(0, 3).map((e, i): [number, () => void] => [0.25 + i * 0.16, () => { glide(e, (k) => ({ translate: `0 ${(70 * (1 - k)).toFixed(1)}%`, scale: `1 ${(1 + 0.15 * (1 - k)).toFixed(3)}` }), { hz: 2.7, z: 0.46 }); void perform(e, i % 2 ? 'cheer' : 'wave'); }]), [1.0, () => { setAir(false); void perform(all[3], 'land'); }], [1.35, () => { void perform(all[3], 'wave'); }], ...[2.4, 7, 12].flatMap((t): [number, () => void][] => all.map((e, i) => [t + i * 0.2, () => lookAt(e, egg, 2300)])), [3.4, () => perform(all[0], 'point', { at: egg })], [4.3, () => perform(all[2], 'nod')], [8, () => perform(all[1], 'giggle')], [9.4, () => perform(all[3], 'clap')]].sort((a, b) => (a[0] as number) - (b[0] as number)) as [number, () => void][]); return T;
  }, [go]);
  return <span class={`guests ${go ? 'go' : ''}`} ref={ref}><span class="g1"><Critter kind="frog" size="100%" bare /></span><span class="g2"><Critter kind="fox" size="100%" bare /></span><span class="g3"><Critter kind="owl" size="100%" bare /></span><span class={`g4 ${air ? 'lands' : ''}`}><Bird outfit={PIP} round={false} size="100%" move={air ? 'fly' : undefined} /></span></span>;
}

export function Cradle({ outfit, name, out, says, onOut, guests }: { /** Friends who are glad about the egg: 1 they sit around it, 0 they leave. */ guests?: 0 | 1; outfit: Outfit; /** What has been written so far. */ name: string; /** It is time to hatch. */ out: boolean; /** What the bird says when it is there. */ says: string; onOut?: () => void }) {
  const ref = useRef<HTMLDivElement>(null), egg = useRef<Body | null>(null), rock = useRef<Body | null>(null), bird = useRef<Body | null>(null), [here, setHere] = useState(calm() && out), [lid, setLid] = useState(false), n = Math.min(3, name.trim().length), k = () => (ref.current?.querySelector('.cradle')?.clientWidth ?? 300) / 300, taps = useRef(0), q = (c: string) => ref.current!.querySelector<HTMLElement>(c), talk = useTalk(here && !lid ? says : ''), body = outfit.body; useBreeze(ref, [!name.trim()]);
  useLayoutEffect(() => { rock.current = new Body(q('.cradle')!); return () => { rock.current?.free(); egg.current?.free(); bird.current?.free(); }; }, []);
  useLayoutEffect(() => { const e = q('.egg-hold'); if (e && !egg.current) egg.current = new Body(e); });
  /** Knocks from inside: the egg jerks, the nest feels it. */
  const knock = (v: number, up = 0) => { const e = egg.current; if (!e || here || calm()) return; e.kick({ r: v }); if (up) e.hop(up * k(), 0.3, undefined, () => rock.current?.kick({ y: 60 * k(), r: v / 9 })); else rock.current?.kick({ r: v / 14 }); };
  // It lies there and is warm. Now and then somebody turns over in it.
  useEffect(() => { if (calm() || here) return; const e = q('.egg-hold'), a = e?.animate([{ scale: '1 1' }, { scale: '1.022 .982' }, { scale: '1 1' }], { duration: 2400, iterations: Infinity, easing: 'ease-in-out' }); return () => a?.cancel(); }, [here]);
  const turn = useRef(0); useTurn(() => q('.egg-hold'), () => { const i = turn.current++ % 3; if (i === 0) { knock(130); beats([[0.26, () => knock(-170)], [0.56, () => knock(90)]]); } else if (i === 1) { knock(60, 13); } else beats([0, 0.08, 0.16, 0.24, 0.32, 0.4].map((t, j): [number, () => void] => [t, () => knock(j % 2 ? 120 : -120)])); return 1.1; }, 1, [here]);
  // A letter: somebody has heard it.
  const letters = useRef(n); useLayoutEffect(() => { const l = name.trim().length; if (l === letters.current) return; const more = l > letters.current; letters.current = l; if (here || calm()) return; hush(1.2); if (!more) { knock(-60); return; } knock(l % 2 ? 90 : -90, 8 + Math.min(3, l) * 4); feel('slide'); if (l < 4) { sfx('put'); burst(mid(q('.egg-hold'), 0.5, 0.5), { kind: 'shard', n: 2 + l, speed: 210, size: 8 }); pose(q('.peep'), [{ transform: 'scale(.2)' }, { transform: 'scale(1.2)', offset: 0.6 }, { transform: 'none' }], 300); } }, [name]);
  // Another colour: the paint comes down on it.
  const color = useRef(body); useLayoutEffect(() => { if (color.current === body) return; color.current = body; if (calm()) return; hush(1.4); const [, f, c] = coat(body), at = () => mid(q('.egg-hold, .hatchling'), 0.5, 0.18); egg.current?.kick({ s: -2.6, y: 130 * k() }); rock.current?.kick({ y: 90 * k() }); burst(at(), { kind: ['bubble', 'petal', 'dust'], n: 15, speed: 390, dir: -90, fan: 170, colors: [f, c, '#ffffff'] }); feel('pop'); beats([[0.34, () => egg.current?.hop(12 * k(), 0.3)]]); }, [body]);
  const touch = (e: PointerEvent) => {
    if (calm()) return; hush(1.8); if (here) { if (bird.current) { bird.current.hop(20 * k(), 0.36, undefined, () => rock.current?.kick({ y: 90 * k() })); burst(mid(bird.current.el, 0.5, 0.3), { kind: 'heart', n: 2, speed: 100, dir: -90, fan: 90, size: 18 }); } return; }
    if (!egg.current) return; const m = mid(egg.current.el)!, d = Math.max(-1, Math.min(1, (e.clientX - m.x) / 60)) || 0.3, i = taps.current++; feel('pick'); sfx('put'); egg.current.kick({ r: -d * 260, x: -d * 120 * k(), s: -1.6 }); rock.current?.kick({ r: -d * 16 }); burst({ x: e.clientX, y: e.clientY }, { n: 5, speed: 170 });
    // Whoever is in there knocks back: once, twice, three times.
    beats(Array.from({ length: 1 + (i % 3) }, (_, j): [number, () => void] => [0.42 + j * 0.19, () => { knock(j % 2 ? -110 : 110, 9); feel('slide'); }]));
  };
  // ---- the great moment ----
  useLayoutEffect(() => {
    if (!out || here) return; if (calm()) { setHere(true); onOut?.(); return; } hush(6); const e = egg.current!, s = k(), hold = q('.egg-hold')!; pose(hold.querySelector('.glow'), [{ opacity: 0 }, { opacity: 0.85 }], 560, { fill: 'forwards' });
    const T = beats([[0, () => { e.to({ s: -0.13 }); sfx('crack'); feel('drop'); }], ...[0.1, 0.17, 0.24, 0.31, 0.38, 0.45].map((t, i): [number, () => void] => [t, () => { e.kick({ r: (i % 2 ? -1 : 1) * (130 + i * 34) }); rock.current?.kick({ r: (i % 2 ? 1 : -1) * 9 }); if (i % 2) burst(mid(hold, 0.5, 0.45), { kind: 'shard', n: 2, speed: 230, size: 9 }); }]), [0.5, () => e.to({ s: 0.13 })], [0.58, () => { setLid(true); setHere(true); onOut?.(); }]]); return T;
  }, [out]);
  useLayoutEffect(() => {
    if (!here) return; const el = q('.hatchling')!, b = (bird.current = new Body(el)); if (calm()) return; const s = k(), at = mid(q('.half-cup'), 0.5, 0.4);
    feel('win'); mark(at, 86, true); burst(at, { kind: 'shard', n: 14, speed: 620, fan: 220 }); burst(at, { kind: 'feather', n: 9, speed: 460, dir: -90, fan: 190, colors: [coat(body)[1], coat(body)[2]] }); if (at) rustle(at, 10, 420); hit(document.querySelectorAll('.ask > *'), 8, at); rock.current?.kick({ y: 240 * s, r: 14 });
    // Up it shoots, with half the shell on its head, and falls back into the nest.
    const room = el.getBoundingClientRect().top; b.set({ y: 76 * s, s: -0.25 }); b.hop(Math.max(46 * s, Math.min(150 * s, room + 8 * s)), 0.56, undefined, () => { rock.current?.kick({ y: 300 * s, r: -10 }); burst(mid(q('.nest-front'), 0.5, 0.3), { kind: ['leaf', 'dust'], n: 9, speed: 260, dir: -90, fan: 190, w: 160 * s, colors: ['#e0b77c', '#cf9a5c', '#fffdf4'] }); feel('drop'); perform(el, 'land'); }); b.to({ y: 0, s: 0 });
    const cup = q('.half-cup'); glide(cup, (x) => ({ scale: `${1 + 0.2 * (1 - x)} ${1 - 0.24 * (1 - x)}` }), { hz: 3.4, z: 0.24, early: false });
    // It looks around, looks up at what sits there, and shakes it off. Then it sees the child.
    const T = beats([[0.08, () => perform(el, 'cheer')], [0.9, () => lookAt(el, { x: mid(el)!.x + 6, y: 0 }, 800)], [1.45, () => b.to({ s: -0.08 })], ...[1.55, 1.63, 1.71, 1.79].map((t, i): [number, () => void] => [t, () => b.kick({ r: i % 2 ? 170 : -170 })]), [1.72, () => { const h = mid(el, 0.5, 0.16), L = q('.half-top'); setLid(false); if (L) pose(L, [{ transform: 'translate(-10%, -64%) scale(.8)', opacity: 1, easing: 'cubic-bezier(.2, .6, .5, 1)' }, { transform: 'translate(52%, -116%) rotate(80deg) scale(.8)', offset: 0.42, easing: 'cubic-bezier(.6, 0, .9, .6)' }, { transform: 'translate(108%, 34%) rotate(210deg) scale(.8)', opacity: 1, offset: 0.9 }, { transform: 'translate(112%, 50%) rotate(230deg) scale(.8)', opacity: 0 }], 780); burst(h, { kind: 'shard', n: 5, speed: 260 }); b.to({ s: 0 }); }],
      [2.1, () => { lookAt(el, null); perform(el, 'proud'); burst(mid(el, 0.5, 0.35), { kind: 'heart', n: 3, speed: 130, dir: -90, fan: 100, size: 20 }); }], [2.3, () => b.hop(16 * s, 0.34)]]);
    return T;
  }, [here]);
  // Whenever the wind pushes the branch, the plate on the nest swings.
  useEffect(() => { nudge(q('.nameplate'), 9); }, [name]);
  return <div class={`brood ${out ? 'is-out' : ''}`} ref={ref} onPointerDown={touch}><Limb /><Bush c="l" /><Bush c="r" flip /><i class="warm" /><div class="cradle"><Twigs lining={outfit.nest} />{guests !== undefined && <Friends go={!guests} />}
    {here && <span class="sit-clip"><span class="hatchling"><Bird outfit={outfit} round={false} size="100%" mood="happy" talk={talk && says} wear={lid ? <Lid body={body} /> : undefined} /></span></span>}
    {here ? <><Half body={body} />{!calm() && <Half body={body} top />}</> : <span class="egg-hold"><Egg body={body} n={n} /></span>}
    <Twigs front lining={outfit.nest} />{name.trim() && <span class="nameboard nameplate hangs"><b>{[...name.trim()].map((l, i) => <i key={i}>{l === ' ' ? '\u00a0' : l}</i>)}</b></span>}</div></div>;
}
