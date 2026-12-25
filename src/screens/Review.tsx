// Looking back at a game: a short story of what mattered, the whole game move by move, and the child's own missed chances as puzzles.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { botById } from '../content/bots';
import { MODES, modeById } from '../content/variants';
import { WORDS } from '../content/training';
import { lessonById } from '../content/lessons';
import { openingById } from '../content/openings';
import { Board } from '../ui/Board';
import { Btn, Cheer, Pip, Top, Bar, Trouble, Confetti, Sheet } from '../ui/common';
import { Side, useWish } from '../ui/stage';
import { lift } from '../anim/turn';
import { Bird, Critter } from '../ui/critters';
import { Icon } from '../ui/icons';
import { moveSound } from '../ui/Solver';
import { Mini } from './Openings';
import { END } from './Game';
import { Chess, gameEnd, toPgn, type Color } from '../core/chess';
import { think } from '../core/brain';
import { review, accuracy, GRADES, winPct, type Ply, type Grade } from '../core/review';
import { tell, goodMoves, fair, inWords, type Moment, type Story } from '../core/story';
import { begin, replay } from '../core/games';
import { beginDare } from '../ui/dare';
import { dareById } from '../content/dares';
import { rankOpen, LOOK } from '../core/pace';
import { sfx, autoSay } from '../core/sound';
import { giveFile } from '../pwa';
import { useMe, me as player, update, reward, log, type SavedGame, type Own } from '../state/store';

/** Games that were thought through during this visit. */
const done = new Map<string, Ply[]>();
const strip = (s: SavedGame): Ply[] => { const g = new Chess(s.start); return s.moves.map((u) => { const m = g.find(u)!, san = g.san(m), by = g.turn; g.make(m); return { uci: u, san, fen: g.fen(), by, cp: 0, best: '', bestSan: '', loss: 0, grade: 'good', note: '' } as Ply; }); };

export function Review({ id, plain }: { id: string; plain?: boolean }) {
  const p = useMe(), s = p.games.find((x) => x.id === id); const [ps, setPs] = useState<Ply[] | null>(() => done.get(id) ?? null), [n, setN] = useState(0), [bad, setBad] = useState(0), [all, setAll] = useState(!!plain); const alive = useRef(true);
  const V = s ? modeById(s.variant) : MODES[0];
  useEffect(() => {
    alive.current = true; if (!s || ps) return () => { alive.current = false; };
    if (plain) setPs(strip(s));
    else void review(s.start, s.moves, V.engine, setN, () => alive.current, s.moves.length > 90 ? 90 : 160).then((r) => { if (!r) return; done.set(id, r); setPs(r); update((q) => { const x = q.games.find((y) => y.id === id); if (x && x.accuracy === undefined) { x.accuracy = accuracy(r, s.me as Color); q.reviews++; reward(q, 2, 2, 'Good thinking!'); } }); }).catch(() => { if (alive.current) setBad(-1); });
    return () => { alive.current = false; };
  }, [id, Math.max(0, bad)]);
  if (!s) return <main class="page"><Top title="Look back" back="#/games" /><p>I could not find that game.</p></main>;
  if (bad < 0) return <Trouble text="I could not think that game through. Shall we try again?" again={() => setBad(Date.now())} />;
  const op = openingById(s.opening);
  if (!ps) return <main class="page finish looking"><Bird outfit={p.outfit} round={false} size={120} mood="think" /><h1>Pip is reading your game</h1><div style={{ width: 'min(340px,80vw)' }}><Bar v={n} max={s.moves.length} label="Looking at the game" /></div>{op && <div class="meanwhile"><Mini o={op} /><p><b>{op.name}</b>{op.text}</p></div>}<Btn kind="plain" href="#/games">Stop</Btn></main>;
  return all ? <Moves s={s} ps={ps} plain={plain} back={plain ? undefined : () => { lift(); setAll(false); }} /> : <StoryView s={s} ps={ps} all={() => { lift(); setAll(true); }} />;
}

/** A word from the word book, one tap away. */
export function WordLink({ w }: { w?: string }) {
  const [on, setOn] = useState(false), x = WORDS.find((y) => y.w === w); if (!x) return null;
  return <><button type="button" class="wordlink" onClick={() => { sfx('tap'); setOn(true); autoSay(`${x.w}. ${x.t}`); update((q) => { if (!q.words.includes(x.w)) q.words.push(x.w); }); }}><Icon n="learn" size={18} />What is: {x.w}?</button>{on && <Sheet label={x.w} onClose={() => setOn(false)}><h2>{x.w}</h2>{x.fen && <Board fen={x.fen} arrows={x.arrows} marks={x.marks} quiet />}<p>{x.t}</p><Btn onClick={() => setOn(false)}>Got it</Btn></Sheet>}</>;
}

/** One question on the board: play a move at least as good as the best one. Used by the story and by the child's own puzzles. */
function Better({ fen, me, best, ok, ask, praise, variant, onDone, children, flip, shy }: { fen: string; me: Color; best: string; ok?: string[]; ask: string; praise: string; variant: ReturnType<typeof modeById>['engine']; onDone: (clean: boolean) => void; children?: preact.ComponentChildren; flip?: boolean; shy?: string }) {
  const [now, setNow] = useState({ fen, last: null as string | null }), [msg, setMsg] = useState(''), [ph, setPh] = useState<'try' | 'look' | 'no' | 'yes'>('try'), miss = useRef(0), live = useRef(true); const [help, setHelp] = useState(0); useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const g0 = new Chess(fen);
  const move = async (u: string) => {
    if (ph !== 'try') return; const g = new Chess(fen); if (!g.play(u)) return; moveSound(g); setNow({ fen: g.fen(), last: u }); let good = u === best || !!ok?.includes(u) || gameEnd(g, variant)?.winner === me;
    if (!good && !ok) { setPh('look'); setMsg('Let me look...'); const e = gameEnd(g, variant), A = await think(fen, { ms: 350, variant }), L = e ? [{ score: 0, mate: undefined }] : await think(g.fen(), { ms: 350, variant }); if (!live.current) return; good = !!A[0] && !!L[0] && !(A[0].mate === 1) && winPct(A[0].score) - winPct(-L[0].score) < 5; }
    if (good) { setPh('yes'); setTimeout(() => sfx('good'), 130); const t = u === best || ok?.[0] === u ? `Yes! ${praise}` : 'Yes! That is a strong move too.'; setMsg(t); autoSay(t); onDone(!miss.current && !help); return; }
    miss.current++; setPh('no'); sfx('oops'); const t = u === shy ? 'That is the move from the game. Try another one!' : ['Not quite. Look once more!', 'Hmm, not yet. Which piece could do more?', 'Close! Look at the marked piece.'][Math.min(2, miss.current - 1)]; setMsg(t); autoSay(t);
    setTimeout(() => { if (!live.current) return; setNow({ fen, last: null }); setPh('try'); if (miss.current > 2) setHelp((h) => Math.max(h, miss.current > 3 ? 2 : 1)); }, LOOK);
  };
  const clue = () => { const h = Math.min(2, help + 1); setHelp(h); const t = h === 1 ? `Look at the ${inWords(g0, best).split(' ')[0].replace('castles', 'king')} on ${best.slice(0, 2)}.` : 'Here it is. Can you see why?'; setMsg(t); autoSay(t); };
  const wish = useWish(ph === 'try', () => { if (help < 2) clue(); });
  return <div class="duo"><Board fen={now.fen} flip={flip ?? me === 1} can={ph === 'try' ? me : null} onMove={move} last={now.last} arrows={help > 1 && ph === 'try' ? [best.slice(0, 4)] : undefined} marks={ph === 'no' && now.last ? { [now.last.slice(2, 4)]: 'bad' } : ph === 'yes' && now.last ? { [now.last.slice(2, 4)]: 'good' } : help && ph === 'try' ? { [best.slice(0, 2)]: 'look' } : undefined} label="Find a better move" />
    <Side text={msg || ask} q={!!msg && ph !== 'yes' && ask} mood={ph === 'yes' ? 'cheer' : ph === 'no' ? 'oops' : 'think'} speak={!msg}><div class="row">{ph !== 'yes' && <Btn kind="soft" icon="hint" disabled={help > 1} onClick={() => (ph === 'try' ? clue() : wish())}>{help ? 'Show me' : 'Hint'}</Btn>}{children}</div></Side></div>;
}

const KIND: Record<Moment['kind'], { icon: string; c: string }> = { great: { icon: 'star', c: '#2c8a50' }, missed: { icon: 'gem', c: '#2a7fb0' }, slip: { icon: 'bell', c: '#c96a12' } };
function StoryView({ s, ps, all }: { s: SavedGame; ps: Ply[]; all: () => void }) {
  const p = useMe(), b = botById(s.bot), V = modeById(s.variant), me = s.me as Color, st = useMemo<Story>(() => tell(s, ps, b.name), []), [at, setAt] = useState(0), far = useRef(0), [saved, setSaved] = useState(0), N = st.moments.length, win = s.result === 'win';
  // The child's own chances become puzzles. The good answers are worked out once, while the story is read.
  useEffect(() => { let on = true; void (async () => { for (const m of st.chances) { if (V.engine !== 'chess' || player().mine.some((x) => x.id === `${s.id}-${m.i}`)) continue; const ok = goodMoves(await think(m.fen, { ms: 700, multipv: 6 })); if (!on) return; if (ok[0] !== m.best && !ok.includes(m.best)) continue; const L = [m.best, ...ok.filter((x) => x !== m.best)]; if (!fair(m, L)) continue; setSaved((n) => n + 1); update((q) => { const x: Own = { id: `${s.id}-${m.i}`, fen: m.fen, ok: L, ask: m.ask, tell: m.tell, bot: s.bot, date: Date.now() }; q.mine = [x, ...q.mine.filter((y) => y.id !== x.id)].sort((a, c) => +!!a.done - +!!c.done).slice(0, 40); }); } })(); return () => { on = false; }; }, []);
  const jump = (n: number) => { const x = Math.max(0, Math.min(N + 1, n)); far.current = Math.max(far.current, x); if (!at || !x || x > N || at > N) lift(); setAt(x); window.scrollTo(0, 0); }, step = (d: number) => jump(at + d);
  const les = st.next.lesson ? lessonById(st.next.lesson) : undefined, open = les && rankOpen(p, les.rank), waiting = p.mine.filter((x) => !x.done).length, castle = accuracy(ps, me);
  const dots = <ol class="chapters" aria-label={`Part ${at + 1} of ${N + 2}`}>{Array.from({ length: N + 2 }, (_, i) => <li key={i} class={i === at ? 'now' : i <= far.current ? 'past' : ''} style={i && i <= N ? { '--c': KIND[st.moments[i - 1].kind].c } : undefined}><button type="button" disabled={i > far.current} aria-current={i === at} aria-label={i === 0 ? 'The beginning' : i > N ? 'The end' : st.moments[i - 1].title} onClick={() => { sfx('tap'); jump(i); }}><Icon n={i === 0 ? 'learn' : i > N ? 'flag' : KIND[st.moments[i - 1].kind].icon} size={18} /></button></li>)}</ol>;
  const now = st.moments[at - 1], top = <Top title={now ? <span class="moment" style={{ '--c': KIND[now.kind].c }}><Icon n={KIND[now.kind].icon} size={22} />{now.title}</span> : 'The story of your game'} back="#/games" />;
  if (!at) { const t = `${win ? `This is how you won against ${b.name}.` : s.result === 'draw' ? `You and ${b.name} shared this one.` : `This is your game against ${b.name}.`} ${st.opening ? `The opening is called ${st.opening.name}.` : ''} ${N > 1 ? `${['', '', 'Two', 'Three'][N]} moments mattered most.` : N ? 'One moment mattered most.' : 'It was a short one.'}`;
    return <main class="page game story first" key="a">{top}{dots}<div class="cover"><div class="versus"><Bird outfit={p.outfit} round={false} size="100%" mood={win ? 'cheer' : 'happy'} /><Mini fen={replay(s).g.fen()} flip={s.me === 1} /><Critter kind={b.animal} whole size="100%" mood={s.result === 'loss' ? 'cheer' : 'happy'} /></div><p class="endline">{win ? 'You won' : s.result === 'draw' ? 'A draw' : `${b.name} won`}. {END[s.reason ?? ''] ? END[s.reason ?? ''] + '.' : ''}</p></div><Pip text={t} mood="happy" />
      {st.opening && <div class="meanwhile"><Mini o={st.opening} /><p><b>{st.opening.name}</b>{st.opening.text}</p></div>}<div class="row center"><Btn big kind="gold" onClick={() => step(1)}>{N ? 'Tell me' : 'Go on'}</Btn><Btn kind="soft" onClick={all}>All moves</Btn></div></main>; }
  if (at <= N) return <main class="page game story" key={at}>{top}{dots}<MomentView key={at} m={st.moments[at - 1]} no={at} s={s} next={() => step(1)} last={at === N} /></main>;
  return <main class="page game story ending" key="z">{top}{dots}{win && <Confetti />}<Pip text={win ? 'What a story! Here is what I noticed.' : 'That was the story. Here is what I noticed.'} read={`Here is what I noticed. ${st.well} And next time: ${st.next.text}`} mood="cheer" /><div class="takeaway good"><Icon n="star" size={30} /><p><b>You did this well</b>{st.well}</p></div><div class="takeaway try"><Icon n="hint" size={30} /><p><b>Try this next time</b>{st.next.text}{open && <a href={`#/lesson/${les!.id}`}>Lesson: {les!.name}</a>}</p></div>
    {saved > 0 && <div class="takeaway puzzle"><Icon n="puzzle" size={30} /><p><b>{saved === 1 ? 'A new puzzle, made by you' : `${saved} new puzzles, made by you`}</b>{saved === 1 ? 'Your missed chance is' : 'Your missed chances are'} in your own puzzle box now.<a href="#/again">Try {waiting === 1 ? 'it' : 'them'}</a></p></div>}
    <p class="muted center-text">Careful moves: {castle}%</p><div class="row center"><Btn big kind="gold" onClick={() => { const d = dareById(s.dare); if (d) beginDare(d, !!s.coach); else begin({ bot: s.bot, mode: s.variant, me: s.me, coach: !!s.coach }); }} disabled={!!p.current?.moves.length}>Play {b.name} again</Btn><Btn kind="soft" onClick={all}>All moves</Btn><Btn kind="soft" href="#/games">Done</Btn></div></main>;
}
/** One moment. First it is played once more, then the child can try it. */
function MomentView({ m, no, s, next, last }: { m: Moment; no: number; s: SavedGame; next: () => void; last: boolean }) {
  const g = useMemo(() => { const x = new Chess(m.fen); x.play(m.u); return x.fen(); }, []), me = s.me as Color, [shown, setShown] = useState(false), [run, setRun] = useState(false), [ok, setOk] = useState(false);
  useEffect(() => { const t = setTimeout(() => { const x = new Chess(m.fen); x.play(m.u); moveSound(x); setShown(true); }, 1100); return () => clearTimeout(t); }, []);
  const on = <Btn big={ok} kind={m.kind === 'great' || ok ? 'main' : 'soft'} onClick={next}>{last ? 'And the end' : 'Go on'}</Btn>;
  if (run) return <Better fen={m.fen} me={me} best={m.kind === 'great' ? m.u : m.best} ask={m.ask} praise={m.tell} shy={m.kind === 'great' ? undefined : m.u} variant={modeById(s.variant).engine} onDone={() => setOk(true)}>{on}</Better>;
  return <div class="duo"><Board fen={shown ? g : m.fen} last={shown ? m.u : null} flip={me === 1} arrows={shown ? m.arrows : undefined} marks={shown ? m.marks : undefined} label={`Moment ${no}`} /><Side text={m.text} mood={m.kind === 'great' ? 'cheer' : 'think'}><div class="row">{m.kind === 'great' ? <>{on}<Btn kind="soft" onClick={() => setRun(true)}>Play it once more</Btn></> : <><Btn kind="gold" onClick={() => setRun(true)}>Find something better</Btn>{on}</>}</div><WordLink w={m.word} /></Side></div>;
}

/** The whole game, move by move. */
function Moves({ s, ps, plain, back }: { s: SavedGame; ps: Ply[]; plain?: boolean; back?: () => void }) {
  const p = useMe(), [at, setAt] = useState(-1), [run, setRun] = useState(false), [flip, setFlip] = useState(false), b = botById(s.bot), mine = s.me as Color, V = modeById(s.variant);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('.board,input,textarea')) return; if (e.key === 'ArrowLeft') setAt((a) => Math.max(-1, a - 1)); if (e.key === 'ArrowRight') setAt((a) => Math.min(ps.length - 1, a + 1)); }; document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, []);
  useEffect(() => { setRun(false); if (at >= 0) { const q = ps[at]; if (!plain && q.by === s.me) autoSay(q.note); } }, [at]);
  const row = useRef<HTMLDivElement>(null); useEffect(() => { const el = row.current?.querySelector<HTMLElement>('.on'); if (el && row.current) row.current.scrollTo({ left: el.offsetLeft - row.current.clientWidth / 2, top: el.offsetTop - row.current.clientHeight / 2 }); }, [at]);
  const my = ps.filter((x) => x.by === mine), cur = at >= 0 ? ps[at] : null, weak = cur && cur.by === mine && ['oops', 'uhoh', 'ok'].includes(cur.grade), bads = ps.map((x, i) => (x.by === mine && (x.grade === 'oops' || x.grade === 'uhoh') ? i : -1)).filter((i) => i >= 0), nextBad = bads.find((i) => i > at), count = (g: Grade) => my.filter((x) => x.grade === g).length, before = at > 0 ? ps[at - 1].fen : s.start;
  const evalNow = cur ? cur.cp : 20, W = Math.max(1, ps.length - 1), pts = ps.map((x, i) => `${(i / W) * 100},${100 - winPct(x.cp)}`), acc = accuracy(ps, mine), up = mine === (flip ? 1 : 0);
  const summary = acc >= 85 ? 'What a careful game!' : acc >= 65 ? 'A good game with a few slips.' : 'A wild game! Tap on the wavy picture to jump to a moment.';
  const save = () => { const t = toPgn(s.start, s.moves, { Event: 'Little Rookery', White: mine ? b.name : 'Me', Black: mine ? 'Me' : b.name, Date: new Date(s.date).toISOString().slice(0, 10).replace(/-/g, '.'), Result: s.result === 'draw' ? '1/2-1/2' : (s.result === 'win') === (mine === 0) ? '1-0' : '0-1' }); void giveFile(t, 'game.pgn', 'application/x-chess-pgn'); };
  /* What changes its size from move to move stands below, so that the button for the next move stays under the finger. */
  const slip = nextBad !== undefined && <Btn kind="soft" icon="next" onClick={() => setAt(nextBad)}>Next slip</Btn>, moves = <div class="moves" ref={row}>{ps.map((x, i) => <button type="button" key={i} class={i === at ? 'on' : ''} onClick={() => setAt(i)}>{i % 2 === 0 && <i>{i / 2 + 1}.</i>}{x.san}{!plain && x.by === mine && x.grade !== 'good' && x.grade !== 'forced' && <u style={{ background: GRADES[x.grade].color }} />}</button>)}</div>, steps = <div class="row steps"><Btn kind="soft" icon="first" label="Start" onClick={() => setAt(-1)} /><Btn kind="soft" icon="back" label="Back one move" onClick={() => setAt(Math.max(-1, at - 1))} /><Btn icon="next" label="Next move" onClick={() => setAt(Math.min(ps.length - 1, at + 1))} /><Btn kind="soft" icon="last" label="End" onClick={() => setAt(ps.length - 1)} /></div>, more = <div class="row">{back && <Btn kind="plain" icon="learn" onClick={back}>The story</Btn>}<Btn kind="plain" icon="down" onClick={save}>Save game file</Btn></div>;
  return <main class="page game"><Top title={plain ? 'Watch again' : 'All moves'} back={back ? undefined : '#/games'} onBack={back}><Btn kind="plain" icon="flip" label="Turn the board" onClick={() => setFlip(!flip)} /></Top>
    {run && cur ? <Better key={at} fen={before} me={mine} best={cur.best} shy={cur.uci} ask="Can you find a better move?" praise={`${cur.bestSan} is the best move.`} variant={V.engine} flip={(mine === 1) !== flip} onDone={() => {}}><Btn kind="soft" onClick={() => setRun(false)}>Back to the game</Btn></Better>
      : <div class="duo"><div class="table evalwrap">{!plain && <div class="evalbar" role="img" aria-label={`White's chances ${Math.round(winPct(evalNow))}%`}><i style={{ height: `${up ? winPct(evalNow) : 100 - winPct(evalNow)}%` }} class={up ? 'w' : 'b'} /></div>}
        <Board fen={cur?.fen ?? s.start} flip={(mine === 1) !== flip} last={cur?.uci ?? null} arrows={weak && cur ? [cur.best.slice(0, 4) + ':good'] : undefined} marks={cur && !plain ? { [cur.uci.slice(2, 4)]: cur.grade === 'uhoh' || cur.grade === 'oops' ? 'bad' : cur.grade === 'ok' ? 'look' : 'good' } : undefined} show={at === ps.length - 1} label="Game board" /></div>
        <div class="side walk">{steps}{moves}
          {cur && !plain ? <Pip text={cur.by === mine ? cur.note : `${b.name} played ${cur.san}.`} speak={false} mood={cur.by !== mine ? 'happy' : weak ? 'think' : 'cheer'}>{cur.by === mine && <span class="grade" style={{ background: GRADES[cur.grade].color }}>{GRADES[cur.grade].name}</span>}<div class="row">{weak && cur.grade !== 'ok' && <Btn kind="gold" onClick={() => setRun(true)}>Try again here</Btn>}{slip}</div></Pip>
            : !plain ? <Pip text={summary}><div class="score"><b>{acc}%</b><span>careful moves</span></div><ul class="tally">{(['wow', 'best', 'good', 'ok', 'oops', 'uhoh'] as Grade[]).map((x) => <li key={x}><i style={{ background: GRADES[x].color }}>{GRADES[x].mark}</i>{GRADES[x].name}<b>{count(x)}</b></li>)}</ul>{slip && <div class="row">{slip}</div>}</Pip> : null}
          {!plain && <svg class="graph" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Who was winning through the game" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.round(((e.clientX - r.left) / r.width) * W)); }}><rect width="100" height="100" fill="#3d4a6b" /><path d={`M0,100L${pts.join('L')}L100,100z`} fill="#fdf8ec" /><path d="M0 50h100" stroke="#f5a524" stroke-width=".8" vector-effect="non-scaling-stroke" stroke-dasharray="4 4" />{at >= 0 && <path d={`M${(at / W) * 100} 0v100`} stroke="#ef6351" stroke-width="3" vector-effect="non-scaling-stroke" />}</svg>}
          {more}
        </div></div>}
  </main>;
}

/** Puzzles from the child's own games. A solved one leaves the box. */
export function OwnPuzzles() {
  const p = useMe(), [list] = useState(() => player().mine.filter((x) => !x.done).slice(0, 10)), [k, setK] = useState(0), [ok, setOk] = useState(false), x = list[k];
  if (!x) { const left = p.mine.filter((y) => !y.done).length; return <main class="page finish"><Cheer outfit={p.outfit} rays={!!list.length} /><h1>{!list.length ? 'No puzzles of your own yet' : left ? 'Good work!' : 'All your own puzzles are solved!'}</h1><p>{!list.length ? 'Play a game and look back at it with Pip. A chance you missed turns into a puzzle here.' : left ? `${left} more can wait for another day.` : 'Next time you see such a chance in a game, you will know it.'}</p><div class="row center"><Btn big href="#/play">Play a game</Btn><Btn big kind="soft" href="#/games">My games</Btn></div></main>; }
  return <main class="page game"><Top title="From your own games" back="#/play"><span class="count">{k + 1} / {list.length}</span></Top><p class="from">You against {botById(x.bot).name}, {new Date(x.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</p>
    <Better key={x.id} fen={x.fen} me={(x.fen.split(' ')[1] === 'b' ? 1 : 0) as Color} best={x.ok[0]} ok={x.ok} ask={x.ask} praise={x.tell} variant="chess" onDone={(clean) => { setOk(true); update((q) => { const y = q.mine.find((z) => z.id === x.id); if (y && clean) y.done = Date.now(); log(q, 'puzzles'); if (clean) reward(q, 2, 2, 'You found it this time!'); }); }}>{ok && <Btn big onClick={() => { if (k + 1 >= list.length) lift(); setOk(false); setK(k + 1); }}>{k + 1 < list.length ? 'Next' : 'Done'}</Btn>}</Better></main>;
}
