// The family tree: every child on this device has a nest on a branch, and the birds in it live together. They play, sing and talk, one little scene at a time.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird } from './critters';
import { Icon } from './icons';
import { Twigs } from './nest';
import { calm, run } from '../anim/loop';
import { lerp } from '../anim/spring';
import { burst, mid } from '../anim/particles';
import { blow, nudge, rustle } from '../anim/ambience';
import { Body, beats, hush, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { feel, jump } from '../anim/joy';
import { level, streak, type Profile } from '../state/store';
import { sfx } from '../core/sound';

const LEAF = ['#4b9150', '#6fb45c', '#a3d77d'], BARK = ['#96683f', '#75502f'];
/** A bunch of leaves that bends in the wind. `s` is how wide it is. */
export const Bush = ({ c = '', flip }: { c?: string; flip?: boolean }) => <svg class={`bush ${c}`} viewBox="0 0 260 170" aria-hidden="true"><g transform={flip ? 'translate(260 0) scale(-1 1)' : undefined}>{([[LEAF[0], [[52, 84, 50], [124, 60, 58], [204, 84, 52], [92, 112, 48], [168, 116, 48]]], [LEAF[1], [[70, 70, 38], [140, 50, 42], [196, 88, 36], [118, 104, 38]]], [LEAF[2], [[58, 56, 13], [128, 34, 17], [188, 74, 12]]]] as const).map(([f, d]) => <g fill={f} opacity={f === LEAF[2] ? 0.75 : 1}>{d.map(([x, y, r]) => <circle cx={x} cy={y} r={r} />)}</g>)}</g></svg>;
/** The branch that a row of nests sits on. It reaches from one edge of the screen to the other. */
export const Limb = () => <svg class="limb-wood" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34C180 22 400 34 600 26 800 34 1020 22 1200 34V52C1020 54 800 72 600 78 400 72 180 54 0 52z" fill={BARK[0]} /><path d="M40 45q200-6 360 6M760 50q180-14 380-6M480 62q120 6 210-2" fill="none" stroke={BARK[1]} stroke-width="5" stroke-linecap="round" /></svg>;
/** The leaves on a page sway, and what hangs in the tree swings. On a phone the leaves rest until they are touched: each bush that moves is a picture of its own for the graphics chip. */
export function useBreeze(ref: { current: HTMLElement | null }, deps: unknown[] = []) {
  useEffect(() => { if (calm()) return; const all = (css: string) => [...ref.current!.querySelectorAll(css)], T = [...all('.bush').map((e, i) => blow(e, (w, now) => `translate(${(w * 8).toFixed(2)}px,${(Math.sin(now * 0.9 + i) * 1.4).toFixed(2)}px) rotate(${(w * 2.6 + Math.sin(now * 0.7 + i * 2) * 0.7).toFixed(3)}deg)`, { hz: 0.75 + (i % 3) * 0.08, z: 0.24, fine: true })), ...all('.hangs').map((e, i) => blow(e, (w, now) => `rotate(${(w * 1.9 + Math.sin(now * 0.8 + i * 1.9) * 0.35).toFixed(3)}deg)`, { hz: 0.8 + (i % 4) * 0.07, z: 0.12 }))]; return () => T.forEach((f) => f()); }, deps);
}
/** An egg that waits for its colour. */
export const Dream = ({ children }: { children?: ComponentChildren }) => <svg viewBox="0 0 100 112" class="dream" aria-hidden="true"><path d="M50 6c22 0 36 32 36 56a36 38 0 0 1-72 0C14 38 28 6 50 6z" fill="#fff6e4" stroke="#22304a" stroke-width="3" /><path d="M72 30q12 22 8 44-4 18-20 23 14-16 12-67z" fill="#f0dcb4" /><path d="M32 28q6-12 14-13" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" />{children}</svg>;

/** How many nests stand beside each other, and how wide a nest can be, so that everybody is seen and is as big as possible. */
export function fit(n: number, w: number, h: number): { cols: number; u: number } {
  let best = { cols: 1, u: 0 };
  for (let c = 1; c <= Math.min(n, 5); c++) { const u = Math.min((Math.min(w, 1500) / c) * (c > 1 ? 0.97 : 0.76), ((h - 176) / Math.ceil(n / c) - 60) / 0.9, 340); if (u > best.u + 5) best = { cols: c, u }; }
  if (best.u < 104) { best.cols = Math.max(2, Math.min(n, Math.floor(w / 112))); best.u = Math.min(132, (w / best.cols) * 0.97); }
  return { cols: best.cols, u: Math.round(best.u) };
}
const useSize = () => { const [s, set] = useState(() => [innerWidth, innerHeight]); useEffect(() => { const f = () => set([innerWidth, innerHeight]); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []); return s; };

export function Family({ list, now, more, onPick, onAdd }: { list: Profile[]; /** Who is playing at the moment. */ now?: string; /** There is room for one more. */ more: boolean; onPick: (p: Profile, bird: Element) => void; onAdd: (egg: Element) => void }) {
  const box = useRef<HTMLDivElement>(null), [w, h] = useSize(), n = list.length + (more ? 1 : 0), { cols, u } = fit(n, w, h), [gone, setGone] = useState(''), [says, setSays] = useState(''), bodies = useRef(new WeakMap<Element, Body>()).current, turn = useRef(0);
  const birds = () => [...(box.current?.querySelectorAll<HTMLElement>('.sitter') ?? [])], egg = () => box.current?.querySelector<HTMLElement>('.waits-egg') ?? null;
  const body = (e: HTMLElement) => { let b = bodies.get(e); if (!b) bodies.set(e, (b = new Body(e))); return b; }, plate = (e: Element) => e.closest('button')?.querySelector('.nameboard'), k = u / 200;
  useBreeze(box, [cols, n]);
  // They come up out of their nests one after the other, to see who is there.
  useLayoutEffect(() => {
    if (calm()) return; const gap = Math.min(0.13, 0.7 / birds().length), T = birds().map((e, i) => { const b = body(e); b.set({ y: 104 * k, s: 0 }); return beats([[0.16 + i * gap, () => { b.to({ y: 0 }).kick({ y: -900 * k, s: 1.6 }); lookAt(e, null); }], [0.34 + i * gap, () => { nudge(plate(e), 7); if (i < 3) burst(mid(e, 0.5, 0.86), { kind: ['leaf', 'feather'], n: 4, speed: 190, dir: -90, fan: 150, w: 60 * k, size: 13 }); void perform(e, i % 2 ? 'cheer' : 'wave'); }]]); });
    return () => T.forEach((f) => f());
  }, []);
  // A finger or a mouse that comes near: they look at it and stretch.
  useEffect(() => {
    if (calm()) return; let frame = 0, at = { x: 0, y: 0 };
    const see = () => { frame = 0; for (const e of birds()) { const m = mid(e); if (!m) continue; const dx = at.x - m.x, d = Math.hypot(dx, m.y - at.y), near = d < u * 0.62; if (near !== e.classList.contains('near')) { e.classList.toggle('near', near); body(e).to(near ? { y: -9 * k, r: Math.max(-8, Math.min(8, dx / 9)), s: 0.05 } : { y: 0, r: 0, s: 0 }); if (near) void perform(e, 'tilt'); } if (d < u * 2.2) lookAt(e, at, 1500); } };
    const f = (e: PointerEvent) => { at = { x: e.clientX, y: e.clientY }; if (e.pointerType !== 'mouse' && e.type === 'pointermove') return; hush(1.6); frame ||= requestAnimationFrame(see); }, up = (e: PointerEvent) => { if (e.pointerType !== 'mouse') { at = { x: -999, y: -999 }; frame ||= requestAnimationFrame(see); } };
    document.addEventListener('pointermove', f, { passive: true }); document.addEventListener('pointerdown', f, { passive: true }); document.addEventListener('pointerup', up, { passive: true });
    return () => { cancelAnimationFrame(frame); document.removeEventListener('pointermove', f); document.removeEventListener('pointerdown', f); document.removeEventListener('pointerup', up); };
  }, [u]);
  // ---- what they do while nobody chooses ----
  const act = {
    /** One heads a ball to another, and it goes to and fro until somebody keeps it. */
    ball(a: HTMLElement, all: HTMLElement[]) {
      const others = all.filter((e) => e !== a).sort((p, q) => near(a, p) - near(a, q)), c = others[0]; if (!c) return 0; const ball = box.current!.querySelector<HTMLElement>('.ball')!, r = 0.17 * u, home = box.current!.getBoundingClientRect(), top = (e: HTMLElement) => { const q = mid(e.closest('.roost'), 0.5, 0.13)!; return { x: q.x - home.left - r / 2, y: q.y - home.top - r }; };
      const A = body(a), C = body(c); let from = a, to = c, t = -0.62, hits = 0, turnBy = 0; const P = () => [top(from), top(to)], last = 4; A.to({ y: 58 * k }); lookAt(a, null); beats([[0.45, () => { A.to({ y: 0 }).kick({ y: -260 * k, s: 1.4 }); }]]);
      run((dt) => {
        if (!ball.isConnected) return false; t += dt; if (t < 0) return true; if (ball.style.visibility !== 'visible') { ball.style.visibility = 'visible'; for (const e of all) lookAt(e, ball, 4600); burst(mid(from.closest('.roost'), 0.5, 0.2), { n: 4, speed: 160 }); }
        const [p, q] = P(), T = 0.62 + Math.min(0.4, Math.abs(p.y - q.y) / 900), x = Math.min(1, t / T), up = Math.max(54, Math.abs(q.x - p.x) * 0.36, (p.y - q.y) * 0.6 + 50); turnBy += dt * (q.x > p.x ? 420 : -420); ball.style.transform = `translate(${lerp(p.x, q.x, x).toFixed(1)}px,${(lerp(p.y, q.y, x) - Math.sin(x * Math.PI) * up).toFixed(1)}px) rotate(${turnBy.toFixed(0)}deg)`;
        if (x < 1) return true; hits++; const b = body(to); if (hits === last) { ball.style.visibility = 'hidden'; b.to({ y: 0 }).kick({ y: 420 * k, s: -2.4 }); nudge(plate(to), 14); void perform(to, 'proud'); for (const e of all) if (e !== to) { lookAt(e, to, 1600); void perform(e, 'clap'); } return false; }
        b.kick({ s: -2.6, y: 170 * k, r: (from === a ? 1 : -1) * 40 }); beats([[0.09, () => b.kick({ y: -240 * k, s: 1.8 })]]); [from, to] = [to, from]; t = 0; return true;
      }); return 5.4;
    },
    /** Sings, and the others sway with it. */
    sing(a: HTMLElement, all: HTMLElement[]) { const b = body(a); b.to({ s: 0.05 }); setSays(a.dataset.id!); beats([[0, () => { void perform(a, 'dance'); lookAt(a, null); }], ...[0.3, 0.75, 1.2, 1.65, 2.1].map((t, i): [number, () => void] => [t, () => { burst(mid(a, i % 2 ? 0.8 : 0.2, 0.28), { kind: 'note', n: 1, speed: 120, dir: i % 2 ? -62 : -118, fan: 20, size: 15 + 7 * k, life: 1.7, colors: [['#22304a'], ['#c5432f'], ['#1f6f66']][i % 3] }); for (const e of all) if (e !== a) body(e).kick({ r: i % 2 ? 60 : -60 }); }]), [2.6, () => { setSays(''); b.to({ s: 0 }); void perform(a, 'bow'); for (const e of all) if (e !== a) void perform(e, 'clap'); }]]); return 3.8; },
    /** Leans over to the next nest and tells something funny. */
    chat(a: HTMLElement, all: HTMLElement[]) { const c = all.filter((e) => e !== a).sort((p, q) => near(a, p) - near(a, q))[0]; if (!c) return 0; const A = body(a), C = body(c), d = Math.sign(mid(c)!.x - mid(a)!.x) || 1; beats([[0, () => { lookAt(a, c, 3000); lookAt(c, a, 3400); A.to({ x: d * 15 * k, r: d * 9, y: -5 * k }); }], [0.35, () => setSays(a.dataset.id!)], [0.7, () => C.to({ x: -d * 9 * k, r: -d * 7 })], [2.1, () => { setSays(''); void perform(c, 'giggle'); C.hop(13 * k, 0.3); nudge(plate(c), 6); }], [2.8, () => { void perform(a, 'giggle'); A.to({ x: 0, r: 0, y: 0 }); C.to({ x: 0, r: 0 }); }]]); return 3.9; },
    /** Puts its feathers in order. */
    preen(a: HTMLElement) { const b = body(a); beats([[0, () => { void perform(a, 'scratch'); b.to({ r: -9, y: 5 * k }); }], [1.4, () => b.to({ r: 0, y: 0, s: 0.05 })], ...[1.75, 1.85, 1.95, 2.05, 2.15].map((t, i): [number, () => void] => [t, () => { b.kick({ r: i % 2 ? 150 : -150 }); if (i === 2) burst(mid(a, 0.5, 0.6), { kind: 'feather', n: 4, speed: 140, fan: 220, w: 40 * k, size: 13 }); }]), [2.3, () => b.to({ s: 0 })]]); return 2.9; },
    /** Something knocks in the egg of the empty nest. */
    egg(a: HTMLElement) { const e = egg(); if (!e) return 0; const E = body(e), b = body(a), rock = (v: number) => () => { E.kick({ r: v }); }; beats([[0, rock(150)], [0.28, rock(-190)], [0.5, () => { void perform(a, 'gasp'); lookAt(a, e, 3000); b.kick({ y: -140 * k }); }], [1.2, () => E.hop(12 * k, 0.32)], [1.6, rock(120)], [1.9, () => { void perform(a, 'cheer'); b.hop(16 * k, 0.34); }], [2.3, () => b.hop(10 * k, 0.28)]]); return 3.4; },
  };
  const near = (a: Element, b: Element) => { const p = mid(a)!, q = mid(b)!; return Math.hypot(p.x - q.x, (p.y - q.y) * 1.6); };
  useTurn(() => box.current, () => { const all = birds(); if (!all.length || gone) return 1; const L = (all.length > 1 ? ['ball', 'chat', 'egg', 'sing', 'preen'] : ['egg', 'sing', 'preen']) as (keyof typeof act)[], what = L[turn.current % L.length], who = all[(turn.current * 2 + (turn.current / all.length | 0)) % all.length]; turn.current++; return act[what](what === 'egg' && egg() ? all.reduce((p, q) => (near(p, egg()!) < near(q, egg()!) ? p : q)) : who, all) || 0.4; }, 1, [n, u, gone]);
  const pick = (p: Profile, e: Event) => {
    if (gone) return; setGone(p.id); hush(9); sfx('good'); feel('good'); const el = (e.currentTarget as Element).querySelector<HTMLElement>('.sitter')!, m = mid(el); box.current!.querySelector<HTMLElement>('.ball')!.style.visibility = 'hidden';
    burst(m, { n: 10, speed: 420 }); burst(m, { kind: 'heart', n: 3, speed: 210, dir: -90, fan: 110, size: 20 }); if (m) rustle(m, 9, 260); nudge(plate(el), 22);
    birds().forEach((x, i) => { if (x !== el) { lookAt(x, el, 1500); beats([[0.14 + i * 0.08, () => { body(x).hop(15 * k, 0.32); void perform(x, 'wave'); }]]); } }); onPick(p, el);
  };
  const add = (e: Event) => { if (gone) return; sfx('put'); feel('pick'); const el = (e.currentTarget as Element).querySelector<HTMLElement>('.waits-egg')!; jump(el, 20 * k); burst(mid(el, 0.5, 0.2), { n: 7, speed: 240 }); onAdd(el); };
  const rows: (Profile | null)[][] = []; ([...list, ...(more ? [null] : [])] as (Profile | null)[]).forEach((p, i) => { if (i % cols) rows[rows.length - 1].push(p); else rows.push([p]); });
  return <div class="who" ref={box} style={{ '--u': u + 'px' }}>
    {rows.map((r, i) => <div class={`limb r${i % 2} ${cols === 1 ? 'one' : ''}`} key={i}><Limb /><Bush c="l" /><Bush c="r" flip />{r.map((p) => { if (!p) return <button type="button" class="add" key="+" onClick={add}><span class="roost"><Twigs /><span class="sit-clip"><span class="waits-egg"><Dream><circle cx="50" cy="60" r="21" fill="#1f7a70" /><path d="M50 49v22M39 60h22" stroke="#fff" stroke-width="6" stroke-linecap="round" /></Dream></span></span><Twigs front /></span><span class="nameboard hangs"><b>Add a child</b></span></button>;
      const st = streak(p), lv = level(p.stars).level; return <button type="button" key={p.id} class={`${p.id === now ? 'now' : ''} ${gone === p.id ? 'chosen' : ''}`} aria-current={p.id === now ? 'true' : undefined} onClick={(e) => pick(p, e)}><span class="roost"><Twigs lining={p.outfit.nest} /><span class="sit-clip"><span class="sitter" data-id={p.id}><Bird outfit={p.outfit} round={false} size="100%" mood={gone === p.id ? 'cheer' : 'happy'} talk={says === p.id} /></span></span><Twigs front level={Math.min(15, lv)} lining={p.outfit.nest} /></span><span class="nameboard hangs"><b>{p.name}</b><small>{p.id === now ? 'Playing now' : `Nest level ${lv}${st > 1 && u > 170 ? `, ${st} days` : ''}`}</small></span></button>; })}</div>)}
    <span class="ball" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ffd166" stroke="#22304a" stroke-width="2.800" /><path d="M4 20q16-9 32 0M20 3q-10 17 0 34" fill="none" stroke="#ef6351" stroke-width="5" /><circle cx="14" cy="12" r="3.500" fill="#fff" opacity=".7" /></svg></span></div>;
}
/** What stands behind the nests: the tree itself, with its leaves up to the edge of the screen. */
export const Trunk = () => <><i class="t-trunk" aria-hidden="true" /><Crown /></>;
/** Leaves along the upper edge of the screen. */
export function Crown() { const ref = useRef<HTMLDivElement>(null); useBreeze(ref); return <div class="t-crown" ref={ref} aria-hidden="true"><Bush c="a" /><Bush c="b" flip /><Bush c="c" /><Bush c="d" flip /></div>; }
/** A board that hangs from the leaves. */
export const Hanging = ({ children }: { children: ComponentChildren }) => <div class="t-sign"><div class="hangs"><i /><i />{children}</div></div>;
