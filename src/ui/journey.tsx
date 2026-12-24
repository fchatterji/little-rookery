// The way through a world: the path with the child's bird on it, and the lighting of a lantern.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird, Critter } from './critters';
import { Pip, Say, Confetti } from './common';
import { act, burst, calm, middle, useScript } from './motion';
import { WORLDS, Backdrop, Spot } from '../content/worlds';
import { botById } from '../content/bots';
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

/** The biggest moment of the journey: the bird brings a spark, the lantern catches it, and the light spreads. The buttons (children) are there from the start, and a tap goes straight to the end. */
export function LanternLit({ w, i, first, bird, line, children }: { w: number; i: number; /** The first time, so not when playing it again. */ first: boolean; bird: Profile['outfit']; /** At the last lantern the guide says the `done` words of the world. With this, one plain line stands there instead. */ line?: string; children: ComponentChildren }) {
  const W = WORLDS[w], last = i === W.spots.length - 1 && first, name = W.spots[i].name, spot = useRef<HTMLDivElement>(null);
  const [k, skip] = useScript(last ? [900, 1450, 2150, 3300] : [900, 1450, 2150]), lit = k >= 2;
  useEffect(() => { if (!lit) return; sfx('lantern'); const m = middle(spot.current); burst(m, { n: 18, r: 170, size: 24, ms: 1000 }); if (last) { const T = W.spots.map((_, j) => setTimeout(() => sfx('star'), 1000 + j * 150)); return () => T.forEach(clearTimeout); } }, [lit]);
  return <main class={`page finish lantern ${W.dark ? 'dark' : ''} l${k} ${lit ? 'is-lit' : ''} ${last ? 'whole' : ''}`} onClick={(e) => { if (!(e.target as Element).closest('a, button')) skip(); }}>
    <Backdrop w={w} class="scene-bg" lit={lit ? 1 : i / 12} /><i class="gloom" aria-hidden="true" />{lit && <Say text={`${name} is glowing! ${last ? line ?? W.done : ''}`} />}{lit && first && <Confetti n={last ? 70 : 40} />}
    <div class="kindle" ref={spot}><i class="warm" /><i class="sunrays" /><i class="hoop" /><i class="hoop b" /><Spot w={w} i={i} lit={lit} size="100%" /><i class="flash" />
      <span class="kindle-bird"><Bird outfit={bird} round={false} size="100%" move={k < 1 ? 'fly' : undefined} mood={lit ? 'cheer' : 'happy'} /></span>{!lit && <span class="flare"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#ffd84d" opacity=".35" /><circle cx="20" cy="20" r="11" fill="#ffc93c" /><circle cx="20" cy="20" r="5.500" fill="#fffbe0" /></svg></span>}</div>
    <h1 class="late">{name} is glowing!</h1>
    {last ? <><div class="six" aria-hidden="true">{W.spots.map((_, j) => <Spot key={j} w={w} i={j} lit={k >= 3} size={54} />)}</div>{line ? <p class="late">{line}</p> : <div class={`late ${k >= 4 ? 'there' : 'soon'}`}><Pip key={k >= 4 ? 1 : 0} text={W.done} speak={false} who={<Critter kind={botById(W.guide).animal} size="100%" mood="cheer" />} /></div>}</> : <p class="late">{first ? 'One more lantern shines in the dark.' : 'It shines as bright as ever.'}</p>}
    <div class="row center">{children}</div></main>;
}
