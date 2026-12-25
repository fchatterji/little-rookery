// What drops in from the top when something is earned: the purse that fills up, a badge, a new nest level.
// Notes lie over the page but never catch a tap. A tap anywhere sends them away early.
import { copy } from '../anim/turn';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icons';
import type { Badge } from '../content/badges';
import { me, useToasts, type Toast } from '../state/store';
import { sfx } from '../core/sound';
import { mix } from './small';
import { calm, fly, middle, tapped } from './motion';
import { burst, send } from '../anim/particles';
import { glide, pose } from '../anim/keys';
import { feel, HIT, mark, plop, slam } from '../anim/joy';
/** They come a moment after the first picture, see main.tsx. */
let badges: Badge[] = []; export const knowBadges = (all: Badge[]) => { badges = all; };

/** A medal with a ribbon. */
export function Medal({ icon, color, size = 74, plain }: { icon: string; color: string; size?: number; /** Without the ribbon. */ plain?: boolean }) {
  return <span class="badge-pic medal" style={{ width: size + 'px', height: size + 'px', '--c': color }}><svg viewBox="0 0 80 80" aria-hidden="true">{!plain && <><path d="M22 46L12 78l12-5 7 8 9-28z" fill={mix(color, 72)} /><path d="M58 46l10 32-12-5-7 8-9-28z" fill={mix(color, 72)} /></>}
    <path d="M40 2l6.500 5.600 8.500-1.300 3.400 7.900 8.200 2.800-.2 8.600 6.200 6-3.900 7.700 3.900 7.700-6.200 6 .2 8.600-8.200 2.800-3.400 7.900-8.500-1.300L40 78l-6.500-5.600-8.500 1.300-3.400-7.900-8.200-2.800.2-8.600-6.200-6 3.900-7.700L7.400 33l6.200-6-.2-8.600 8.200-2.800L25 6.300l8.500 1.300z" transform="translate(8 6.500) scale(.8)" fill="var(--c)" stroke={mix(color, 60)} stroke-width="2" /><circle cx="40" cy="38" r="22" fill={mix(color, 82, '#ffffff')} stroke="#ffffffb0" stroke-width="3" /></svg><i><Icon n={icon} size={size * 0.38} /></i></span>;
}
const Nest = () => <svg viewBox="0 0 80 66" width="68" height="56" aria-hidden="true"><g class="nest-eggs"><ellipse cx="30" cy="24" rx="9" ry="12" fill="#fff3d9" stroke="#22304a" stroke-width="2.500" /><ellipse cx="50" cy="24" rx="9" ry="12" fill="#bfe6dc" stroke="#22304a" stroke-width="2.500" /></g><path d="M4 28q36 12 72 0-2 34-36 34T4 28z" fill="#b07a45" stroke="#22304a" stroke-width="2.500" stroke-linejoin="round" /><path d="M10 38q30 12 60-1M17 49q22 9 45-1M22 32l12 24M58 32L46 58" stroke="#e0b77c" stroke-width="3" fill="none" stroke-linecap="round" /></svg>;

/** One note. When its time is over a copy of it slips away. */
function Note({ x, class: cls, wait = 0, children }: { x: Toast; class: string; wait?: number; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!, home = el.parentElement!, born = Date.now() + wait, away = () => { if (Date.now() - born > 700) el.classList.add('away'); }; document.addEventListener('pointerdown', away, { passive: true });
    return () => { document.removeEventListener('pointerdown', away); if (calm() || el.classList.contains('away') || !home.isConnected) return; const g = copy(el as HTMLElement); g.classList.add('away'); g.setAttribute('aria-hidden', 'true'); g.style.top = el.offsetTop + 'px'; g.style.position = 'absolute'; home.append(g); setTimeout(() => g.remove(), 260); };
  }, [x.id]);
  return <div ref={ref} class={`toast ${cls}`} style={wait ? `--wait:${wait}ms` : undefined}>{children}</div>;
}
/** The purse comes down, and what was earned flies into it: from the big stars of a lesson, or from where the child tapped last. It gives way under each star that falls in, and counts it. */
function Earned({ x }: { x: Toast }) {
  const p = me(), s = x.stars ?? 0, g = x.gems ?? 0, [quiet] = useState(calm), box = useRef<HTMLSpanElement>(null), [got, setGot] = useState(quiet ? [s, g] : [0, 0]), base = useRef([p.stars - s, p.gems - g]).current;
  useEffect(() => {
    if (quiet || !(s || g)) return; const big = middle(document.querySelector('main.finish .stars.land .on')), from = big ?? { ...tapped() }, to = (k: string) => () => middle(box.current?.querySelector(k + ' .icon')), all = [s, g];
    const land = (i: number, k: number, of: number) => { const e = box.current?.querySelector(i ? '.g' : '.s'); setGot((v) => v.map((n, j) => (j === i ? Math.max(n, Math.round((all[i] * k) / of)) : n))); plop(e?.querySelector('.icon'), k + 3); plop(box.current?.parentElement, k / 3); feel('slide'); if (k === of) { mark(middle(e?.querySelector('.icon')), 20); if (!i || !s) sfx('star'); } };
    const nav = document.querySelector('.nav-purse'); // on a wide screen the purse of the menu counts too
    if (s) void fly('star', s, from, to('.s'), (k, of) => land(0, k, of), 320); if (g) void fly('gem', g, (big && middle(document.querySelector('main.finish .cheer-spot'))) ?? { x: from.x + 14, y: from.y }, to('.g'), (k, of) => land(1, k, of), s ? 480 : 320); if (nav) nav.classList.add('gets');
    const t = setTimeout(() => setGot(all), 2100); return () => { clearTimeout(t); nav?.classList.remove('gets'); };
  }, []);
  const plus = [s && `${s} star${s > 1 ? 's' : ''}`, g && `${g} gem${g > 1 ? 's' : ''}`].filter(Boolean).join(' and ');
  const pot = (i: number, k: string, n: string, c: string, all: number) => all > 0 && <span class={`${k} ${got[i] ? 'in' : ''}`}><Icon n={n} size={22} class={c} />{quiet ? `+${all}` : <>{base[i] + got[i]}<em key={got[i] === all ? 1 : 0}>+{got[i] || all}</em></>}</span>;
  return <Note x={x} class="earned-note">{x.text && <b>{x.text}</b>}{plus && <><span class="sr">{x.text ? ' ' : ''}{plus}</span><span ref={box} class="coins" aria-hidden="true">{pot(0, 's', 'star', 'gold', s)}{pot(1, 'g', 'gem', 'blue', g)}</span></>}</Note>;
}
/** A medal falls onto its note, swings on its ribbon until it hangs still, and shines. */
function BadgeNote({ x, wait }: { x: Toast; wait: number }) {
  const ref = useRef<HTMLSpanElement>(null), all = x.badges!.slice(0, 3).map((id) => badges.find((b) => b.id === id));
  useLayoutEffect(() => {
    const M = [...ref.current!.children], T = M.map((m, i) => { const t = wait + 300 + i * 170; slam(m, t - HIT, 2.7, i % 2 ? 40 : -40); glide(m, (k) => ({ rotate: `${(24 * (i % 2 ? -1 : 1) * (1 - k)).toFixed(1)}deg` }), { hz: 1.7, z: 0.16, delay: t + 90, early: false }); return setTimeout(() => { sfx('star'); feel('big'); mark(middle(m), 34, i === M.length - 1); plop(ref.current?.parentElement, 1); }, calm() ? 0 : t); });
    T.push(setTimeout(() => { if (!calm()) burst(middle(ref.current), { kind: 'feather', n: 7, speed: 340 }); }, wait + 900)); return () => T.forEach(clearTimeout);
  }, []);
  return <Note x={x} wait={wait} class="badge won"><span ref={ref} class="medals">{all.map((b, i) => <Medal key={i} icon={b?.icon ?? 'star'} color={b?.color ?? '#f5a524'} size={52} />)}</span><span class="what"><small>{x.badges!.length > 1 ? 'New badges' : 'New badge'}</small><b>{x.text}</b></span><span class="extra"><Icon n="gem" size={20} class="blue" /> +{x.gems}</span></Note>;
}
/** The nest rocks, twigs fly in from all sides, and it is one size bigger. */
function LevelNote({ x, wait }: { x: Toast; wait: number }) {
  const ref = useRef<HTMLSpanElement>(null), n = +(x.text.match(/\d+/)?.[0] ?? 0), [up, setUp] = useState(calm);
  useEffect(() => {
    if (up) return; const el = ref.current!, svg = el.querySelector('svg'), T = [setTimeout(() => { pose(svg, [0, -7, 8, -9, 9, 0].map((r) => ({ rotate: `${r}deg` })), 440); for (let i = 0; i < 5; i++) { const m = middle(el), a = (i / 5) * 6.28; if (m) send('leaf', 1, { x: m.x + Math.cos(a) * 84, y: m.y + Math.sin(a) * 58 }, () => middle(el), undefined, { delay: i * 0.03, size: 15 }); } sfx('lift'); }, wait + 420)];
    T.push(setTimeout(() => { setUp(true); sfx('lantern'); feel('big'); mark(middle(el), 34, true); burst(middle(el), { kind: ['feather', 'leaf'], n: 10, speed: 360, fan: 240 }); glide(svg, (k) => ({ scale: `${(1 + 0.34 * (1 - k)).toFixed(3)} ${(1 - 0.3 * (1 - k)).toFixed(3)}` }), { hz: 3.2, z: 0.26, early: false }); plop(el.parentElement, 2); }, wait + 1240)); return () => T.forEach(clearTimeout);
  }, []);
  return <Note x={x} wait={wait} class="badge grew"><span ref={ref} class={`nest-pic ${up ? 'up' : ''}`}><Nest /><i key={up ? 1 : 0}>{up ? n : n - 1}</i></span><span class="what"><small>Your nest grew!</small><b>{x.text}</b></span></Note>;
}
/** One more day in a row: a little flame flares up. It only ever says that it is nice, never that something could be lost. */
function DaysNote({ x, wait }: { x: Toast; wait: number }) {
  const ref = useRef<HTMLSpanElement>(null), n = parseInt(x.text), many = Math.min(7, n), [up, setUp] = useState(calm);
  useLayoutEffect(() => {
    if (up) return; const L = [...ref.current!.children], last = L[L.length - 1], T = L.map((e, i) => { const t = wait + 380 + i * 80 + (e === last ? 160 : 0); glide(e, (k) => ({ scale: `${k.toFixed(3)} ${(k * k).toFixed(3)}` }), { hz: 3.2, z: 0.32, delay: t }); return setTimeout(() => { if (e !== last) { feel('slide'); return; } setUp(true); sfx('lantern'); feel('good'); const m = middle(e); burst(m, { kind: 'ember', n: 14, speed: 210, dir: -90, fan: 120 }); burst(m, { kind: 'ring', n: 1, size: 96, colors: ['#ffb347'] }); plop(ref.current?.parentElement, 1); }, t); }); return () => T.forEach(clearTimeout);
  }, []);
  return <Note x={x} wait={wait} class={`badge days ${up ? 'up' : ''}`}><span ref={ref} class="flames" aria-hidden="true">{Array.from({ length: many }, (_, i) => <span key={i}><Icon n="fire" size={i === many - 1 ? 40 : 20} /></span>)}</span><span class="what"><small>Lovely to see you!</small><b>{x.text}</b></span></Note>;
}
export function Toasts() {
  const t = useToasts(), waits = useRef(new Map<number, number>()).current;
  // First the purse fills, then the badge or the new level comes.
  const news = t.filter((x) => !waits.has(x.id)), purse = !calm() && news.some((x) => x.kind === 'reward'); for (const x of news) waits.set(x.id, purse && x.kind !== 'reward' ? 1300 : 0);
  // When the note above has left, the one below glides up.
  const home = useRef<HTMLDivElement>(null), tops = useRef(new WeakMap<Element, number>()).current;
  useLayoutEffect(() => { for (const el of home.current!.querySelectorAll<HTMLElement>('.toast:not([aria-hidden])')) { const y = el.offsetTop, was = tops.get(el); tops.set(el, y); if (was !== undefined && was !== y && !calm()) el.animate([{ translate: `0 ${was - y}px` }, { translate: '0 0' }], { duration: 280, easing: 'cubic-bezier(.3, .9, .4, 1)' }); } });
  return <div ref={home} class="toasts" aria-live="polite">{t.map((x) => { const wait = waits.get(x.id)!; return x.kind === 'badge' ? <BadgeNote key={x.id} x={x} wait={wait} /> : x.kind === 'level' ? <LevelNote key={x.id} x={x} wait={wait} /> : x.kind === 'days' ? <DaysNote key={x.id} x={x} wait={wait} /> : <Earned key={x.id} x={x} />; })}</div>;
}
