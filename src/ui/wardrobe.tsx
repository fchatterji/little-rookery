// Dressing up: the bird stands in front of its mirror. What is touched flies over to it, it puts the thing on, looks at itself, turns and likes it.
import { copy as twin } from '../anim/turn';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird, SCENES, type Mood } from './critters';
import { Twigs } from './nest';
import { calm } from '../anim/loop';
import { burst, mid } from '../anim/particles';
import { glide, pose } from '../anim/keys';
import { Body, beats, hush, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { feel, mark, plop } from '../anim/joy';
import { sfx } from '../core/sound';
import type { Outfit } from '../state/store';

/** Where on the bird a thing belongs, from the top left corner. */
export const SPOT: Record<string, [number, number]> = { hat: [0.5, 0.14], eyes: [0.5, 0.42], neck: [0.5, 0.72], body: [0.5, 0.6], nest: [0.5, 0.9] };
/** Lets a thing fly in a bow from its shelf to where it is worn. Says when it is there. */
export function hand(from: Element | null | undefined, to: { x: number; y: number } | null, size: number, there: () => void): () => void {
  const a = mid(from); if (calm() || !from || !a || !to) { there(); return () => {}; } const g = document.createElement('span'); g.className = 'on-its-way'; g.append(twin(from)); const s = from.getBoundingClientRect().width || 80; Object.assign(g.style, { left: `${a.x - s / 2}px`, top: `${a.y - s / 2}px`, width: `${s}px`, height: `${s}px` }); document.body.append(g);
  const x = to.x - a.x, y = to.y - a.y, k = size / s, up = Math.min(0, y) - 34, d = x < 0 ? -1 : 1; pose(g, [{ transform: 'none', easing: 'cubic-bezier(.2, .6, .5, 1)' }, { transform: `translate(${x * 0.42}px, ${up}px) rotate(${d * 14}deg) scale(${(1 + k) / 1.8})`, offset: 0.6, easing: 'cubic-bezier(.6, 0, .9, .6)' }, { transform: `translate(${x}px, ${y}px) scale(${k})` }], 430, { fill: 'forwards' });
  const T = beats([[0.42, () => { g.remove(); there(); }]]); return () => { T(); g.remove(); };
}

export interface Take { /** Counts up with every thing that is taken. */ n: number; slot: string; from: Element | null; /** It belongs to the child already. */ own: boolean }
export function Salon({ outfit, take, joy, nest, children }: { outfit: Outfit; take: Take | null; /** Counts up when something was bought. */ joy: number; /** It tries its nest instead of its clothes. */ nest?: boolean; children?: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(outfit), body = useRef<Body | null>(null), echo = useRef<Body | null>(null), stop = useRef<(() => void)[]>([]), [mood, setMood] = useState<Mood>('happy'), n = useRef(take?.n ?? 0), last = useRef(outfit); last.current = outfit;
  const q = (c: string) => ref.current?.querySelector<HTMLElement>(c) ?? null, both = (f: (b: Body) => void) => { if (body.current) f(body.current); if (echo.current) f(echo.current); }, play = (clip: Parameters<typeof perform>[1]) => { void perform(q('.self'), clip); void perform(q('.echo'), clip); };
  /** It looks at itself, and the one in the mirror looks back. */
  const mirror = (ms: number) => { const g = mid(q('.glass'), 0.5, 0.4), s = mid(q('.self'), 0.5, 0.4); if (!g || !s) return; lookAt(q('.self'), g, ms); lookAt(q('.echo'), { x: g.x + (g.x - s.x), y: s.y }, ms); };
  const quit = () => { stop.current.forEach((f) => f()); stop.current = []; };
  useLayoutEffect(() => { if (calm()) return; const a = q('.self'), b = q('.echo'); if (a) body.current = new Body(a); if (b) echo.current = new Body(b); const T = beats([[0.35, () => play('wave')]]); return () => { T(); body.current?.free(); echo.current?.free(); body.current = echo.current = null; }; }, [nest]);
  useEffect(() => quit, []);
  // Something is taken from the shelf.
  useLayoutEffect(() => {
    if (!take || take.n === n.current) { setSeen(outfit); return; } n.current = take.n; quit(); hush(5); const { slot, own } = take, self = q('.self'), size = self?.getBoundingClientRect().width ?? 150, [fx, fy] = SPOT[slot] ?? [0.5, 0.5], to = slot === 'bg' ? mid(q('.glass')) : mid(nest ? q('.lair') : self, fx, fy); setMood('happy'); lookAt(self, take.from, 380);
    stop.current.push(hand(take.from, to, slot === 'bg' ? size * 0.8 : slot === 'body' ? size * 0.4 : size * 0.55, () => {
      setSeen(last.current); sfx('put'); feel('drop'); if (calm()) return; const at = slot === 'bg' ? mid(q('.glass')) : mid(self, fx, fy);
      if (slot === 'bg') { plop(q('.glass'), 2); pose(q('.view'), [{ transform: 'scale(1.35)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 380, { easing: 'cubic-bezier(.2, .8, .3, 1)' }); mark(at, 60); } else { both((b) => b.kick({ y: 150, s: -2.4 })); burst(at, { kind: slot === 'body' ? ['feather', 'petal'] : 'spark', n: slot === 'body' ? 16 : 8, speed: slot === 'body' ? 420 : 280, fan: 260, size: 15 }); if (nest) plop(q('.lair'), 2); }
      stop.current.push(beats([[0.16, () => mirror(1500)], [0.3, () => both((b) => b.to({ x: 9, r: 5 }))], [0.95, () => both((b) => b.to({ x: 0, r: 0 }))], [1.05, () => { play('spin'); both((b) => b.hop(15, 0.36)); }], [1.75, () => { lookAt(self, null); lookAt(q('.echo'), null); play(own ? 'proud' : 'nod'); if (own) burst(mid(self, 0.5, 0.3), { kind: 'heart', n: 3, speed: 120, dir: -90, fan: 90, size: 18 }); }]]));
    }));
  }, [take?.n, outfit]);
  // It was bought: now it belongs to the child, and that is a party.
  useEffect(() => { if (!joy) return; quit(); hush(4); setMood('cheer'); const T = setTimeout(() => setMood('happy'), 3000); if (!calm()) { const at = mid(q('.self') ?? q('.lair')); mark(at, 84, true); burst(at, { kind: ['paper', 'feather'], n: 24, speed: 660, dir: -90, fan: 240 }); burst(at, { kind: 'heart', n: 5, speed: 260, dir: -90, fan: 160, size: 22 }); play('dance'); both((b) => b.hop(34, 0.44, undefined, () => b.hop(18, 0.34))); } return () => clearTimeout(T); }, [joy]);
  // While nobody chooses, it cannot pass a mirror without looking.
  const turn = useRef(0); useTurn(() => q('.self'), () => { const i = turn.current++ % 3; if (i === 0) { mirror(2200); beats([[0.5, () => both((b) => b.to({ x: 7, r: 6, s: 0.04 }))], [1.4, () => { play('blink'); both((b) => b.to({ x: 0, r: 0, s: 0 })); }], [2.1, () => play('giggle')]]); return 3.2; } if (i === 1) { mirror(1500); beats([[0.6, () => { play('scratch'); }], [1.9, () => play('proud')]]); return 3; } play('dance'); both((b) => b.hop(12, 0.34)); return 2.2; }, 1, [nest]);
  const poke = () => { hush(2.5); quit(); sfx('put'); feel('pick'); play('giggle'); both((b) => b.hop(24, 0.38)); burst(mid(q('.self'), 0.5, 0.3), { kind: 'heart', n: 2, speed: 100, dir: -90, fan: 90, size: 18 }); };
  return <div class={`salon ${nest ? 'at-nest' : ''}`} ref={ref}>{children || (nest ? <button type="button" class="lair" tabIndex={-1} aria-hidden="true" onClick={poke}><Twigs lining={seen.nest} /><span class="lies"><span class="self"><Bird outfit={seen} round={false} size="100%" mood={mood} /></span></span><Twigs front lining={seen.nest} /></button>
    : <><button type="button" class="stands-here" tabIndex={-1} aria-hidden="true" onClick={poke}><i class="mat" /><span class="self"><Bird outfit={seen} round={false} size="100%" mood={mood} /></span></button><div class="glass" aria-hidden="true"><div class="in-glass"><svg class="view" key={seen.bg} viewBox="0 0 120 120" preserveAspectRatio="xMidYMax slice">{(SCENES.find((s) => s.id === seen.bg) ?? SCENES[0]).draw()}</svg><span class="flip"><span class="echo"><Bird outfit={seen} round={false} size="100%" mood={mood} /></span></span><i class="sheen" /></div></div></>)}</div>;
}

/** The shelf. Another group pushes the old one off to the side. */
export function Shelf({ at, children }: { /** The number of the group. */ at: number; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null), old = useRef(at), copy = useRef<HTMLElement | null>(null); if (at !== old.current && !copy.current && ref.current && !calm()) copy.current = twin(ref.current) as HTMLElement;
  useLayoutEffect(() => {
    if (old.current === at) return; const el = ref.current!, d = at > old.current ? 1 : -1, g = copy.current; old.current = at; copy.current = null; if (calm()) return;
    if (g) { g.setAttribute('aria-hidden', 'true'); g.inert = true; g.classList.add('leaves'); el.parentElement!.append(g); pose(g, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d * 46}%)`, opacity: 0 }], 210, { easing: 'cubic-bezier(.5, 0, .9, .5)', fill: 'forwards' }); setTimeout(() => g.remove(), 230); }
    [...el.children].slice(0, 16).forEach((e, i) => glide(e, (k) => ({ translate: `${(d * (90 + 26 * (i % 6)) * (1 - k)).toFixed(1)}px 0`, opacity: Math.min(1, k * 3) }), { hz: 2.7, z: 0.62, delay: 50 + (i % 6) * 16 })); [...el.querySelectorAll('.ware-pic')].slice(0, 16).forEach((e, i) => glide(e, (k) => ({ rotate: `${(-d * 13 * (1 - k)).toFixed(1)}deg` }), { hz: 2.3, z: 0.24, delay: 130 + (i % 6) * 20 }));
  }, [at]);
  return <div class="shelf"><div class="wares" ref={ref}>{children}</div></div>;
}
