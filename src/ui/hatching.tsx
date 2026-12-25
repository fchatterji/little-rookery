// The egg of the day, what makes it crack, and who comes out.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird, P } from './critters';
import { Twigs } from './nest';
import { Btn, Say, Sheet } from './common';
import { calm, middle, useRig, useScript } from './motion';
import { burst, mid, send } from '../anim/particles';
import { glide, pose } from '../anim/keys';
import { feel, hit, jump, mark, party, plop } from '../anim/joy';
import { Body, beats } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { level, useMe } from '../state/store';
import { sfx } from '../core/sound';

/** The egg of the day. Every goal that is done makes a crack. */
export const EggPic = ({ n, class: cls }: { n: number; class?: string }) => <svg viewBox="0 0 100 112" class={`eggpic ${cls ?? ''}`} aria-hidden="true"><path d="M50 6c22 0 36 32 36 56a36 38 0 0 1-72 0C14 38 28 6 50 6z" fill="#fff3d9" stroke="#22304a" stroke-width="3" /><path d="M72 30q12 22 8 44-4 18-20 23 14-16 12-67z" fill="#efd9ae" /><g><circle cx="38" cy="44" r="7" fill="#ef6351" /><circle cx="64" cy="62" r="9" fill="#f5a524" /><circle cx="36" cy="74" r="8" fill="#3aa17e" /><circle cx="60" cy="28" r="5" fill="#3a86c8" /><circle cx="56" cy="88" r="4" fill="#9a62c7" /></g><path d="M32 26q6-12 14-13" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" /><g fill="none" stroke="#22304a" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round">{n > 0 && <path d="M84 50l-10 4 2 8-9 3" />}{n > 1 && <path d="M15 56l10 3-1 8 10 2 2 8" />}{n > 2 && <path d="M15 56l10 6 9-7 9 8 9-8 8 8 9-8 8 6 9-7" />}</g></svg>;

const DOWN = ['#ffd84d', '#ffab8f', '#9bd8f2', '#bfe394', '#d9bdf5', '#ffc4db', '#a7e6d2'];
/** Who comes out of the egg. Every day of the week has its own colour. */
export function Chick({ size, up }: { size: number | string; up?: boolean }) {
  const c = DOWN[new Date().getDay()], ref = useRig({ kind: 'chick', mood: up ? 'cheer' : 'happy' });
  return <svg ref={ref} viewBox="0 0 100 112" width={size} height={size} class={`rig chick m-${up ? 'cheer' : 'happy'}`} data-cast="" aria-hidden="true"><P c="c-all" o={[50, 100]}><P c="c-turn" o={[50, 100]}><P c="c-body" o={[50, 100]}><path d="M50 26c22 0 32 18 32 40 0 20-12 34-32 34S18 86 18 66c0-22 10-40 32-40z" fill={c} /><path d="M50 62c12 0 19 8 19 18S62 98 50 98 31 90 31 80s7-18 19-18z" fill="#fff" opacity=".55" /></P>
    <g class="c-arm l" style={{ transformOrigin: '22px 66px' }}><path d="M24 62Q8 66 8 82q10 0 18-8z" fill={c} stroke="#0002" stroke-width="1.500" /></g><g class="c-arm r" style={{ transformOrigin: '78px 66px' }}><path d="M76 62q16 4 16 20-10 0-18-8z" fill={c} stroke="#0002" stroke-width="1.500" /></g>
    {[38, 62].map((x) => <g class="c-eye" style={{ transformOrigin: `${x}px 50px` }}><g class="c-pup"><circle cx={x} cy="50" r="5" fill="#22304a" /><circle cx={x + 1.6} cy="48" r="1.700" fill="#fff" /></g></g>)}<g fill="#ff8a7a" opacity=".5"><circle cx="28" cy="58" r="5" /><circle cx="72" cy="58" r="5" /></g><path d="M44 56h12l-6 8z" fill="#f2a530" stroke="#b8730d" stroke-width="1.500" stroke-linejoin="round" />
    <P c="c-hat" o={[50, 34]}><path d="M24 34q4-22 26-24 22 2 26 24l-8-6-8 7-10-7-10 7-8-7z" fill="#fff3d9" stroke="#22304a" stroke-width="2.600" stroke-linejoin="round" /><circle cx="56" cy="20" r="3.500" fill="#3a86c8" /><circle cx="40" cy="22" r="3" fill="#ef6351" /></P></P></P></svg>;
}
const Shells = () => <svg viewBox="0 0 100 112" class="shells" aria-hidden="true"><g fill="#fff3d9" stroke="#22304a" stroke-width="3" stroke-linejoin="round"><g class="bottom"><path d="M14 60l11 4 9-8 9 8 9-8 8 8 9-8 8 7 9-5q0 1 0 4a36 38 0 0 1-72 0z" /><g stroke="none"><circle cx="36" cy="78" r="8" fill="#3aa17e" /><circle cx="62" cy="74" r="6" fill="#f5a524" /><circle cx="56" cy="90" r="4" fill="#9a62c7" /></g></g><g class="top"><path d="M14 56C16 34 30 6 50 6s34 28 36 50l-9 6-8-7-9 8-8-8-9 8-9-8-9 7z" /><g stroke="none"><circle cx="38" cy="40" r="7" fill="#ef6351" /><circle cx="60" cy="26" r="5" fill="#3a86c8" /></g></g></g></svg>;
/** It happens at home, in the nest, and the bird of the child is there. The egg rocks, cracks, holds its breath, and bursts open. The chick jumps out, the two look at each other, and the gems hop into the number one by one. A tap goes straight to the end. The gems are already safe. */
export function Hatching({ gems, n, onClose }: { gems: number; n: number; onClose: () => void }) {
  const [k, skip] = useScript([700, 1300, 1850, 2350]), open = k >= 4, spot = useRef<HTMLDivElement>(null), sum = useRef<HTMLHeadingElement>(null), [count, setCount] = useState(() => (calm() ? gems : 0)), p = useMe(), who = useRef<Body | null>(null), nest = useRef<Body | null>(null);
  useLayoutEffect(() => { const el = spot.current!, b = (who.current = new Body(el.querySelector<HTMLElement>('.h-bird')!)), h = (nest.current = new Body(el.querySelector<HTMLElement>('.h-nest')!)); return () => { b.free(); h.free(); }; }, []);
  useLayoutEffect(() => {
    const el = spot.current!, egg = el.querySelector('.eggpic'), at = middle(el.querySelector('.h-egg')), bird = el.querySelector('.h-bird'), b = who.current!, h = nest.current!, rock = (deg: number, ms: number, times = 1) => pose(egg, [0, -deg, deg * 0.9, -deg * 0.55, deg * 0.3, 0].map((r) => ({ rotate: `${r}deg` })), ms, { iterations: times, easing: 'ease-in-out' });
    const bits = (m: number, v: number) => burst(at && { x: at.x, y: at.y + 24 }, { kind: 'shard', n: m, speed: v, fan: 200, size: 11 });
    // What the bird thinks of it: what is that? Somebody is in there! Now it comes!
    if (!calm() && k < 4) { lookAt(bird, at, 3000); if (k === 0) b.to({ x: 7, r: 7 }); if (k === 1) { b.to({ x: 13, r: 13, y: 4 }); void perform(bird, 'tilt'); h.kick({ r: 12 }); } if (k === 2) { b.to({ x: -6, r: -9, y: 0 }).kick({ y: -190, s: 1.6 }); void perform(bird, 'gasp'); h.kick({ r: -20 }); } if (k === 3) { b.to({ x: -9, r: -7, y: 14, s: -0.1 }); } }
    if (k === 0) rock(5, 520); if (k === 1) { sfx('move'); feel('drop'); rock(12, 480); jump(egg, 9, 0, 1, 380); bits(2, 260); } if (k === 2) { sfx('move'); feel('take'); rock(17, 460); jump(egg, 16, 0, 1, 420); bits(4, 340); }
    if (k === 3) { sfx('crack'); rock(4, 130, 5); pose(egg, [{ scale: '1 1', easing: 'ease-out' }, { scale: '1.17 .84', easing: 'cubic-bezier(.7, 0, 1, .6)' }, { scale: '.94 1.14' }], 500, { fill: 'forwards' }); }
    if (!open) return; if (calm()) { sfx('good'); return; } feel('win'); mark(at, 74, true); bits(14, 620); party(30); hit([...(el.parentElement?.children ?? [])].filter((e) => e !== el), 9, at); h.kick({ y: 260, r: 22 }); b.to({ s: 0 }).kick({ x: -260, r: -120, y: -120 }); void perform(bird, 'flinch');
    const T = beats([[0.62, () => { h.kick({ y: 130 }); b.to({ x: 0, y: 0, r: 0 }); lookAt(bird, el.querySelector('.chick'), 1500); lookAt(el.querySelector('.chick'), bird, 1500); }], [0.95, () => { void perform(bird, 'cheer'); b.hop(24, 0.38, undefined, () => h.kick({ y: 110 })); burst(mid(el, 0.44, 0.34), { kind: 'heart', n: 3, speed: 140, dir: -90, fan: 100, size: 18 }); }], [1.5, () => { jump(el.querySelector('.chick'), 14, 0, 2, 420); b.hop(13, 0.32); }], [2.6, () => { lookAt(bird, null); lookAt(el.querySelector('.chick'), null); void perform(bird, 'proud'); }]]);
    pose(el.querySelector('.chick'), [{ translate: '0 46px', scale: '.5 .4', easing: 'cubic-bezier(.1, .7, .4, 1)' }, { translate: '0 -74px', scale: '.9 1.16', offset: 0.38, easing: 'cubic-bezier(.6, 0, .9, .5)' }, { translate: '0 6px', scale: '1.17 .8', offset: 0.66, easing: 'ease-out' }, { translate: '0 -9px', scale: '.96 1.06', offset: 0.82, easing: 'ease-in-out' }, { translate: '0 0', scale: '1 1' }], 860); glide(el.querySelector('.bottom'), (q) => ({ scale: `${1 + 0.16 * (1 - q)} ${1 - 0.2 * (1 - q)}` }), { hz: 3.6, z: 0.26, early: false });
    send('gem', Math.min(10, gems), at && { x: at.x, y: at.y + 36 }, () => mid(sum.current), (i, of) => { setCount(Math.round((gems * i) / of)); plop(sum.current, i); feel('slide'); if (i === 1 || i === of) sfx('star'); }, { delay: 0.12, size: 26 });
    const t = setTimeout(() => setCount(gems), 2800); return () => { T(); clearTimeout(t); };
  }, [k]);
  return <Sheet label="Your egg hatched" onClose={onClose}>{open && <Say text={`Crack! ${gems} gems!`} />}
    <div ref={spot} class={`hatch at-home k${k}`} onClick={skip}><i class="sunrays" /><div class="h-nest"><Twigs lining={p.outfit.nest} /><span class="h-in"><span class="h-bird"><Bird outfit={p.outfit} round={false} size="100%" mood={open ? 'cheer' : 'happy'} /></span></span><span class="h-egg">{open && <Chick size={112} up />}{open ? <Shells /> : <EggPic n={Math.max(k, Math.min(n, 2))} />}</span><Twigs front level={Math.min(6, level(p.stars).level)} lining={p.outfit.nest} /></div></div>
    <div class="h-say">{open ? <><h2 ref={sum}>{count > 1 ? `${count} gems!` : 'Gems!'}</h2><p>Spend them on hats, boards and pieces, or save them up.</p><div class="row center"><Btn href="#/shop" kind="gold">Go to the shop</Btn><Btn kind="soft" onClick={onClose}>Save them</Btn></div><p class="muted">This is a good place to stop for today.</p></> : <><h2>Something is moving...</h2><Btn kind="plain" onClick={skip}>Open it</Btn></>}</div></Sheet>;
}
