import { useEffect, useRef, useState } from 'preact/hooks';
import { Board } from './Board';
import { Btn, Pip } from './common';
import { Chess, gameEnd, type Color } from '../core/chess';
import { sfx } from '../core/sound';
import { THEMES } from '../content/themes';
import type { Puzzle } from '../core/library';
import { OPENING_MOVE, REPLY, LOOK } from '../core/pace';

export function moveSound(g: Chess) { const l = g.stack[g.stack.length - 1]; sfx(g.inCheck() ? 'check' : l?.cap ? 'capture' : 'move'); }
const PRAISE = ['Brilliant!', 'You found it!', 'Super move!', 'Yes! Great looking.', 'Wonderful!', 'That is the one!'];
const NOPE = ['Not quite. Look again!', 'Hmm, there is something better.', 'Good try! Look at every check and every capture.', 'Almost. What else could you do?'];

/** Plays through one puzzle. onDone gets the number of mistakes and hints used. With `once` a wrong move ends it, and the right one is shown. */
export function Solver({ p, onDone, fast, once, title, side, noHint }: { noHint?: boolean; once?: boolean; p: Puzzle; onDone: (r: { mistakes: number; hints: number }) => void; fast?: boolean; title?: string; side?: preact.ComponentChildren }) {
  const me = (p.fen.split(' ')[1] === 'w' ? 1 : 0) as Color; // the opponent moves first
  const [st, set] = useState({ fen: p.fen, last: null as string | null, i: 0, phase: 'wait' as 'wait' | 'think' | 'wrong' | 'shown' | 'done' });
  const [msg, setMsg] = useState(''), [arrow, setArrow] = useState<string[]>([]), [look, setLook] = useState<string | null>(null), [ghost, setGhost] = useState<string | null>(null);
  const tally = useRef({ mistakes: 0, hints: 0 }); const g = useRef(new Chess(p.fen)); const T = useRef<number[]>([]);
  const later = (f: () => void, ms: number) => { T.current.push(window.setTimeout(f, ms)); };
  const theme = p.themes.split('').find((c) => c !== 'z');
  useEffect(() => {
    g.current = new Chess(p.fen); tally.current = { mistakes: 0, hints: 0 }; setMsg(''); setArrow([]); setLook(null);
    set({ fen: p.fen, last: null, i: 0, phase: 'wait' });
    later(() => { g.current.play(p.moves[0]); moveSound(g.current); set({ fen: g.current.fen(), last: p.moves[0], i: 1, phase: 'think' }); }, once ? 600 : fast ? 350 : OPENING_MOVE);
    return () => { T.current.forEach(clearTimeout); T.current = []; };
  }, [p.id]);
  const move = (u: string) => {
    if (st.phase !== 'think') return;
    const c = g.current, want = p.moves[st.i]; if (!c.play(u)) return;
    const mate = gameEnd(c)?.reason === 'checkmate';
    if (u !== want && !mate) {
      moveSound(c); const bad = c.fen(); c.undo(); tally.current.mistakes++;
      set({ ...st, fen: bad, phase: 'wrong' }); setGhost(u); setArrow([]);
      later(() => sfx('oops'), 120);
      setMsg(NOPE[(tally.current.mistakes - 1) % NOPE.length]);
      if (once) { later(() => { set({ ...st, fen: c.fen(), phase: 'shown' }); setGhost(null); setArrow([want.slice(0, 4) + ':good']); onDone({ ...tally.current }); }, LOOK); return; }
      later(() => { set({ ...st, fen: c.fen(), phase: 'think' }); setGhost(null); if (tally.current.mistakes >= 2) setLook(want.slice(0, 2)); if (tally.current.mistakes >= 3) setArrow([want.slice(0, 4)]); }, fast ? 450 : LOOK);
      if (fast) later(() => onDone({ ...tally.current }), 460);
      return;
    }
    moveSound(c); setArrow([]); setLook(null);
    if (mate || st.i >= p.moves.length - 1) {
      set({ fen: c.fen(), last: u, i: st.i, phase: 'done' }); setMsg(PRAISE[Math.floor(Math.random() * PRAISE.length)]); later(() => sfx('good'), 130);
      later(() => onDone({ ...tally.current }), once ? 650 : fast ? 380 : 900); return;
    }
    set({ fen: c.fen(), last: u, i: st.i, phase: 'wait' }); setMsg('Yes! Keep going.');
    later(() => { const r = p.moves[st.i + 1]; c.play(r); moveSound(c); set({ fen: c.fen(), last: r, i: st.i + 2, phase: 'think' }); }, once ? 500 : fast ? 300 : REPLY);
  };
  const hint = () => {
    const w = p.moves[st.i]; tally.current.hints++;
    if (tally.current.hints === 1 && theme) setMsg(THEMES[theme].tip); else if (!look) { setLook(w.slice(0, 2)); setMsg('Try this piece.'); } else { setArrow([w.slice(0, 4)]); setMsg('Here it is. Can you see why?'); }
  };
  const turn = `${me ? 'Black' : 'White'} to move. ${title ?? 'Find the best move!'}`;
  return (
    <div class="duo">
      <Board fen={st.fen} flip={me === 1} can={st.phase === 'think' ? me : null} onMove={move} last={ghost ?? st.last} arrows={arrow} marks={ghost && st.phase === 'wrong' ? { [ghost.slice(2, 4)]: 'bad' } : look ? { [look]: 'look' } : st.phase === 'done' && st.last ? { [st.last.slice(2, 4)]: 'good' } : undefined} label="Puzzle board" />
      <div class="side">
        {!fast && <Pip text={msg || turn} mood={st.phase === 'done' ? 'cheer' : st.phase === 'wrong' ? 'oops' : 'think'} />}
        {fast && <p class={`turn ${me ? 'b' : 'w'}`}>{st.phase === 'shown' ? 'This was the move' : <><i />{me ? 'Black' : 'White'} to move</>}</p>}
        {side}
        {!fast && !noHint && st.phase !== 'done' && <div class="row"><Btn kind="soft" icon="hint" disabled={st.phase !== 'think'} onClick={hint}>Hint</Btn></div>}
      </div>
    </div>
  );
}
