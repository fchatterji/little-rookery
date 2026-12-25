// Shows one riddle. Most kinds are lesson steps already; questions with buttons under the board are drawn here.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Board } from './Board';
import { Btn } from './common';
import { Side } from './stage';
import { Critter, type Mood } from './critters';
import { moveSound } from './Solver';
import { StepView, PlayOut } from '../screens/Steps';
import { Chess, type Color } from '../core/chess';
import { build, KINDS, type Ask, type Riddle } from '../core/riddles';
import { LOOK, DEMO_STEP, answerMs } from '../core/pace';
import { sfx, sayList } from '../core/sound';
import { botById } from '../content/bots';
import { me as player } from '../state/store';

export const Friend = ({ id, size = '100%', ...face }: { id: string; size?: number | string; mood?: Mood; talk?: boolean }) => <Critter kind={botById(id).animal} size={size} {...face} />;
/** `next` hears whether everything was right at the first try, without a hint. */
export function RiddleView({ r, next }: { r: Riddle; next: (clean: boolean) => void }) {
  const q = useMemo(() => build(r), [r.id]), slips = useRef(0), [won, setWon] = useState(0); useEffect(() => { slips.current = 0; setWon(0); }, [r.id]);
  const slip = () => { slips.current++; }, on = () => next(!slips.current), best = r.kind === 'few' ? +r.data : 0;
  if (q.t === 'ask') return <AskView key={r.id} q={q} slip={slip} next={on} />;
  if (q.t === 'play') return <PlayOut key={r.id} s={{ ...q, who: KINDS[r.kind].who }} next={on} slip={slip} onWin={setWon} note={won > 0 && <p class="found best" aria-live="polite">{won <= best ? `Only ${won === 1 ? 'one move' : `${won} moves`}. Nobody can do it faster!` : `You needed ${won} moves. It can be done in ${best === 1 ? 'one' : best}.`}</p>} />;
  return <div class="riddle"><StepView key={r.id} s={q} next={on} slip={slip} /></div>;
}

function AskView({ q, next, slip }: { q: Ask; next: () => void; slip: () => void }) {
  const order = useMemo(() => q.order ?? q.options.map((_, i) => [i, Math.random()]).sort((a, b) => a[1] - b[1]).map((x) => x[0]), []);
  const [no, setNo] = useState<number[]>([]), [ok, setOk] = useState(false), [msg, setMsg] = useState(''), [lit, setLit] = useState(-1), [at, setAt] = useState({ fen: q.fen, last: null as string | null, busy: false, bad: false });
  const T = useRef<number[]>([]), stop = () => { T.current.forEach(clearTimeout); T.current = []; }; useEffect(() => stop, []); const later = (f: () => void, ms: number) => { T.current.push(window.setTimeout(f, ms)); };
  const ask = () => sayList(q.text, order.map((i) => q.options[i]), setLit); useEffect(() => { if (player()?.set.voice) ask(); }, []);
  /** Plays moves from the start. After a wrong answer the start comes back, so the child can look again. */
  const show = (moves: string[], bad: boolean, say: string) => {
    stop(); const g = new Chess(q.fen); setAt({ fen: q.fen, last: null, busy: true, bad });
    moves.forEach((u, k) => later(() => { if (!g.play(u)) return; moveSound(g); setAt({ fen: g.fen(), last: u, busy: bad || k + 1 < moves.length, bad: bad && k === moves.length - 1 }); }, 350 + k * (bad ? LOOK : DEMO_STEP)));
    if (bad) later(() => setAt({ fen: q.fen, last: null, busy: false, bad: false }), 350 + (moves.length - 1) * LOOK + answerMs(say));
  };
  const pick = (i: number) => {
    if (ok || no.includes(i)) return;
    if (!i) { stop(); setOk(true); sfx('good'); setMsg(`Yes! ${q.why}`); if (q.show) show(q.show, false, q.why); else setAt({ fen: q.fen, last: null, busy: false, bad: false }); return; }
    const w = q.no?.[i - 1]; slip(); setNo([...no, i]); sfx('oops'); setMsg(w?.say ?? 'Not that one. Look once more!'); if (w?.moves) show(w.moves, true, w.say);
  };
  const play = (u: string) => { const i = q.play!.indexOf(u); if (i >= 0) pick(i); else setMsg('Play one of the two arrows, or tap a button.'); };
  // Two short answers fit beside the friend, and the words get the whole width.
  const pair = q.options.length < 3 && q.options.every((o) => o.length < 24), still = at.last === null, me = (q.fen.split(' ')[1] === 'b' ? 1 : 0) as Color;
  return <div class="duo ask"><Board fen={at.fen} flip={q.flip} last={at.last} can={q.play && !ok && !at.busy ? me : null} onMove={play} arrows={ok && q.after ? q.after : still ? q.arrows : undefined} marks={at.last ? { [at.last.slice(2, 4)]: at.bad ? 'bad' : ok ? 'good' : 'look' } : q.marks} label="Riddle board" />
    <Side full={!pair} who={q.who} text={msg || q.text} q={!!msg && !ok && q.text} mood={ok ? 'cheer' : no.length ? 'oops' : 'think'} onSpeak={msg ? undefined : ask}>
      <div class={ok ? 'acts' : 'asked'}><div class={`options ${q.options.every((o) => o.length < 3) ? 'short' : 'by' + q.options.length}`}>{order.map((i, k) => (ok && i ? null : <button type="button" key={i} data-ask={i} class={`option ${ok && !i ? 'yes' : no.includes(i) ? 'no' : ''} ${lit === k && !msg ? 'hear' : ''}`} disabled={no.includes(i) || (ok && i > 0)} onClick={() => pick(i)}>{q.options[i]}</button>))}</div>
      <div class="row">{ok ? <Btn big onClick={next}>Next</Btn> : msg !== q.hint && <Btn kind="soft" icon="hint" onClick={() => { slip(); setMsg(q.hint); }}>Hint</Btn>}</div></div></Side></div>;
}
