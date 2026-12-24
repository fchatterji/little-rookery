import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Chess, sqName, sqOf, isLight, mTo, mPromo, type Color } from '../core/chess';
import { Piece, boardTheme } from './pieces';
import { useMe } from '../state/store';
import { sfx } from '../core/sound';
import type { Mark } from '../content/lesson-types';

export interface BoardProps {
  fen: string;
  flip?: boolean;
  /** Which side may move: 0 white, 1 black, 'both', or null for a board you only look at. */
  can?: Color | 'both' | null;
  onMove?: (uci: string) => void;
  onTap?: (sq: string) => void;
  last?: string | null;
  arrows?: string[]; // "e2e4" or "e2e4:hint"
  marks?: Record<string, Mark | 'done'>;
  stars?: string[];
  rocks?: string[];
  onlyFrom?: string | null;
  label?: string;
  quiet?: boolean;
  coords?: boolean;
  theme?: string;
  set?: string;
}
interface Sprite { key: number; p: number; s: number }
let nextKey = 1;
const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
export const pieceName = (p: number) => `${p > 8 ? 'black' : 'white'} ${NAMES[p & 7]}`;

/** Keep the same sprite for a piece that moved, so it glides instead of blinking. */
function track(old: Sprite[], b: Uint8Array): Sprite[] {
  const out: Sprite[] = [], left = [...old], need: { p: number; s: number }[] = [];
  for (let s = 0; s < 64; s++) if (b[s]) { const i = left.findIndex((o) => o.s === s && o.p === b[s]); if (i >= 0) out.push(left.splice(i, 1)[0]); else need.push({ p: b[s], s }); }
  for (const n of need) {
    let i = left.findIndex((o) => o.p === n.p);
    if (i < 0) i = left.findIndex((o) => (o.p & 7) === 1 && o.p >> 3 === n.p >> 3 && (n.s >> 3 === 7 || n.s >> 3 === 0) && Math.abs((o.s & 7) - (n.s & 7)) < 2);
    if (i >= 0) { const o = left.splice(i, 1)[0]; out.push({ key: o.key, p: n.p, s: n.s }); } else out.push({ key: nextKey++, ...n });
  }
  return out.sort((a, b2) => a.key - b2.key);
}

export function Board(q: BoardProps) {
  const me = useMe();
  const theme = boardTheme(q.theme ?? me?.board ?? 'meadow'), set = q.set ?? me?.pieces ?? 'storybook';
  const flip = !!q.flip, can = q.can ?? null;
  const root = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [cur, setCur] = useState<number | null>(null); const was = useRef<number | null>(null); // where the keyboard was last
  const [promo, setPromo] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ s: number; x: number; y: number; on: boolean } | null>(null);
  const sprites = useRef<Sprite[]>([]);
  const noGlide = useRef<number>(-1);
  const g = useMemo(() => { const c = new Chess(q.fen); for (const r of q.rocks ?? []) c.b[sqOf(r)] = c.turn ? 9 : 1; return c; }, [q.fen, q.rocks]);
  const real = useMemo(() => new Chess(q.fen), [q.fen]);
  const list = useMemo(() => (sprites.current = track(sprites.current, real.b)), [real]);
  useEffect(() => { setSel(null); setPromo(null); setDrag(null); const t = setTimeout(() => { noGlide.current = -1; }, 60); return () => clearTimeout(t); }, [q.fen]);
  useEffect(() => { if (can === null) { setSel(null); setDrag(null); } }, [can]);

  const mine = (s: number) => real.b[s] > 0 && can !== null && (can === 'both' || real.b[s] >> 3 === can) && real.b[s] >> 3 === g.turn && (!q.onlyFrom || q.onlyFrom === sqName(s));
  const targets = useMemo(() => (sel === null ? [] : g.legal(sel).map(mTo)), [sel, g]);
  const xy = (s: number) => { const x = s & 7, y = s >> 3; return flip ? [7 - x, y] : [x, 7 - y]; };
  const at = (e: PointerEvent) => {
    const r = root.current!.getBoundingClientRect(); const x = Math.floor(((e.clientX - r.left) / r.width) * 8), y = Math.floor(((e.clientY - r.top) / r.height) * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return -1; return flip ? y * 8 + (7 - x) : (7 - y) * 8 + x;
  };
  const go = (f: number, t: number, dragged = false) => {
    const ms = g.legal(f).filter((m) => mTo(m) === t); if (!ms.length) return false;
    if (dragged) noGlide.current = t;
    if (mPromo(ms[0])) { setPromo(sqName(f) + sqName(t)); setSel(null); return true; }
    setSel(null); q.onMove?.(sqName(f) + sqName(t)); return true;
  };
  /** Closing the piece chooser gives the keyboard back to the board. */
  const shut = () => { setPromo(null); if (root.current?.contains(document.activeElement)) root.current.focus({ preventScroll: true }); };
  const press = (s: number) => {
    if (q.onTap) { q.onTap(sqName(s)); return; }
    if (can === null) return;
    if (sel !== null && go(sel, s)) return;
    if (mine(s)) { setSel(sel === s ? null : s); sfx('tap'); } else setSel(null);
  };
  const downSel = useRef<number | null>(null);
  const down = (e: PointerEvent) => {
    if (promo || (e.button ?? 0) > 0) return; const s = at(e); if (s < 0) return;
    if (q.onTap || can === null) return;
    if (mine(s) && s !== sel) {
      e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      downSel.current = null; setSel(s); sfx('tap'); setDrag({ s, x: e.clientX, y: e.clientY, on: false });
    } else if (mine(s)) { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); setDrag({ s, x: e.clientX, y: e.clientY, on: false }); }
  };
  const move = (e: PointerEvent) => {
    if (!drag) return; if (!drag.on) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; }
    setDrag({ ...drag, x: e.clientX, y: e.clientY, on: true });
  };
  const justPicked = useRef(false);
  const up = (e: PointerEvent) => {
    if (!drag) return; const d = drag; setDrag(null);
    if (d.on) { const t = at(e); justPicked.current = true; setTimeout(() => (justPicked.current = false), 30); if (t >= 0 && t !== d.s) go(d.s, t, true); }
  };
  // A click selects squares; the pointer handlers above only pick up pieces and drag them.
  const click = (e: MouseEvent) => {
    if (promo || justPicked.current) return; const s = at(e as PointerEvent); if (s < 0) return;
    if (!q.onTap && can !== null && downSel.current !== s && mine(s) && sel === s) { downSel.current = s; return; }
    downSel.current = null; press(s);
  };
  const key = (e: KeyboardEvent) => {
    const k = e.key, c = cur ?? was.current ?? (flip ? 60 : 4), v = flip ? -1 : 1; let n = c;
    if (promo) { if (k === 'Escape') { e.stopPropagation(); shut(); } return; }
    if (k === 'ArrowUp') n = c + 8 * v; else if (k === 'ArrowDown') n = c - 8 * v; else if (k === 'ArrowLeft') n = c - v; else if (k === 'ArrowRight') n = c + v;
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (cur !== null) press(cur); else setCur(c); return; } else if (k === 'Escape') { setSel(null); return; } else return;
    e.preventDefault(); if (cur === null) { setCur(c); return; }
    if (n < 0 || n > 63 || (Math.abs(n - c) === 1 && n >> 3 !== c >> 3)) return; setCur(n);
  };
  const showCoords = q.coords ?? me?.set.coords ?? true, dots = me?.set.dots ?? true;
  const chk = real.king[real.turn] >= 0 && real.inCheck() ? real.king[real.turn] : -1;
  const lf = q.last ? sqOf(q.last) : -1, lt = q.last ? sqOf(q.last.slice(2)) : -1;
  const size = root.current?.getBoundingClientRect();
  const say = cur !== null ? `${sqName(cur)}, ${real.b[cur] ? pieceName(real.b[cur]) : 'empty'}${cur === sel ? ', picked up' : targets.includes(cur) ? ', you can move here' : ''}` : '';
  // Tells a screen reader what was just played.
  const told = lt >= 0 && real.b[lt] ? `${pieceName(real.b[lt])} from ${sqName(lf)} to ${sqName(lt)}${chk >= 0 ? ', check' : ''}` : '';
  return (
    <div class={`board-frame ${q.quiet ? 'quiet' : ''}`} style={{ '--sq-l': theme.l, '--sq-d': theme.d, '--edge': theme.edge }}>
      <div ref={root} data-fen={q.fen} class={`board ${drag?.on ? 'dragging' : ''} ${can !== null || q.onTap ? 'live' : ''}`} tabIndex={can !== null || q.onTap ? 0 : -1} role="application" aria-label={(q.label ?? 'Chess board') + '. Use the arrow keys to move around and Enter to choose.'}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} onClick={click} onKeyDown={key} onFocus={(e) => { if (cur === null && e.target === e.currentTarget && root.current?.matches(':focus-visible')) setCur(was.current ?? (flip ? 60 : 4)); }} onBlur={() => { was.current = cur; setCur(null); }}>
        {Array.from({ length: 64 }, (_, i) => {
          const s = flip ? (i >> 3) * 8 + (7 - (i & 7)) : (7 - (i >> 3)) * 8 + (i & 7); const nm = sqName(s), mk = q.marks?.[nm];
          return (
            <div key={s} data-sq={nm} class={`sq ${isLight(s) ? 'l' : 'd'} ${s === lf || s === lt ? 'last' : ''} ${s === sel ? 'sel' : ''} ${s === chk ? 'chk' : ''} ${mk ? 'mk-' + mk : ''} ${s === cur ? 'cur' : ''}`}>
              {showCoords && i >> 3 === 7 && <i class="cf">{nm[0]}</i>}{showCoords && (i & 7) === 0 && <i class="cr">{nm[1]}</i>}
              {q.rocks?.includes(nm) && <svg viewBox="0 0 100 100" class="rock"><path d="M14 82q-4-26 12-40 12-20 30-20 18 2 24 18 12 14 8 42z" fill="#8d97a8" stroke="#434c5e" stroke-width="4" stroke-linejoin="round" /><path d="M34 44q8-12 20-12" stroke="#c6cdd8" stroke-width="6" stroke-linecap="round" fill="none" /></svg>}
              {q.stars?.includes(nm) && <svg viewBox="0 0 24 24" class="star"><path d="M12 2.500l2.900 6 6.600.8-4.900 4.500 1.300 6.500L12 17.100 6.100 20.300l1.300-6.500L2.500 9.300l6.600-.8z" fill="#ffc93c" stroke="#b57a00" stroke-width="1.300" stroke-linejoin="round" /></svg>}
              {dots && targets.includes(s) && <b class={real.b[s] ? 'ring' : 'dot'} />}
            </div>
          );
        })}
        {list.map((o) => {
          const [x, y] = xy(o.s); const d = drag?.on && drag.s === o.s && size;
          return (
            <div key={o.key} class={`pc ${d ? 'held' : ''} ${noGlide.current === o.s ? 'snap' : ''}`} style={{ transform: d ? `translate(${drag!.x - size!.left - size!.width / 16}px, ${drag!.y - size!.top - size!.width / 10}px) scale(1.25)` : `translate(${x * 100}%, ${y * 100}%)` }}><Piece p={o.p} set={set} /></div>
          );
        })}
        {!!q.arrows?.length && (
          <svg class="arrows" viewBox="0 0 8 8" aria-hidden="true">
            {q.arrows.map((a) => {
              const [x1, y1] = xy(sqOf(a)).map((v) => v + 0.5), [x2, y2] = xy(sqOf(a.slice(2))).map((v) => v + 0.5); const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; const c = a.endsWith(':bad') ? '#e5484d' : a.endsWith(':good') ? '#1f9d63' : '#f08a00';
              const ex = x2 - ux * 0.42, ey = y2 - uy * 0.42;
              return <g key={a} opacity=".82"><path d={`M${x1 + ux * 0.36} ${y1 + uy * 0.36}L${ex} ${ey}`} stroke={c} stroke-width=".17" stroke-linecap="round" /><path d={`M${x2 - ux * 0.08} ${y2 - uy * 0.08}L${ex - uy * 0.24} ${ey + ux * 0.24}L${ex + uy * 0.24} ${ey - ux * 0.24}z`} fill={c} /></g>;
            })}
          </svg>
        )}
        {promo && (
          <div class="promo" onClick={(e) => { e.stopPropagation(); shut(); }} onPointerDown={(e) => e.stopPropagation()}>
            <div class="promo-box" role="dialog" aria-label="Choose a new piece"><p>Choose your new piece</p><div>{[5, 2, 4, 3].map((k, i) => <button key={k} ref={i ? undefined : (el) => el?.focus()} aria-label={NAMES[k]} onClick={(e) => { e.stopPropagation(); const u = promo + 'pnbrqk'[k - 1]; shut(); q.onMove?.(u); }}><Piece p={k + (g.turn ? 8 : 0)} set={set} /></button>)}</div></div>
          </div>
        )}
      </div>
      <span class="sr" aria-live="polite">{say}</span><span class="sr" aria-live="polite">{told}</span>
    </div>
  );
}
