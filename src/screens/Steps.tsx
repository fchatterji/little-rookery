// Every kind of lesson step, as the child sees it. The kinds are described in content/lesson-types.ts.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Slip, Step } from '../content/lesson-types';
import { botById } from '../content/bots';
import { Board, pieceName } from '../ui/Board';
import { cheer, still } from '../ui/boardfx';
import { Piece } from '../ui/pieces';
import { things } from '../ui/things';
import { Btn, Bar, Loading, Trouble, useLoad } from '../ui/common';
import { Side, useLanded, useWish } from '../ui/stage';
import { Solver, moveSound } from '../ui/Solver';
import { Chess, START, gameEnd, mFrom, mTo, mPromo, sqOf, pieceFromChar, type Color } from '../core/chess';
import { tapAnswer, placeAnswer, placed, readGame, shortest } from '../core/steps';
import { whyNot } from '../core/explain';
import { think } from '../core/brain';
import { lessonSetFor } from '../core/library';
import { demoStarts, DEMO_STEP, DEMO_REST, REPLY, LOOK, LAND, answerMs } from '../core/pace';
import { sfx, sayList } from '../core/sound';
import { me as player } from '../state/store';
import { whyRight } from '../core/explain';

/** A board without a piece on it. */
const bare = (fen: string) => !/[a-z]/i.test(fen.split(' ')[0]);
/** For a child who taps where the piece should go, before the piece. */
const first = (fen: string) => { const g = new Chess(fen), at = [...new Set(g.legal().map(mFrom))]; return `First tap ${at.length === 1 ? `your ${pieceName(g.b[at[0]]).split(' ')[1]}` : 'the piece'}. Then tap where it should go.`; };
const SHINE = 'Look, now it shines. Tap it!', SHINES = 'Look, now they shine. Tap them all!';
const OOPS = ['Not that one. Try again!', 'Good idea, but not here.', 'Hmm, look once more.'];

export function StepView(q: { s: Step; next: () => void; slip: () => void; back?: () => void }) {
  switch (q.s.t) {
    case 'say': return <Say {...q} s={q.s} />;
    case 'quiz': return <Quiz {...q} s={q.s} />;
    case 'tap': return <Tap {...q} s={q.s} />;
    case 'collect': case 'take': return <Collect {...q} s={q.s} />;
    case 'drill': return <Drill {...q} s={q.s} />;
    case 'play': return <PlayOut {...q} s={q.s} />;
    case 'boards': return <Boards {...q} s={q.s} />;
    case 'place': return <Place {...q} s={q.s} />;
    case 'game': return <Told {...q} s={q.s} />;
    default: return <Find {...q} s={q.s} />;
  }
}
type V<K extends Step['t']> = { s: Extract<Step, { t: K }>; next: () => void; slip: () => void; back?: () => void };

/** Text with a picture. A demo plays again when a slow reader has finished, then the picture that goes with the text comes back. */
export function Say({ s: step, next, back, trick }: Omit<V<'say'>, 'slip'> & { trick?: boolean }) {
  const [fen, setFen] = useState(step.fen ?? null), [last, setLast] = useState<string | null>(null), [n, setN] = useState(0);
  // The move that makes a trick work stands a little longer, with arrows to what it attacks.
  const hit = useMemo(() => { if (!trick || !step.fen || !step.demo) return null; const w = whyRight(new Chess(step.fen), step.demo), u = w && step.demo[w.at], arrows = w && w.at + 1 < step.demo.length ? (w.arrows ?? []).filter((a) => a.endsWith(':good') && a.slice(0, 2) !== u!.slice(0, 2)) : []; return arrows.length ? { at: w!.at, u: u!, arrows } : null; }, []);
  const now = hit && last === hit.u, s = now ? { ...step, arrows: hit.arrows, marks: undefined } : step;
  useEffect(() => {
    if (!s.demo || !s.fen) return; const T: number[] = [], start = () => { setFen(s.fen!); setLast(null); }; start();
    const calm = player()?.set.calm || matchMedia('(prefers-reduced-motion: reduce)').matches, at = n ? [500] : demoStarts(s.text, s.demo.length, calm);
    at.forEach((t, j) => {
      const g = new Chess(s.fen!); s.demo!.forEach((m, k) => T.push(window.setTimeout(() => { g.turn = (g.b[sqOf(m)] >> 3) as Color; g.play(m); moveSound(g); setFen(g.fen()); setLast(m); }, t + k * DEMO_STEP + (hit && k > hit.at ? 900 : 0))));
      if (j < at.length - 1 || s.arrows || s.marks) T.push(window.setTimeout(start, t + (s.demo!.length - 1) * DEMO_STEP + DEMO_REST + (hit ? 500 : 0)));
    });
    return () => T.forEach(clearTimeout);
  }, [n]);
  const moved = last !== null && !now;
  return <div class="duo step spoken">{fen && <Board fen={fen} last={last} flip={s.flip} arrows={moved ? [] : s.arrows} marks={moved ? undefined : s.marks} build={bare(fen) && !s.marks && !s.arrows} />}<Side at={moved ? undefined : s.arrows?.[0]?.slice(2, 4) || Object.keys(s.marks ?? {})[0]} who={s.who} text={s.text}><div class="row"><Btn big onClick={next}>Got it</Btn>{s.demo && <Btn kind="soft" icon="again" label="Show me again" onClick={() => setN(n + 1)}>Again</Btn>}{back && <Btn kind="plain" onClick={back}>Go back</Btn>}</div></Side></div>;
}
function Quiz({ s, next, slip }: V<'quiz'>) {
  const order = useMemo(() => s.options.map((o, i) => ({ o, i, r: Math.random() })).sort((a, b) => a.r - b.r), []);
  const [no, setNo] = useState<number[]>([]), [ok, setOk] = useState(false), [lit, setLit] = useState(-1); const wrong = no.length ? s.no?.[no[no.length - 1] - 1] ?? 'Not that one. Try another!' : '';
  const ask = () => sayList(s.text, order.map((x) => x.o), setLit); useEffect(() => { if (player()?.set.voice) ask(); }, []);
  const pick = (i: number, el: Element) => { if (ok) return; if (i === 0) { setOk(true); sfx('good'); cheer(el); } else if (!no.includes(i)) { slip(); setNo([...no, i]); sfx('oops'); } };
  return <div class={`duo step ${s.fen ? '' : 'solo'}`}>{s.fen && <Board fen={s.fen} flip={s.flip} arrows={s.arrows} marks={s.marks} />}<Side full who={s.who} text={ok ? 'Yes! ' + (s.why ?? 'That is right.') : wrong || s.text} q={!ok && !!no.length && s.text} onSpeak={ok || no.length ? undefined : ask} mood={ok ? 'cheer' : no.length ? 'oops' : 'think'}>
    <div class={`options ${s.options.every((o) => o.length < 11) && s.options.length < 4 ? 'abreast' : s.options.every((o) => o.length < 23) ? 'pairs' : ''}`}>{order.map(({ o, i }, k) => <button type="button" key={i} class={`option ${ok && i === 0 ? 'yes' : no.includes(i) ? 'no' : ''} ${lit === k && !ok && !no.length ? 'hear' : ''}`} disabled={no.includes(i) || (ok && i !== 0)} style={{ '--i': k }} onClick={(e) => pick(i, e.currentTarget)}>{o}</button>)}</div>{ok && <Btn big onClick={next}>Next</Btn>}</Side></div>;
}
function Tap({ s, next, slip }: V<'tap'>) {
  const ans = useMemo(() => tapAnswer(s), []); const [got, setGot] = useState<string[]>([]), [bad, setBad] = useState<string | null>(null), [msg, setMsg] = useState(''), [show, setShow] = useState(false);
  const ok = got.length === ans.length, all = useRef<string[]>([]), miss = useRef(0), light = () => { setShow(true); setMsg(ans.length - all.current.length > 1 ? SHINES : SHINE); };
  const tap = (q: string) => {
    if (all.current.length === ans.length || all.current.includes(q)) return;
    // The piece that is asked about is no wrong answer. It is only not one of the squares.
    if (q === s.ask.moves) { setMsg('Here it stands now. Where can it go?'); return; }
    if (ans.includes(q)) { const n = (all.current = [...all.current, q]); setGot(n); setBad(null); sfx(n.length === ans.length ? 'good' : 'star'); setMsg(n.length === ans.length ? s.praise ?? 'You found them all!' : ''); }
    else { slip(); setBad(q); sfx('oops'); if (++miss.current > 2 || show) light(); else setMsg(s.hint ?? OOPS[0]); setTimeout(() => setBad(null), 700); }
  };
  const marks: Record<string, 'good' | 'bad' | 'look'> = show ? {} : { ...s.marks }; if (show) ans.forEach((a) => (marks[a] = 'look')); got.forEach((a) => (marks[a] = 'good')); if (bad) marks[bad] = 'bad';
  // On an empty board there is something to find: lamps, a friend at home, treasures.
  const lit = Object.keys(s.marks ?? {}), found = bare(s.fen) ? things(ans, got, { friend: s.who && botById(s.who).animal, lamps: lit.length === ans.length && ans.every((a) => lit.includes(a)), hunt: ans.length > 1 }) : undefined;
  return <div class="duo step"><Board fen={s.fen} onTap={tap} onSlide={ans.length > 1 ? (q) => { const on = ans.includes(q); if (on) tap(q); return on || q === s.ask.moves; } : undefined} marks={marks} flip={s.flip} things={found} solved={ok && ans.length > 1 ? 'clean' : null} /><Side at={show && !ok ? ans.find((a) => !got.includes(a)) : undefined} few who={s.who} text={ok ? msg : msg || s.text} q={!ok && !!msg && s.text} mood={ok ? 'cheer' : bad ? 'oops' : 'think'}>
    {ans.length > 1 && <p class="found"><b key={got.length} class="tick-up">{got.length}</b> of {ans.length} found</p>}<div class="row">{ok ? <Btn big onClick={next}>Next</Btn> : <Btn kind="soft" icon="hint" onClick={() => { slip(); if (show || msg === s.hint || !s.hint) light(); else setMsg(s.hint); }}>Hint</Btn>}</div></Side></div>;
}
const StarPic = ({ on }: { on?: boolean }) => <svg viewBox="0 0 24 24" class={on ? 'on' : ''}><path d="M12 2.500l2.900 6 6.600.8-4.900 4.500 1.300 6.500L12 17.100 6.100 20.300l1.300-6.500L2.500 9.300l6.600-.8z" /></svg>;
function Collect({ s, next, slip }: V<'collect' | 'take'>) {
  const stars0 = s.t === 'collect' ? s.stars : [], rocks = s.t === 'collect' ? s.rocks ?? [] : [];
  const [fen, setFen] = useState(s.fen), [stars, setStars] = useState(stars0), [n, setN] = useState(0), [last, setLast] = useState<string | null>(null), [msg, setMsg] = useState(''), [arrow, setArrow] = useState<string[]>([]);
  const jar = useRef<HTMLElement>(null), got = stars0.length - stars.length;
  const left = s.t === 'collect' ? stars.length : (fen.split(' ')[0].match(/[pnbrq]/g) ?? []).length; const ok = left === 0, told = useLanded(ok);
  const reset = () => { setFen(s.fen); setStars(stars0); setN(0); setLast(null); setMsg(''); setArrow([]); };
  // First in words, then with an arrow.
  const hint = () => { if (ok) return; if (s.hint && msg !== s.hint && !arrow.length) return setMsg(s.hint); const u = shortest(fen, s.t === 'collect' ? stars : null, rocks).first; if (u) { slip(); setArrow([u.slice(0, 4)]); setMsg('Look at the arrow. Go there!'); } };
  const move = (u: string) => {
    const g = new Chess(fen); if (!g.play(u)) return; if (arrow.length || msg.startsWith('First tap')) { setArrow([]); setMsg(''); } const to = u.slice(2, 4), cap = g.stack[0].cap;
    // In "take" tasks an unguarded king step is fine, but walking into danger is not allowed by the rules already.
    g.turn = 0; g.ep = -1; const hit = stars.includes(to); const rest = stars.filter((x) => x !== to); setStars(rest); setN(n + 1); setLast(u); const f = g.fen(); setFen(f);
    const remain = s.t === 'collect' ? rest.length : (f.split(' ')[0].match(/[pnbrq]/g) ?? []).length;
    sfx(cap ? 'capture' : 'move'); if (!remain) sfx('good'); else if (hit) sfx('star');
    if (!remain) setMsg(n + 1 <= s.par ? 'Perfect! You cannot do it in fewer moves.' : `You did it in ${n + 1} moves! It can be done in ${s.par}.`);
    else if (n + 1 >= s.par * 3 && !msg) setMsg(s.hint ?? 'Take your time. You can start again if you like.');
    // stuck pawn
    if (remain && !new Chess(f).legal().length) { setMsg('Oh, stuck! Start again and try another way.'); slip(); }
  };
  return <div class="duo step"><Board fen={fen} can={ok ? null : 0} onMove={move} onLost={() => setMsg(first(fen))} calls={!n} stars={stars} rocks={rocks} last={last} arrows={arrow} jar={jar} /><Side at={arrow[0]?.slice(2, 4)} who={s.who} text={(!ok || told) && msg || s.text} q={!ok && !!msg && s.text} mood={ok ? 'cheer' : 'happy'}><div class="handed"><div>{stars0.length > 0 && <p class="jar" role="img" aria-label={`${got} of ${stars0.length} stars collected`}>{stars0.map((_, k) => <span key={k} ref={k === got - 1 ? jar : undefined}><StarPic />{k < got && <StarPic on />}</span>)}</p>}<p class="found">Moves: <b key={n} class="tick-up">{n}</b> {ok ? '' : <span class="muted">(best is {s.par})</span>}</p></div>
    <div class="row">{told ? <Btn big onClick={next}>Next</Btn> : <><Btn kind="soft" icon="hint" onClick={hint}>Hint</Btn></>}{(!told || n > s.par) && <span class={`later ${n ? 'on' : ''}`}><Btn kind="soft" icon="again" disabled={!n} onClick={reset}>{told ? 'Try for the best' : 'Start again'}</Btn></span>}</div></div></Side></div>;
}
function Find({ s, next, slip }: V<'move' | 'line' | 'mate'>) {
  const me = (s.fen.split(' ')[1] === 'b' ? 1 : 0) as Color; const g = useRef(new Chess(s.fen));
  const [fen, setFen] = useState(s.fen), [k, setK] = useState(0), [ph, setPh] = useState<'think' | 'wait' | 'done'>('think'), [last, setLast] = useState<string | null>(null), [msg, setMsg] = useState(''), [bad, setBad] = useState<string | null>(null), [arrow, setArrow] = useState<string[]>([]); const misses = useRef(0), told = useLanded(ph === 'done');
  const T = useRef<number[]>([]); useEffect(() => () => T.current.forEach(clearTimeout), []); const later = (f: () => void, ms: number) => T.current.push(window.setTimeout(f, ms));
  const answer = () => { if (s.t === 'move') return s.ok[0]; if (s.t === 'line') return s.moves[k]; const c = g.current; const m = c.legal().find((x) => { c.make(x); const e = gameEnd(c)?.reason === 'checkmate'; c.undo(); return e; })!; return c.uci(m); };
  const win = (u: string) => { setPh('done'); setLast(u); later(() => setMsg(s.praise || 'Yes, that is it!'), LAND); later(() => sfx('good'), 130); };
  const move = (u: string) => {
    const c = g.current, at = c.stack.length, before = last; if (!c.play(u)) return; moveSound(c); const e = gameEnd(c); setFen(c.fen()); setArrow([]);
    const right = s.t === 'move' ? s.ok.includes(u) : s.t === 'line' ? u === s.moves[k] || e?.reason === 'checkmate' : e?.reason === 'checkmate';
    if (right) { if (s.t === 'line' && k + 1 < s.moves.length && !e) { setLast(u); setPh('wait'); setMsg('Good! Keep going.'); later(() => { const r = s.moves[k + 1]; c.play(r); moveSound(c); setFen(c.fen()); setLast(r); if (k + 2 >= s.moves.length) win(r); else { setK(k + 2); setPh('think'); } }, REPLY); } else win(u); return; }
    misses.current++; slip(); setPh('wait'); setBad(u.slice(2, 4)); later(() => sfx('oops'), 120);
    const back = () => { while (c.stack.length > at) c.undo(); setFen(c.fen()); setBad(null); setLast(before); setPh('think'); if (misses.current >= 3) setArrow([answer().slice(0, 4)]); };
    later(() => {
      c.undo(); const why: Slip | null = e?.reason === 'stalemate' ? 'Careful, that is stalemate! Nobody wins.' : s.bad?.[u] ?? ((s.t === 'move' && s.no) || whyNot(c, u)), say = typeof why === 'string' ? why : why?.say; c.play(u);
      setMsg(say || OOPS[(misses.current - 1) % 3]);
      // Show on the board what the other side would do, and leave time to read why.
      if (why && typeof why !== 'string') later(() => { if (!c.play(why.reply)) return back(); moveSound(c); setBad(null); setFen(c.fen()); setLast(why.reply); later(back, answerMs(why.say)); }, LOOK - LAND); else later(back, LOOK - LAND);
    }, LAND);
  };
  const wish = useWish(ph === 'think', () => hint());
  const hint = () => { if (ph !== 'think') return wish(); if (s.hint && msg !== s.hint) setMsg(s.hint); else { slip(); setArrow([answer().slice(0, 4)]); setMsg('Here is a clue.'); } };
  return <div class="duo step"><Board fen={fen} flip={s.flip ?? me === 1} can={ph === 'think' ? me : null} onMove={move} onLost={() => setMsg(first(fen))} last={last} marks={bad ? { [bad]: 'bad' } : ph === 'done' && last ? { [last.slice(2, 4)]: 'good' } : undefined} arrows={arrow} /><Side at={arrow[0]?.slice(2, 4)} few who={s.who} text={msg || s.text} q={!told && !!msg && msg !== s.praise && s.text} mood={ph === 'done' ? 'cheer' : bad ? 'oops' : 'think'}><div class="row">{told ? <Btn big onClick={next}>Next</Btn> : <Btn kind="soft" icon="hint" onClick={hint}>Hint</Btn>}</div></Side></div>;
}
function Drill({ s, next, slip }: V<'drill'>) {
  const [ps, bad, again] = useLoad(() => lessonSetFor(s), []); const [i, setI] = useState(-1), [ok, setOk] = useState(false);
  if (bad) return <Trouble again={again} />; if (!ps) return <Loading />;
  if (i < 0) return <div class="duo step solo"><Side who={s.who} text={s.text} mood="cheer"><Btn big onClick={() => setI(0)}>Start ({ps.length} puzzles)</Btn></Side></div>;
  return <Solver p={ps[i]} who={s.who} title={s.text} onDone={(r) => { if (r.mistakes + r.hints > 0) slip(); setOk(true); }} side={<><p class="found">Puzzle {i + 1} of {ps.length}</p>{ok && <Btn big onClick={() => { setOk(false); if (i + 1 < ps.length) setI(i + 1); else next(); }}>{i + 1 < ps.length ? 'Next puzzle' : 'Next'}</Btn>}</>} />;
}
/** Play a position out against the engine, with a goal. Shared with the endgame gym. */
export function PlayOut({ s, next, slip, onWin, note }: Omit<V<'play'>, 'back'> & { onWin?: (moves: number) => void; note?: ComponentChildren }) {
  const me = (s.fen.split(' ')[1] === 'b' ? 1 : 0) as Color; const g = useRef(new Chess(s.fen));
  const [fen, setFen] = useState(s.fen), [last, setLast] = useState<string | null>(null), [ph, setPh] = useState<'me' | 'them' | 'won' | 'lost'>('me'), [msg, setMsg] = useState(''), [arrow, setArrow] = useState<string[]>([]), [n, setN] = useState(0); const alive = useRef(true); const run = useRef(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const over = useRef(false), end = (won: boolean, text: string, moves: number) => { const r = run.current; over.current = true; setPh('them'); setTimeout(() => { if (won) onWin?.(moves); else slip(); if (!alive.current || r !== run.current) return; setPh(won ? 'won' : 'lost'); setMsg(text); sfx(won ? 'win' : 'oops'); }, LAND); };
  const reset = () => { run.current++; over.current = false; g.current = new Chess(s.fen); setFen(s.fen); setLast(null); setPh('me'); setMsg(''); setN(0); setArrow([]); };
  const judge = (count: number, mineMoved: boolean): boolean => {
    const c = g.current, e = gameEnd(c), lm = c.stack[c.stack.length - 1];
    if (s.goal === 'promote') {
      if (mineMoved && mPromo(lm.m)) { const safe = !c.attackers(mTo(lm.m), c.turn).some((q) => c.legal(q).some((m) => mTo(m) === mTo(lm.m))); if (safe && !(e?.reason === 'stalemate')) { end(true, 'A new queen! You did it!', count); return true; } }
      if (![...c.b].some((x) => x === 1 + me * 8 || x === 5 + me * 8)) {
        // Their last piece for your pawn, and you can take it back: with a rook left that is a win, not a lost pawn.
        const gift = !mineMoved && c.b.includes(4 + me * 8) && [...c.b].filter((x) => x && (x > 8 ? 1 : 0) !== me).length === 2 && c.legal().some((m) => mTo(m) === mTo(lm.m));
        if (gift) end(true, 'They gave their last piece for your pawn. You can take it, and then you win!', count); else end(false, 'Oh no, the pawn is gone. Try again!', count); return true;
      }
    }
    if (e) { if (e.reason === 'checkmate' && e.winner === me) end(true, 'Checkmate! Fantastic!', count); else if (e.winner === null && s.goal === 'draw') end(true, 'A draw! You saved the game!', count); else end(false, e.reason === 'stalemate' ? 'Stalemate! The king had no moves left. Leave him some space next time.' : e.winner === null ? 'That is a draw. Try again!' : 'They got you this time. Try again!', count); return true; }
    if (!mineMoved && count >= s.max) { if (s.goal === 'draw') { end(true, 'You held on! That is a draw.', count); } else end(false, `That took more than ${s.max} moves. Try again!`, count); return true; }
    return false;
  };
  const move = async (u: string) => {
    const c = g.current; if (!c.play(u)) return; const r = run.current; const k = n + 1; setN(k); setArrow([]); moveSound(c); setFen(c.fen()); setLast(u); if (judge(k, true)) return; setPh('them'); setMsg('');
    const t = Date.now(); const L = await think(s.fen, { history: c.stack.map((x) => c.uci(x.m)), ms: 350 }); await new Promise((z) => setTimeout(z, Math.max(0, 450 - (Date.now() - t))));
    if (!alive.current || r !== run.current) return; const b = L[0]?.move ?? c.uci(c.legal()[0]); c.play(b); moveSound(c); setFen(c.fen()); setLast(b); if (!judge(k, false)) setPh('me');
  };
  const back = () => { if (over.current && ph === 'them') return; over.current = false; run.current++; const c = g.current; c.undo(); if (c.turn !== me) c.undo(); setFen(c.fen()); setLast(null); setMsg(''); setArrow([]); setN(n - 1); setPh('me'); };
  const wish = useWish(ph === 'me', () => void hint());
  const hint = async () => { if (ph !== 'me') return wish(); const r = run.current, f = fen; const L = await think(fen, { ms: 600 }); if (alive.current && r === run.current && f === g.current.fen() && L[0]) { setArrow([L[0].move.slice(0, 4)]); setMsg(s.hint ?? 'Try this move.'); } };
  return <div class="duo step"><Board fen={fen} flip={me === 1} can={ph === 'me' ? me : null} onMove={move} onLost={n ? undefined : () => setMsg(first(fen))} last={last} arrows={arrow} /><Side at={arrow[0]?.slice(2, 4)} who={s.who} text={msg || s.text} q={!!msg && ph !== 'won' && s.text} mood={ph === 'won' ? 'cheer' : ph === 'lost' ? 'oops' : 'think'}><p class="found">Moves: <b key={n} class="tick-up">{n}</b> <span class="muted">of {s.max}</span></p>{note}
    <div class="row">{ph === 'won' ? <Btn big onClick={next}>Next</Btn> : <><Btn kind="soft" icon="hint" disabled={ph === 'lost'} onClick={hint}>Hint</Btn>{n > 0 && n < s.max && <Btn kind="soft" icon="undo" disabled={over.current && ph === 'them'} onClick={back}>Take back</Btn>}{n > 0 && <Btn kind={ph === 'lost' ? 'main' : 'soft'} icon="again" onClick={reset}>Start again</Btn>}</>}</div></Side></div>;
}

/** Pictures to choose from. */
function Boards({ s, next, slip }: V<'boards'>) {
  const order = useMemo(() => s.boards.map((f, i) => ({ f, i, r: Math.random() })).sort((a, b) => a.r - b.r), []);
  const [no, setNo] = useState<number[]>([]), [ok, setOk] = useState(false); const wrong = no.length ? s.no?.[no[no.length - 1] - 1] ?? 'Not that one. Look at the others!' : '';
  const pick = (i: number, el: Element) => { if (ok || no.includes(i)) return; if (!i) { setOk(true); sfx('good'); cheer(el, 16); } else { slip(); setNo([...no, i]); sfx('oops'); } };
  return <div class="duo step pictures"><div class={`picks n${order.length} ${ok ? 'done' : ''}`}>{order.map(({ f, i }, k) => <button type="button" key={i} data-pick={i} class={`pick ${ok && !i ? 'yes' : no.includes(i) ? 'no' : ''}`} disabled={no.includes(i) || (ok && i > 0)} aria-label={`Board ${'ABCD'[k]}`} style={{ '--i': k }} onClick={(e) => pick(i, e.currentTarget)}><Board fen={f} flip={s.flip} quiet coords={false} show={ok && !i} /><b>{'ABCD'[k]}</b></button>)}</div>
    <Side who={s.who} text={ok ? 'Yes! ' + (s.why ?? s.praise ?? 'That is the one.') : wrong || s.text} q={!ok && !!no.length && s.text} mood={ok ? 'cheer' : no.length ? 'oops' : 'think'}>{ok && <Btn big onClick={next}>Next</Btn>}</Side></div>;
}
const HOW = 'Tap a square to put this piece there.', SHORT = 'Tap its square!';
/** One piece in the hand, to be put on the right square. */
function Place({ s, next, slip }: V<'place'>) {
  const ans = useMemo(() => placeAnswer(s), []), p = pieceFromChar(s.piece); const [put, setPut] = useState<string | null>(null), [msg, setMsg] = useState(''), [show, setShow] = useState(false), n = useRef(0), T = useRef(0); useEffect(() => () => clearTimeout(T.current), []);
  const ok = !!put && ans.includes(put), h = put ? placed(s, put) : null;
  const tap = (q: string) => {
    if (put) return; const g = new Chess(s.fen); if (g.b[sqOf(q)]) { setMsg('Someone is standing there. Choose an empty square.'); return; } const z = placed(s, q);
    if (!z) { slip(); sfx('oops'); setMsg((p & 7) === 1 && (q[1] === '1' || q[1] === '8') ? 'A pawn never stands on that row.' : 'Then two kings would be in trouble at once. That cannot happen in a game.'); return; }
    if (hand.current) seat.current = hand.current.getBoundingClientRect(); setPut(q); if (ans.includes(q)) { sfx('move'); sfx('good'); setMsg(s.praise ?? 'Yes! That is the square.'); return; }
    slip(); n.current++; sfx('move'); setTimeout(() => sfx('oops'), 150); const e = z.king[z.turn] >= 0 ? gameEnd(z)?.reason : undefined, eaten = z.legal().some((m) => mTo(m) === sqOf(q));
    setMsg(s.aim === 'mate' && e === 'stalemate' ? 'Careful, that is stalemate! Nobody wins.' : eaten && s.aim !== 'stalemate' ? 'There it can be taken. Find a safer square.' : s.no ?? (s.aim === 'mate' ? (z.inCheck() ? 'Check, but the king can still get away.' : 'That is not even a check yet.') : OOPS[(n.current - 1) % 3]));
    T.current = window.setTimeout(() => { setPut(null); if (n.current >= 3) { setShow(true); setMsg(SHINE); } }, LOOK + 500);
  };
  // The piece can also be pulled from the tray onto the board.
  const hand = useRef<HTMLSpanElement>(null), seat = useRef(new DOMRect()), tray = useRef({ getBoundingClientRect: () => hand.current?.getBoundingClientRect() ?? seat.current }), from = useRef<{ x: number; y: number } | null>(null);
  const pull = (e: PointerEvent) => { if (put) return; e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); from.current = { x: e.clientX, y: e.clientY }; hand.current!.classList.add('out'); sfx('lift'); };
  const carry = (e: PointerEvent) => { const f = from.current; if (f) hand.current!.style.transform = `translate(${e.clientX - f.x}px, ${e.clientY - f.y}px) scale(1.2)`; };
  const drop = (e: PointerEvent, on = true) => {
    const f = from.current, h = hand.current!; if (!f) return; from.current = null; const far = Math.hypot(e.clientX - f.x, e.clientY - f.y), q = on && far > 12 ? document.elementsFromPoint(e.clientX, e.clientY).map((x) => (x as HTMLElement).closest<HTMLElement>('[data-sq]')?.dataset.sq).find(Boolean) : undefined; if (q) tap(q);
    // The board looks where the hand is before the hand goes back.
    setTimeout(() => { h.classList.remove('out'); const was = h.style.transform; h.style.transform = ''; if (was && !still() && !h.closest('.empty')) h.animate([{ transform: was }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.3,.9,.35,1.1)' }); });
  };
  const marks: Record<string, 'good' | 'bad' | 'look'> = {}; if (put) marks[put] = ok ? 'good' : 'bad'; else if (show) marks[ans[0]] = 'look';
  return <div class="duo step"><Board fen={h ? h.fen() : s.fen} onTap={tap} marks={marks} flip={s.flip} hand={tray} /><Side at={show && !put ? ans[0] : undefined} who={s.who} text={msg || s.text} q={!!msg && !ok && s.text} read={msg ? undefined : `${s.text} ${HOW}`} mood={ok ? 'cheer' : put ? 'oops' : 'think'}>
    <div class={ok ? '' : 'handed'}>{!ok && <p key="tray" class={`tray ${put ? 'empty' : ''}`}><span class="hand" onPointerDown={pull} onPointerMove={carry} onPointerUp={drop} onPointerCancel={(e) => drop(e, false)}><span ref={hand}><Piece p={p} set={player()?.pieces ?? 'storybook'} /></span></span><span aria-hidden="true">{SHORT}</span><span class="sr">{HOW}</span></p>}
    <div class="row">{ok ? <Btn big onClick={next}>Next</Btn> : <Btn kind="soft" icon="hint" onClick={() => { slip(); if (s.hint && msg !== s.hint && !show) setMsg(s.hint); else { setShow(true); setMsg(SHINE); } }}>Hint</Btn>}</div></div></Side></div>;
}
/** A told game. It opens with its first text, stops after every note and before every question, and goes on by itself only when a right move leaves nothing to read. */
function Told({ s, next, slip, back }: V<'game'>) {
  const start = s.fen ?? START, ps = useMemo(() => readGame(s.game, start), []), fens = useMemo(() => { const g = new Chess(start); return [g.fen(), ...ps.map((x) => { g.play(x.u); return g.fen(); })]; }, []);
  const [i, setI] = useState(0), [begun, setBegun] = useState(false), [heard, setHeard] = useState(-1), [run, setRun] = useState(false), [wrong, setWrong] = useState<{ fen: string; u: string } | null>(null), [msg, setMsg] = useState(''), [ok, setOk] = useState(false), [show, setShow] = useState(false), miss = useRef(0), T = useRef<number[]>([]);
  useEffect(() => () => T.current.forEach(clearTimeout), []); const later = (f: () => void, ms: number) => T.current.push(window.setTimeout(f, ms));
  const z = ps[i] as (typeof ps)[number] | undefined, ask = begun && !run && !ok ? z?.ask : undefined, end = i === ps.length, me = (fens[i].split(' ')[1] === 'b' ? 1 : 0) as Color, note = i && heard !== i ? ps[i - 1].note : undefined, clue = z?.hint ?? s.hint;
  const no = (k: number) => fens[k - 1].split(' ')[5], hear = (k: number) => { const g = new Chess(fens[k - 1]); g.play(ps[k - 1].u); moveSound(g); };
  /** Plays on until there is something to say or to ask. */
  const on = (from = i) => { setBegun(true); setOk(false); setMsg(''); setShow(false); miss.current = 0; if (ps[from].ask) return; setRun(true); const step = (k: number) => { hear(k + 1); setI(k + 1); if (ps[k].note || k + 1 === ps.length || ps[k + 1].ask) later(() => setRun(false), 350); else later(() => step(k + 1), DEMO_STEP * 0.75); }; step(from); };
  const move = (u: string) => {
    const c = new Chess(fens[i]), g = new Chess(fens[i]); if (!z || !g.play(u)) return; moveSound(g); setShow(false);
    if (u === z.u || (gameEnd(g)?.reason === 'checkmate' && i === ps.length - 1)) { setOk(true); setMsg(z.note ?? 'Yes, that is it!'); setI(i + 1); setHeard(i + 1); miss.current = 0; later(() => sfx('good'), 130); if (!z.note && i + 1 < ps.length) { setRun(true); later(() => on(i + 1), LOOK); } return; }
    miss.current++; slip(); setWrong({ fen: g.fen(), u }); later(() => sfx('oops'), 120); const again = () => { setWrong(null); if (miss.current >= 3) setShow(true); };
    later(() => {
      const why = z.bad?.[u] ?? whyNot(c, u, { want: z.u }), say = typeof why === 'string' ? why : why?.say ?? (miss.current > 1 && clue ? clue : 'You could play that. But listen to the question once more.'); setMsg(say);
      if (why && typeof why !== 'string') later(() => { if (!g.play(why.reply)) return again(); moveSound(g); setWrong({ fen: g.fen(), u: why.reply }); later(again, answerMs(say)); }, LOOK - LAND); else later(again, LOOK + 300 - LAND);
    }, LAND);
  };
  const to = (d: number) => { let k = i + d; while (k > 0 && k < ps.length && !ps[k - 1].note && !ps[k].ask) k += d; k = Math.max(0, k); setOk(false); setMsg(''); setShow(false); setBegun(k > 0); setHeard(-1); setI(k); };
  // What was just told stays in the bubble. The question stands below it, and both are read out loud.
  const text = !begun ? s.text : msg || note || ask || '...', below = ask && text !== ask ? ask : undefined, last = wrong ? wrong.u : i ? ps[i - 1].u : null;
  return <div class="duo step spoken"><Board fen={wrong?.fen ?? fens[i]} last={last} flip={s.flip} can={ask && !wrong ? me : null} onMove={move} onLost={() => setMsg(first(fens[i]))} marks={wrong ? { [wrong.u.slice(2, 4)]: 'bad' } : ok && last ? { [last.slice(2, 4)]: 'good' } : undefined} arrows={ask && show && !wrong ? [z!.u.slice(0, 4)] : undefined} />
    <Side at={ask && show && !wrong ? z!.u.slice(2, 4) : undefined} who={s.who} text={run && !ok ? '...' : text} q={below} read={below && !msg ? `${text} ${below}` : undefined} speak={!run || ok} mood={ok ? 'cheer' : wrong ? 'oops' : ask ? 'think' : 'happy'}>
      <div class="told"><Bar v={i} max={ps.length} label="How far the game is" /><span class="muted tick-up" key={i}>{i ? `Move ${no(i)}: ${ps[i - 1].san}` : 'The start'}</span></div>
      <div class="row">{end ? <Btn big onClick={next}>Next</Btn> : ask ? <Btn kind="soft" icon="hint" disabled={!!wrong} onClick={() => { if (clue && msg !== clue) setMsg(clue); else { slip(); setShow(true); setMsg('Look at this arrow.'); } }}>Hint</Btn> : <Btn big disabled={run} onClick={() => on()}>{begun ? 'Go on' : 'Start the game'}</Btn>}{begun && !run && !wrong && <Btn kind="plain" onClick={() => to(-1)}>Step back</Btn>}{!begun && back && <Btn kind="plain" onClick={back}>Go back</Btn>}</div></Side></div>;
}
