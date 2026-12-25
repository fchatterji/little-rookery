import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Chess, sqName, sqOf, isLight, mTo, mPromo, type Color } from '../core/chess';
import { Piece, boardTheme } from './pieces';
import { BoardFx, prior, type Place } from './boardfx';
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
  /** The finger slides over the board from square to square, where squares are tapped. Says false where the way ends. */
  onSlide?: (sq: string) => boolean;
  /** A child who does not know yet that a piece is chosen first: it has tapped somewhere else. Where there are only a few pieces, they hop. */
  onLost?: () => void;
  /** They also hop when nothing happens for a while. */
  calls?: boolean;
  last?: string | null;
  arrows?: string[]; // "e2e4" or "e2e4:hint"
  marks?: Record<string, Mark | 'done'>;
  stars?: string[];
  rocks?: string[];
  /** Drawings on empty squares, by name of the square. */
  things?: Record<string, ComponentChildren>;
  /** The squares fall into place one after the other: the very first look at a board. */
  build?: boolean;
  onlyFrom?: string | null;
  label?: string;
  quiet?: boolean;
  coords?: boolean;
  theme?: string;
  set?: string;
  /** Where a piece that is new on the board comes from, and goes back to. */
  hand?: { current: Place | null };
  /** Where collected stars fly to. */
  jar?: { current: Place | null };
  /** Where a taken piece finds its place, so that it can fly there. */
  tray?: (p: number) => Element | null;
  /** Shows why this position is mate, without a move. */
  show?: boolean;
  /** The whole puzzle is solved: the big wave of light, and `solved` on the bus. 'helped' when it took more than one try. */
  solved?: 'clean' | 'helped' | null;
}
interface Sprite { key: number; p: number; s: number }
let nextKey = 1;
const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
export const pieceName = (p: number) => `${p > 8 ? 'black' : 'white'} ${NAMES[p & 7]}`;

/** Keep the same sprite for a piece that moved, so it can be shown moving. `fresh` means this is another position, not a move. */
function track(old: Sprite[], b: Uint8Array, last?: string | null): { list: Sprite[]; fresh: boolean } {
  const out: Sprite[] = [], left = [...old], need: { p: number; s: number }[] = [], lf = last ? sqOf(last) : -1, lt = last ? sqOf(last.slice(2)) : -1;
  for (let s = 0; s < 64; s++) if (b[s]) { const i = left.findIndex((o) => o.s === s && o.p === b[s]); if (i >= 0) out.push(left.splice(i, 1)[0]); else need.push({ p: b[s], s }); }
  const fresh = need.length > 4, far = (o: Sprite, n: { s: number }) => (o.s === lf && n.s === lt ? -1 : Math.hypot((o.s & 7) - (n.s & 7), (o.s >> 3) - (n.s >> 3)));
  for (const n of need) {
    let o: Sprite | undefined = fresh ? undefined : left.filter((x) => x.p === n.p).sort((x, y) => far(x, n) - far(y, n))[0];
    if (!o && !fresh && (n.s >> 3 === 7 || n.s >> 3 === 0)) o = left.find((x) => (x.p & 7) === 1 && x.p >> 3 === n.p >> 3 && Math.abs((x.s & 7) - (n.s & 7)) < 2 && Math.abs((x.s >> 3) - (n.s >> 3)) === 1);
    if (o) { left.splice(left.indexOf(o), 1); out.push({ key: o.key, p: n.p, s: n.s }); } else out.push({ key: nextKey++, ...n });
  }
  return { list: out.sort((a, b2) => a.key - b2.key), fresh };
}
const same = (a: Record<string, string>, b: Record<string, string>) => { const x = Object.keys(a); return x.length === Object.keys(b).length && x.every((k) => a[k] === b[k]); };

export function Board(q: BoardProps) {
  const me = useMe();
  const theme = boardTheme(q.theme ?? me?.board ?? 'meadow'), set = q.set ?? me?.pieces ?? 'storybook';
  const flip = !!q.flip, can = q.can ?? null;
  const root = useRef<HTMLDivElement>(null), low = useRef<HTMLDivElement>(null), high = useRef<HTMLDivElement>(null), fx = useRef<BoardFx | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [cur, setCur] = useState<number | null>(null); const was = useRef<number | null>(null); // where the keyboard was last
  const [promo, setPromo] = useState<string | null>(null);
  const [held, setHeld] = useState<number | null>(null); // the square of the piece that hangs on the finger
  const drag = useRef<{ id: number; s: number; key: number; x: number; y: number; on: boolean; r: DOMRect; touch: boolean } | null>(null);
  const before = useRef(useMemo(() => (q.quiet ? null : prior(flip)), [])), sprites = useRef<Sprite[]>(before.current?.list ?? []);
  const own = useRef(false), lifted = useRef<number | null>(null), marks = useRef<Record<string, string>>({}), stars = useRef<string[]>([]);
  const g = useMemo(() => { const c = new Chess(q.fen); for (const r of q.rocks ?? []) c.b[sqOf(r)] = c.turn ? 9 : 1; return c; }, [q.fen, q.rocks]);
  const real = useMemo(() => new Chess(q.fen), [q.fen]);
  const { list, fresh } = useMemo(() => { const t = track(sprites.current, real.b, q.last); sprites.current = t.list; return t; }, [real]);
  // While a new piece is chosen, the pawn already waits on its last square.
  const [pf, pt] = promo ? [sqOf(promo), sqOf(promo.slice(2))] : [-1, -1];
  if (!same(marks.current, q.marks ?? {})) marks.current = { ...q.marks }; if (stars.current.join() !== (q.stars ?? []).join()) stars.current = q.stars ?? [];

  const xy = (s: number): [number, number] => { const x = s & 7, y = s >> 3; return flip ? [7 - x, y] : [x, 7 - y]; };
  const keyOf = (s: number) => list.find((o) => o.s === s)?.key ?? -1;
  // The position is on the screen now. Whatever moves from here on is only for the eye.
  useLayoutEffect(() => { fx.current = new BoardFx(root.current!, low.current!, high.current!, before.current?.fx ?? null); return () => fx.current!.gone(); }, []);
  useLayoutEffect(() => {
    fx.current!.commit({ list: promo ? list.map((o) => (o.s === pf ? { ...o, s: pt } : o)) : list, xy, flip, pos: real, fresh, last: q.last, marks: marks.current, stars: stars.current, quiet: !!q.quiet, live: can !== null || !!q.onTap, busy: sel !== null || !!drag.current, up: lifted.current, own: own.current, hand: q.hand, jar: q.jar, tray: q.tray, solved: !!q.solved });
    own.current = false; point(-1);
  }, [list, flip, promo, marks.current, stars.current]);
  // Before the next touch can come in. An effect after painting would take away what a fast child has just picked up.
  const at0 = useRef(q.fen); useLayoutEffect(() => { if (at0.current === q.fen) return; at0.current = q.fen; setSel(null); setPromo(null); letGo(false); }, [q.fen]);
  useLayoutEffect(() => { if (can === null) { setSel(null); letGo(false); } }, [can]);
  useLayoutEffect(() => { lifted.current = sel === null || !targets.length ? null : keyOf(sel); /* one that cannot move sticks to the board */ fx.current!.settle(can !== null || !!q.onTap, sel !== null || held !== null || !!promo, lifted.current); });
  useLayoutEffect(() => { if (q.arrows?.length && !q.quiet) fx.current!.arrows(); }, [q.arrows?.join()]);
  useLayoutEffect(() => { if (q.show) fx.current!.show(); }, [q.show]);
  useLayoutEffect(() => { if (q.solved) fx.current!.won(q.last?.slice(2, 4) ?? null, q.solved === 'clean'); }, [q.solved]);

  const mine = (s: number) => real.b[s] > 0 && can !== null && (can === 'both' || real.b[s] >> 3 === can) && real.b[s] >> 3 === g.turn && (!q.onlyFrom || q.onlyFrom === sqName(s));
  const targets = useMemo(() => (sel === null ? [] : g.legal(sel).map(mTo)), [sel, g]);
  const at = (e: PointerEvent, box?: DOMRect) => {
    const r = box ?? root.current!.getBoundingClientRect(); if (!box) fx.current!.measured(r);
    const x = Math.floor(((e.clientX - r.left) / r.width) * 8), y = Math.floor(((e.clientY - r.top) / r.height) * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return -1; return flip ? y * 8 + (7 - x) : (7 - y) * 8 + x;
  };
  const go = (f: number, t: number) => {
    const ms = g.legal(f).filter((m) => mTo(m) === t); if (!ms.length) return false;
    own.current = true;
    if (mPromo(ms[0])) { setPromo(sqName(f) + sqName(t)); setSel(null); return true; }
    setSel(null); q.onMove?.(sqName(f) + sqName(t)); return true;
  };
  /** Closing the piece chooser gives the keyboard back to the board. */
  const shut = () => { setPromo(null); if (root.current?.contains(document.activeElement)) root.current.focus({ preventScroll: true }); };
  const refuse = (s: number, stuck = false) => { fx.current!.no(keyOf(s), stuck); sfx(stuck ? 'stuck' : 'nope'); };
  /** A piece is picked up. One that cannot go anywhere says so. */
  const pickedAt = useRef(0); const pick = (s: number) => { pickedAt.current = performance.now(); setSel(s); fx.current!.pick(keyOf(s)); if (g.legal(s).length) sfx('lift'); else refuse(s, true); };
  /** "Here I am!" Only where there is not much to choose from. */
  const call = () => { const L = list.filter((o) => mine(o.s) && g.legal(o.s).length); if (L.length < 4) L.forEach((o, i) => fx.current!.call(o.key, i * 130)); return L.length > 0 && L.length < 4; };
  const idle = useRef(call); idle.current = call; useEffect(() => { if (!q.calls || can === null || sel !== null) return; const T = [7000, 15000, 26000].map((t) => setTimeout(() => idle.current(), t)); return () => T.forEach(clearTimeout); }, [q.calls, can, sel, q.fen]);
  const press = (s: number) => {
    fx.current!.touch(); if (q.onTap) { q.onTap(sqName(s)); return; }
    if (can === null) return;
    if (sel !== null && go(sel, s)) return;
    if (sel === null && !mine(s)) { if (call()) sfx('lift'); q.onLost?.(); return; }
    if (mine(s)) { if (sel === s) { setSel(null); sfx('put'); } else pick(s); } else { if (sel !== null) refuse(sel); setSel(null); }
  };
  const downSel = useRef<number | null>(null), justPicked = useRef(false);
  const down = (e: PointerEvent) => {
    justPicked.current = false; // a new touch, so its click counts
    if (promo || (e.button ?? 0) > 0) return;
    // One finger plays. A second one, or the palm of the hand, must not take the piece away from the first.
    if (drag.current) { if (!e.isPrimary) return; letGo(false); }
    const s = at(e); if (s < 0) return; fx.current!.touch();
    if (q.onSlide) { slid.current = { id: e.pointerId, s, on: false }; return; }
    if (q.onTap || can === null) return;
    if (mine(s)) {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); if (s !== sel) { e.preventDefault(); downSel.current = null; pick(s); }
      drag.current = { id: e.pointerId, s, key: keyOf(s), x: e.clientX, y: e.clientY, on: false, r: fx.current!.box!, touch: e.pointerType !== 'mouse' };
    }
  };
  /** Lights up the piece or the square under the pointer, without drawing the board again. */
  const aimed = useRef<{ s: number; el: Element | null }>({ s: -1, el: null });
  const point = (s: number) => {
    if (aimed.current.s === s) return; aimed.current.el?.removeAttribute('data-near'); let el: Element | null = null;
    if (s >= 0 && can !== null && !q.onTap) el = targets.includes(s) ? root.current!.querySelector(`[data-sq=${sqName(s)}]`) : !drag.current && mine(s) && s !== sel ? root.current!.querySelector(`[data-k="${keyOf(s)}"]`) : null;
    el?.setAttribute('data-near', ''); aimed.current = { s, el }; const t = s >= 0 && drag.current?.on && targets.includes(s) ? keyOf(s) : -1; fx.current!.scare(t < 0 ? null : t);
  };
  /** Sliding begins on a square and goes on for as long as the squares are the right ones. */
  const slid = useRef<{ id: number; s: number; on: boolean } | null>(null);
  const slide = (e: PointerEvent) => { const d = slid.current!, s = at(e, fx.current!.box ?? undefined); if (s === d.s) return; if (!d.on) { d.on = true; justPicked.current = true; if (!q.onSlide!(sqName(d.s))) { slid.current = null; return; } } d.s = s; if (s < 0 || !q.onSlide!(sqName(s))) slid.current = null; };
  const move = (e: PointerEvent) => {
    if (slid.current?.id === e.pointerId) return slide(e);
    const d = drag.current; if (!d) { if (e.pointerType === 'mouse') point(at(e)); return; } if (d.id !== e.pointerId) return;
    const w = d.r.width / 8, to: [number, number] = [(e.clientX - d.r.left) / w - 0.5, (e.clientY - d.r.top) / w - 0.8];
    if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return; d.on = true; fx.current!.hold(d.key, to, d.r, d.touch); setHeld(d.s); }
    fx.current!.drag(to); point(at(e, d.r)); // measuring again for every step of the finger would cost a layout each time
  };
  /** The hand opens. `refused`: it cannot go there. `away`: it was let go somewhere else than where it stood. */
  function letGo(refused: boolean, away = false) { const d = drag.current; if (!d) return; drag.current = null; point(-1); if (d.on) { setHeld(null); fx.current!.release(refused, away); } }
  const up = (e: PointerEvent) => {
    slid.current = null; if (q.onSlide && justPicked.current) { setTimeout(() => (justPicked.current = false), 30); return; }
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    if (!d.on) { drag.current = null; return; }
    const t = at(e); justPicked.current = true; setTimeout(() => (justPicked.current = false), 30);
    const tried = t >= 0 && t !== d.s, ok = tried && go(d.s, t); if (tried && !ok) sfx('nope'); else if (!tried) sfx('put'); letGo(tried && !ok, tried);
  };
  // A click selects squares; the pointer handlers above only pick up pieces and drag them.
  const click = (e: MouseEvent) => {
    if (promo || justPicked.current) return; const s = at(e as PointerEvent); if (s < 0) return;
    if (!q.onTap && can !== null && downSel.current !== s && mine(s) && sel === s) { downSel.current = s; return; }
    if (sel === s && performance.now() - pickedAt.current < 400) return; // children tap twice; that picks it up, not up and down again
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
  const say = cur !== null ? `${sqName(cur)}, ${real.b[cur] ? pieceName(real.b[cur]) : 'empty'}${cur === sel ? ', picked up' : targets.includes(cur) ? ', you can move here' : ''}` : '';
  // Tells a screen reader what was just played.
  const told = lt >= 0 && real.b[lt] ? `${pieceName(real.b[lt])} from ${sqName(lf)} to ${sqName(lt)}${chk >= 0 ? ', check' : ''}` : '';
  return (
    <div class={`board-frame ${q.quiet ? 'quiet' : ''}`} style={{ '--sq-l': theme.l, '--sq-d': theme.d, '--edge': theme.edge, '--on-d': theme.id === 'night' ? '#fff' : undefined }}>
      <div ref={root} data-fen={q.fen} class={`board ${can !== null || q.onTap ? 'live' : ''} ${q.build ? 'build' : ''}`} tabIndex={can !== null || q.onTap ? 0 : -1} role="application" aria-label={(q.label ?? 'Chess board') + '. Use the arrow keys to move around and Enter to choose.'}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => { slid.current = null; if (drag.current?.id === e.pointerId) letGo(false); }} onPointerLeave={() => { if (!drag.current) point(-1); }} onClick={click} onKeyDown={key} onFocus={(e) => { if (cur === null && e.target === e.currentTarget && root.current?.matches(':focus-visible')) setCur(was.current ?? (flip ? 60 : 4)); }} onBlur={() => { was.current = cur; setCur(null); }}>
        {Array.from({ length: 64 }, (_, i) => {
          const s = flip ? (i >> 3) * 8 + (7 - (i & 7)) : (7 - (i >> 3)) * 8 + (i & 7); const nm = sqName(s), mk = q.marks?.[nm];
          return (
            <div key={s} data-sq={nm} class={`sq ${isLight(s) ? 'l' : 'd'} ${s === lf || s === lt ? 'last' : ''} ${s === sel ? 'sel' : ''} ${s === chk ? 'chk' : ''} ${mk ? 'mk-' + mk : ''} ${s === cur ? 'cur' : ''} ${q.things?.[nm] ? 'holds' : ''}`} style={q.build ? { '--w': (i & 7) + (i >> 3) } : undefined}>
              {showCoords && i >> 3 === 7 && <i class="cf">{nm[0]}</i>}{showCoords && (i & 7) === 0 && <i class="cr">{nm[1]}</i>}
              {q.things?.[nm]}
              {q.rocks?.includes(nm) && <svg viewBox="0 0 100 100" class="rock"><path d="M14 82q-4-26 12-40 12-20 30-20 18 2 24 18 12 14 8 42z" fill="#8d97a8" stroke="#434c5e" stroke-width="4" stroke-linejoin="round" /><path d="M34 44q8-12 20-12" stroke="#c6cdd8" stroke-width="6" stroke-linecap="round" fill="none" /></svg>}
              {q.stars?.includes(nm) && <svg viewBox="0 0 24 24" class="star"><path d="M12 2.500l2.900 6 6.600.8-4.900 4.500 1.300 6.500L12 17.100 6.100 20.300l1.300-6.500L2.500 9.300l6.600-.8z" fill="#ffc93c" stroke="#b57a00" stroke-width="1.300" stroke-linejoin="round" /></svg>}
              {dots && targets.includes(s) && <b class={real.b[s] ? 'ring' : 'dot'} style={{ '--d': Math.max(Math.abs((s & 7) - (sel! & 7)), Math.abs((s >> 3) - (sel! >> 3))) }} />}
            </div>
          );
        })}
        <div class="low" ref={low} />
        {list.map((o) => { const [x, y] = xy(o.s === pf ? pt : o.s); return (
          <div key={o.key} data-k={o.key} class={`pc ${o.s === held ? 'held' : ''} ${o.s === sel && targets.length ? 'up' : ''} ${o.s === pt ? 'under' : ''}`} style={{ transform: `translate(${x * 100}%, ${y * 100}%)` }}><i class="sh" /><div class="bd"><Piece key={o.p} p={o.p} set={set} bare /></div></div>); })}
        {!!q.arrows?.length && <div class="arrows" aria-hidden="true">{q.arrows.map((a, i) => <Arrow key={a + flip} from={xy(sqOf(a))} to={xy(sqOf(a.slice(2)))} kind={a.slice(5)} i={i} />)}</div>}
        <div class="high" ref={high} />
        {promo && (
          <div class="promo" onClick={(e) => { e.stopPropagation(); shut(); }} onPointerDown={(e) => e.stopPropagation()}>
            <div class="promo-box" role="dialog" aria-label="Choose a new piece"><p>Choose your new piece</p><div>{[5, 2, 4, 3].map((k, i) => <button key={k} ref={i ? undefined : (el) => el?.focus()} aria-label={NAMES[k]} style={{ '--i': i }} onClick={(e) => { e.stopPropagation(); const u = promo + 'pnbrqk'[k - 1]; own.current = true; shut(); q.onMove?.(u); }}><Piece p={k + (g.turn ? 8 : 0)} set={set} /></button>)}</div></div>
          </div>
        )}
      </div>
      <span class="sr" aria-live="polite">{say}</span><span class="sr" aria-live="polite">{told}</span>
    </div>
  );
}
/** An arrow that is painted from its start to its tip. Only its parts slide, so it costs nothing to show. */
function Arrow({ from: [x, y], to: [x2, y2], kind, i }: { from: [number, number]; to: [number, number]; kind: string; i: number }) {
  const L = Math.hypot(x2 - x, y2 - y);
  return <div class={`arw ${kind}`} style={{ left: `${(x + 0.5) * 12.5}%`, top: `${(y + 0.5) * 12.5}%`, transform: `rotate(${Math.atan2(y2 - y, x2 - x)}rad)`, '--len': (L - 0.78) * 12.5, '--i': i }}><div><div class="ink"><svg viewBox="0 0 100 38" preserveAspectRatio="none"><path d="M1 21q3-7 14-8 30-3 85-4v20q-52-1-84-3Q3 26 1 21z" stroke="none" /></svg></div><svg class="nib" viewBox="0 0 34 48"><path d="M4 4q13 9 27 20Q17 34 4 44 9 24 4 4z" /></svg></div></div>;
}
