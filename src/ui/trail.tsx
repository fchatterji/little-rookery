// A way that is drawn through things on a page: up the tree from lesson to lesson, or through the clearing from friend to friend.
// It asks the page where its stops (`data-stop`) are, so the things can stand wherever the layout puts them.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { calm, run } from '../anim/loop';
import { clamp, ease, lerp } from '../anim/spring';
import { burst, mid, type Pt } from '../anim/particles';
import { useTurn } from '../anim/acting';
import { awake, wood } from '../core/sound';
import { me } from '../state/store';

/** The way through all places: a path for a drawing, and points on it that are equally far apart. `at[i]` is the number of the point at place i. */
export interface Way { d: string[]; pts: Pt[]; at: number[]; w: number; h: number }
const GAP = 6;
/** The middle of an element in the space of `box`, whatever is moving at the moment. */
export function spotIn(e: HTMLElement, box: HTMLElement): Pt { let x = e.offsetWidth / 2, y = e.offsetHeight / 2; for (let n: HTMLElement | null = e; n && n !== box; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return { x, y }; }
export function wayThrough(P: Pt[], w: number, h: number, bend = 0.4): Way {
  const far = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y) || 1, n = P.length, dir = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = far(a, b); return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }; }), d: string[] = [], fine: Pt[] = [], mark = [0], r = (v: number) => v.toFixed(1);
  for (let i = 0; i + 1 < n; i++) {
    const a = P[i], b = P[i + 1], l = far(a, b) * bend, in_ = (x: number) => clamp(x, Math.min(20, a.x, b.x), Math.max(w - 20, a.x, b.x)), p = { x: in_(a.x + dir[i].x * l), y: a.y + dir[i].y * l }, q = { x: in_(b.x - dir[i + 1].x * l), y: b.y - dir[i + 1].y * l }; d.push(`C${r(p.x)} ${r(p.y)} ${r(q.x)} ${r(q.y)} ${r(b.x)} ${r(b.y)}`);
    for (let k = i ? 1 : 0; k <= 24; k++) { const t = k / 24, u = 1 - t; fine.push({ x: u * u * u * a.x + 3 * u * u * t * p.x + 3 * u * t * t * q.x + t * t * t * b.x, y: u * u * u * a.y + 3 * u * u * t * p.y + 3 * u * t * t * q.y + t * t * t * b.y }); } mark.push(fine.length - 1);
  }
  const pts: Pt[] = [], at: number[] = []; let left = 0; fine.forEach((f, i) => { if (!i) { pts.push(f); at.push(0); return; } const a = fine[i - 1], l = far(a, f); let s = GAP - left; while (s <= l) { pts.push({ x: lerp(a.x, f.x, s / l), y: lerp(a.y, f.y, s / l) }); s += GAP; } left = l - (s - GAP); const m = mark.indexOf(i); if (m > 0) at[m] = pts.length - 1; });
  return { d: [`M${r(P[0].x)} ${r(P[0].y)}`, ...d], pts, at, w, h };
}
const hear = (f: () => void) => { if (me().set.sound !== false) awake(f); };

interface Rider { /** Stop where it was the last time, and where it belongs now. */ from: number; to: number; el: () => HTMLElement | null | undefined; /** What is walked over is behind it. */ passed?: (stop: number) => void; there?: () => void }
/** `look`: boards nailed to a tree, or steps in the grass. The part up to stop `lit` shines. */
export function Trail({ look, lit, sig, rider, spark, children }: { look: 'boards' | 'grass'; lit: number; /** Changes when the stops are others. */ sig: string; rider?: Rider; /** A little light runs to this place now and then. */ spark?: () => Element | null | undefined; children?: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null), [way, set] = useState<Way | null>(null), walk = useRef(rider && rider.from !== rider.to && !calm() ? rider : null), [gold, setGold] = useState(walk.current ? Math.min(walk.current.from, lit) : lit), fly = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const box = ref.current!.parentElement!, f = () => { const S = [...box.querySelectorAll<HTMLElement>('[data-stop]')].sort((a, b) => +a.dataset.stop! - +b.dataset.stop!), P = S.map((e) => spotIn(e, box)); if (P.length > 1 && box.clientWidth) set((o) => { const n = wayThrough(P, box.clientWidth, box.clientHeight); return o && o.w === n.w && o.h === n.h && o.d.join() === n.d.join() ? o : n; }); };
    f(); const o = new ResizeObserver(f); o.observe(box); return () => o.disconnect();
  }, [sig]);
  useLayoutEffect(() => { if (!walk.current) setGold(lit); }, [lit, sig]);
  // Whoever walks here goes from the old place to the new one in hops, and what is behind lights up.
  useLayoutEffect(() => {
    const r = walk.current, el = r?.el(); if (!r || !way || !el) return; const a = way.at[r.from], b = way.at[r.to], home = way.pts[b], S = el.offsetWidth, len = Math.abs(b - a) * GAP, hops = clamp(Math.round(len / 46), 2, 12), secs = hops * clamp(0.34 - hops * 0.008, 0.24, 0.32), on = (u: number) => way.pts[clamp(Math.round(lerp(a, b, u)), 0, way.pts.length - 1)];
    const put = (p: Pt, up: number, turn: number, s: number) => { el.style.transform = `translate(${(p.x - home.x).toFixed(1)}px,${(p.y - home.y - up).toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${(1 / Math.sqrt(s)).toFixed(3)},${s.toFixed(3)})`; }; let t = -0.75, k0 = -1, done = false, lamp = r.from; put(on(0), 0, 0, 1);
    const box = ref.current!.parentElement!, onScreen = (p: Pt) => { const q = box.getBoundingClientRect(); return { x: q.left + p.x, y: q.top + p.y }; };
    const end = () => { if (done) return; done = true; off(); walk.current = null; el.style.transform = ''; setGold(lit); r.there?.(); };
    const off = run((dt) => {
      t += dt; if (t < 0) { put(on(0), 0, 0, t > -0.16 ? 1 - 0.14 * ease.out(1 + t / 0.16) : 1); return true; } const h = (t / secs) * hops; if (h >= hops) { burst(mid(el, 0.5, 0.95), { kind: 'dust', n: 5, speed: 80, dir: -90, fan: 200, size: 12 }); end(); return false; }
      const k = Math.floor(h), q = h - k, p = on((k + ease.inOut(q)) / hops), from = on(k / hops), to = on((k + 1) / hops); put(p, 4 * q * (1 - q) * (20 + S * 0.08), clamp((to.x - from.x) * 0.2, -11, 11) * Math.sin(q * Math.PI), q < 0.14 ? 0.86 + q : 1 + 0.1 * Math.sin(q * Math.PI));
      if (k > k0) { k0 = k; const at = onScreen(from); if (k) burst({ x: at.x, y: at.y }, { kind: 'spark', n: 3, speed: 90, size: 11 }); hear(() => wood(0, 420 + (k % 2) * 70 + k * 22, 0.22)); const here = lerp(a, b, k / hops); while (lamp < r.to && way.at[lamp + 1] <= here) { lamp++; setGold(lamp); r.passed?.(lamp); } }
      return true;
    }); document.addEventListener('pointerdown', end, { once: true }); return () => { document.removeEventListener('pointerdown', end); if (!done) { off(); el.style.transform = ''; } };
  }, [way]);
  // The light starts a few stops back and shows where the way goes.
  useTurn(() => (way && spark ? fly.current : null), () => {
    const e = fly.current, goal = spark?.(); if (!e || !way || !goal || walk.current) return 0.3; const b = way.at[Math.min(lit, way.at.length - 1)], a = Math.max(0, b - 95), n = b - a, box = ref.current!.getBoundingClientRect(); if (n < 12) return 0.3;
    const F = Array.from({ length: Math.floor(n / 3) + 1 }, (_, i) => { const p = way.pts[a + i * 3]; return { transform: `translate(${p.x.toFixed(1)}px,${(p.y - 5 * Math.abs(Math.sin(i * 0.55))).toFixed(1)}px) scale(${(i ? 0.8 + 0.3 * Math.abs(Math.sin(i * 0.8)) : 0.2).toFixed(2)})`, opacity: i ? 1 : 0 }; }), ms = n * 15;
    e.animate(F, { duration: ms, easing: 'cubic-bezier(.4, .1, .5, 1)' }).onfinish = () => { const p = way.pts[b]; burst({ x: box.left + p.x, y: ref.current!.getBoundingClientRect().top + p.y }, { kind: 'spark', n: 7, speed: 150, size: 14 }); };
    return ms / 1000 + 0.2;
  }, 0.9, [way, lit]);
  const all = way?.d.join(''), done = way && gold > 0 ? way.d.slice(0, gold + 1).join('') : '';
  return <div ref={ref} class={`trail ${look}`} aria-hidden="true">{way && <svg viewBox={`0 0 ${way.w} ${way.h}`} width={way.w} height={way.h}><path class="t-edge" d={all} /><path class="t-top" d={all} /><path class="t-planks" d={all} /><path class="t-dots" d={all} />{done && <><path class="t-glow" d={done} /><path class="t-lamps" d={done} /></>}</svg>}{spark && <i ref={fly} class="t-fly" />}{children}</div>;
}
/** Is there already a picture? */
export const useOnce = (f: () => (() => void) | void) => useEffect(f, []);
