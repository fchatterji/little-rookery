// The badges as real things: a light wanders over them when the device is tilted, the mouse comes by or the page is moved, and on the back stands the day they were won.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Bar } from './common';
import { Medal } from './notes';
import { calm, run } from '../anim/loop';
import { Spring } from '../anim/spring';
import { burst, mid } from '../anim/particles';
import { glide, pose } from '../anim/keys';
import { feel, mark } from '../anim/joy';
import { BADGES, type Badge } from '../content/badges';
import type { Profile } from '../state/store';
import { sfx } from '../core/sound';

/** The light that all medals on a page share. Each one has it at another moment, because it hangs somewhere else. */
function useLight(ref: { current: HTMLElement | null }, n: number) {
  useEffect(() => {
    const box = ref.current; if (!box || calm()) return; const all = [...box.querySelectorAll<HTMLElement>('.shiny')].map((e) => ({ e, g: e.querySelector<HTMLElement>('.gleam i')!, x: 0, y: 0, on: true })), see = new IntersectionObserver((L) => L.forEach((l) => { const a = all.find((q) => q.e === l.target); if (a) a.on = l.isIntersecting; })); all.forEach((a) => see.observe(a.e));
    const place = () => { const r = box.getBoundingClientRect(); for (const a of all) { const q = a.e.getBoundingClientRect(); a.x = (q.left - r.left) / 300; a.y = (q.top - r.top) / 420; } }; place();
    const t = new Spring(-1.1, 1.5, 0.8), tip = new Spring(0, 2.2, 0.42); let off: (() => void) | null = null, tilt = 0, mouse = 0, roll = scrollY, still = 0;
    const draw = () => { for (const a of all) if (a.on) { const p = ((((t.x + a.x + a.y) % 3) + 3) % 3) - 1.5; a.g.style.transform = `translateX(${(p * 100).toFixed(1)}%)`; a.e.style.transform = `perspective(340px) rotateY(${tip.x.toFixed(1)}deg)`; } }, go = () => { t.to = tilt + mouse + scrollY / 420; still = 0; off ??= run((dt) => { t.step(dt); tip.to = Math.max(-26, Math.min(26, (t.to - t.x) * 34)); tip.step(dt); draw(); if (t.rests(0.004) && tip.rests(0.1) && (still += dt) > 0.3) { off = null; return false; } return true; }); };
    const lean = (e: DeviceOrientationEvent) => { const v = ((e.gamma ?? 0) + (e.beta ?? 0) * 0.5) / 26; if (Math.abs(v - tilt) > 0.02) { tilt = v; go(); } }, move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { mouse = (e.clientX / innerWidth) * 1.6 + (e.clientY / innerHeight) * 0.5; go(); } }, scroll = () => { if (Math.abs(scrollY - roll) > 3) { roll = scrollY; go(); } };
    draw(); const T = setTimeout(() => { mouse += 1.3; go(); }, 500); // once by itself, so that everybody sees it
    addEventListener('deviceorientation', lean); addEventListener('pointermove', move, { passive: true }); addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', place);
    return () => { clearTimeout(T); off?.(); see.disconnect(); removeEventListener('deviceorientation', lean); removeEventListener('pointermove', move); removeEventListener('scroll', scroll); removeEventListener('resize', place); };
  }, [n]);
}
const day = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString('en-GB', o);
/** A medal that was won. A touch turns it round. */
function Won({ b, at }: { b: Badge; at: number }) {
  const ref = useRef<HTMLButtonElement>(null), [back, setBack] = useState(false), fresh = Date.now() - at < 6e5, known = at > 1e11;
  const turn = () => { sfx('put'); feel('pick'); const e = ref.current!.querySelector('.coin'); if (calm()) { setBack(!back); return; } const a = pose(e, [{ scale: '1 1' }, { scale: '.04 1.08' }], 120, { easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' }); burst(mid(e, 0.5, 0.4), { n: 6, speed: 210, size: 13, colors: [b.color, '#ffe9a8', '#ffffff'] }); setTimeout(() => { setBack((x) => !x); a?.cancel(); glide(e, (k) => ({ scale: `${(0.04 + 0.96 * k).toFixed(3)} ${(1.08 - 0.08 * k).toFixed(3)}` }), { hz: 3.6, z: 0.32 }); if (!back) { sfx('star'); mark(mid(e, 0.5, 0.42), 30); } }, 118); };
  return <li class={`got ${fresh ? 'fresh-one' : ''}`} style={{ '--c': b.color }}><button type="button" ref={ref} aria-label={`${b.name}. ${b.how}.${known ? ` Won on ${day(at, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}`} onClick={turn}><span class="shiny gives"><span class="coin"><Medal icon={b.icon} color={b.color} size={86} />{back ? <span class="coin-back"><small>won</small><b>{known ? day(at, { day: 'numeric', month: 'short' }) : 'yes!'}</b><small>{known ? new Date(at).getFullYear() : ''}</small></span> : <span class="gleam"><i /></span>}</span></span><b>{b.name}</b><small>{b.how}</small></button></li>;
}
/** So many of the badges that come next are shown with how far they are. */
const NEAR = 3;
export function Medals({ p }: { p: Profile }) {
  const ref = useRef<HTMLDivElement>(null), got = BADGES.filter((b) => p.badges[b.id]).sort((a, b) => p.badges[b.id] - p.badges[a.id]), left = BADGES.filter((b) => !p.badges[b.id]).map((b) => ({ b, v: Math.min(b.have(p), b.need) })).sort((x, y) => y.v / y.b.need - x.v / x.b.need); useLight(ref, got.length);
  return <><section class="velvet" ref={ref}><h2>{got.length ? 'You won these' : 'Your first badge will hang here'}</h2>{got.length > 0 && <><p>Touch one to see its back.</p><ul>{got.map((b) => <Won key={b.id} b={b} at={p.badges[b.id]} />)}</ul></>}</section>
    {left.length > 0 && <section class="to-find"><h2>Coming next</h2><ul class="badges">{left.slice(0, NEAR).map(({ b, v }) => <li key={b.id}><Medal icon={b.icon} color="#b9c2d0" size={54} plain /><span><b>{b.name}</b><small>{b.how}</small>{b.need > 1 && <span class="so-far"><Bar v={v} max={b.need} color={b.color} label={b.name} /><i>{v} / {b.need}</i></span>}</span></li>)}</ul>
      {/* All the others only as empty places on the wall, so that it stays a collection and does not become a list to read. */left.length > NEAR && <><h2>Still to find</h2><ul class="empties">{left.slice(NEAR).map(({ b }) => <li key={b.id}><Medal icon={b.icon} color="#b9c2d0" size={52} plain /><b>{b.name}</b><small>{b.how}</small></li>)}</ul></>}</section>}</>;
}
