// A corner of a board, as a small picture: only the squares where the trick happens, with an arrow for what it does.
import { useMemo } from 'preact/hooks';
import { Chess, sqOf } from '../core/chess';
import { whyRight } from '../core/explain';
import type { Trick } from '../content/tricks';
import { useMe } from '../state/store';
import { Piece, boardTheme } from './pieces';

const X = (s: number) => s & 7, Y = (s: number) => 7 - (s >> 3);
export function Cutout({ trick: t }: { trick: Trick }) {
  const p = useMe(), T = boardTheme(p.board), { g, arrows, x0, y0, n } = useMemo(() => {
    const g = new Chess(t.fen), why = whyRight(g, t.demo), mate = why?.code === 'mate', give = why?.code === 'gift'; let to = t.demo[0];
    // A checkmate is shown as it ends, something that is given away before it goes, everything else after its first move.
    const upto = give ? 0 : mate ? t.demo.length : why?.arrows?.some((a) => a.startsWith(to.slice(2, 4)) || !a.startsWith(to.slice(0, 2))) && t.demo.length < 6 ? (why?.at ?? 0) + 1 : 0; for (let i = 0; i < upto; i++) { g.play(t.demo[i]); to = t.demo[i]; }
    let arrows = (give ? [] : why?.arrows)?.filter((a) => a.endsWith(':good')).map((a) => a.slice(0, 4)).filter((a) => g.b[sqOf(a)]) ?? []; if (!arrows.length) arrows = [(t.demo[upto] ?? to).slice(0, 4)];
    const see = [...arrows.flatMap((a) => [sqOf(a), sqOf(a.slice(2))]), ...(why?.marks && !give ? Object.keys(why.marks).map(sqOf) : [])], xs = see.map(X), ys = see.map(Y), n = Math.max(4, Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1), at = (v: number[]) => Math.max(0, Math.min(8 - n, Math.round((Math.min(...v) + Math.max(...v) + 1 - n) / 2)));
    return { g, arrows, x0: at(xs), y0: at(ys), n };
  }, [t]);
  const u = 100 / n, pos = (s: number) => ({ left: `${(X(s) - x0) * u}%`, top: `${(Y(s) - y0) * u}%`, width: `${u}%`, height: `${u}%` }), c = (s: number) => [(X(s) - x0 + 0.5) * u, (Y(s) - y0 + 0.5) * u];
  return <span class="cutout" style={{ background: T.l, '--edge': T.edge }} aria-hidden="true">
    <svg viewBox={`0 0 ${n} ${n}`} shape-rendering="crispEdges">{Array.from({ length: n * n }, (_, k) => ((k % n) + Math.floor(k / n) + x0 + y0) % 2 ? <rect key={k} x={k % n} y={Math.floor(k / n)} width="1.02" height="1.02" fill={T.d} /> : null)}</svg>
    <svg viewBox="0 0 100 100">{arrows.map((a) => { const [x1, y1] = c(sqOf(a)), [x2, y2] = c(sqOf(a.slice(2))), d = Math.hypot(x2 - x1, y2 - y1), [ex, ey] = [(x2 - x1) / d, (y2 - y1) / d], h = 15, gap = g.b[sqOf(a.slice(2))] ? u * 0.34 : 2; return <g key={a}><path d={`M${x1} ${y1}L${x2 - ex * (h + gap - 2)} ${y2 - ey * (h + gap - 2)}`} stroke="#ff9d2e" stroke-width="7" stroke-linecap="round" /><path d={`M${x2 - ex * gap} ${y2 - ey * gap}L${x2 - ex * (h + gap) - ey * 10} ${y2 - ey * (h + gap) + ex * 10}L${x2 - ex * (h + gap) + ey * 10} ${y2 - ey * (h + gap) - ex * 10}z`} fill="#ff9d2e" stroke="#ff9d2e" stroke-width="2" stroke-linejoin="round" /></g>; })}</svg>
    {[...g.b].map((k, s) => (k && X(s) >= x0 && X(s) < x0 + n && Y(s) >= y0 && Y(s) < y0 + n ? <span key={s} style={pos(s)}><Piece p={k} set={p.pieces} /></span> : null))}</span>;
}
