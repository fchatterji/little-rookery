// The story as a book. A page can be turned with the finger, with a button, with the arrow keys and with a bookmark; it hangs on its edge and carries its own shadow.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import '../styles/book.css';
import { Icon } from './icons';
import { calm, run } from '../anim/loop';
import { clamp, ease, lerp } from '../anim/spring';
import { air, awake, sfx } from '../core/sound';
import { me } from '../state/store';

type C = ComponentChildren;
export interface Leaves { n: number; /** The picture on the left side, only in a wide book. */ left: (i: number) => C; /** The right side. In a small book it is the whole page. */ right: (i: number) => C; name: (i: number) => string; /** Hears where the book will be, as soon as that is sure. */ aim?: (i: number) => void; /** For buttons outside of the book: turns to a page. */ remote?: { current: ((i: number) => void) | null } }
const rustle = () => { if (me()?.set.sound !== false) awake(() => { air(0, 0.22, 1500, 3400, 0.05, 0.7, 0.3); air(0.24, 0.2, 2600, 1100, 0.045, 0.7, 0.2); }); };
export function Book({ at, go, wide, n, left, right, name, aim, remote }: Leaves & { at: number; go: (i: number) => void; wide: boolean }) {
  // While a page turns, `turn` says from where to where. `a` is how far it is: 0 lies on the right, 1 on the left.
  const [turn, setTurn] = useState<{ from: number; to: number } | null>(null), box = useRef<HTMLDivElement>(null), leaf = useRef<HTMLDivElement>(null), a = useRef(0), off = useRef<() => void>(() => {}), hold = useRef<{ x: number; y: number; w: number; dir: number; id: number } | null>(null), live = useRef(turn); live.current = turn;
  const pose = () => { const L = leaf.current, k = a.current, s = Math.sin(k * Math.PI); if (!L) return; L.style.transform = `rotateY(${(-180 * k).toFixed(2)}deg) skewY(${(s * -3.2).toFixed(2)}deg)`; L.style.setProperty('--shade', (s * 0.42).toFixed(3)); box.current!.style.setProperty('--cast', (s * 0.4 + (1 - k) * 0.12).toFixed(3)); if (!wide) L.style.opacity = String(clamp((1 - k) * 5, 0, 1)); };
  /** Lets the page fall to its side, and then the book is at the other place, or at the same one. */
  const settle = (t: { from: number; to: number }, done: boolean, secs: number) => { const fwd = t.to > t.from, a0 = a.current, a1 = fwd === done ? 1 : 0; let u = 0; aim?.(done ? t.to : t.from); off.current(); off.current = run((dt) => { u = Math.min(1, u + dt / secs); a.current = lerp(a0, a1, a0 === 0 || a0 === 1 ? ease.inOut(u) : ease.out(u)); pose(); if (u < 1) return true; hold.current = null; setTurn(null); if (done) go(t.to); return false; }); };
  const flip = (to: number) => { if (to < 0 || to >= n || to === at || live.current) return; if (calm()) { aim?.(to); go(to); return; } rustle(); const t = { from: at, to }; a.current = to > at ? 0 : 1; setTurn(t); requestAnimationFrame(() => settle(t, true, 0.78)); };
  useLayoutEffect(pose, [turn]); useEffect(() => () => off.current(), []);
  const flipRef = useRef(flip); flipRef.current = flip; if (remote) remote.current = flip;
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('.veil')) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); flipRef.current(at + d); } }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, [at]);
  const down = (e: PointerEvent) => { if (live.current || !e.isPrimary || calm()) return; const w = box.current!.clientWidth; hold.current = { x: e.clientX, y: e.clientY, w: wide ? w * 0.9 : w * 0.95, dir: 0, id: e.pointerId }; };
  const move = (e: PointerEvent) => {
    const h = hold.current; if (!h || h.id !== e.pointerId) return; const dx = e.clientX - h.x;
    if (!h.dir) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - h.y) * 1.2) return; const dir = dx < 0 ? 1 : -1; if (at + dir < 0 || at + dir >= n) { hold.current = null; return; } h.dir = dir; h.x = e.clientX; a.current = dir > 0 ? 0 : 1; box.current!.setPointerCapture?.(e.pointerId); rustle(); setTurn({ from: at, to: at + dir }); return; }
    a.current = clamp(h.dir > 0 ? -dx / h.w : 1 - dx / h.w, 0, 1); pose();
  };
  const up = (e: PointerEvent) => { const h = hold.current; if (!h || h.id !== e.pointerId) return; hold.current = null; const t = live.current; if (!h.dir || !t) return; const k = h.dir > 0 ? a.current : 1 - a.current; settle(t, k > 0.18, 0.2 + 0.35 * (k > 0.18 ? 1 - k : k)); };
  /** A swipe is not a tap on what lies under the finger. */
  const swallow = (e: MouseEvent) => { if (live.current) { e.preventDefault(); e.stopPropagation(); } };
  const fwd = turn && turn.to > turn.from, lo = turn ? Math.min(turn.from, turn.to) : at, hi = turn ? Math.max(turn.from, turn.to) : at;
  return <div class={`book ${wide ? 'spread' : ''} ${turn ? 'turning-page' : ''}`} ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={swallow}>
    <i class="bk-cover" />{wide && <div class="bk-side l" key={'l' + lo} aria-hidden={!!turn}>{left(lo)}</div>}
    <div class="bk-side r" key={'r' + hi} aria-hidden={!!turn}>{right(hi)}<i class="bk-cast" /></div>
    {turn && <div class="bk-leaf" ref={leaf} aria-hidden="true"><div class="bk-front">{right(lo)}<i class="bk-shade" /></div><div class="bk-back">{wide && left(hi)}<i class="bk-shade" /></div></div>}
    <button type="button" class="turn-to l" disabled={at === 0} aria-label="Page before" onClick={() => flip(at - 1)}><Icon n="back" size={26} /></button><button type="button" class="turn-to r" disabled={at === n - 1} aria-label="Next page" onClick={() => flip(at + 1)}><Icon n="next" size={26} /></button>
    <span class="sr" aria-live="polite">{fwd === null ? name(at) : ''}</span></div>;
}
/** One mark for every chapter. */
export const Marks = ({ n, at, go, name, closed, face }: { n: number; at: number; go: (i: number) => void; name: (i: number) => string; closed: (i: number) => boolean; face: (i: number) => C }) => <nav class="marks" aria-label="Chapters">{Array.from({ length: n }, (_, i) => <button type="button" key={i} class={`${i === at ? 'on' : ''} ${closed(i) ? 'bk-shut' : ''}`} aria-current={i === at ? 'page' : undefined} aria-label={`Chapter ${i + 1}, ${name(i)}`} onClick={() => { sfx('tap'); go(i); }}>{face(i)}</button>)}</nav>;
