// A sheet comes up from below with a spring, what is on it arrives in order, and the main button comes last. It can be pulled away with a finger.
import { copy } from '../anim/turn';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Icon } from './icons';
import { calm } from '../anim/loop';
import { glide } from '../anim/keys';
import { cascade } from '../anim/joy';
import { appeared } from '../anim/press';

const KEEP = 'input, select, textarea, .board, .chips';
/** Can something here be scrolled by a finger? If not, the finger must not scroll the page behind the sheet. */
const rolls = (t: Element | null, top: Element) => { for (; t; t = t === top ? null : t.parentElement) if (t.matches('input, select, textarea') || ((t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1) && /auto|scroll/.test(getComputedStyle(t).overflow))) return true; return false; };
export function Sheet({ children, onClose, label, wide }: { children: ComponentChildren; onClose?: () => void; label: string; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), shut = useRef(onClose), pulled = useRef({ y: 0, v: 0 }), born = useRef(0); shut.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null; const el = ref.current!; (el.querySelector<HTMLElement>('.btn.main, .btn.gold') ?? el.querySelector<HTMLElement>('.btn, input') ?? el).focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') shut.current?.();
      if (e.key === 'Tab') { const f = [...el.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input,select,textarea')]; if (!f.length) return; const a = document.activeElement; if (!el.contains(a)) { e.preventDefault(); f[0].focus(); } else if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
    };
    document.addEventListener('keydown', k); return () => { document.removeEventListener('keydown', k); prev?.focus?.({ preventScroll: true }); };
  }, []);
  useLayoutEffect(() => {
    const el = ref.current!, v = el.parentElement!, far = Math.min(innerHeight * 0.6, 460); let moves: (Animation | null)[] = []; appeared(); born.current = calm() ? 0 : performance.now(); const page = v.closest('main'); page?.setAttribute('data-sheet', '');
    if (!calm()) {
      moves = [glide(el, (k) => ({ translate: `0 ${(far * (1 - k)).toFixed(1)}px`, scale: `${(1 - 0.07 * (1 - k)).toFixed(4)} ${(1 + 0.12 * (1 - k)).toFixed(4)}` }), { hz: 2.9, z: 0.6 })];
      cascade(el);
    }
    // Pulled down with a finger: it follows, and goes away when it is let go far enough or fast enough.
    let from: { x: number; y: number; t: number } | null = null, on = false, y = 0, speed = 0, lastY = 0, lastT = 0;
    const down = (x: number, py: number, t: Element) => { from = shut.current && v.scrollTop <= 0 && !t.closest(KEEP) ? { x, y: py, t: performance.now() } : null; on = false; y = speed = 0; lastY = py; lastT = performance.now(); };
    const move = (x: number, py: number) => {
      if (!from) return false; const dy = py - from.y, dx = x - from.x; if (!on) { if (Math.abs(dx) > 10 && Math.abs(dx) > dy) { from = null; return false; } if (dy < 9) { if (dy < -9) from = null; return false; } on = true; for (const a of moves) a?.cancel(); }
      const now = performance.now(); const v1 = (py - lastY) / Math.max(1, now - lastT); speed = speed ? speed * 0.6 + v1 * 0.4 : v1; lastY = py; lastT = now; y = dy > 9 ? dy - 9 : (dy - 9) / 5; el.style.translate = `0 ${y.toFixed(1)}px`; el.style.rotate = `${(dx * 0.012).toFixed(2)}deg`; return true;
    };
    const up = () => {
      if (!from || !on) { from = null; return false; } from = null; on = false; if (y > 110 || (y > 24 && speed > 0.55)) { pulled.current = { y, v: speed }; shut.current?.(); return true; }
      const y0 = y, r0 = el.style.rotate; el.style.translate = el.style.rotate = ''; glide(el, (k) => ({ translate: `0 ${(y0 * (1 - k)).toFixed(1)}px`, rotate: `${(parseFloat(r0) * (1 - k)).toFixed(2)}deg` }), { hz: 3.4, z: 0.5 }); return true;
    };
    let still = false;
    const vs = (e: TouchEvent) => { still = !rolls(e.target as Element, v); }, vm = (e: TouchEvent) => { if (still && e.touches.length === 1 && e.cancelable) e.preventDefault(); };
    v.addEventListener('touchstart', vs, { passive: true }); v.addEventListener('touchmove', vm, { passive: false });
    const ts = (e: TouchEvent) => { if (e.touches.length === 1) down(e.touches[0].clientX, e.touches[0].clientY, e.target as Element); else from = null; }, tm = (e: TouchEvent) => { if (move(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, te = () => { up(); };
    const md = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !e.button && !(e.target as Element).closest('button, a, label')) down(e.clientX, e.clientY, e.target as Element); }, mm = (e: PointerEvent) => { if (e.pointerType === 'mouse' && from) move(e.clientX, e.clientY); }, mu = (e: PointerEvent) => { if (e.pointerType === 'mouse') up(); };
    el.addEventListener('touchstart', ts, { passive: true }); el.addEventListener('touchmove', tm, { passive: false }); el.addEventListener('touchend', te); el.addEventListener('touchcancel', te); el.addEventListener('pointerdown', md); addEventListener('pointermove', mm); addEventListener('pointerup', mu);
    return () => {
      setTimeout(() => page?.querySelector('.veil') || page?.removeAttribute('data-sheet')); removeEventListener('pointermove', mm); removeEventListener('pointerup', mu); if (calm() || !v.isConnected || v.closest('.pg-old')) return;
      // On its way out a picture of the sheet stays for a moment. It cannot be touched and holds nothing up.
      const g = copy(v as HTMLElement), s = g.firstElementChild as HTMLElement, p = pulled.current; g.className = 'veil gone'; s.className = 'sheet-gone' + (wide ? ' wide' : ''); s.style.translate = s.style.rotate = ''; g.setAttribute('aria-hidden', 'true'); g.inert = true; g.querySelectorAll('[role],[id]').forEach((e) => { e.removeAttribute('role'); e.removeAttribute('id'); }); document.body.append(g); g.scrollTop = v.scrollTop;
      // A little up first, when nobody has pulled it, and then down and away.
      const ms = p.y ? 220 : 270, end = innerHeight * 0.75; s.animate(p.y ? [{ transform: `translateY(${p.y}px)` }, { transform: `translateY(${p.y + end}px) rotate(2deg)` }] : [{ transform: 'none', easing: 'cubic-bezier(.2, .6, .5, 1)' }, { transform: 'translateY(-9px) scale(1.01, .99)', offset: 0.26, easing: 'cubic-bezier(.6, 0, 1, .7)' }, { transform: `translateY(${end}px) scale(.96, 1.05)` }], { duration: ms, easing: p.y ? 'cubic-bezier(.3, .3, .9, .8)' : 'linear', fill: 'forwards' }); setTimeout(() => g.remove(), ms - 10);
    };
  }, []);
  return <div class="veil" onClick={(e) => { if (e.target === e.currentTarget && performance.now() - born.current > 480) onClose?.(); /* while it is coming up, a finger beside it meant something on it */ }}><div ref={ref} class={`sheet ${wide ? 'wide' : ''} ${onClose ? 'can' : ''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{onClose && <button type="button" class="x" aria-label="Close" onClick={onClose}><Icon n="close" size={20} /></button>}{children}</div></div>;
}
