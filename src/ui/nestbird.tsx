// The bird of the child in its nest at home. It comes flying, tidies up, plays, looks after the egg, watches what the child does, and falls asleep when nobody comes.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bird, type Mood } from './critters';
import { calm, run } from '../anim/loop';
import { ease, lerp } from '../anim/spring';
import { burst, mid, type Pt } from '../anim/particles';
import { blow, nudge, rustle } from '../anim/ambience';
import { Body, beats, hush, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import type { Outfit } from '../state/store';

const STRAW = ['#e0b77c', '#cf9a5c', '#b07a45'];
/** Bends the whole nest in the wind, and gives it a push when something lands in it. */
export function useNest(ref: { current: HTMLElement | null }) {
  useEffect(() => { const e = ref.current; return e ? blow(e, (w, now) => `translateY(${(Math.sin(now * 0.8) * 0.8).toFixed(2)}px) rotate(${(w * 1.3).toFixed(3)}deg)`, { hz: 0.95, z: 0.16 }) : undefined; }, []);
}
export function NestBird({ outfit, lands, mood, talk, night, egg, onTap }: { outfit: Outfit; /** It comes flying from far away. */ lands: boolean; mood?: Mood; talk: boolean; night: boolean; /** The egg is still in the nest. */ egg: boolean; onTap: () => void }) {
  const box = useRef<HTMLButtonElement>(null), me = useRef<Body | null>(null), stop = useRef<(() => void)[]>([]), last = useRef(-1), [air, setAir] = useState(lands && !calm()), [sleep, setSleep] = useState(false), nap = useRef(false), busy = useRef(0), flies = useRef(air);
  const nest = () => box.current?.closest<HTMLElement>('.rocker') ?? null, quit = () => { stop.current.forEach((f) => f()); stop.current = []; box.current?.classList.remove('has-twig'); nest()?.querySelectorAll<HTMLElement>('.toy, .laid').forEach((e) => { e.style.visibility = 'hidden'; }); busy.current = 0; };
  useLayoutEffect(() => {
    const el = box.current!.querySelector<HTMLElement>('.nb')!, b = me.current = new Body(el); if (calm()) return;
    if (air) {
      // From the edge of the screen in a wide curve, brakes with its wings, and drops into the nest.
      let t = 0; const far = innerWidth * 0.62 + 120, end = run((dt) => {
        t += dt; const k = Math.min(1, t / 1.12), e = ease.out(k), y = lerp(-190, -22, ease.inOut(k)) - Math.sin(k * Math.PI) * 34 + Math.sin(t * 21) * 5 * (1 - k); el.style.transform = `translate(${(-far * (1 - e)).toFixed(1)}px,${y.toFixed(1)}px) rotate(${(k < 0.7 ? lerp(15, 4, k / 0.7) : lerp(4, -11, (k - 0.7) / 0.3)).toFixed(1)}deg) scale(${lerp(0.66, 1, e).toFixed(3)})`;
        if (k < 1) return true; setAir(false); flies.current = false; b.set({ x: 0, y: -22, r: -11 }); b.to({ y: 0, r: 0 }).kick({ y: 240, s: -2.4 }); perform(el, 'land'); beats([[0.09, () => { nudge(nest(), 5); rustle(mid(el, 0.5, 0.2)!, 4, 260); burst(mid(el, 0.5, 0.8), { kind: 'feather', n: 5, speed: 170, dir: -90, fan: 190, w: 70, size: 15 }); }], [0.75, () => { lookAt(el, null); perform(el, 'cheer'); b.hop(20, 0.36); }]]); return false;
      }); return () => { end(); b.free(); };
    }
    // The child comes back from another page: glad to see it.
    const T = beats([[0.3, () => { lookAt(el, null); perform(el, 'wave'); b.hop(17, 0.34, undefined, () => nudge(nest(), 2.4)); }], [0.86, () => b.hop(11, 0.28, undefined, () => nudge(nest(), 1.6))]]); return () => { T(); b.free(); quit(); };
  }, []);
  useEffect(() => {
    if (calm()) return; let left = 0, idle = 3; const el = box.current!.querySelector<HTMLElement>('.nb')!;
    // Eyes and head follow what the child does, and the whole bird leans a little to it.
    const see = (p: Pt, ms: number) => { const r = el.getBoundingClientRect(), dx = p.x - r.left - r.width / 2; lookAt(el, p, ms); if (busy.current <= 0) { me.current!.to({ r: Math.max(-7, Math.min(7, dx / 26)), x: Math.max(-6, Math.min(6, dx / 40)) }); left = ms / 1000; } };
    const down = (e: PointerEvent) => { idle = 3; if (nap.current) { nap.current = false; setSleep(false); hush(4); perform(el, 'gasp'); me.current!.hop(24, 0.36, undefined, () => nudge(nest(), 3)); } still = 0; if (!(e.target as Element).closest('.nest-bird')) see({ x: e.clientX, y: e.clientY }, 1700); };
    let still = 0, moved = 0; const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || performance.now() - moved < 140) return; moved = performance.now(); if (!nap.current) see({ x: e.clientX, y: e.clientY }, 1500); };
    const dt = 0.1, T = window.setInterval(() => {
      if (document.hidden) return; still += dt; busy.current -= dt; if (left > 0 && (left -= dt) <= 0 && busy.current <= 0) me.current!.to({ r: 0, x: 0 });
      if (!nap.current && still > (night ? 26 : 75) && busy.current <= 0) { nap.current = true; setSleep(true); perform(el, 'yawn'); me.current!.to({ y: 9, r: 5, x: 0 }); }
      // Shifts its weight now and then.
      if (!nap.current && busy.current <= 0 && left <= 0 && (idle -= dt) < 0) { idle = 1.8 + Math.random() * 2.4; me.current!.to({ x: (Math.random() - 0.5) * 11, r: (Math.random() - 0.5) * 6 }); }
    }, dt * 1000);
    document.addEventListener('pointerdown', down, { passive: true }); document.addEventListener('pointermove', move, { passive: true }); return () => { clearInterval(T); document.removeEventListener('pointerdown', down); document.removeEventListener('pointermove', move); };
  }, []);
  const act = {
    /** Dives into the nest, rummages, comes up with a straw and puts it where it belongs. */
    tidy(b: Body, n: HTMLElement) {
      const rim = () => mid(n.querySelector('.nest-front'), 0.42, 0.2), laid = new Body(n.querySelector<HTMLElement>('.laid')!); laid.set({ x: 0, y: 0, r: 40, s: 0 });
      stop.current.push(beats([[0, () => { lookAt(b.el, mid(n.querySelector('.nest-front'), 0.3, 0.4), 1500); b.to({ x: -12, r: -7 }); }], [0.55, () => b.to({ y: -9, s: 0.08 })], [0.78, () => { b.to({ y: 86, s: -0.05, r: -3 }); perform(b.el, 'lean'); }],
        ...[1.05, 1.27, 1.49].map((t, i): [number, () => void] => [t, () => { b.to({ x: i % 2 ? -20 : 2, r: i % 2 ? -9 : 7 }); nudge(n, i % 2 ? -2.6 : 2.6); burst(rim(), { kind: 'leaf', n: 3, speed: 150, dir: -90, fan: 100, w: 60, size: 11, life: 1, colors: STRAW }); }]),
        [1.72, () => { box.current?.classList.add('has-twig'); b.to({ y: 0, x: 0, r: 0, s: 0 }).kick({ y: -260, s: 2 }); lookAt(b.el, null); }], [2.4, () => b.to({ r: -9 })], [2.85, () => { b.to({ r: 8 }); lookAt(b.el, mid(n.querySelector('.laid')), 1700); }], [3.25, () => b.to({ x: 22, r: 15, y: 10 })],
        [3.6, () => { box.current?.classList.remove('has-twig'); laid.el.style.visibility = 'visible'; laid.to({ r: -14, y: 8 }).kick({ r: -160 }); nudge(n, 2); }], ...[3.95, 4.2, 4.45].map((t): [number, () => void] => [t, () => { b.kick({ y: 90, s: -1 }); laid.kick({ y: 60, r: 40 }); nudge(n, 1.2); }]), [4.85, () => { b.to({ x: 0, r: 0, y: 0 }); perform(b.el, 'proud'); }], [5.0, () => b.hop(13, 0.32)], [6.4, () => { laid.el.style.visibility = 'hidden'; laid.free(); }]])); return 5.5;
    },
    /** Throws a ball out of the nest and keeps it in the air with its head. */
    play(b: Body, n: HTMLElement) {
      // Its whole way is worked out first and given to the browser, and the bird follows it.
      const e = n.querySelector<HTMLElement>('.toy')!, G = 1250, D = 1 / 60, W0 = 0.62, way: [number, number][] = [], F: Keyframe[] = [], hit: [number, () => void][] = []; let x = -46, y = 96, vx = 66, vy = -560, hits = 0, turn = 0, gone = 99;
      e.style.visibility = 'hidden'; b.to({ y: 20, r: -9, x: -8 }); lookAt(b.el, mid(n.querySelector('.nest-front'), 0.25, 0.4), 700);
      for (let k = 0; y < 104 && k < 400; k++) {
        vy += G * D; x += vx * D; y += vy * D; turn += vx * D * 5; const t = W0 + k * D;
        if (gone > 90 && vy > 0 && y > 2) { hits++; y = 2; hit.push([t, () => { b.kick({ s: -2.2, y: 110 }); nudge(n, 1); }]); vy = hits === 4 ? -300 : -HITS[hits]; vx = hits === 4 ? -96 : (hits % 2 ? -1 : 1) * 34 - x * 0.7; if (hits === 4) { gone = t; hit.push([t, () => b.to({ x: -14, r: -13 })]); } }
        way.push([x, y]); F.push({ transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(0)}deg)` });
      }
      const ms = way.length * D * 1000, end = W0 + ms / 1000, at = { x: 0, y: 0 }, list: [number, () => void][] = [[0.5, () => b.to({ y: 0, r: 5, s: 0 }).kick({ s: 1.6 })], [W0, () => { const r = e.getBoundingClientRect(); at.x = r.left + r.width / 2; at.y = r.top + r.height / 2; e.style.visibility = 'visible'; const a = e.animate(F, ms); stop.current.push(() => a.cancel()); }], ...hit];
      for (let t = W0 + 0.02; t < end; t += 0.11) { const p = way[Math.min(way.length - 1, Math.round((t - W0 + 0.05) / D))]; list.push([t, () => { if (t < gone) b.to({ x: p[0] * 0.8, r: p[0] * 0.22 }); lookAt(b.el, { x: at.x + p[0], y: at.y + p[1] }, 400); }]); }
      list.push([end, () => { e.style.visibility = 'hidden'; nudge(n, -1.6); }], [end + 0.35, () => b.to({ y: 16, r: -16 })], [end + 1, () => { b.to({ y: 0, r: 0, x: 0 }); lookAt(b.el, null); perform(b.el, 'shrug'); }]);
      stop.current.push(beats(list.sort((p, q) => p[0] - q[0]))); return 5.2;
    },
    /** Listens at the egg. It knocks, and the bird jumps back and is glad. */
    listen(b: Body, n: HTMLElement) {
      const e = new Body(n.querySelector<HTMLElement>('.egg-in')!), rock = (v: number) => () => { e.kick({ r: v }); nudge(n, v / 160); };
      stop.current.push(beats([[0, () => { lookAt(b.el, e.el, 2600); b.to({ x: 10, r: 6 }); }], [0.5, () => b.hop(9, 0.28, 26)], [0.95, () => b.to({ r: 17, y: 5 })], [1.7, rock(170)], [2.02, rock(-210)], [2.1, () => { perform(b.el, 'gasp'); b.to({ x: -14, r: -9, y: -4 }).kick({ s: 2.2 }); }], [2.75, () => { lookAt(b.el, null); b.to({ x: 0, r: 0, y: 0 }); perform(b.el, 'clap'); }], [2.95, () => b.hop(18, 0.34, 0, () => rock(60)())], [3.45, () => b.hop(11, 0.28, 0)]])); return 4;
    },
    /** Puts its feathers in order, and shakes. */
    preen(b: Body, n: HTMLElement) {
      stop.current.push(beats([[0, () => { perform(b.el, 'scratch'); b.to({ r: -11, y: 4 }); }], [0.55, () => b.to({ r: -15 })], [0.85, () => b.to({ r: -9 })], [1.15, () => b.to({ r: -14 })], [1.6, () => { b.to({ r: 0, y: 0, s: 0.05 }); }], ...[1.95, 2.05, 2.15, 2.25, 2.35, 2.45].map((t, i): [number, () => void] => [t, () => { b.kick({ r: i % 2 ? 150 : -150 }); if (i === 1) { burst(mid(b.el, 0.5, 0.6), { kind: 'feather', n: 4, speed: 130, fan: 220, w: 50, size: 14, colors: undefined }); nudge(n, 1.4); } }]), [2.6, () => b.to({ s: 0 })]])); return 3;
    },
  };
  useTurn(() => box.current, () => {
    const b = me.current, n = nest(); if (!b || !n || nap.current || flies.current) return 0.5; const names = (['tidy', 'play', 'listen', 'preen'] as const).filter((x) => egg || x !== 'listen'); last.current = (last.current < 0 ? Math.floor(Math.random() * names.length) : last.current + 1) % names.length; quit(); const s = act[names[last.current]](b, n); busy.current = s; return s;
  }, 1.7, [egg]);
  const tap = () => { quit(); hush(3); onTap(); if (calm()) return; const b = me.current!; b.to({ x: 0, y: 0, r: 0, s: 0 }).hop(30, 0.4, 0, () => nudge(nest(), 3.4)); burst(mid(b.el, 0.5, 0.35), { kind: 'heart', n: 2, speed: 90, dir: -90, fan: 80, size: 17 }); };
  return <><button ref={box} type="button" class={`nest-bird ${air ? 'flying' : ''} ${sleep ? 'dozing' : ''}`} aria-label="My bird" onClick={tap}><span class="nb-clip"><span class="nb"><Bird outfit={outfit} round={false} size="100%" mood={sleep ? 'sleep' : mood ?? 'happy'} talk={talk} move={air ? 'fly' : undefined} /><svg class="twig" viewBox="0 0 90 26" aria-hidden="true"><path d="M4 18Q40 8 86 12M52 11l14-8M30 13l-8 9" fill="none" stroke="#22304a" stroke-width="8" stroke-linecap="round" /><path d="M4 18Q40 8 86 12M52 11l14-8M30 13l-8 9" fill="none" stroke="#cf9a5c" stroke-width="4" stroke-linecap="round" /><path d="M66 3q8-5 12 0-5 6-12 0z" fill="#6fb05a" stroke="#22304a" stroke-width="1.600" /></svg></span></span>{sleep && <span class="zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>}</button>
    <span class="toy" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ffd166" stroke="#22304a" stroke-width="2.800" /><path d="M4 20q16-9 32 0M20 3q-10 17 0 34" fill="none" stroke="#ef6351" stroke-width="5" /><circle cx="14" cy="12" r="3.500" fill="#fff" opacity=".7" /></svg></span>
    <span class="laid" aria-hidden="true"><svg viewBox="0 0 90 26"><path d="M4 18Q40 8 86 12M52 11l14-8M30 13l-8 9" fill="none" stroke="#8a5a30" stroke-width="6" stroke-linecap="round" /><path d="M4 18Q40 8 86 12M52 11l14-8" fill="none" stroke="#e0b77c" stroke-width="3" stroke-linecap="round" /></svg></span></>;
}
/** How hard it hits the ball each time. */
const HITS = [0, 350, 410, 320];
