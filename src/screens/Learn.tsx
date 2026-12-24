import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { RANKS, LESSONS, lessonById } from '../content/lessons';
import type { Step } from '../content/lesson-types';
import { Board } from '../ui/Board';
import { Btn, Pip, Stars, Bar, Top, Confetti, Loading, Trouble, Say as Aloud, go, useLoad } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird } from '../ui/critters';
import { Solver, moveSound } from '../ui/Solver';
import { Chess, gameEnd, mTo, mPromo, sqOf, type Color } from '../core/chess';
import { tapAnswer } from '../core/steps';
import { think } from '../core/brain';
import { setFor, type Puzzle } from '../core/library';
import { rankOpen, nextLesson, nextTest, nextUp, demoStarts, DEMO_STEP, DEMO_REST, REPLY, LOOK } from '../core/pace';
import { sfx, sayList } from '../core/sound';
import { useMe, me as player, update, reward, log, today } from '../state/store';

export function Learn() {
  const p = useMe(), next = nextLesson(p), test = next ? -1 : nextTest(p);
  const cur = next?.rank ?? (test < 0 ? RANKS.length - 1 : test);
  const [open, setOpen] = useState(cur);
  return (
    <main class="page"><Top title="Lessons" read />
      {next && <a class="hero learn" href={`#/lesson/${next.id}`}><div><small>{p.place?.id === next.id ? 'Carry on' : 'Next lesson'}</small><h2>{next.name}</h2><p>{next.about}</p><span class="btn gold"><span>{p.place?.id === next.id ? 'Carry on' : 'Start'}</span></span></div><Bird outfit={p.outfit} round={false} size={130} mood="cheer" /></a>}
      {test >= 0 && <a class="hero learn" href={`#/test/${RANKS[test].id}`}><div><small>All lessons done</small><h2>{RANKS[test].name} test</h2><p>Show what you can do!</p><span class="btn gold"><span>Start</span></span></div><Bird outfit={p.outfit} round={false} size={130} mood="cheer" /></a>}
      <div class="ranks">
        {RANKS.map((r, i) => {
          const ok = rankOpen(p, i), done = r.lessons.filter((l) => p.lessons[l.id]).length, on = open === i;
          return (
            <section key={r.id} class={`rank ${ok ? '' : 'locked'} ${on ? 'open' : ''}`} style={{ '--c': r.color }}>
              <button type="button" class="rank-head" aria-expanded={on} onClick={() => { setOpen(on ? -1 : i); sfx('tap'); }}>
                <NestEgg i={i} /><span><b>{r.name}</b><small>{r.about}</small></span>
                <em>{p.tests[r.id] ? <Icon n="crown" size={26} /> : ok ? `${done} / ${r.lessons.length}` : <Icon n="lock" size={24} />}</em>
              </button>
              {on && <div class="rank-body">
                {!ok && <p class="note">Pass the {RANKS[i - 1].name} test to open these lessons.</p>}
                <ol class="tiles">{r.lessons.map((l, k) => ok ? (
                  <li key={l.id}><a class={`tile ${next?.id === l.id ? 'next' : ''}`} href={`#/lesson/${l.id}`}><span class="tile-ic"><Icon n={l.icon} size={34} /></span><b>{l.name}</b><small>{l.about}</small><Stars n={p.lessons[l.id] ?? 0} size={18} /></a></li>
                ) : <li key={l.id}><div class="tile"><span class="tile-ic"><Icon n="lock" size={30} /></span><b>{l.name}</b><small>{l.about}</small></div></li>)}</ol>
                <div class="row center">
                  {(ok || i === 0 || rankOpen(p, i - 1)) && <Btn kind={done === r.lessons.length && !p.tests[r.id] ? 'gold' : 'soft'} icon="crown" href={`#/test/${r.id}`}>{p.tests[r.id] ? 'Try the test again' : ok ? `${r.name} test` : `Skip ahead: ${r.name} test`}</Btn>}
                  {!!p.tests[r.id] && <Btn kind="soft" icon="print" href={`#/certificate/${r.id}`}>Certificate</Btn>}
                </div>
              </div>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
/** A little picture that grows from egg to rook as the ranks go up. */
export function NestEgg({ i, size = 56 }: { i: number; size?: number }) {
  const c = RANKS[i].color;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" style={{ flex: 'none' }}>
      <circle cx="32" cy="32" r="31" fill="#fff" /><g stroke="#22304a" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round">
        {i === 0 && <><path d="M32 12c9 0 14 12 14 20a14 14 0 0 1-28 0c0-8 5-20 14-20z" fill={c} /><circle cx="27" cy="28" r="2.500" fill="#fff" stroke="none" /><circle cx="37" cy="34" r="3" fill="#fff" stroke="none" /></>}
        {i === 1 && <><circle cx="32" cy="27" r="12" fill={c} /><path d="M17 32l5 5 5-5 5 5 5-5 5 5 5-5c0 10-6 16-15 16s-15-6-15-16z" fill="#fff" /><circle cx="28" cy="25" r="1.600" fill="#22304a" /><circle cx="36" cy="25" r="1.600" fill="#22304a" /><path d="M30 29h4l-2 3z" fill="#fff" /></>}
        {i >= 2 && <><path d={['M14 34q-4-8 0-12 6 2 10 8M50 34q4-8 0-12-6 2-10 8', 'M16 32Q6 26 6 16q12 2 20 12M48 32q10-6 10-16-12 2-20 12', 'M16 32Q4 28 3 14q14 0 24 14M48 32q12-4 13-18-14 0-24 14', 'M16 34Q4 30 2 14q14 0 25 14M48 34q12-4 14-20-14 0-25 14'][i - 2]} fill={c} /><path d="M32 18c10 0 14 8 14 16s-5 14-14 14-14-6-14-14 4-16 14-16z" fill={c} /><path d="M32 30c6 0 9 4 9 9s-4 9-9 9-9-4-9-9 3-9 9-9z" fill="#fff" stroke="none" opacity=".8" /><circle cx="27" cy="27" r="1.700" fill="#22304a" /><circle cx="37" cy="27" r="1.700" fill="#22304a" /><path d="M29 31h6l-3 4z" fill="#f5b52e" /></>}
        {i === 5 && <path d="M23 18l-2-10 6 4 5-6 5 6 6-4-2 10z" fill="#f5b52e" />}
      </g>
    </svg>
  );
}

const OOPS = ['Not that one. Try again!', 'Good idea, but not here.', 'Hmm, look once more.'];
export function LessonPlayer({ id }: { id: string }) {
  const lesson = lessonById(id); const p = useMe(); const place = p.place?.id === id && lesson && p.place.i < lesson.steps.length ? p.place : null;
  const [i, setI] = useState(place?.i ?? 0); const [done, setDone] = useState(false); const slips = useRef(place?.slips ?? 0);
  if (!lesson) return <main class="page"><Top title="Lessons" back="#/learn" /><p>I could not find that lesson.</p></main>;
  if (!rankOpen(p, lesson.rank)) return <main class="page"><Top title={lesson.name} back="#/learn" /><Pip text="This lesson is still locked. Pass the test before it to open it." /><Btn href="#/learn">Back to lessons</Btn></main>;
  const step = lesson.steps[i];
  const next = () => {
    if (i + 1 < lesson.steps.length) { setI(i + 1); update((q) => { q.place = { id, i: i + 1, slips: slips.current, v: 2 }; }); return; }
    const stars = slips.current <= 1 ? 3 : slips.current <= 4 ? 2 : 1;
    update((q) => { const old = q.lessons[id] ?? 0; q.lessons[id] = Math.max(old, stars); log(q, 'lessons'); q.place = null; reward(q, Math.max(0, stars - old), old ? 1 : 5, ''); });
    sfx('win'); setDone(true);
  };
  if (done) {
    const s = slips.current <= 1 ? 3 : slips.current <= 4 ? 2 : 1; const l = nextLesson(p), t = nextTest(p), more = l ? { text: `Next: ${l.name}`, to: `/lesson/${l.id}` } : t >= 0 ? { text: `${RANKS[t].name} test`, to: `/test/${RANKS[t].id}` } : null, up = nextUp(p, id) ?? more;
    return (
      <main class="page finish"><Confetti /><Aloud text={`Lesson done! You have ${s} star${s > 1 ? 's' : ''}. ${up ? `${up.text}.` : ''}`} /><Bird outfit={p.outfit} round={false} size={170} mood="cheer" /><h1>Lesson done!</h1><Stars n={s} size={52} /><p>{s === 3 ? 'Perfect flying!' : 'Well done! Play it again any time to earn three stars.'}{p.egg === today() && ' This is a good place to stop, too.'}</p>
        <div class="row center">{up && <Btn big kind="gold" href={`#${up.to}`}>{up.text}</Btn>}{more && more.to !== up?.to && <Btn big kind="soft" href={`#${more.to}`}>{more.text}</Btn>}<Btn big kind={more && more.to !== up?.to ? 'plain' : 'soft'} href="#/learn">All lessons</Btn></div>
      </main>
    );
  }
  return (
    <main class="page game">
      <Top title={lesson.name} back="#/learn"><span class="count">{i + 1} / {lesson.steps.length}</span></Top>
      <Bar v={i} max={lesson.steps.length} label="Lesson progress" />
      <StepView key={id + i} s={step} next={next} slip={() => { slips.current++; }} back={i ? () => setI(i - 1) : undefined} />
    </main>
  );
}

function StepView(q: { s: Step; next: () => void; slip: () => void; back?: () => void }) {
  switch (q.s.t) {
    case 'say': return <Say {...q} s={q.s} />;
    case 'quiz': return <Quiz {...q} s={q.s} />;
    case 'tap': return <Tap {...q} s={q.s} />;
    case 'collect': case 'take': return <Collect {...q} s={q.s} />;
    case 'drill': return <Drill {...q} s={q.s} />;
    case 'play': return <PlayOut {...q} s={q.s} />;
    default: return <Find {...q} s={q.s} />;
  }
}
type V<K extends Step['t']> = { s: Extract<Step, { t: K }>; next: () => void; slip: () => void; back?: () => void };

/** Text with a picture. A demo plays again when a slow reader has finished, then the picture that goes with the text comes back. */
export function Say({ s, next, back }: Omit<V<'say'>, 'slip'>) {
  const [fen, setFen] = useState(s.fen ?? null), [last, setLast] = useState<string | null>(null), [n, setN] = useState(0);
  useEffect(() => {
    if (!s.demo || !s.fen) return; const T: number[] = [], start = () => { setFen(s.fen!); setLast(null); }; start();
    const calm = player()?.set.calm || matchMedia('(prefers-reduced-motion: reduce)').matches, at = n ? [500] : demoStarts(s.text, s.demo.length, calm);
    at.forEach((t, j) => {
      const g = new Chess(s.fen!); s.demo!.forEach((m, k) => T.push(window.setTimeout(() => { g.turn = (g.b[sqOf(m)] >> 3) as Color; g.play(m); moveSound(g); setFen(g.fen()); setLast(m); }, t + k * DEMO_STEP)));
      if (j < at.length - 1 || s.arrows || s.marks) T.push(window.setTimeout(start, t + (s.demo!.length - 1) * DEMO_STEP + DEMO_REST));
    });
    return () => T.forEach(clearTimeout);
  }, [n]);
  const moved = last !== null;
  return <div class="duo">{fen && <Board fen={fen} last={last} flip={s.flip} arrows={moved ? [] : s.arrows} marks={moved ? undefined : s.marks} />}<div class="side"><Pip text={s.text} /><div class="row"><Btn big onClick={next}>Got it</Btn>{s.demo && <Btn kind="soft" icon="again" onClick={() => setN(n + 1)}>Show me again</Btn>}{back && <Btn kind="plain" onClick={back}>Go back</Btn>}</div></div></div>;
}
function Quiz({ s, next, slip }: V<'quiz'>) {
  const order = useMemo(() => s.options.map((o, i) => ({ o, i, r: Math.random() })).sort((a, b) => a.r - b.r), []);
  const [no, setNo] = useState<number[]>([]), [ok, setOk] = useState(false), [lit, setLit] = useState(-1);
  const ask = () => sayList(s.text, order.map((x) => x.o), setLit); useEffect(() => { if (player()?.set.voice) ask(); }, []);
  const pick = (i: number) => { if (ok) return; if (i === 0) { setOk(true); sfx('good'); } else if (!no.includes(i)) { slip(); setNo([...no, i]); sfx('oops'); } };
  return <div class={`duo ${s.fen ? '' : 'solo'}`}>{s.fen && <Board fen={s.fen} flip={s.flip} arrows={s.arrows} marks={s.marks} />}<div class="side"><Pip text={ok ? 'Yes! ' + (s.why ?? 'That is right.') : no.length ? 'Not that one. Try another!' : s.text} onSpeak={ok || no.length ? undefined : ask} mood={ok ? 'cheer' : no.length ? 'oops' : 'think'} />
    {(ok || !!no.length) && <p class="q">{s.text}</p>}
    <div class="options">{order.map(({ o, i }, k) => <button type="button" key={i} class={`option ${ok && i === 0 ? 'yes' : no.includes(i) ? 'no' : ''} ${lit === k && !ok && !no.length ? 'hear' : ''}`} disabled={no.includes(i) || (ok && i !== 0)} onClick={() => pick(i)}>{o}</button>)}</div>{ok && <Btn big onClick={next}>Next</Btn>}</div></div>;
}
function Tap({ s, next, slip }: V<'tap'>) {
  const ans = useMemo(() => tapAnswer(s), []); const [got, setGot] = useState<string[]>([]), [bad, setBad] = useState<string | null>(null), [msg, setMsg] = useState(''), [show, setShow] = useState(false);
  const ok = got.length === ans.length;
  const tap = (q: string) => {
    if (ok || got.includes(q)) return;
    if (ans.includes(q)) { const n = [...got, q]; setGot(n); setBad(null); sfx(n.length === ans.length ? 'good' : 'star'); setMsg(n.length === ans.length ? s.praise ?? 'You found them all!' : ''); }
    else { slip(); setBad(q); sfx('oops'); setMsg(s.hint ?? OOPS[0]); setTimeout(() => setBad(null), 700); }
  };
  const marks: Record<string, 'good' | 'bad' | 'look'> = { ...s.marks }; if (show) ans.forEach((a) => (marks[a] = 'look')); got.forEach((a) => (marks[a] = 'good')); if (bad) marks[bad] = 'bad';
  return <div class="duo"><Board fen={s.fen} onTap={tap} marks={marks} flip={s.flip} /><div class="side"><Pip text={ok ? msg : msg || s.text} mood={ok ? 'cheer' : bad ? 'oops' : 'think'} />{!ok && msg && <p class="q">{s.text}</p>}
    {ans.length > 1 && <p class="found">{got.length} of {ans.length} found</p>}<div class="row">{ok ? <Btn big onClick={next}>Next</Btn> : <Btn kind="soft" icon="hint" onClick={() => { slip(); if (msg === s.hint || !s.hint) setShow(true); else setMsg(s.hint); }}>Hint</Btn>}</div></div></div>;
}
function Collect({ s, next, slip }: V<'collect' | 'take'>) {
  const stars0 = s.t === 'collect' ? s.stars : [], rocks = s.t === 'collect' ? s.rocks ?? [] : [];
  const [fen, setFen] = useState(s.fen), [stars, setStars] = useState(stars0), [n, setN] = useState(0), [last, setLast] = useState<string | null>(null), [msg, setMsg] = useState('');
  const left = s.t === 'collect' ? stars.length : (fen.split(' ')[0].match(/[pnbrq]/g) ?? []).length; const ok = left === 0;
  const reset = () => { setFen(s.fen); setStars(stars0); setN(0); setLast(null); setMsg(''); };
  const move = (u: string) => {
    const g = new Chess(fen); if (!g.play(u)) return; const to = u.slice(2, 4), cap = g.stack[0].cap;
    // In "take" tasks an unguarded king step is fine, but walking into danger is not allowed by the rules already.
    g.turn = 0; g.ep = -1; const hit = stars.includes(to); const rest = stars.filter((x) => x !== to); setStars(rest); setN(n + 1); setLast(u); const f = g.fen(); setFen(f);
    const remain = s.t === 'collect' ? rest.length : (f.split(' ')[0].match(/[pnbrq]/g) ?? []).length;
    sfx(!remain ? 'good' : hit ? 'star' : cap ? 'capture' : 'move');
    if (!remain) setMsg(n + 1 <= s.par ? 'Perfect! You cannot do it in fewer moves.' : `You did it in ${n + 1} moves! It can be done in ${s.par}.`);
    else if (n + 1 >= s.par * 3 && !msg) setMsg(s.hint ?? 'Take your time. You can start again if you like.');
    // stuck pawn
    if (remain && !new Chess(f).legal().length) { setMsg('Oh, stuck! Start again and try another way.'); slip(); }
  };
  return <div class="duo"><Board fen={fen} can={ok ? null : 0} onMove={move} stars={stars} rocks={rocks} last={last} /><div class="side"><Pip text={msg || s.text} mood={ok ? 'cheer' : 'happy'} />{!ok && msg && <p class="q">{s.text}</p>}<p class="found">Moves: {n} {ok ? '' : <span class="muted">(best is {s.par})</span>}</p>
    <div class="row">{ok ? <Btn big onClick={next}>Next</Btn> : <>{s.hint && <Btn kind="soft" icon="hint" onClick={() => setMsg(s.hint!)}>Hint</Btn>}</>}{n > 0 && <Btn kind="soft" icon="again" onClick={reset}>{ok && n > s.par ? 'Try for the best' : 'Start again'}</Btn>}</div></div></div>;
}
function Find({ s, next, slip }: V<'move' | 'line' | 'mate'>) {
  const me = (s.fen.split(' ')[1] === 'b' ? 1 : 0) as Color; const g = useRef(new Chess(s.fen));
  const [fen, setFen] = useState(s.fen), [k, setK] = useState(0), [ph, setPh] = useState<'think' | 'wait' | 'done'>('think'), [last, setLast] = useState<string | null>(null), [msg, setMsg] = useState(''), [bad, setBad] = useState<string | null>(null), [arrow, setArrow] = useState<string[]>([]); const misses = useRef(0);
  const T = useRef<number[]>([]); useEffect(() => () => T.current.forEach(clearTimeout), []); const later = (f: () => void, ms: number) => T.current.push(window.setTimeout(f, ms));
  const answer = () => { if (s.t === 'move') return s.ok[0]; if (s.t === 'line') return s.moves[k]; const c = g.current; const m = c.legal().find((x) => { c.make(x); const e = gameEnd(c)?.reason === 'checkmate'; c.undo(); return e; })!; return c.uci(m); };
  const win = (u: string) => { setPh('done'); setLast(u); setMsg(s.praise || 'Yes, that is it!'); later(() => sfx('good'), 130); };
  const move = (u: string) => {
    const c = g.current; if (!c.play(u)) return; moveSound(c); const e = gameEnd(c); setFen(c.fen()); setArrow([]);
    const right = s.t === 'move' ? s.ok.includes(u) : s.t === 'line' ? u === s.moves[k] || e?.reason === 'checkmate' : e?.reason === 'checkmate';
    if (right) { if (s.t === 'line' && k + 1 < s.moves.length && !e) { setLast(u); setPh('wait'); setMsg('Good! Keep going.'); later(() => { const r = s.moves[k + 1]; c.play(r); moveSound(c); setFen(c.fen()); setLast(r); if (k + 2 >= s.moves.length) win(r); else { setK(k + 2); setPh('think'); } }, REPLY); } else win(u); return; }
    misses.current++; slip(); setPh('wait'); setBad(u.slice(2, 4)); later(() => sfx('oops'), 120);
    setMsg(e?.reason === 'stalemate' ? 'Careful, that is stalemate! Nobody wins.' : (s.t === 'move' && s.no) || OOPS[(misses.current - 1) % 3]);
    later(() => { c.undo(); setFen(c.fen()); setBad(null); setPh('think'); if (misses.current >= 3) setArrow([answer().slice(0, 4)]); }, LOOK);
  };
  const hint = () => { if (s.hint && msg !== s.hint) setMsg(s.hint); else { slip(); setArrow([answer().slice(0, 4)]); setMsg('Here is a clue.'); } };
  return <div class="duo"><Board fen={fen} flip={s.flip ?? me === 1} can={ph === 'think' ? me : null} onMove={move} last={last} marks={bad ? { [bad]: 'bad' } : ph === 'done' && last ? { [last.slice(2, 4)]: 'good' } : undefined} arrows={arrow} /><div class="side"><Pip text={msg || s.text} mood={ph === 'done' ? 'cheer' : bad ? 'oops' : 'think'} />{ph !== 'done' && msg && <p class="q">{s.text}</p>}<div class="row">{ph === 'done' ? <Btn big onClick={next}>Next</Btn> : <Btn kind="soft" icon="hint" disabled={ph !== 'think'} onClick={hint}>Hint</Btn>}</div></div></div>;
}
function Drill({ s, next, slip }: V<'drill'>) {
  const [ps, bad, again] = useLoad(() => setFor([s, ...(s.mix ?? [])], s.n), []); const [i, setI] = useState(-1), [ok, setOk] = useState(false);
  if (bad) return <Trouble again={again} />; if (!ps) return <Loading />;
  if (i < 0) return <div class="duo solo"><div class="side"><Pip text={s.text} mood="cheer" /><Btn big onClick={() => setI(0)}>Start ({ps.length} puzzles)</Btn></div></div>;
  return <Solver p={ps[i]} title={s.text} onDone={(r) => { if (r.mistakes + r.hints > 0) slip(); setOk(true); }} side={<><p class="found">Puzzle {i + 1} of {ps.length}</p>{ok && <Btn big onClick={() => { setOk(false); if (i + 1 < ps.length) setI(i + 1); else next(); }}>{i + 1 < ps.length ? 'Next puzzle' : 'Next'}</Btn>}</>} />;
}
/** Play a position out against the engine, with a goal. Shared with the endgame gym. */
export function PlayOut({ s, next, slip, onWin }: Omit<V<'play'>, 'back'> & { onWin?: (moves: number) => void }) {
  const me = (s.fen.split(' ')[1] === 'b' ? 1 : 0) as Color; const g = useRef(new Chess(s.fen));
  const [fen, setFen] = useState(s.fen), [last, setLast] = useState<string | null>(null), [ph, setPh] = useState<'me' | 'them' | 'won' | 'lost'>('me'), [msg, setMsg] = useState(''), [arrow, setArrow] = useState<string[]>([]), [n, setN] = useState(0); const alive = useRef(true); const run = useRef(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const end = (won: boolean, text: string, moves: number) => { setPh(won ? 'won' : 'lost'); setMsg(text); setTimeout(() => sfx(won ? 'win' : 'oops'), 150); if (won) onWin?.(moves); else slip(); };
  const reset = () => { run.current++; g.current = new Chess(s.fen); setFen(s.fen); setLast(null); setPh('me'); setMsg(''); setN(0); setArrow([]); };
  const judge = (count: number, mineMoved: boolean): boolean => {
    const c = g.current, e = gameEnd(c), lm = c.stack[c.stack.length - 1];
    if (s.goal === 'promote') {
      if (mineMoved && mPromo(lm.m)) { const safe = !c.attackers(mTo(lm.m), c.turn).some((q) => c.legal(q).some((m) => mTo(m) === mTo(lm.m))); if (safe && !(e?.reason === 'stalemate')) { end(true, 'A new queen! You did it!', count); return true; } }
      if (![...c.b].some((x) => x === 1 + me * 8 || x === 5 + me * 8)) { end(false, 'Oh no, the pawn is gone. Try again!', count); return true; }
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
  const back = () => { run.current++; const c = g.current; c.undo(); if (c.turn !== me) c.undo(); setFen(c.fen()); setLast(null); setMsg(''); setArrow([]); setN(n - 1); setPh('me'); };
  const hint = async () => { const r = run.current, f = fen; const L = await think(fen, { ms: 600 }); if (alive.current && r === run.current && f === g.current.fen() && L[0]) { setArrow([L[0].move.slice(0, 4)]); setMsg(s.hint ?? 'Try this move.'); } };
  return <div class="duo"><Board fen={fen} flip={me === 1} can={ph === 'me' ? me : null} onMove={move} last={last} arrows={arrow} /><div class="side"><Pip text={msg || s.text} mood={ph === 'won' ? 'cheer' : ph === 'lost' ? 'oops' : 'think'} />{msg && ph !== 'won' && <p class="q">{s.text}</p>}<p class="found">Moves: {n} <span class="muted">of {s.max}</span></p>
    <div class="row">{ph === 'won' ? <Btn big onClick={next}>Next</Btn> : <><Btn kind="soft" icon="hint" disabled={ph !== 'me'} onClick={hint}>Hint</Btn>{n > 0 && n < s.max && <Btn kind="soft" icon="undo" disabled={ph === 'them'} onClick={back}>Take back</Btn>}{n > 0 && <Btn kind={ph === 'lost' ? 'main' : 'soft'} icon="again" onClick={reset}>Start again</Btn>}</>}</div></div></div>;
}

const NEED = 6, TOTAL = 8;
export function RankTest({ id }: { id: string }) {
  const i = RANKS.findIndex((r) => r.id === id), r = RANKS[i], p = useMe(); const [salt, setSalt] = useState(() => String(Date.now() % 1000));
  const [ps, bad, again] = useLoad<Puzzle[]>(async () => (r ? setFor(r.test, TOTAL, salt) : []), [id, salt]);
  const [k, setK] = useState(-1), [res, setRes] = useState<boolean[]>([]), [wait, setWait] = useState(false);
  if (!r) return <main class="page"><Top title="Test" back="#/learn" /></main>;
  if (bad) return <Trouble again={again} />; if (!ps) return <Loading />;
  const good = res.filter(Boolean).length, over = res.length >= TOTAL && !wait;
  if (k < 0) return <main class="page finish"><NestEgg i={i} size={120} /><h1>{r.name} test</h1><p>Solve {NEED} of {TOTAL} puzzles on your first try, without hints. You can take the test as often as you like.</p><div class="row center"><Btn big kind="gold" onClick={() => setK(0)}>I am ready</Btn><Btn big kind="soft" href="#/learn">Not yet</Btn></div></main>;
  if (over) {
    const pass = good >= NEED;
    return <main class="page finish"><Aloud text={pass ? `You passed! You are a ${r.name}!` : 'So close! Practise a little and try again. You can do this.'} />{pass && <Confetti />}<NestEgg i={i} size={130} /><h1>{pass ? `You passed! You are a ${r.name}!` : 'So close!'}</h1><p>{good} of {TOTAL} right.{pass ? '' : ' Practise a little and try again. You can do this.'}</p><div class="row center">{pass ? <><Btn big kind="gold" icon="print" href={`#/certificate/${r.id}`}>My certificate</Btn><Btn big kind="soft" href="#/learn">{i < 5 ? `Open ${RANKS[i + 1].name} lessons` : 'All lessons'}</Btn></> : <><Btn big kind="gold" onClick={() => { setRes([]); setK(-1); setSalt(String(Date.now() % 1000)); }}>Try again</Btn><Btn big kind="soft" href="#/learn">Back to lessons</Btn></>}</div></main>;
  }
  return <main class="page game"><Top title={`${r.name} test`} back="#/learn"><span class="count">{Math.min(k + 1, TOTAL)} / {TOTAL}</span></Top><div class="pips">{ps.map((_, j) => <i key={j} class={res[j] === undefined ? '' : res[j] ? 'yes' : 'no'} />)}</div>
    <Solver p={ps[k]} noHint onDone={(x) => {
      const n = [...res, x.mistakes + x.hints === 0]; setRes(n); setWait(true);
      if (n.length >= TOTAL) update((q) => { log(q, 'lessons'); if (n.filter(Boolean).length >= NEED) { const first = !q.tests[r.id]; q.tests[r.id] ||= Date.now(); reward(q, first ? 10 : 0, first ? 25 : 2); } });
    }} side={wait ? <Btn big onClick={() => { setWait(false); if (res.length < TOTAL) setK(k + 1); else sfx(good >= NEED ? 'win' : 'lose'); }}>{res.length < TOTAL ? 'Next puzzle' : 'See my result'}</Btn> : null} /></main>;
}
export function Certificate({ id }: { id: string }) {
  const p = useMe(), i = RANKS.findIndex((r) => r.id === id), r = RANKS[i], when = r && p.tests[r.id];
  if (!when) return <main class="page"><Top title="Certificate" back="#/learn" /><p>Pass the test to get this certificate.</p></main>;
  return <main class="page"><Top title="Certificate" back="#/learn"><Btn icon="print" onClick={() => print()}>Print</Btn></Top>
    <article class="cert" style={{ '--c': r.color }}><NestEgg i={i} size={110} /><small>Little Rookery</small><h2>{r.name}</h2><p>This certificate is proudly given to</p><h1>{p.name}</h1><p>for learning: {r.about.toLowerCase()}.</p><div class="cert-foot"><span>{new Date(when).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</span><Bird outfit={p.outfit} size={84} /><span>Pip, head of the nest</span></div></article></main>;
}
