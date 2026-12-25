// The way through a world: the path with the child's bird on it, and the lighting of a lantern.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird } from './critters';
import { Say, Confetti } from './common';
import { act, burst, calm, middle, useScript } from './motion';
import { WORLDS, Backdrop, Spot } from '../content/worlds';
import { sfx } from '../core/sound';
import { me, type Profile } from '../state/store';

type Way = number[][];
const piece = ([a, b]: number[], [x, y]: number[]) => `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`;
const road = (P: Way) => `M${P[0].join(' ')}${P.slice(1).map((q, i) => piece(P[i], q)).join('')}`;
/** Where the bird stood the last time, for each child and world. */
const stood = new Map<string, number>();

/** The path between the lanterns, golden as far as the child has come. The bird walks from the last place to the new one; a tap takes it there at once. */
export function Journey({ w, P, at, bird }: { w: number; /** The places, in percent of the scene. */ P: Way; /** How many lanterns are lit. */ at: number; bird: Profile['outfit'] }) {
  const ref = useRef<HTMLSpanElement>(null), key = me().id + w, stop = Math.min(at, P.length - 1), all = at >= P.length;
  const [from] = useState(() => { const was = stood.get(key); stood.set(key, stop); return was; }), [move, setMove] = useState<'walk' | 'fly' | undefined>(() => (calm() || from === stop ? undefined : from === undefined ? 'fly' : 'walk')), gone = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current!, scene = el.parentElement!, spots = [...scene.querySelectorAll('.spot')], S = el.offsetWidth;
    // It stands in front of the building, a little to the left.
    const rest = (i: number) => { const a = spots[i]?.querySelector('.spot-art')?.getBoundingClientRect(), s = scene.getBoundingClientRect(); return a ? { x: Math.max(2, a.left - s.left - S * 0.52), y: a.top - s.top + a.height * 0.96 - S } : { x: 0, y: 0 }; };
    const home = rest(stop), place = () => { const h = rest(stop); el.style.left = h.x + 'px'; el.style.top = h.y + 'px'; }; place();
    const size = new ResizeObserver(place); size.observe(scene);
    const now = spots[stop], box = now?.getBoundingClientRect(); if (box && !gone.current && (box.bottom > innerHeight - 70 || box.top < 60)) now.scrollIntoView({ block: 'center' });
    let run: Animation | undefined; const end = () => run?.finish();
    if (move && !gone.current) {
      gone.current = true; let way: { x: number; y: number }[];
      if (move === 'walk') {
        const a = Math.min(from!, stop), line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); line.setAttribute('d', `M${P[a].join(' ')}${P.slice(a + 1, stop + 1).map((q, i) => piece(P[a + i], q)).join('')}`);
        const len = line.getTotalLength(), n = 14; way = [rest(from!), ...Array.from({ length: n - 1 }, (_, k) => { const q = line.getPointAtLength((len * (k + 0.7)) / n); return { x: (q.x / 100) * scene.clientWidth - S / 2, y: (q.y / 100) * scene.clientHeight - S * 0.9 }; }), home];
      } else way = [{ x: -S * 1.5, y: home.y - 190 }, { x: home.x * 0.35, y: home.y - 150 }, { x: home.x * 0.8, y: home.y - 74 }, home];
      let sum = 0; const far = way.map((q, i) => (sum += i ? Math.hypot(q.x - way[i - 1].x, q.y - way[i - 1].y) : 0));
      run = el.animate(way.map((q, i) => ({ transform: `translate(${q.x - home.x}px,${q.y - home.y}px)`, offset: far[i] / (sum || 1) })), { duration: move === 'walk' ? Math.min(1900, 450 + sum * 4.2) : 1000, delay: 260, fill: 'backwards', easing: 'cubic-bezier(.35,0,.45,1)' });
      scene.classList.add('on-the-way'); document.addEventListener('pointerdown', end, { once: true });
      run.onfinish = () => { scene.classList.remove('on-the-way'); setMove(undefined); act(el.querySelector('svg'), 'poke', 700); };
    }
    return () => { size.disconnect(); document.removeEventListener('pointerdown', end); if (run) { run.onfinish = null; scene.classList.remove('on-the-way'); } };
  }, [stop, P]);
  return <>
    <svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={road(P)} />{stop > 0 && <path class="walked" d={road(P.slice(0, stop + 1))} />}</svg>
    <span ref={ref} class="traveller" aria-hidden="true"><Bird outfit={bird} round={false} size="100%" move={move} mood={all && !move ? 'cheer' : 'happy'} /></span>
  </>;
}
