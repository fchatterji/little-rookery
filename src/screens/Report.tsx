// The page for the parents: two minutes to read, one thing or two to do. The sentences come from core/report.ts.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Btn } from '../ui/common';
import { boardTheme, Piece } from '../ui/pieces';
import { BOTS } from '../content/bots';
import { LESSONS, RANKS } from '../content/lessons';
import { Chess } from '../core/chess';
import { byId, isRiddle, type Puzzle } from '../core/library';
import { dayName, ownExample, puzzleExample, reportOf, type Example, type Fact } from '../core/report';
import { sfx } from '../core/sound';
import { streak, updateSave, type Profile } from '../state/store';
import '../styles/report.css';

/** A small board that also prints: the position, and one arrow for the better move. */
function Diagram({ x, p }: { x: Example; p: Profile }) {
  const g = new Chess(x.fen), T = boardTheme(p.board), at = (s: number) => (x.flip ? [7 - (s & 7), s >> 3] : [s & 7, 7 - (s >> 3)]), sq = (t: string) => at(t.charCodeAt(0) - 97 + (+t[1] - 1) * 8).map((v) => v * 10 + 5);
  const [a, b] = [sq(x.u), sq(x.u.slice(2))], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], tip = [b[0] - u[0] * 1.6, b[1] - u[1] * 1.6], neck = [tip[0] - u[0] * 4, tip[1] - u[1] * 4], side = [-u[1] * 2.7, u[0] * 2.7];
  return <div class="diagram" role="img" aria-label="The position on the board, with an arrow for the better move" style={{ '--edge': T.edge }}><svg viewBox="0 0 80 80">{Array.from({ length: 64 }, (_, i) => <rect x={(i & 7) * 10} y={(i >> 3) * 10} width="10.05" height="10.05" fill={((i & 7) + (i >> 3)) % 2 ? T.d : T.l} />)}</svg>
    {[...g.b].map((k, s) => { if (!k) return null; const [c, r] = at(s); return <span key={s} style={{ left: `${c * 12.5}%`, top: `${r * 12.5}%` }}><Piece p={k} set={p.pieces} /></span>; })}
    <svg viewBox="0 0 80 80" class="way">{['#22304a', '#ffa62b'].map((c, i) => <path key={c} stroke={c} fill={c} stroke-width={i ? 1.7 : 3.4} d={`M${a[0] + u[0] * 2} ${a[1] + u[1] * 2}L${neck[0]} ${neck[1]}M${tip[0]} ${tip[1]}L${neck[0] + side[0]} ${neck[1] + side[1]}L${neck[0] - side[0]} ${neck[1] - side[1]}z`} />)}</svg></div>;
}
const Facts = ({ of }: { of: Fact[] }) => <ul class="points">{of.map((f) => <li key={f.b}><b>{f.b}.</b> {f.t}</li>)}</ul>;

export function Report({ p }: { p: Profile }) {
  const own = useMemo(() => ownExample(p), [p.mine]), [other, setOther] = useState<Example | null>(null);
  useEffect(() => { if (own || !p.missed.length) return; let on = true; byId(p.missed.slice(0, 30)).then((L) => { if (on) setOther(puzzleExample(p, L.filter((x): x is Puzzle => !isRiddle(x)))); }, () => {}); return () => { on = false; }; }, [!own]);
  const x = own ?? other, r = reportOf(p, x), most = Math.max(20, ...r.weeks.map((w) => w.mins)), weeks = r.weeks.length > 1 && r.weeks.some((w) => w.mins > 0), acc = p.games.filter((g) => g.accuracy !== undefined).slice(0, 5), top = [...BOTS].reverse().find((b) => p.bots[b.id]?.[0]), rank = [...RANKS].reverse().find((t) => p.tests[t.id]);
  return <section class="panel report"><header><div><h2>How {p.name} is doing</h2><small>{dayName(new Date())}</small></div><Btn kind="soft" onClick={() => window.print()}>Print</Btn></header>
    <p class="lead">{r.now} {r.stands}</p>
    {r.early && <p class="note">It is too early to say much. After a few lessons and a game or two, this page shows what goes well and what is hard.</p>}
    <div class="report-cols"><section><h3>What {p.name} has learned</h3><p>{r.learned.t}</p>{r.learned.list.length > 0 && <Facts of={r.learned.list} />}</section>
      {!r.early && <section><h3>What goes well</h3>{r.well.length ? <Facts of={r.well} /> : <p>There is not enough to say here yet. More puzzles and games will show it.</p>}</section>}</div>
    {!r.early && <section><h3>What is hard right now</h3>{r.hard.length > 0 && <Facts of={r.hard} />}{x ? <div class="case"><Diagram x={x} p={p} /><div><h4>{x.head}</h4><p>{x.text}</p>{x.pip && <p class="pip-says">Pip tells {p.name}: "{x.pip}"</p>}<p>Nobody sees everything. Looking at it again together, without hurry, is the best use of it.</p></div></div> : !r.hard.length && <p>Nothing stands out. That is a good sign, or it is too early to tell.</p>}</section>}
    <section><h3>{r.tips.length > 1 ? 'Two things to do together this week' : 'One thing to do together this week'}</h3><ol class="tips">{r.tips.map((t) => <li key={t.b}><div><b>{t.b}</b><p>{t.t}</p><p class="ask">A good question: "{t.ask}"</p></div><a class="btn main" href={`#${t.to}`} onClick={() => { sfx('tap'); updateSave((s) => { s.active = p.id; }); }}><span>{t.go}</span></a></li>)}</ol><p class="muted">Ten minutes are plenty. If {p.name} does not feel like it, another day is just as good.</p></section>
    {weeks && <section><h3>The last weeks</h3><table class="weeks"><caption class="sr">Minutes played and what was done, week by week</caption><tbody>{r.weeks.map((w) => <tr key={w.name} title={`${w.name}: ${w.mins} minutes. ${w.what}`}><th scope="row">{w.name}</th><td class="long"><div><span><i style={{ width: `${(w.mins / most) * 100}%` }} /></span><b>{w.mins} min</b></div></td><td>{w.what}</td></tr>)}</tbody></table>{r.trend && <p>{r.trend}</p>}</section>}
    <details><summary>All the numbers</summary><dl><div><dt>Lessons finished</dt><dd>{Object.keys(p.lessons).length} of {LESSONS.length}</dd></div><div><dt>Highest test passed</dt><dd>{rank?.name ?? 'None yet'}</dd></div><div><dt>Puzzle score</dt><dd>{p.rating}</dd></div><div><dt>Solved at the first try</dt><dd>{p.tried ? `${p.solved} of ${p.tried} puzzles` : 'No puzzles yet'}</dd></div><div><dt>Strongest friend beaten</dt><dd>{top ? `${top.name}, level ${top.level}` : 'None yet'}</dd></div>{acc.length > 0 && <div><dt>Careful moves in recent games</dt><dd>{Math.round(acc.reduce((n, g) => n + g.accuracy!, 0) / acc.length)}%</dd></div>}<div><dt>Days in a row</dt><dd>{streak(p)} now, best {p.bestStreak}</dd></div></dl></details>
    <p class="muted tiny-print">All of this stays on this device. Nobody else can see it, and nobody is compared with other children.</p></section>;
}
