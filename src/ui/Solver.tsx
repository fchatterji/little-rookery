import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Board } from './Board';
import { Btn } from './common';
import { guide, Side, useLanded, useWish } from './stage';
import { calm } from '../anim/loop';
import { perform } from '../anim/actor';
import { Chess, gameEnd, mFrom, sqOf, type Color } from '../core/chess';
import { sfx } from '../core/sound';
import { THEMES } from '../content/themes';
import type { Puzzle } from '../core/library';
import type { Mark } from '../content/lesson-types';
import { whyNot, whyRight, clue, retell, NAMES } from '../core/explain';
import { OPENING_MOVE, REPLY, LOOK, LAND, answerMs } from '../core/pace';

export function moveSound(g: Chess) { const l = g.stack[g.stack.length - 1]; sfx(g.inCheck() ? 'check' : l?.cap ? 'capture' : 'move'); }
const PRAISE = ['Brilliant!', 'You found it!', 'Super move!', 'Yes! Great looking.', 'Wonderful!', 'That is the one!'];
const NOPE = ['Not quite. Look again!', 'Hmm, there is something better.', 'Good try! What else could you do?'];
/** What the child is asked to do. An easy puzzle says what there is to find, a hard one leaves that to the child. */
export function goalOf(p: Puzzle) {
  const t = p.themes, n = p.moves.length / 2; if (/[abc]/.test(t)) return n === 1 ? 'Find the checkmate!' : `Checkmate in ${['', 'one', 'two', 'three', 'four'][n] ?? n} moves!`;
  if (p.rating >= 1100) return 'Find the best move!'; return t[0] === 'd' ? 'Something is free to take!' : t[0] === 'r' ? 'You are in trouble. Save yourself!' : t.includes('p') ? 'Help your pawn become a queen!' : /[st]/.test(t[0]) ? 'Find the best move!' : 'Find a way to win something!';
}

type Phase = 'wait' | 'think' | 'wrong' | 'shown' | 'done';
/** Plays through one puzzle. onDone gets the number of mistakes and hints used. With `once` a wrong move ends it, and the right one is shown. */
export function Solver({ p, onDone, fast, once, title, side, noHint, who }: { /** The friend who helps. Pip when there is none. */ who?: string; noHint?: boolean; once?: boolean; p: Puzzle; onDone: (r: { mistakes: number; hints: number }) => void; fast?: boolean; title?: string; side?: preact.ComponentChildren }) {
  const me = (p.fen.split(' ')[1] === 'w' ? 1 : 0) as Color; // the opponent moves first
  const [st, set] = useState({ fen: p.fen, last: null as string | null, i: 0, phase: 'wait' as Phase });
  const [msg, setMsg] = useState(''), [arrow, setArrow] = useState<string[]>([]), [look, setLook] = useState<string | null>(null), [ghost, setGhost] = useState<string | null>(null), [marks, setMarks] = useState<Record<string, Mark>>({}), [tour, setTour] = useState<number | null>(null), [level, setLevel] = useState(0);
  const tally = useRef({ mistakes: 0, hints: 0 }), g = useRef(new Chess(p.fen)), T = useRef<number[]>([]), back = useRef<() => void>(() => {}), quick = useRef<string | null>(null), owed = useRef<(() => void) | null>(null);
  const later = (f: () => void, ms: number) => { T.current.push(window.setTimeout(f, ms)); }, stop = () => { T.current.forEach(clearTimeout); T.current = []; };
  const theme = p.themes.split('').find((c) => c !== 'z');
  /** The position in which the child had to find the first move, and the whole answer from there. */
  const start = useMemo(() => { const c = new Chess(p.fen); c.play(p.moves[0]); return c; }, [p.id]);
  const scenes = useMemo(() => (tour === null ? [] : retell(start, quick.current ? [quick.current] : p.moves.slice(1))), [tour === null, p.id]);
  useEffect(() => {
    g.current = new Chess(p.fen); tally.current = { mistakes: 0, hints: 0 }; quick.current = null; setMsg(''); setArrow([]); setLook(null); setGhost(null); setMarks({}); setTour(null); setLevel(0);
    set({ fen: p.fen, last: null, i: 0, phase: 'wait' });
    later(() => { g.current.play(p.moves[0]); moveSound(g.current); set({ fen: g.current.fen(), last: p.moves[0], i: 1, phase: 'think' }); }, once ? 600 : fast ? 350 : OPENING_MOVE);
    // Somebody who leaves before the praise has still solved it.
    return () => { stop(); owed.current?.(); owed.current = null; };
  }, [p.id]);
  const wrong = (u: string) => {
    const c = g.current, want = p.moves[st.i], bad = c.fen(); moveSound(c); c.undo(); const from = c.fen(); tally.current.mistakes++; const n = tally.current.mistakes;
    set({ ...st, fen: bad, phase: 'wrong' }); setGhost(u); setArrow([]); setLook(null); later(() => sfx('oops'), 120);
    if (once) { later(() => { set({ ...st, fen: from, phase: 'shown' }); setGhost(null); setArrow([want.slice(0, 4) + ':good']); setMsg(whyRight(c, p.moves.slice(st.i))?.say ?? ''); onDone({ ...tally.current }); }, LOOK); return; }
    back.current = () => { stop(); set({ ...st, fen: from, phase: 'think' }); setGhost(null); setMarks({}); setArrow(n >= 3 ? [want.slice(0, 4)] : []); if (n >= 2) setLook(want.slice(0, 2)); };
    if (fast) { later(back.current, 450); later(() => onDone({ ...tally.current }), 460); return; }
    setMsg('Hmm, wait and see...');
    later(() => {
      const end = new Chess(bad), stale = gameEnd(end)?.reason === 'stalemate', why = stale ? null : whyNot(c, u, { want, mate: /[abc]/.test(p.themes) });
      const say = stale ? 'Careful, that is stalemate! The king is not in check and cannot move, so nobody wins.' : why?.say ?? (n > 1 ? `Not that one. ${clue(c, p.moves.slice(st.i)) ?? ''}`.trim() : NOPE[Math.floor(Math.random() * NOPE.length)]); setMsg(say);
      if (!why) { later(back.current, stale ? answerMs(say) : LOOK); return; }
      // Then show on the board what the other side would do.
      later(() => { if (!end.play(why.reply)) return back.current(); moveSound(end); set({ ...st, fen: end.fen(), phase: 'wrong' }); setGhost(why.reply); setMarks({ [why.reply.slice(2, 4)]: 'bad' }); later(back.current, answerMs(say)); }, LOOK - LAND);
    }, LAND);
  };
  const move = (u: string) => {
    if (st.phase !== 'think') return;
    const c = g.current, before = new Chess(c.fen()); if (!c.play(u)) return;
    const mate = gameEnd(c)?.reason === 'checkmate'; if (u !== p.moves[st.i] && !mate) return wrong(u);
    moveSound(c); setArrow([]); setLook(null); setLevel(0);
    if (mate || st.i >= p.moves.length - 1) {
      set({ fen: c.fen(), last: u, i: st.i, phase: 'done' }); later(() => sfx('good'), 130); const other = u !== p.moves[st.i]; if (other && st.i === 1) quick.current = u;
      if (!fast) { const done = { ...tally.current }; owed.current = () => onDone(done); later(() => { const w = other ? whyRight(before, [u]) : whyRight(start, p.moves.slice(1)), here = w && (other || w.at === st.i - 1); setMsg(`${PRAISE[Math.floor(Math.random() * PRAISE.length)]} ${w?.say ?? 'That was the best move by far.'}`); if (here) { setArrow(w.arrows ?? []); setMarks(w.marks ?? {}); } owed.current?.(); owed.current = null; }, LAND); }
      else later(() => onDone({ ...tally.current }), once ? 650 : 380);
      return;
    }
    const left = (p.moves.length - 1 - st.i) / 2; set({ fen: c.fen(), last: u, i: st.i, phase: 'wait' }); setMsg(left === 1 ? 'Yes! One more move.' : 'Yes! Keep going.'); if (!fast && !calm()) later(() => perform(guide(), 'nod'), LAND);
    later(() => { const r = p.moves[st.i + 1]; c.play(r); moveSound(c); set({ fen: c.fen(), last: r, i: st.i + 2, phase: 'think' }); }, once ? 500 : fast ? 300 : REPLY);
  };
  const wish = useWish(st.phase === 'think', () => hint());
  const hint = () => {
    if (st.phase !== 'think') return wish();
    const w = p.moves[st.i], it = NAMES[g.current.b[mFrom(g.current.find(w)!)] & 7]; tally.current.hints++; setLevel(level + 1);
    if (!level && !look) setMsg(clue(g.current, p.moves.slice(st.i)) ?? (theme ? THEMES[theme].tip : 'Look at every check, and at everything you can take.'));
    else if (level < 2 && !look) { setLook(w.slice(0, 2)); setMsg(`Your ${it} can do it. Where should it go?`); }
    else { setLook(w.slice(0, 2)); setArrow([w.slice(0, 4)]); setMsg(`The ${it} goes to ${w.slice(2, 4)}. Can you see why?`); }
  };
  const told = useLanded(st.phase === 'done'), asks = st.phase === 'think' || st.phase === 'wait' || (st.phase === 'done' && !told);
  const turn = `${me ? 'Black' : 'White'} to move. ${title ?? goalOf(p)}`, s = tour ? scenes[tour - 1] : null;
  const shown = tour === null ? st : { fen: s?.fen ?? start.fen(), last: s?.last ?? p.moves[0] }, spot: Record<string, Mark> = tour !== null ? s?.marks ?? {} : ghost && st.phase === 'wrong' ? (Object.keys(marks).length ? marks : { [ghost.slice(2, 4)]: 'bad' }) : look ? { [look]: 'look' } : st.phase === 'done' && st.last ? { ...marks, [st.last.slice(2, 4)]: 'good' } : {};
  const text = tour !== null ? s?.say ?? `Here it was your turn. ${title ?? goalOf(p)}` : msg || turn;
  return (
    <div class="duo solver">
      <Board fen={shown.fen} flip={me === 1} can={st.phase === 'think' ? me : null} onMove={move} last={tour === null ? ghost ?? st.last : shown.last} arrows={tour !== null ? s?.arrows ?? [] : arrow} marks={spot} solved={st.phase === 'done' ? (tally.current.mistakes || tally.current.hints ? 'helped' : 'clean') : null} label="Puzzle board" />
      <Side at={arrow[0] && st.phase !== 'done' ? arrow[0].slice(2, 4) : look ?? undefined} few={!fast && (asks || st.phase === 'wrong')} class={fast || !told ? '' : tour === null ? 'solved' : 'solved again'} who={who} text={fast ? undefined : text} q={st.phase === 'think' && !!msg && turn} mood={st.phase === 'done' ? 'cheer' : st.phase === 'wrong' || st.phase === 'shown' ? 'oops' : 'think'}>
        {fast && <p class={`turn ${me ? 'b' : 'w'}`}>{st.phase === 'shown' ? 'This was the move' : <><i />{me ? 'Black' : 'White'} to move</>}</p>}
        {fast && st.phase === 'shown' && msg && <p class="because">{msg}</p>}
        {side}
        {!fast && st.phase === 'wrong' && <div class="row"><Btn icon="again" onClick={() => back.current()}>Try again</Btn></div>}
        {!fast && !noHint && asks && <div class="row"><Btn kind="soft" icon="hint" disabled={!!arrow.length} onClick={hint}>{arrow.length ? 'Your move!' : ['Hint', 'Which piece?', 'Show me'][Math.min(2, look ? 2 : level)]}</Btn></div>}
        {!fast && told && (tour === null ? <div class="row"><Btn kind="plain" icon="eye" onClick={() => setTour(0)}>See it again</Btn></div>
          : <div class="row steps"><Btn kind="soft" icon="back" label="One step back" disabled={!tour} onClick={() => setTour(tour - 1)} /><span class="found">{tour ? `${tour} of ${scenes.length}` : 'Start'}</span><Btn kind="soft" icon="next" label="One step on" disabled={tour >= scenes.length} onClick={() => setTour(tour + 1)} /></div>)}
      </Side>
    </div>
  );
}
