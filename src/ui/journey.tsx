// The way through a world: the path with the child's bird on it. And the balloon that carries the bird from world to world.
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Bird } from './critters';
import { act } from './motion';
import { calm, run } from '../anim/loop';
import { clamp, drift, ease, lerp } from '../anim/spring';
import { burst, mid, type Pt } from '../anim/particles';
import { perform } from '../anim/actor';
import { air, awake, sfx, wood } from '../core/sound';
import { me, type Profile } from '../state/store';

type Way = number[][];
const K = { stroke: '#22304a', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const, hear = (f: () => void) => { if (me().set.sound !== false) awake(f); };
/** The dots between two places: a soft curve, the dots equally far apart. */
function dots([a, b]: number[], [x, y]: number[], W: number, H: number, gap = 17): Pt[] {
  const m = (a + x) / 2, fine = Array.from({ length: 49 }, (_, k): Pt => { const u = k / 48, v = 1 - u; return { x: ((v * v * v * a + 3 * v * u * m + u * u * u * x) * W) / 100, y: ((v * v * (1 + 2 * u) * b + u * u * (3 - 2 * u) * y) * H) / 100 }; }), far = [0];
  for (let k = 1; k < fine.length; k++) far.push(far[k - 1] + Math.hypot(fine[k].x - fine[k - 1].x, fine[k].y - fine[k - 1].y));
  const sum = far[far.length - 1], n = Math.max(2, Math.round(sum / gap)); return Array.from({ length: n }, (_, j) => { const s = ((j + 0.5) / n) * sum, k = Math.max(1, far.findIndex((f) => f >= s)); const u = (s - far[k - 1]) / (far[k] - far[k - 1] || 1); return { x: lerp(fine[k - 1].x, fine[k].x, u), y: lerp(fine[k - 1].y, fine[k].y, u) }; });
}
/** Where the bird stood the last time, for each child and world, and over which world the balloon was. */
const stood = new Map<string, number>();
/** Keeps what travels in the middle of the window, unless the child scrolls by itself. */
const follow = (y: number) => { const to = scrollY + y - innerHeight * 0.52; scrollTo(0, scrollY + (to - scrollY) * 0.14); };

/** The path between the lanterns, golden as far as the child has come. The bird hops along it to the new place, and the path turns to gold under its feet. A tap takes it there at once. */
export function Journey({ w, P, at, bird }: { w: number; /** The places, in percent of the scene. */ P: Way; /** How many lanterns are lit. */ at: number; bird: Profile['outfit'] }) {
  const ref = useRef<HTMLSpanElement>(null), key = me().id + w, stop = Math.min(at, P.length - 1), all = at >= P.length, [size, setSize] = useState([0, 0]);
  const [from] = useState(() => { const was = stood.get(key); stood.set(key, stop); return was; }), [move, setMove] = useState<'walk' | 'fly' | undefined>(() => (calm() || from === stop ? undefined : from === undefined ? 'fly' : 'walk')), gone = useRef(false);
  const road = useMemo(() => (size[0] ? P.slice(1).map((q, i) => dots(P[i], q, size[0], size[1])) : []), [size, P]), gold = move === 'walk' ? Math.min(from!, stop) : stop;
  useLayoutEffect(() => { const scene = ref.current!.parentElement!, f = () => setSize((s) => (s[0] === scene.clientWidth && s[1] === scene.clientHeight ? s : [scene.clientWidth, scene.clientHeight])); f(); const o = new ResizeObserver(f); o.observe(scene); return () => o.disconnect(); }, []);
  // It stands in front of the building, a little to the left.
  const rest = (i: number): Pt => { const el = ref.current!, S = el.offsetWidth, s = el.parentElement!.querySelectorAll<HTMLElement>('.spot')[i], a = s?.querySelector<HTMLElement>('.spot-art'); return a ? { x: Math.max(2, s.offsetLeft - s.offsetWidth / 2 + a.offsetLeft - S * 0.52), y: s.offsetTop - s.offsetHeight * 0.54 + a.offsetTop + a.offsetHeight * 0.96 - S } : { x: 0, y: 0 }; };
  useLayoutEffect(() => {
    const el = ref.current!, scene = el.parentElement!, S = el.offsetWidth; if (!size[0]) return; const home = rest(stop); el.style.left = home.x + 'px'; el.style.top = home.y + 'px';
    const now = scene.querySelectorAll('.spot')[stop], box = now?.getBoundingClientRect(), hidden = box && (box.bottom > innerHeight - 70 || box.top < 60); if (gone.current) return; gone.current = true; if (!move) { if (hidden) now.scrollIntoView({ block: 'center' }); return; }
    const walk = move === 'walk', marks = [...scene.querySelectorAll('.way-dot')], skip = road.slice(0, gold).reduce((n, r) => n + r.length, 0), steps = road.slice(gold, stop).flat(), n = steps.length, foot = (p: Pt): Pt => ({ x: p.x - S / 2, y: p.y - S * 0.9 });
    const way = walk ? [rest(from!), ...steps.slice(3, -2).map(foot), home] : [{ x: -S * 1.6, y: home.y - 210 }, { x: home.x * 0.3, y: home.y - 176 }, { x: home.x * 0.78, y: home.y - 96 }, home], hops = Math.max(3, Math.round(n / 3)), secs = walk ? Math.min(3, hops * 0.29) : 1.15;
    if (hidden && !walk) now.scrollIntoView({ block: 'center' }); let t = -0.35, last = 0, done = false, free = false;
    const put = (p: Pt, r: number, s: number) => { el.style.transform = `translate(${(p.x - home.x).toFixed(1)}px,${(p.y - home.y).toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${(1 / Math.sqrt(s)).toFixed(3)},${s.toFixed(3)})`; }, along = (u: number): Pt => { const f = clamp(u, 0, 1) * (way.length - 1), i = Math.min(way.length - 2, Math.floor(f)); return { x: lerp(way[i].x, way[i + 1].x, f - i), y: lerp(way[i].y, way[i + 1].y, f - i) }; }, at0 = along(0);
    const end = () => { if (done) return; done = true; off(); el.style.transform = ''; scene.classList.remove('on-the-way'); setMove(undefined); burst(mid(el, 0.5, 0.95), { kind: 'dust', n: 5, speed: 90, dir: -90, fan: 200, size: 13 }); act(el.querySelector('svg'), 'poke', 700); perform(el, 'cheer'); const m = mid(now.querySelector('.spot-art')); if (m) burst(m, { n: 9, speed: 230, size: 14 }); sfx('put'); };
    put(at0, 0, 1); scene.classList.add('on-the-way'); document.addEventListener('pointerdown', end, { once: true }); const mine = () => { free = true; }; addEventListener('wheel', mine, { passive: true }); addEventListener('touchmove', mine, { passive: true });
    const off = run((dt) => {
      t += dt; if (t < 0) { put(at0, 0, walk ? 1 - 0.16 * ease.inOut(clamp((t + 0.35) / 0.35, 0, 1)) : 1); return true; }
      const u = t / secs; if (u >= 1) { end(); return false; }
      if (walk) {
        const h = u * hops, k = Math.floor(h), q = h - k, p = along((k + ease.inOut(q)) / hops), b = along((k + 1) / hops), a = along(k / hops); p.y -= 4 * q * (1 - q) * 17; put(p, clamp((b.x - a.x) * 0.2, -12, 12) * Math.sin(q * Math.PI), q < 0.14 ? 0.84 + q : 1 + 0.13 * Math.sin(q * Math.PI));
        for (let j = 0; j < (n * u); j++) marks[skip + j]?.classList.add('on'); if (k > last) { last = k; burst({ x: scene.getBoundingClientRect().left + a.x + S / 2, y: scene.getBoundingClientRect().top + a.y + S * 0.95 }, { kind: 'dust', n: 2, speed: 50, size: 9 }); hear(() => wood(0, 420 + (k % 2) * 60 + u * 160, 0.22)); }
      } else { const e = ease.out(u), p = along(e); p.y += Math.sin(t * 13) * 5 * (1 - u); put(p, 13 * (1 - e), 1); }
      if (!free && hidden) follow(el.getBoundingClientRect().top); return true;
    });
    return () => { off(); document.removeEventListener('pointerdown', end); removeEventListener('wheel', mine); removeEventListener('touchmove', mine); scene.classList.remove('on-the-way'); };
  }, [stop, P, size[0], size[1]]);
  return <>
    <span class="road" aria-hidden="true">{road.map((r, i) => r.map((p, j) => <i key={i + '-' + j} class={`way-dot ${i < gold ? 'on' : ''}`} style={{ left: p.x.toFixed(1) + 'px', top: p.y.toFixed(1) + 'px' }} />))}</span>
    <span ref={ref} class="traveller" aria-hidden="true"><Bird outfit={bird} round={false} size="100%" move={move} mood={all && !move ? 'cheer' : 'happy'} /></span>
  </>;
}

/** The balloon with the child's bird. It hangs over the world where the child is. When the road has gone on, it flies there, the page goes along, and the world wakes up when it comes near. */
export function Balloon({ at, fresh, bird }: { /** The number of the card. */ at: number; /** The world is new, so it comes from the one before. */ fresh: boolean; bird: Profile['outfit'] }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!, box = el.parentElement!, cards = () => box.querySelectorAll<HTMLElement>('.world-card'), key = me().id + 'map', was = stood.get(key) ?? (fresh ? at - 1 : at), S = el.offsetWidth; stood.set(key, at);
    const over = (i: number): Pt => { const c = cards()[i]; return c ? { x: c.offsetLeft + c.offsetWidth - S - 14, y: c.offsetTop - S * 0.38 } : { x: 0, y: 0 }; }, put = (p: Pt, r = 0, s = 1) => { el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(3)})`; };
    const size = new ResizeObserver(() => { if (!off) put(over(at)); }); let off: (() => void) | null = null; const goal = cards()[at]; put(over(at)); size.observe(box); if (calm() || was === at || !goal || !cards()[was]) return () => size.disconnect();
    const a = over(was), b = over(at), far = Math.hypot(b.x - a.x, b.y - a.y), secs = clamp(far / 170, 2.1, 5), side = b.x > a.x + 60 ? 0 : -Math.min(150, box.clientWidth * 0.36); let t = -0.7, free = false; const mine = () => { free = true; };
    const end = () => { off?.(); off = null; put(over(at)); goal.classList.remove('asleep'); goal.classList.add('woken'); burst(mid(goal, 0.25, 0.5), { kind: ['spark', 'star'], n: 14, speed: 300, size: 16 }); sfx('star'); perform(el, 'cheer'); ['wheel', 'touchmove'].forEach((e) => removeEventListener(e, mine)); };
    goal.classList.add('asleep'); put(a); ['wheel', 'touchmove'].forEach((e) => addEventListener(e, mine, { passive: true })); hear(() => air(0.5, 1.1, 300, 900, 0.09, 0.8, 0.5));
    off = run((dt) => {
      t += dt; if (t < 0) { put({ x: a.x, y: a.y + 7 * Math.sin((t + 0.7) * 2.24 * Math.PI) }); if (!free && t > -0.3) follow(el.getBoundingClientRect().top + S / 2); return true; } const u = t / secs; if (u >= 1) { end(); return false; }
      const e = ease.inOut(u), q = 4 * e * (1 - e), p = { x: lerp(a.x, b.x, e) + side * q + drift(t, 5) * 9, y: lerp(a.y, b.y, e) - 26 * q + Math.sin(t * 2.4) * 5 }; put(p, clamp((b.x - a.x) * 0.02 + side * 0.06 * Math.cos(e * Math.PI), -10, 10) * Math.sin(u * Math.PI), 1 + 0.3 * q);
      if (!free) follow(el.getBoundingClientRect().top + S / 2); return true;
    });
    return () => { off?.(); off = null; size.disconnect(); goal.classList.remove('asleep'); ['wheel', 'touchmove'].forEach((e) => removeEventListener(e, mine)); };
  }, [at]);
  return <span ref={ref} class="balloon" aria-hidden="true"><span class="in-basket"><svg viewBox="0 0 100 130"><path {...K} d="M36 74l8 24M64 74l-8 24M43 78l3 20M57 78l-3 20" fill="none" stroke-width="2" /><path {...K} d="M50 4c28 0 42 17 42 37 0 17-15 28-27 37H35C23 69 8 58 8 41 8 21 22 4 50 4z" fill="#ef6351" /><path d="M50 4c9 0 27 12 27 37 0 17-8 28-14 37H37c-6-9-14-20-14-37C23 16 41 4 50 4z" fill="#ffd166" /><path {...K} d="M50 4c7 4 13 18 13 37 0 17-3 28-6 37H43c-3-9-6-20-6-37C37 22 43 8 50 4z" fill="#fff6e3" stroke-width="1.800" /><path d="M22 20q-7 9-6 21" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7" /></svg><i class="burner" />
    <span class="pilot"><Bird outfit={bird} round={false} size="100%" mood="happy" /></span><svg viewBox="0 0 100 130"><path {...K} d="M33 107h34l-4 19q-13 4-26 0z" fill="#b87439" /><path d="M35 114h30M37 120h26" stroke="#7a4d26" stroke-width="2" /><path {...K} d="M31 107h38" stroke-width="5" stroke="#8a5a2c" /></svg></span></span>;
}
