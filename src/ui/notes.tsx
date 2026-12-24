// What drops in from the top when something is earned: the purse that fills up, a badge, a new nest level.
// Notes lie over the page but never catch a tap. A tap anywhere sends them away early.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icons';
import { BADGES } from '../content/badges';
import { me, useToasts, type Toast } from '../state/store';
import { sfx } from '../core/sound';
import { burst, calm, fly, middle, tapped, useCount } from './motion';

/** A medal with a ribbon. */
export function Medal({ icon, color, size = 74, plain }: { icon: string; color: string; size?: number; /** Without the ribbon. */ plain?: boolean }) {
  return <span class="badge-pic medal" style={{ width: size + 'px', height: size + 'px', '--c': color }}><svg viewBox="0 0 80 80" aria-hidden="true">{!plain && <><path d="M22 46L12 78l12-5 7 8 9-28z" fill="color-mix(in srgb, var(--c) 72%, #22304a)" /><path d="M58 46l10 32-12-5-7 8-9-28z" fill="color-mix(in srgb, var(--c) 72%, #22304a)" /></>}
    <path d="M40 2l6.500 5.600 8.500-1.300 3.400 7.900 8.200 2.800-.2 8.600 6.200 6-3.900 7.700 3.900 7.700-6.200 6 .2 8.600-8.200 2.800-3.400 7.900-8.500-1.300L40 78l-6.500-5.600-8.500 1.300-3.400-7.900-8.200-2.800.2-8.600-6.200-6 3.900-7.700L7.400 33l6.200-6-.2-8.600 8.200-2.800L25 6.300l8.500 1.300z" transform="translate(8 6.500) scale(.8)" fill="var(--c)" stroke="color-mix(in srgb, var(--c) 60%, #22304a)" stroke-width="2" /><circle cx="40" cy="38" r="22" fill="color-mix(in srgb, var(--c) 82%, #fff)" stroke="#ffffffb0" stroke-width="3" /></svg><i><Icon n={icon} size={size * 0.38} /></i></span>;
}
const Nest = () => <svg viewBox="0 0 80 66" width="58" height="48" aria-hidden="true"><g class="nest-eggs"><ellipse cx="30" cy="24" rx="9" ry="12" fill="#fff3d9" stroke="#22304a" stroke-width="2.500" /><ellipse cx="50" cy="24" rx="9" ry="12" fill="#bfe6dc" stroke="#22304a" stroke-width="2.500" /></g><path d="M4 28q36 12 72 0-2 34-36 34T4 28z" fill="#b07a45" stroke="#22304a" stroke-width="2.500" stroke-linejoin="round" /><path d="M10 38q30 12 60-1M17 49q22 9 45-1M22 32l12 24M58 32L46 58" stroke="#e0b77c" stroke-width="3" fill="none" stroke-linecap="round" /></svg>;

/** One note. When its time is over a copy of it slips away. */
function Note({ x, class: cls, children }: { x: Toast; class: string; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!, home = el.parentElement!, born = Date.now(), away = () => { if (Date.now() - born > 700) el.classList.add('away'); }; document.addEventListener('pointerdown', away, { passive: true });
    return () => { document.removeEventListener('pointerdown', away); if (calm() || el.classList.contains('away') || !home.isConnected) return; const g = el.cloneNode(true) as HTMLElement; g.classList.add('away'); g.setAttribute('aria-hidden', 'true'); g.style.top = el.offsetTop + 'px'; g.style.position = 'absolute'; home.append(g); setTimeout(() => g.remove(), 260); };
  }, [x.id]);
  return <div ref={ref} class={`toast ${cls}`}>{children}</div>;
}
/** The purse comes down, and what was earned flies into it from where the child tapped last. */
function Earned({ x }: { x: Toast }) {
  const p = me(), s = x.stars ?? 0, g = x.gems ?? 0, [quiet] = useState(calm), box = useRef<HTMLSpanElement>(null), [in_, setIn] = useState(quiet), stars = useCount(in_ ? p.stars : p.stars - s, p.stars - s, 420), gems = useCount(in_ ? p.gems : p.gems - g, p.gems - g, 420);
  useEffect(() => {
    if (quiet || !(s || g)) return; const from = { ...tapped() }, to = (k: string) => () => middle(box.current?.querySelector(k)), land = () => setIn(true);
    const nav = document.querySelector('.nav-purse'); // on a wide screen the purse of the menu counts too
    if (s) void fly('star', s, from, to('.s .icon'), land, 220); if (g) void fly('gem', g, { x: from.x + 14, y: from.y }, to('.g .icon'), land, s ? 380 : 220); if (nav) nav.classList.add('gets');
    const t = setTimeout(land, 1700); return () => { clearTimeout(t); nav?.classList.remove('gets'); };
  }, []);
  const plus = [s && `${s} star${s > 1 ? 's' : ''}`, g && `${g} gem${g > 1 ? 's' : ''}`].filter(Boolean).join(' and ');
  return <Note x={x} class={`earned-note ${in_ ? 'in' : ''}`}>{x.text && <b>{x.text}</b>}{plus && <><span class="sr">{x.text ? ' ' : ''}{plus}</span><span ref={box} class="coins" aria-hidden="true">{s > 0 && <span class="s"><Icon n="star" size={22} class="gold" />{quiet ? `+${s}` : <>{stars}<em>+{s}</em></>}</span>}{g > 0 && <span class="g"><Icon n="gem" size={22} class="blue" />{quiet ? `+${g}` : <>{gems}<em>+{g}</em></>}</span>}</span></>}</Note>;
}
function BadgeNote({ x }: { x: Toast }) {
  const ref = useRef<HTMLSpanElement>(null), all = x.badges!.slice(0, 3).map((id) => BADGES.find((b) => b.id === id));
  useEffect(() => { const t = setTimeout(() => { sfx('star'); burst(middle(ref.current), { n: 12, r: 74, size: 17 }); }, calm() ? 0 : 520); return () => clearTimeout(t); }, []);
  return <Note x={x} class="badge won"><span ref={ref} class="medals">{all.map((b, i) => <Medal key={i} icon={b?.icon ?? 'star'} color={b?.color ?? '#f5a524'} size={52} />)}</span><span class="what"><small>{x.badges!.length > 1 ? 'New badges' : 'New badge'}</small><b>{x.text}</b></span><span class="extra"><Icon n="gem" size={20} class="blue" /> +{x.gems}</span></Note>;
}
function LevelNote({ x }: { x: Toast }) {
  const ref = useRef<HTMLSpanElement>(null), n = +(x.text.match(/\d+/)?.[0] ?? 0), [up, setUp] = useState(calm);
  useEffect(() => { if (up) return; const t = setTimeout(() => { setUp(true); sfx('lantern'); burst(middle(ref.current), { n: 12, r: 74, size: 17 }); }, 760); return () => clearTimeout(t); }, []);
  return <Note x={x} class="badge grew"><span ref={ref} class={`nest-pic ${up ? 'up' : ''}`}><Nest /><i key={up ? 1 : 0}>{up ? n : n - 1}</i></span><span class="what"><small>Your nest grew!</small><b>{x.text}</b></span></Note>;
}
export function Toasts() {
  const t = useToasts();
  return <div class="toasts" aria-live="polite">{t.map((x) => (x.kind === 'badge' ? <BadgeNote key={x.id} x={x} /> : x.kind === 'level' ? <LevelNote key={x.id} x={x} /> : <Earned key={x.id} x={x} />))}</div>;
}
