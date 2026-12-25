// Puts a character on a canvas that a worker paints. The drawing in the page stays the truth: it says what there is to paint, and it is what can be seen
// until the canvas is ready, whenever something in it is moved by somebody else, in calm mode, and in browsers that show a canvas in a drawing at the wrong place (Safari).
// Why: when one part of a drawing turns, a browser works out the styles, the layout and all layers of the whole page again. That was three quarters of the work for every picture.
import { Painters, type Ink, type List, type Shape } from './brush';
import { beatBy, calm, tick } from './loop';

const NS = 'http://www.w3.org/2000/svg', AT = [['fill', '#000'], ['stroke', 'none'], ['stroke-width', '1'], ['stroke-linecap', 'butt'], ['stroke-linejoin', 'miter'], ['stroke-dasharray', 'none'], ['fill-opacity', '1'], ['stroke-opacity', '1'], ['fill-rule', 'nonzero']] as const;
const able = typeof navigator !== 'undefined' && /Chrom(e|ium)\//.test(navigator.userAgent) && typeof ResizeObserver !== 'undefined';
let worker: Worker | null | undefined, here: Painters | null = null, ids = 0, mail: Ink[] = []; const open = new Set<InkOf>();
const waiting = new Map<number, () => void>();
function send(o: Ink) { mail.push(o); }
/** Everything that was written since the last time goes to the painter in one letter. */
export function post() {
  if (!mail.length) return; const all = mail; mail = []; for (const i of open) i.sent(); open.clear();
  if (worker) { worker.postMessage(all, all.flatMap((o) => (o.cv && 'convertToBlob' in o.cv ? [o.cv] : []))); return; } here ??= new Painters(); for (const o of all) here.take(o); here.paint(); for (const o of all) if (o.list) waiting.get(o.id)?.();
}
function painter() {
  if (worker !== undefined) return; worker = null;
  try { if ('transferControlToOffscreen' in HTMLCanvasElement.prototype && new OffscreenCanvas(1, 1).getContext('2d')) worker = new Worker(new URL('./ink.worker.ts', import.meta.url), { type: 'module' }); } catch { /* the page paints */ }
  if (!worker) return; const w = worker;
  w.onmessage = ({ data }: MessageEvent<number[] | { n: number; t: number }>) => { if (Array.isArray(data)) data.forEach((id) => waiting.get(id)?.()); else tick(data.n, data.t - performance.timeOrigin); };
  w.onerror = () => { worker = null; known.clear(); beatBy(null); for (const i of [...inks]) i.lost(); }; beatBy((n) => w.postMessage(n));
}
const size = able ? new ResizeObserver((all) => { for (const e of all) of.get(e.target)?.fit(); }) : null;
/** Drawings that have been read before. Who looks exactly the same starts on the canvas at once, and the page never has to work out the styles, the place and the paint of all its lines: that is most of what a new page has to do. */
const known = new Map<string, { list: List; no: number; at: number[]; lines: number[] }>();
/** How a new drawing looks. Empty when it cannot be known by that, because the page around it changes something in it. */
export const looks = (el: Element) => { const all = able && !el.closest('.unpack, .shop-top') && el.querySelector('.c-all'); return all ? `${el.getAttribute('class')!.replace(/m-\w+/, '')}|${all.parentElement === el ? '' : all.parentElement!.getAttribute('transform')}|${all.outerHTML}` : ''; };
export const knows = (look: string) => !!look && known.has(look);
const of = new WeakMap<Element, InkOf>(), inks = new Set<InkOf>();
/** What has been left on a drawing by the puppet before. */
export const inkOf = (el: Element) => of.get(el);

export class InkOf {
  readonly id = ++ids; private at = new Map<Element, number>(); private box: SVGForeignObjectElement; cv: HTMLCanvasElement; private set: (number | string)[] = []; private all: Element; private rect!: [number, number, number, number]; private k = 0; private letter: Ink | null = null; private eye = new MutationObserver(() => { this.stale = true; });
  /** The drawing has been changed by somebody else. */ stale = false; /** It is what can be seen now. */ on = false;
  /** Null when there is something in the drawing that cannot be painted. */
  static make(el: SVGSVGElement, now: (e: Element) => string | undefined, look = ''): InkOf | null {
    if (!able) return null; const all = el.querySelector('.c-all'); if (!all) return null; const i = new InkOf(el, all), l = i.list(now); if (!l || !i.fit(l)) return null;
    if (look && i.plain && known.size < 60 && !known.has(look)) { const E = [all, ...all.querySelectorAll('*')]; known.set(look, { list: l, no: i.id, at: E.map((e) => i.at.get(e) ?? -1), lines: E.map((e) => i.lines.get(e) ?? -1) }); send({ id: i.id, keep: true }); } return i;
  }
  /** For somebody who looks like one that has been painted before. The parts are where the list has them; `put` says how they stand now. */
  static born(el: SVGSVGElement, look: string, size: [number, number]): InkOf | null {
    const k = known.get(look), all = el.querySelector('.c-all'); if (!k || !all) return null; const i = new InkOf(el, all), E = [all, ...all.querySelectorAll('*')]; if (E.length !== k.at.length) return null;
    E.forEach((e, n) => { if (k.at[n] >= 0) i.at.set(e, k.at[n]); if (k.lines[n] >= 0) i.lines.set(e, k.lines[n]); }); i.like = k.no; return i.fit(k.list, size) ? i : null;
  }
  /** Nothing in it depends on the page around it. */ private plain = true; /** The number of the one whose list the painter can use again. */ private like = 0;
  private constructor(readonly el: SVGSVGElement, all: Element) { this.all = all; this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-hidden', 'true'); this.box = document.createElementNS(NS, 'foreignObject'); this.box.setAttribute('class', 'ink'); this.box.append(this.cv); }
  /** The number of a part, for `put`. */
  no(e: Element) { return this.at.get(e) ?? -1; }
  put(i: number, v: string) { if (!this.set.length) { send((this.letter = { id: this.id, set: this.set })); open.add(this); } this.set.push(i, v); }
  /** The letter is gone, and a new one is begun. */
  sent() { this.set = []; this.letter = null; }
  /** Reads the drawing. While the canvas is what can be seen, the whole drawing is hidden, and that does not count. */
  private list(now: (e: Element) => string | undefined): List | null {
    const out: List = [], at = this.at; at.clear(); let ok = true; type S = string[];
    const real = (e: Element, k: string, v: string) => (/var\(|currentcolor|url|em$|%/i.test(v) ? ((this.plain = false), getComputedStyle(e).getPropertyValue(k)) : v);
    const walk = (e: Element, was: S) => {
      const css = (e as SVGElement).style, cls = e.getAttribute('class'), name = e.localName; if (cls && e !== this.all && getComputedStyle(e).display === 'none') { at.set(e, -1); this.plain = false; return; }
      const st = AT.map(([k], n) => { const v = css?.getPropertyValue(k) || e.getAttribute(k); return v === null || v === '' ? was[n] : real(e, k, v); }), tr = e.getAttribute('transform') ?? '', shape = name !== 'g', v = now(e), knot = !shape || !!tr || !!cls || v !== undefined, [ox, oy] = (css?.transformOrigin || '0 0').split(' ').map(parseFloat);
      if (knot) { at.set(e, out.length); out.push([0, tr, ox || 0, oy || 0, +(e.getAttribute('opacity') ?? 1), v ?? (css?.visibility === 'hidden' ? '' : (css?.transform ?? '') + '|' + (css?.opacity || 1))]); }
      if (shape) {
        const n = (k: string) => parseFloat(e.getAttribute(k) ?? '0') || 0; let d: string | number[] = '';
        if (name === 'path') d = e.getAttribute('d') ?? ''; else if (name === 'circle') d = [n('cx'), n('cy'), n('r'), n('r')]; else if (name === 'ellipse') d = [n('cx'), n('cy'), n('rx'), n('ry')];
        else if (name === 'rect') { const x = n('x'), y = n('y'), w = n('width'), h = n('height'), r = Math.min(w / 2, h / 2, n(e.hasAttribute('rx') ? 'rx' : 'ry')); d = r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z` : `M${x} ${y}h${w}v${h}h${-w}z`; }
        else { ok = false; return; } if (!knot) at.set(e, out.length); else at.set(e, out.length - 1); // a line of a rope is reached through `line`
        this.lines.set(e, out.length); if (!knot && +(e.getAttribute('opacity') ?? 1) !== 1) { const o = +e.getAttribute('opacity')!; st[6] = String(+st[6] * o); st[7] = String(+st[7] * o); }
        out.push([1, d, st[0] === 'none' ? '' : st[0], st[1] === 'none' ? '' : st[1], parseFloat(st[2]), st[3] as Shape[5], st[4] as Shape[6], st[5] === 'none' ? [] : st[5].split(/[\s,]+/).map(parseFloat), parseFloat(st[6]), parseFloat(st[7]), st[8] as Shape[10]]);
      } else for (const c of e.children) if (ok) walk(c, st);
      if (knot) out.push(0);
    };
    const from: S = AT.map(([, d]) => d), up: Element[] = []; for (let p: Element | null = this.all.parentElement; p; p = (p as Element) === this.el ? null : p.parentElement) up.unshift(p); for (const e of up) AT.forEach(([k], n) => { const v = e.getAttribute(k); if (v) from[n] = real(e, k, v); });
    this.lines.clear(); walk(this.all, from); return ok ? out : null;
  }
  private lines = new Map<Element, number>();
  /** The number of a line, for `put`. */
  line(e: Element) { return this.lines.get(e) ?? -1; }
  /** The drawing has changed: everything is read again. False when it cannot be painted any more. */
  again(now: (e: Element) => string | undefined): boolean { this.stale = false; const l = this.list(now); if (!l) return false; this.drop(); send({ id: this.id, list: l }); this.eye.takeRecords(); return true; }
  private drop() { if (this.letter) mail = mail.filter((o) => o !== this.letter); this.sent(); }
  /** How big it is on the screen. */
  fit(list?: List, [w, h] = [this.el.clientWidth, this.el.clientHeight]): boolean {
    const vb = this.el.viewBox.baseVal; if (!w || !h || !vb.width) return !list; const dpr = devicePixelRatio, zoom = Math.min(w / vb.width, h / vb.height) * (this.up ??= scaleOf(this.all.parentElement!, this.el)) * (dpr < 1.5 ? 2 : Math.min(dpr, 2.625)), free = this.el.matches('.bare'), u = vb.width / 120, side = this.el.matches('.owl') ? 44 : 34;
    // Room for arms, hats and wings, as far as anybody reaches in any clip. In a frame nothing is wider than the frame.
    const [x, y, r, b] = (this.rect = free ? [vb.x - side * u, vb.y - 38 * u, vb.width + side * u, vb.height + 33 * u] : [vb.x, vb.y - vb.height * 0.36, vb.width, vb.height + 2]), k = Math.round(zoom * 100) / 100; if (!list && k === this.k) return true; this.k = k;
    const f = this.box, W = r - x, H = b - y; f.setAttribute('x', String(x)); f.setAttribute('y', String(y)); f.setAttribute('width', String(W)); f.setAttribute('height', String(H)); const o: Ink = { id: this.id, size: [k, x, y, W, H] };
    if (list) { painter(); o.cv = worker ? this.cv.transferControlToOffscreen() : this.cv; if (this.like && worker) o.like = this.like; else o.list = list; of.set(this.el, this); inks.add(this); waiting.set(this.id, () => this.show()); this.all.after(this.box); size!.observe(this.el); } send(o); if (!list) post(); return true;
  }
  private up: number | undefined;
  /** The first picture is there. */
  private show() { if (this.on || !inks.has(this)) return; this.on = true; this.el.setAttribute('data-ink', ''); this.eye.observe(this.all, { subtree: true, childList: true, attributes: true, attributeFilter: ['d', 'fill', 'transform', 'class', 'style'] }); }
  private up1 = '';
  /** The height of a jump, and the way sideways. */
  lift(x: number, y: number) { const v = x || y ? `translate(${x}px,${y}px)` : ''; if (v !== this.up1) this.cv.style.transform = this.up1 = v; }
  /** The drawing is what can be seen again. */
  end() { if (!inks.delete(this)) return; this.drop(); this.on = false; this.el.removeAttribute('data-ink'); this.box.remove(); this.eye.disconnect(); size!.unobserve(this.el); waiting.delete(this.id); of.delete(this.el); send({ id: this.id, end: true }); }
  /** The painter is gone. */
  lost() { this.end(); this.gone?.(); } gone: (() => void) | null = null;
  /** Lets it hang there as long as the page can still be seen, and clears it away then. */
  later() { const f = () => { if (!inks.has(this)) return; if (this.el.isConnected) { setTimeout(f, 1500); return; } this.end(); post(); }; setTimeout(f, 900); }
}
function scaleOf(e: Element, top: Element) { let k = 1; for (let p: Element | null = e; p && p !== top; p = p.parentElement) { const m = p.getAttribute('transform')?.match(/scale\(([\d.]+)/); if (m) k *= +m[1]; } return k; }
/** For tests: how many canvases there are. */
export const inked = () => inks.size;
/** Somebody else moves a part of it, for example a hat that is put on. */
export const touched = (el: SVGSVGElement) => { const all = el.querySelector('.c-all'); return !!all && 'getAnimations' in el && all.getAnimations({ subtree: true }).some((a) => a.playState !== 'finished'); };
export const canInk = () => able && !calm();
