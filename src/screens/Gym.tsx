import { useEffect, useRef, useState } from 'preact/hooks';
import { GYM, PARTS, type Exercise } from '../content/training';
import { SHOW } from '../content/gymshow';
import { lessonById } from '../content/lessons';
import { Board } from '../ui/Board';
import { Btn, Pip, Top, Confetti, Stars } from '../ui/common';
import { Side, useAfter, useWish } from '../ui/stage';
import { moveSound } from '../ui/Solver';
import { Chess, type Color } from '../core/chess';
import { judge, gymStars } from '../core/gym';
import { why } from '../core/coach';
import { think } from '../core/brain';
import { REPLY, rankOpen } from '../core/pace';
import { sfx } from '../core/sound';
import { useMe, update, reward, log } from '../state/store';

const GOAL: Record<Exercise['goal'], string> = { mate: 'Checkmate', promote: 'Bring a pawn home', draw: 'Hold on', stalemate: 'Make a stalemate', take: 'Win the piece' };
type Phase = 'me' | 'them' | 'won' | 'lost' | 'show';
export function Gym({ id }: { id: string }) {
  const p = useMe(), i = GYM.findIndex((x) => x.id === id), e = GYM[i];
  if (!e) return <main class="page"><Top title="Gym" back="#/train/gym" /><Pip text="I cannot find this exercise." /><Btn href="#/train/gym">To the gym</Btn></main>;
  const next = GYM[i + 1], part = PARTS[e.part - 1], at = GYM.slice(0, i + 1).filter((x) => x.part === e.part).length, all = GYM.filter((x) => x.part === e.part).length, les = e.lesson ? lessonById(e.lesson) : undefined;
  return <main class="page game"><Top title={e.name} back="#/train/gym"><span class="count" aria-label={`${part.name}, ${at} of ${all}`}>{at} / {all}</span><Stars n={gymStars(e, p.gym[e.id])} size={20} /></Top>
    <Bout key={e.id} e={e} next={next ? `#/gym/${next.id}` : '#/train/gym'} nextName={next?.name} lesson={les && rankOpen(p, les.rank) ? { id: les.id, name: les.name } : undefined} /></main>;
}
function Bout({ e, next, nextName, lesson }: { e: Exercise; next: string; nextName?: string; lesson?: { id: string; name: string } }) {
  const me = (e.fen.split(' ')[1] === 'b' ? 1 : 0) as Color, g = useRef(new Chess(e.fen)), run = useRef(0), alive = useRef(true), T = useRef(0);
  const [fen, setFen] = useState(e.fen), [last, setLast] = useState<string | null>(null), [ph, setPh] = useState<Phase>('me'), [msg, setMsg] = useState(''), [n, setN] = useState(0), [clue, setClue] = useState(0), [arrow, setArrow] = useState<string[]>([]), [stars, setStars] = useState(0), [falls, setFalls] = useState(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(T.current); }; }, []);
  const show = () => { const c = g.current, l = c.stack[c.stack.length - 1]; setFen(c.fen()); setLast(l ? c.uci(l.m) : null); };
  const reset = () => { run.current++; clearTimeout(T.current); g.current = new Chess(e.fen); setFen(e.fen); setLast(null); setPh('me'); setMsg(''); setN(0); setClue(0); setArrow([]); setStars(0); };
  const end = (won: boolean, text: string, count: number) => {
    setPh(won ? 'won' : 'lost'); setMsg(text); setArrow([]); setTimeout(() => alive.current && sfx(won ? 'win' : 'oops'), 150); if (!won) { setFalls(falls + 1); return; }
    setStars(gymStars(e, count)); update((q) => { const first = !q.gym[e.id], more = gymStars(e, count) > gymStars(e, q.gym[e.id]); q.gym[e.id] = Math.min(q.gym[e.id] ?? 999, count); log(q, 'training'); reward(q, first ? 2 + Math.ceil(e.part / 2) : 1, first ? 2 + e.part : more ? 2 : 1, first ? 'Exercise done!' : more ? 'A shorter way!' : ''); });
  };
  const move = async (u: string) => {
    const c = g.current; if (ph !== 'me' || !c.play(u)) return; const r = run.current, k = n + 1; setN(k); setArrow([]); setClue(0); setMsg(''); moveSound(c); show(); let v = judge(e, c, k, true); if (v) return end(v.won, v.text, k); setPh('them');
    const t = Date.now(), L = await think(e.fen, { history: c.stack.map((x) => c.uci(x.m)), ms: 350 }); await new Promise((z) => setTimeout(z, Math.max(0, REPLY - 100 - (Date.now() - t)))); if (!alive.current || r !== run.current) return;
    c.play(L[0]?.move ?? c.uci(c.legal()[0])); moveSound(c); show(); v = judge(e, c, k, false); if (v) return end(v.won, v.text, k); setPh('me');
  };
  const back = () => { run.current++; const c = g.current; c.undo(); if (c.turn !== me) c.undo(); show(); setMsg(''); setArrow([]); setClue(0); setN(Math.max(0, n - 1)); setPh('me'); };
  // First the idea, then the piece, then the move with its reason.
  const hint = async () => {
    if (!clue) { setClue(1); setMsg(e.hint); return; } const r = run.current, f = g.current.fen(), L = (await think(e.fen, { history: g.current.stack.map((x) => g.current.uci(x.m)), ms: 600 }))[0]; if (!alive.current || r !== run.current || f !== g.current.fen() || !L) return;
    if (clue === 1) { setClue(2); setArrow([L.move.slice(0, 2)]); setMsg('This piece can do it. Where should it go?'); } else { setClue(3); setArrow([L.move.slice(0, 4)]); setMsg(why(new Chess(f), L.move, L)?.text ?? 'Try this move.'); }
  };
  const demo = () => {
    reset(); const r = run.current, line = SHOW[e.id].split(' '); setPh('show'); setMsg('Watch how I would do it.'); let i = 0;
    const tick = () => { if (!alive.current || r !== run.current) return; if (i < line.length) { g.current.play(line[i++]); moveSound(g.current); show(); T.current = window.setTimeout(tick, i % 2 ? 750 : 1050); } else { setMsg(e.goal === 'draw' ? 'And so on. Now you!' : 'That is how it works. Now you!'); T.current = window.setTimeout(() => { if (alive.current && r === run.current) { reset(); setMsg('Your turn!'); } }, 1900); } };
    T.current = window.setTimeout(tick, 1100);
  };
  const wish = useWish(ph === 'me', () => { if (clue < 3) void hint(); }), seen = useAfter(ph);
  const over = ph === 'won' || ph === 'lost', /* The stars and the new buttons wait until the last piece stands. */ ended = over && seen === ph, tip = over ? (ph === 'won' ? (stars === 3 ? '' : ` Can you do it in ${e.par} moves?`) : falls > 1 ? ' Shall I show you how?' : '') : '';
  return <>{seen === 'won' && ph === 'won' && <Confetti />}<div class="duo"><Board fen={fen} flip={me === 1} can={ph === 'me' ? me : null} onMove={move} last={last} arrows={arrow[0]?.length === 4 ? arrow : undefined} marks={arrow[0]?.length === 2 ? { [arrow[0]]: 'look' } : undefined} label="Gym board" />
    <Side text={(msg || e.text) + tip} q={!!msg && ph !== 'won' && ph !== 'show' && e.text} mood={ph === 'won' ? 'cheer' : ph === 'lost' ? 'oops' : ph === 'show' || msg ? 'happy' : 'think'}>
      {ended && ph === 'won' ? <Stars n={stars} size={40} /> : ph !== 'show' && <p class="found">{GOAL[e.goal]}{e.goal === 'draw' ? '' : ' in'} <span class="goalnum">{e.goal === 'draw' ? `for ${e.max} moves` : `${e.max} moves`}</span>. <span class="muted oneline">So far: {n}</span></p>}
      <div class={`row ${!ended && ph !== 'show' && n ? 'brief' : ''}`}>{ph === 'show' ? <Btn kind="soft" onClick={reset}>Let me try</Btn> : ended ? <>{ph === 'won' ? <><Btn big href={next}>{nextName ? 'Next exercise' : 'Done'}</Btn><Btn kind="soft" icon="again" onClick={reset}>Do it again</Btn></> : <><Btn big icon="again" onClick={reset}>Try again</Btn>{n > 1 && <Btn kind="soft" icon="undo" onClick={back}>Take back</Btn>}<Btn kind="soft" icon="play" onClick={demo}>Show me how</Btn></>}</>
        : <><Btn kind="soft" icon="hint" disabled={clue > 2} onClick={() => { if (ph === 'me') void hint(); else if (!over) wish(); }}>{clue ? 'More help' : 'Hint'}</Btn>{n > 0 ? <><Btn kind="soft" icon="undo" onClick={() => { if (!over) back(); }}>Take back</Btn><Btn kind="plain" icon="again" onClick={reset}>Start again</Btn></> : <Btn kind="soft" icon="play" onClick={demo}>Show me how</Btn>}</>}</div>
      {!ended && !n && ph !== 'show' && lesson && <a class="wordlink" href={`#/lesson/${lesson.id}`}>Lesson: {lesson.name}</a>}</Side></div></>;
}
