// How one page changes into the next. The old page is not thrown away: it stays as it is until the new one stands behind it, and then both move together.
// Along the row of tabs they go sideways like the pages of a book. Deeper in, the thing that was touched opens and becomes the page. On the way back the page closes and becomes that thing again.
// Only `transform` and `opacity` move, worked out beforehand, so it is smooth while the new page is still busy with itself. The new page can be touched from its first picture on:
// that is why this does not use the view transitions of the browser, where a tap in the meantime is lost and everything else on the screen stands still.
import { calm } from './loop';
import { appeared } from './press';
import { lerp } from './spring';
import { swing, glide } from './keys';

export type Turn = 'on' | 'back' | 'in' | 'out' | 'up' | null;
interface Box { x: number; y: number; w: number; h: number }
const ROOT = typeof document === 'undefined' ? (null as unknown as HTMLElement) : document.documentElement;
const HAS = typeof document !== 'undefined' && !!Element.prototype.animate;
let old: HTMLElement | null = null, now: HTMLElement | null = null, wind: { a: Animation[]; t: number; way: Turn } | null = null, moves: Animation[] = [], over = 0, born = 0, spot = 0;
/** What was touched last: a page that comes because of it grows out of it. */
const seen = new Set<string>(); let fresh = true;
let hand: { el: Element; box: Box; t: number; x: number; y: number } | null = null;
const boxOf = (e: Element): Box => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const THING = 'a[href], button, [role=button]';
/** A sign with a picture beside it opens like the sign, not like the whole row. */
const front = (e: Element) => e.querySelector(':scope > .sign') ?? (e.matches('.btn, .tag') ? e.closest('.hero') ?? e : e);
// A page that goes away cannot be touched any more, but what stands behind it can. `inert` or `pointer-events` would say that too, only then the browser works out the styles of all that is in the page once more, in the very moment when there is no time for it.
const GONE = '[data-gone]', away = (p: HTMLElement) => { p.dataset.gone = ''; if (p.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); };
if (HAS) {
  const stop = (e: MouseEvent) => { if (!(e.target as Element | null)?.closest?.(GONE)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'click' && e.detail) (document.elementsFromPoint(e.clientX, e.clientY).find((x) => !x.closest(GONE))?.closest(THING) as HTMLElement | null)?.click(); };
  document.addEventListener('pointerdown', stop, true); document.addEventListener('click', stop, true);
  const note = (e: Event) => { const t = (e.target as Element | null)?.closest?.(THING); if (!t || t.closest('.tabs')) { if (t) hand = null; return; } const f = front(t), p = e as PointerEvent; hand = { el: f, box: boxOf(f), t: performance.now(), x: p.clientX || 0, y: p.clientY || 0 }; };
  document.addEventListener('pointerdown', note, { capture: true, passive: true }); document.addEventListener('click', note, { capture: true, passive: true });
}
/** Where each page was entered from, and how far down the page before it was. */
const trail = new Map<string, { sel: string; y: number; of: string }>();
/** What is fastened to the screen would jump when its page starts to move, unless the page is exactly as big as the screen. */
const FIXED = '.scene-page, .around, .show, .welcome, .lantern, .veil';
const freeze = ['--bw', '--mw', '--face', '--nav', '--tabs'];
const page = () => document.querySelector<HTMLElement>('.pages > .pg:not(.pg-old)');

/** A change of page has been asked for. The page that is there gives way at once, before the new one is even built. */
export function lean(way: Turn) {
  const p = page(); if (!p) return; end(); away(p); if (calm() || !HAS || !way || p.querySelector(FIXED)) return;
  const F = way === 'on' || way === 'back' ? [{ transform: 'none' }, { transform: `translateX(${way === 'on' ? -22 : 22}px)` }] : [{ transform: 'none' }, { transform: way === 'in' ? 'scale(1.018)' : 'scale(.975)' }];
  if (way !== 'on' && way !== 'back') { const h = way === 'in' && hand && performance.now() - hand.t < 1500 ? hand.box : null, r = p.getBoundingClientRect(); p.style.transformOrigin = h ? `${h.x + h.w / 2 - r.left}px ${h.y + h.h / 2 - r.top}px` : `50% ${scrollY + innerHeight / 2}px`; }
  wind = { a: [p.animate(F, { duration: 170, easing: 'cubic-bezier(.4, 0, .8, .5)', fill: 'forwards' })], t: performance.now(), way };
}
/** The child changed its mind, or the page that was asked for is the one that is there. */
export function rest() { const p = page(); if (p) delete p.dataset.gone; for (const a of wind?.a ?? []) a.cancel(); wind = null; if (p) p.style.transformOrigin = ''; }
/** Called while the new page is about to be drawn: keeps the old one, exactly as it looks. */
export function hold() {
  if (calm() || !HAS) { old = null; return; } const p = page(); if (!p) return;
  // A page that was there for a blink only, because two things changed one after the other, is not worth a movement of its own.
  if (old?.isConnected && performance.now() - born < 90) { p.style.display = 'none'; return; }
  end(); const r = p.getBoundingClientRect(), y = scrollY, m = wind ? new DOMMatrixReadOnly(getComputedStyle(p).transform) : null; if (!r.width) return;
  // Styles that come from around the page must not change under it when the new page has another surrounding.
  const c = getComputedStyle(p); for (const k of freeze) { const v = c.getPropertyValue(k); if (v) p.style.setProperty(k, v); }
  for (const e of p.querySelectorAll<HTMLElement>('main, .top, .top > h1, .top .count')) { const s = getComputedStyle(e); e.style.cssText += `;padding:${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft};gap:${s.rowGap} ${s.columnGap};min-height:${s.minHeight};font-size:${s.fontSize}`; }
  p.dataset.x = String(m ? m.m41 : 0); p.dataset.s = String(m ? m.a : 1); p.dataset.w = String(p.offsetWidth); p.dataset.l = String(p.parentElement!.getBoundingClientRect().left); p.dataset.y = String(y);
  p.classList.add('pg-old'); p.remove = () => {}; old = p;
}
const shut = (p: HTMLElement, y: number) => { p.classList.add('pg-lock'); p.style.height = innerHeight + 'px'; const i = p.firstElementChild as HTMLElement; i.style.height = innerHeight + 'px'; if (y) i.scrollTop = y; };
const open = (p: HTMLElement) => { p.classList.remove('pg-lock', 'pg-new', 'pg-top', 'pg-round'); p.removeAttribute('style'); (p.firstElementChild as HTMLElement | null)?.removeAttribute('style'); };
/** Everything is at its end. */
function end() {
  clearTimeout(over); over = 0; for (const a of moves) a.cancel(); moves = [];
  if (old) { const o = old; old = null; Element.prototype.remove.call(o); }
  if (now) { const n = now; now = null; open(n); ROOT.classList.remove('turning'); ROOT.style.scrollbarGutter = ''; if (spot) scrollTo(0, spot); spot = 0; }
}
/** The same thing once more, to be moved away while the real one changes. A canvas has to be copied by hand. */
export function copy<T extends Element>(e: T): T { const g = e.cloneNode(true) as T, A = e.querySelectorAll('canvas'); g.querySelectorAll('canvas').forEach((c, i) => { try { c.width = A[i].width; c.height = A[i].height; c.getContext('2d')!.drawImage(A[i], 0, 0); } catch { /* it had no size */ } }); return g; }
/** The page becomes something else but keeps its address: a lesson its end, a test its result. What was there is pulled up like a curtain, and the new thing stands behind it. Call it just before the change. */
export function lift() {
  const p = page(); if (calm() || !HAS || !p) return; const r = p.getBoundingClientRect(), y = scrollY, g = copy(p); g.classList.add('pg-old', 'pg-top', 'pg-still'); g.setAttribute('aria-hidden', 'true'); g.dataset.gone = ''; g.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  g.style.cssText = `position:fixed;top:0;left:${r.left}px;width:${r.width}px`; p.parentElement!.append(g); shut(g, y); scrollTo(0, 0); const ms = 520;
  g.animate([{ transform: 'none', easing: 'cubic-bezier(.3, 0, .5, 1)' }, { transform: 'translateY(14px)', offset: 0.2, easing: 'cubic-bezier(.6, 0, .8, .7)' }, { transform: `translateY(${-innerHeight - 60}px)` }], { duration: ms, fill: 'forwards' }); setTimeout(() => g.remove(), ms - 10);
}
const cssQuote = (s: string) => s.replace(/["\\]/g, '\\$&');
/** The new page is there and nothing of it has been seen yet. */
export function turn(way: Turn, from: string, to: string, row: Turn = null) {
  const p = page(); for (const a of wind?.a ?? []) a.cancel(); wind = null; if (!p) return; if (fresh && way) ROOT.dataset.way = way; else delete ROOT.dataset.way; /* pages with an entrance of their own play it the first time only */ const o = old?.isConnected ? old : null; born = performance.now(); appeared();
  const y0 = +(o?.dataset.y ?? 0), back = way === 'out' ? trail.get(from) : undefined; if (way === 'in' && hand) { const a = hand.el.closest('a[href]'); trail.set(to, { sel: a ? `a[href="${cssQuote(a.getAttribute('href')!)}"]` : '', y: o ? y0 : scrollY, of: from }); } else if (way === 'in') trail.set(to, { sel: '', y: o ? y0 : scrollY, of: from });
  // A page can say where it wants to begin (`data-y`), and with `data-mine` also when the child comes back to it.
  const want = p.querySelector('main')?.dataset, y = want?.mine === undefined && back?.of === to ? back.y : +(want?.y ?? 0); if (!o || !way) { if (o) { old = null; Element.prototype.remove.call(o); } scrollTo(0, y); return; }
  clearTimeout(over); for (const a of moves) a.cancel(); moves = []; const W = p.parentElement!.getBoundingClientRect(), H = innerHeight; let side = way === 'on' || way === 'back'; const w = +o.dataset.w!, x0 = +o.dataset.x!, s0 = +o.dataset.s!; now = p; spot = y;
  // The old page stays where it was on the screen, also when the new one is scrolled to its top.
  o.style.cssText += `;position:fixed;top:0;left:${o.dataset.l}px;width:${w}px;transform:none`; o.setAttribute('aria-hidden', 'true'); away(o); shut(o, y0);
  // Sideways the new page can be scrolled from the start. A page that opens is as big as the screen for the time being.
  ROOT.classList.add('turning'); ROOT.style.scrollbarGutter = p.matches('.focus') || p.querySelector('.home, .scene-page, .welcome, .lantern, .stage') ? 'auto' : 'stable'; p.classList.add('pg-new'); if (!side || y || p.querySelector(FIXED + ', .stick')) shut(p, y); scrollTo(0, 0);
  const S = (F: Keyframe[], ms: number, el: Element) => moves.push(el.animate(F, { duration: ms, easing: 'linear', fill: 'both' }));
  // Where the page grows out of, or what it closes into. When that is not there, it goes along the row of tabs, or comes up from below like a card.
  const inwards = way === 'in'; let goal: Element | null = null, R: Box | null = null, soft = false;
  if (inwards) { if (hand && born - hand.t < 2500) R = hand.box; } else if (!side) { goal = (back?.sel && p.querySelector(back.sel)) || p.querySelector(`a[href="#/${cssQuote(from)}"]`); if (goal) { goal = front(goal); R = boxOf(goal); if (R.y > H - 30 || R.y + R.h < 30 || !R.w) R = null; } if (!R && row) { side = true; way = row; } }
  if (side) {
    // One long strip: where the old page ends, the new one begins. It already moves when the new page comes in, and rolls out softly.
    const d = way === 'on' ? -1 : 1, D = Math.max(w, W.width) + 16, K = swing(3.1, 0.94, 3.4), at = (k: number) => lerp(x0, d * D, k), ms = ((K.length - 1) * 1000) / 60; const A: Keyframe[] = [], B: Keyframe[] = [];
    K.forEach((k, i) => { if (i % 2 && i < K.length - 1) return; A.push({ transform: `translate3d(${at(k).toFixed(2)}px,0,0) scale(${lerp(s0, 1, Math.min(1, k)).toFixed(4)})` }); B.push({ transform: `translate3d(${(at(k) - d * D).toFixed(2)}px,0,0)` }); });
    S(A, ms, o); S(B, ms, p); trailing(p, d); over = window.setTimeout(end, ms - 40); return;
  }
  // A window opens (or closes) between the thing and the whole screen. What is in it keeps its shape, because it is stretched back by as much as the window is squeezed.
  const V: Box = { x: W.left, y: 0, w: W.width, h: H }, win = inwards ? p : o, land = inwards ? o : p;
  if (!R) { soft = true; R = { x: V.x + V.w * 0.05, y: V.h * 1.04, w: V.w * 0.9, h: V.h * 0.9 }; }
  R.x = Math.max(V.x - 40, R.x); const w1 = Math.max(44, Math.min(V.w, R.w)), h1 = Math.max(44, R.h), cx = R.x + R.w / 2, cy = R.y + R.h / 2; R = { x: cx - w1 / 2, y: cy - h1 / 2, w: w1, h: h1 }; const L = win === o ? +o.dataset.l! : V.x;
  win.classList.add('pg-top', 'pg-round'); land.classList.remove('pg-top'); win.style.transformOrigin = '0 0'; const inner = win.firstElementChild as HTMLElement, K = inwards ? swing(2.7, 0.8, 2.6) : swing(2.7, 0.9, 1.6), ms = ((K.length - 1) * 1000) / 60, A: Keyframe[] = [], B: Keyframe[] = [], C: Keyframe[] = [], ww = win === o ? w : W.width;
  K.forEach((k, i) => {
    if (i % 2 && i < K.length - 1) return; const q = inwards ? k : 1 - k, qh = inwards ? Math.min(1.03, K[Math.max(0, i - 2)]) : 1 - K[Math.min(K.length - 1, i + 1)], f = i / (K.length - 1); // the height comes a moment later than the width
    const bw = lerp(R!.w, V.w * (inwards ? 1 : s0), q), bh = lerp(R!.h, V.h * (inwards ? 1 : s0), qh), bx = lerp(cx, V.x + V.w / 2, q) - bw / 2, by = lerp(cy, V.h / 2, qh) - bh / 2, sx = Math.max(0.02, bw / ww), sy = Math.max(0.02, bh / H), z = Math.max(lerp(Math.min(1, Math.max(0.55, R!.w / V.w)), 1, q), sx, 0.5);
    const see = inwards ? soft ? 1 : Math.min(1, f * 11) : soft ? 1 : Math.max(0, Math.min(1, (0.62 - f) * 5));
    A.push({ transform: `translate3d(${(bx - L).toFixed(2)}px,${by.toFixed(2)}px,0) scale(${sx.toFixed(4)},${sy.toFixed(4)})`, opacity: see });
    B.push({ transform: `scale(${(z / sx).toFixed(4)},${(z / sy).toFixed(4)}) translate3d(${((bw / z - ww) / 2).toFixed(2)}px,0,0)` });
    C.push({ transform: `scale(${inwards ? lerp(s0, 1.1, Math.min(1, k)).toFixed(4) : lerp(1.09, 1, k).toFixed(4)})` });
  });
  const LB = land.getBoundingClientRect(); land.style.transformOrigin = `${(cx - LB.left).toFixed(1)}px ${cy.toFixed(1)}px`; S(A, ms, win); S(B, ms, inner); S(C, ms, land);
  if (inwards) trailing(p, 0); else if (goal && !soft) glide(goal, (k) => ({ scale: `${1 + 0.07 * (1 - k)} ${1 - 0.1 * (1 - k)}` }), { hz: 3.6, z: 0.32, delay: 190, early: false });
  // The round corners go while the window is a little bigger than the screen, where nobody sees them.
  if (inwards) setTimeout(() => { if (now === p) p.classList.remove('pg-round'); }, Math.max(1, K.findIndex((k) => k > 1)) * (1000 / 60) + 30); over = window.setTimeout(end, inwards ? ms - 30 : Math.min(ms - 30, 460));
}
/** The first time a page is seen, its list comes in as a wave. */
export const visit = (k: string) => { fresh = !seen.has(k); seen.add(k); };
/** True while a page is being built that has not been seen before. */
export const isFresh = () => fresh;
const LIST = '.cards, .ranks, .worlds, .bots, .items, .badges, .glist, .leaves, .words, .mtiles, .places, .planks, .who, .options, .children, .tiles';
/** What is on the page follows it: the further down, the later, and it swings a little too far. */
function trailing(p: HTMLElement, d: number) {
  const main = p.querySelector('main'); if (!main || main.matches('.scene-page, .game, .welcome, .finish, .stage')) return; const H = innerHeight, all: Element[] = [];
  for (const e of main.querySelector('.home-land')?.children ?? main.children) { if (e.matches('.scene-bg, .veil, .confetti, .stick, .heaven, .tree, .meadow, .flies')) continue; if (e.matches(LIST)) all.push(...e.children); else all.push(e); }
  // first all that is read, then all that is written: otherwise the browser works out the page again for each of them
  const at = all.slice(0, 60).map((e) => e.getBoundingClientRect());
  let n = 0; for (const [j, r] of at.entries()) { const e = all[j]; if (n > 13) break; if (!r.height || r.top > H + 40 || r.bottom < 0) continue; const lag = Math.max(0, r.top / H), i = n++;
    if (fresh) glide(e, (k) => ({ translate: `${(-d * 34 * lag * (1 - k)).toFixed(1)}px ${((18 + 60 * lag) * (1 - k)).toFixed(1)}px`, scale: String(+(1 - 0.05 * (1 - k)).toFixed(4)) }), { hz: 2.7, z: 0.62, delay: 40 + i * 26 });
    else if (d) glide(e, (k) => ({ translate: `${(-d * (10 + 46 * lag) * (1 - k)).toFixed(1)}px 0px` }), { hz: 2.9, z: 0.66, delay: 30 }); }
}
