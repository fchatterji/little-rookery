// One game against a character, with or without Pip beside the board.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BOTS, botById } from '../content/bots';
import { modeById } from '../content/variants';
import { openingOf, openingById, isReal, toUci } from '../content/openings';
import type { Event } from '../content/voices';
import { Board } from '../ui/Board';
import { Btn, Pip, Top, Confetti, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, Critter, PIP } from '../ui/critters';
import { Piece } from '../ui/pieces';
import { moveSound } from '../ui/Solver';
import { OpeningTag } from './Openings';
import { Chess, START, gameEnd, sqName, type Color, type GameEnd } from '../core/chess';
import type { Line } from '../core/engine';
import { think, botMove } from '../core/brain';
import { winPct } from '../core/review';
import { asOther, deed, points, WORTH } from '../core/spot';
import { clues, danger, missedAsk, threat, why, RARE, type Danger } from '../core/coach';
import { lineFor, hello, favourite, remark, FACE } from '../core/talk';
import { begin, replay } from '../core/games';
import { sfx, autoSay, sayNext, hush, quiet } from '../core/sound';
import { useMe, update, log, type SavedGame } from '../state/store';
import { suggested, chessWins, pawnsFirst, eggReady } from '../core/pace';

export const END: Record<string, string> = { checkmate: 'Checkmate', stalemate: 'Stalemate. No moves left', repetition: 'The same position came three times', fifty: 'Fifty moves without a capture', material: 'Not enough pieces to checkmate', hill: 'The king reached the hill', threecheck: 'Three checks', promotion: 'A pawn made it home', captured: 'All pawns are gone', blocked: 'Everyone is stuck', resign: 'You stopped the game', agreed: 'You both said: let us call it a draw' };

/** Pieces a side has lost, compared with the starting position. */
function Lost({ g, start, side, set }: { g: Chess; start: string; side: Color; set: string }) {
  const s0 = new Chess(start); const out: number[] = []; let diff = 0;
  for (const k of [5, 4, 3, 2, 1]) { const c = k + side * 8, o = k + (1 - side) * 8, n = (x: Chess, p: number) => x.b.reduce((t, y) => t + (y === p ? 1 : 0), 0), a = n(s0, c), b = n(g, c), d = n(g, o); for (let i = 0; i < a - b; i++) out.push(c); diff += WORTH[k] * (d - b); }
  return <span class="lost">{out.map((c, i) => <Piece key={i} p={c} set={set} />)}{diff > 0 && <small>+{diff}</small>}</span>;
}

export function Game() {
  const p = useMe(), s = p.current; const [fin, setFin] = useState<SavedGame | null>(null);
  // Another tab may have played on. When this one is looked at again, it starts from the newest moves.
  const [tab, setTab] = useState(0), old = useRef(false); useEffect(() => { if (fin) return; const a = () => { if (document.hidden) old.current = true; }, b = () => { if (!document.hidden && old.current) { old.current = false; setTab((n) => n + 1); } }; window.addEventListener('storage', a); document.addEventListener('visibilitychange', b); return () => { window.removeEventListener('storage', a); document.removeEventListener('visibilitychange', b); }; }, [!!fin]);
  if (fin && s && s.id !== fin.id) return <GameRun key={s.id + tab} s={s} onEnd={setFin} />; // a new game was started from this screen
  if (!s && !fin) return <main class="page finish"><Bird outfit={p.outfit} round={false} size={140} mood="think" /><h1>No game right now</h1><Btn big href="#/play">Choose a friend to play</Btn></main>;
  return <GameRun key={(fin ?? s)!.id + tab} s={(fin ?? s)!} onEnd={setFin} />;
}

type Marks = Record<string, 'good' | 'bad' | 'look'>;
/** What Pip is doing right now. `more` is what he shows when the child asks. */
interface Tip { kind: 'praise' | 'ask' | 'tell' | 'warn' | 'hint'; text: string; mood?: 'happy' | 'cheer' | 'think' | 'oops'; arrows?: string[]; marks?: Marks; more?: { text: string; arrows?: string[]; marks?: Marks }; /** A better move was there: the clue comes after the move is taken back. */ missed?: boolean }
const CHEER = ['Well seen!', 'Yes!', 'Lovely!', 'Clever!', 'Good eyes!', 'Super!'];

function GameRun({ s, onEnd }: { s: SavedGame; onEnd: (g: SavedGame | null) => void }) {
  const p = useMe(), b = botById(s.bot), M = modeById(s.variant), mine = s.me as Color, theirs = (1 - s.me) as Color, usual = M.engine === 'chess'; const first = useMemo(() => replay(s), []); const g = useRef(first.g), checks = useRef(first.checks), moves = useRef([...s.moves]); const alive = useRef(true), turnId = useRef(0);
  const [, draw] = useState(0); const re = () => draw((n) => n + 1);
  const greet = useMemo(() => { const e: Event = s.moves.length ? 'back' : hello(p, b); return lineFor(b, e, { n: p.name }); }, []);
  const [busy, setBusy] = useState(false), [talk, setTalk] = useState(greet), [face, setFace] = useState({ how: 'nod', n: 0 }), [tip, setTip] = useState<Tip | null>(null), [step, setStep] = useState(0), [end, setEnd] = useState<GameEnd | null>(null), [ask, setAsk] = useState(false), [out, setOut] = useState<{ stars: number; gems: number; met: string[] } | null>(null), [close, setClose] = useState(false);
  const helped = useRef(!!s.helped), once = useRef(new Set<Event>()), still = useRef(0), worst = useRef(0), fav = useMemo(() => favourite(p), []);
  /** How Pip knows when to be quiet: turns since he spoke, dangers the child saw alone, warnings that were waved away. */
  const hushed = useRef(3), saw = useRef(0), waved = useRef(0), asked = useRef<Danger | null>(null), /** Dangers and chances that were named already: nothing is said twice. */ noted = useRef(new Set<string>());
  const store = () => update((q) => { if (q.current?.id === s.id) { q.current.moves = [...moves.current]; q.current.helped = helped.current; } });
  const speak = (e: Event, aloud = true, fill = {}) => { const t = lineFor(b, e, { n: p.name, ...fill }); setTalk(t); once.current.add(e); still.current = 0; setFace((f) => ({ how: FACE[e] ?? 'nod', n: f.n + 1 })); if (aloud) autoSay(t); return t; };
  const mood = () => { const a = points(g.current, mine); worst.current = Math.min(worst.current, a); return { still: still.current, once: once.current, ahead: a, worst: worst.current, left: g.current.b.reduce((n, x) => n + ((x & 7) > 1 && (x & 7) < 6 ? WORTH[x & 7] : 0), 0) }; };

  const finish = (e: GameEnd) => {
    setEnd(e); setBusy(false); setTip(null); const res = e.winner === null ? 'draw' : e.winner === mine ? 'win' : 'loss'; speak(res === 'win' ? 'lose' : res === 'loss' ? 'win' : 'draw'); setTimeout(() => sfx(res === 'win' ? 'win' : res === 'draw' ? 'good' : 'lose'), 250);
    const op = usual ? openingOf(moves.current, s.start) : null, name = op && isReal(op.o) ? op.o.id : undefined;
    const done: SavedGame = { ...s, moves: [...moves.current], result: res, reason: e.reason, helped: helped.current, opening: name, date: Date.now() }; const real = moves.current.length >= 10 || (e.reason !== 'resign' && moves.current.length >= 4); onEnd(done);
    update((q) => {
      if (q.current?.id !== s.id) return; // already counted in another tab
      q.current = null; if (moves.current.length > 1) q.games = [done, ...q.games.filter((x) => x.id !== done.id)].slice(0, 80); if (!real) return;
      const met: string[] = []; for (let i = 1; i <= (op?.at ?? 0); i++) { const x = openingOf(moves.current.slice(0, i), s.start)?.o; if (x && !(x.id in q.opens)) { q.opens[x.id] = 0; if (isReal(x)) met.push(x.id); } } if (name) q.opens[name] = (q.opens[name] ?? 0) + 1;
      const r = M.fun ? [1, 0, 0] : (q.bots[b.id] ??= [0, 0, 0]); const firstWin = res === 'win' && !r[0]; r[res === 'win' ? 0 : res === 'loss' ? 1 : 2]++; log(q, 'games');
      const stars = res === 'win' ? (M.fun ? 2 : helped.current ? 3 : 5) + (firstWin ? Math.ceil(b.level / 2) : 0) : 1, gems = res === 'win' ? 3 + (M.fun ? 0 : Math.ceil(b.level / 2)) + (firstWin ? 5 : 0) : res === 'draw' ? 3 : 2; q.stars += stars; q.gems += gems; setOut({ stars, gems, met });
    });
    // Time to look at the last position before the result covers it.
    setTimeout(() => alive.current && setClose(true), 1700);
  };
  const applied = (u: string) => { const c = g.current; if (!c.play(u)) return null; moves.current.push(u); if (c.inCheck()) checks.current[1 - c.turn]++; moveSound(c); store(); re(); return gameEnd(c, M.engine, checks.current); };

  // While the child thinks, Pip looks too: for the best move, and for what the other side is up to.
  const mind = useRef<{ fen: string; a: Promise<Line[]>; had: Promise<Danger | null>; /** The move the hints lead to. One for all steps. */ best?: Promise<Line[]> } | null>(null);
  const ponder = () => {
    const c = g.current, fen = c.fen(); if (mind.current?.fen === fen) return mind.current; const now = new Chess(fen), a = think(fen, { ms: 260, variant: M.engine, checks: [...checks.current] });
    return (mind.current = { fen, a, had: usual && !now.inCheck() ? think(asOther(now).fen(), { ms: 140 }).then((L) => threat(now, L[0], b.name)) : Promise.resolve(null) });
  };
  const myTurn = () => {
    setBusy(false); setStep(0); asked.current = null; setTip((t) => (t?.kind === 'praise' || t?.kind === 'tell' ? { ...t, arrows: undefined, marks: undefined } : null)); if (!s.coach) return;
    const m = ponder(); void Promise.all([m.had, m.a]).then(([d, A]) => {
      // With a checkmate on the board, a warning would point the wrong way.
      if (!alive.current || !d || m.fen !== g.current.fen() || (A[0]?.mate ?? 0) > 0) return; const mate = d.tag === 'mate' || d.tag === 'net'; if (!mate && (hushed.current < 2 || saw.current > 2 || points(g.current, mine) > 8)) return;
      asked.current = d; hushed.current = 0; setTip({ kind: 'ask', text: d.ask, mood: 'think', more: { text: d.tell, arrows: d.arrows, marks: d.marks } }); sayNext(d.ask);
    });
  };
  const botTurn = async (answered = false) => {
    const id = ++turnId.current; setBusy(true); const t = Date.now(); const h = moves.current.length; let u = '';
    try { u = await botMove(s.start, moves.current, b, M.engine, checks.current); } catch { /* fall through */ }
    if (!u) { const L = g.current.legal(); u = L.length ? g.current.uci(L[Math.floor(Math.random() * L.length)]) : ''; }
    await new Promise((r) => setTimeout(r, Math.max(0, (550 + Math.random() * 500) * b.tempo + (answered ? 700 : 0) - (Date.now() - t)))); await quiet(2500); if (!alive.current || id !== turnId.current || h !== moves.current.length || !u) return;
    const d = deed(g.current, u), e = applied(u); if (e) { finish(e); return; } still.current++;
    const ev = remark(d, true, mood()), op = usual ? openingOf(moves.current, s.start) : null, n = moves.current.length;
    if (ev && (!answered || ['queen', 'big', 'fork', 'castle'].includes(ev))) speak(ev);
    else if (!answered && op && op.o.id === fav && isReal(op.o) && !once.current.has('same')) speak('same', true, { o: op.o.name });
    else if (!answered && s.start === START && n > 2 && n < 9 && !once.current.has('book') && Math.random() < 0.6 && (mine ? b.opens.w : b.opens.b).some((l) => { const L = toUci(l); return L.length >= n && moves.current.every((x, i) => L[i] === x); })) speak('book');
    myTurn();
  };
  useEffect(() => { alive.current = true; if (s.result) return; const e = gameEnd(g.current, M.engine, checks.current); if (e) finish(e); else { autoSay(greet); if (g.current.turn !== mine) void botTurn(); else myTurn(); } return () => { alive.current = false; hush(); }; }, []);
  // A long think is a good thing. The friend says so once.
  useEffect(() => { if (busy || end || moves.current.length < 2 || once.current.has('long')) return; const t = setTimeout(() => { if (alive.current) speak('long'); }, 50000); return () => clearTimeout(t); }, [busy, end, moves.current.length]);

  const play = async (u: string) => {
    if (busy || end || g.current.turn !== mine) return; const before = new Chess(g.current.fen()), d = deed(before, u), m = s.coach ? ponder() : null, told = tip?.kind === 'tell' || step > 0; setTip(null); setStep(0);
    const e = applied(u); still.current++; hushed.current++;
    if (e?.reason === 'stalemate' && s.coach && points(g.current, mine) > 2) { const text = `Careful! Now ${b.name} has no move at all. That is stalemate, a draw. Want to look again?`; setBusy(true); setTip({ kind: 'warn', text, mood: 'oops', marks: { [u.slice(2, 4)]: 'bad' } }); autoSay(text); sfx('oops'); return; }
    if (e) { finish(e); return; }
    const ev = remark(d, false, mood()), line = ev ? speak(ev, !s.coach) : '';
    if (m) {
      const id = ++turnId.current; setBusy(true); const after = new Chess(g.current.fen()), [A, B, had] = await Promise.all([m.a, think(after.fen(), { ms: 220, variant: M.engine, checks: [...checks.current] }), m.had]); if (!alive.current || id !== turnId.current) return;
      const a = A[0], z = B[0], loss = a && z && a.move !== u ? winPct(a.score) - winPct(-z.score) : 0;
      if (a && z && loss > (waved.current > 1 ? 28 : 17)) {
        const D: Danger | null = !usual && z.mate === 1 ? { tag: 'net', ask: `What can ${b.name} do now? Remember how this game is won!`, tell: M.id === 'hill' ? 'The king can step onto the hill and win!' : M.id === 'threecheck' ? 'That would be the third check!' : 'A pawn gets home first!', arrows: [z.move.slice(0, 4) + ':bad'], marks: {} } : danger(after, z, b.name);
        const W = why(before, a.move, a, had), missed = !D || (!!a.mate && a.mate > 0 && !(z.mate && z.mate > 0)), text = missed ? missedAsk(W?.tag) : `Wait! ${D.ask}`, big = !!a.mate || !!z.mate, key = missed ? `chance ${a.move.slice(2, 4)}` : `danger ${D.arrows[0]?.slice(0, 4) ?? D.tag}`, chances = [...noted.current].filter((x) => x.startsWith('chance')).length, say = big || (!noted.current.has(key) && !(missed && chances > 2)); noted.current.add(key);
        if (say) { hushed.current = 0; setTip({ kind: 'warn', text, mood: 'oops', missed, more: missed ? clues(before, a, had)[1] : { text: D.tell, arrows: D.arrows, marks: D.marks } }); autoSay(text); sfx('oops'); return; }
      }
      const W = loss < 3 ? why(before, u, a?.move === u ? a : null, had) : null, rare = W ? RARE[W.tag] : 0, alone = !!asked.current && !told && loss < 9, enough = rare > 5 || (points(after, mine) < 9 && hushed.current > [9, 7, 5, 3, 2, 2][rare]), seen = g.current.repetitions() > 1 && points(after, mine) > 2; if (alone) saw.current++;
      const praise = alone && saw.current === 3 ? 'You see the dangers by yourself now. I will be quiet and watch.' : W && enough && !told ? `${CHEER[Math.floor(Math.random() * CHEER.length)]} ${W.text}` : alone ? 'You saw the danger and did something about it. That is how good players think!' : '';
      if (seen) { const t = 'We were here before. Three times the same position is a draw, so try something new!'; setTip({ kind: 'tell', text: t, mood: 'think' }); autoSay(t); }
      else if (praise) { hushed.current = 0; setTip({ kind: 'praise', text: praise, mood: 'cheer', arrows: rare > 4 ? W!.arrows : undefined }); autoSay(praise); } else if (line) autoSay(line);
    }
    void botTurn(!!line);
  };
  const back = (n: number, then?: Tip) => { turnId.current++; for (let i = 0; i < n && moves.current.length; i++) { const wasCheck = g.current.inCheck(); g.current.undo(); if (wasCheck) checks.current[g.current.turn]--; moves.current.pop(); } helped.current = true; setBusy(false); setStep(0); asked.current = null; if (n > 1 && !once.current.has('undo')) speak('undo'); setTip(then ?? { kind: 'tell', text: 'Take your time. Look at the whole board once more.', mood: 'happy' }); store(); re(); if (s.coach) ponder(); };
  const keep = () => { waved.current++; setTip(null); const e = gameEnd(g.current, M.engine, checks.current); if (e) finish(e); else void botTurn(); };
  const show = () => { if (!tip?.more) return; if (tip.missed) { const m = tip.more; back(1, { kind: 'hint', text: m.text, mood: 'think', marks: m.marks }); setStep(2); autoSay(m.text); return; } setTip({ ...tip, kind: tip.kind === 'warn' ? 'warn' : 'tell', text: tip.more.text, arrows: tip.more.arrows, marks: tip.more.marks, more: undefined }); autoSay(tip.more.text); };
  const hint = async () => {
    const f = g.current.fen(), m = ponder(); if (!step) setTip({ kind: 'hint', text: 'Let me look...', mood: 'think' }); m.best ??= think(f, { ms: 600, variant: M.engine, checks: [...checks.current] }); const [A, had] = await Promise.all([m.best, m.had]); if (!alive.current || f !== g.current.fen()) return;
    if (!A[0]) { setTip({ kind: 'hint', text: 'I am not sure. What do you think?', mood: 'think' }); return; }
    const c = clues(g.current, A[0], had)[Math.min(2, step)]; if (step) { helped.current = true; store(); } hushed.current = 0; setStep(Math.min(3, step + 1)); setTip({ kind: 'hint', text: c.text, mood: 'think', arrows: c.arrows, marks: c.marks }); autoSay(c.text);
  };

  const c = g.current, last = moves.current[moves.current.length - 1] ?? null; const sans = useMemo(() => { const x = new Chess(s.start); return moves.current.map((u) => { const m = x.find(u)!; const t = x.san(m); x.make(m); return t; }); }, [moves.current.length]);
  const op = usual && moves.current.length ? openingOf(moves.current, s.start) : null, named = op && isReal(op.o) ? op.o : null, poke = () => { speak('poke'); sfx('tap'); };
  const inCheck = s.coach && !busy && !end && !tip && c.inCheck(), who = inCheck ? c.attackers(c.king[mine], theirs) : [];
  const res = end ? (end.winner === null ? 'draw' : end.winner === mine ? 'win' : 'loss') : null, races = M.id === 'pawnrace' && pawnsFirst(p), sug = suggested(p);
  // After a win a new friend, after a loss an easier one.
  const next = res === 'win' ? (M.id === 'chess' ? BOTS.find((x) => x.level > b.level && !chessWins(p, x.id)) : races && sug.level > b.level ? sug : undefined) : res === 'loss' && (M.id === 'chess' || races) && sug.level < b.level ? sug : undefined, long = moves.current.length >= 80, look = M.id !== 'pawnrace' && moves.current.length > 3;
  const again = () => begin({ bot: b.id, mode: M.id, me: s.me, coach: !!s.coach });
  // On a small screen Pip's words can land below the edge, so bring them up.
  const tips = useRef<HTMLDivElement>(null); useEffect(() => { if (tip && tip.kind !== 'praise') tips.current?.scrollIntoView({ block: 'nearest' }); }, [tip]);
  const listRef = useRef<HTMLDivElement>(null); useEffect(() => { const el = listRef.current; if (el) { el.scrollTop = el.scrollHeight; el.scrollLeft = el.scrollWidth; } }, [sans.length]);
  const hill: Marks | undefined = M.id === 'hill' ? { d4: 'look', e4: 'look', d5: 'look', e5: 'look' } : undefined;
  const pipText = tip?.text ?? (inCheck ? `Check! The ${['', 'pawn', 'knight', 'bishop', 'rook', 'queen'][c.b[who[0]] & 7]} looks at your king. Step away, block, or take it.` : busy ? '' : !moves.current.length || (moves.current.length === 1 && mine) ? M.tip : '');
  return (
    <main class="page game playing"><Top title={M.id === 'chess' ? `You and ${b.name}` : M.name} back="#/play">{M.id === 'threecheck' && <span class="count">Checks {checks.current[mine]} : {checks.current[theirs]}</span>}{named && <OpeningTag o={named} fresh={!end && !(named.id in p.opens)} />}</Top>
      <div class="duo match">
        <div class="table">
          <div class="player them"><button type="button" class={`face ${face.how}`} key={face.n} aria-label={`Say hi to ${b.name}`} onClick={poke}><Critter kind={b.animal} size={54} /></button><div class="talk"><span class="who-line"><b>{b.name}</b>{busy && tip?.kind !== 'warn' && !end && <span class="dots" aria-label="thinking"><i /><i /><i /></span>}<Lost g={c} start={s.start} side={mine} set={p.pieces} /></span><p class="says" key={talk} aria-live="polite">{talk}</p></div></div>
          <Board fen={c.fen()} flip={mine === 1} can={!busy && !end ? mine : null} onMove={play} last={last} arrows={tip?.arrows ?? (inCheck ? who.map((x) => sqName(x) + sqName(c.king[mine]) + ':bad') : [])} marks={tip?.marks ?? hill} label={`Game against ${b.name}`} />
          <div class="player me"><Bird outfit={p.outfit} size={40} mood={res === 'win' ? 'cheer' : 'happy'} /><div class="talk"><span class="who-line"><b>{p.name}</b><em>{end ? '' : c.turn === mine && !busy ? 'Your turn' : ''}</em><Lost g={c} start={s.start} side={theirs} set={p.pieces} /></span></div></div>
        </div>
        <div class="side">
          {s.coach && !end && <div ref={tips} class={`coach ${tip?.kind ?? (pipText ? 'calm' : 'still')}`}>{pipText ? <Pip text={pipText} mood={tip?.mood ?? (inCheck ? 'oops' : 'happy')} speak={false}>
              {tip?.kind === 'warn' ? <div class="row">{tip.more && <Btn kind="gold" icon="eye" onClick={show}>{tip.missed ? 'Give me a clue' : 'Show me'}</Btn>}<Btn icon="undo" onClick={() => back(1)}>Take it back</Btn><Btn kind="soft" onClick={keep}>Keep it</Btn></div>
                : tip?.kind === 'ask' ? <div class="row"><Btn kind="soft" icon="eye" onClick={show}>Show me</Btn></div> : null}</Pip>
            : <p class="watching"><Bird outfit={PIP} round={false} size={44} /><span>I am watching. Ask me any time.</span></p>}</div>}
          <div class="row tools">{end ? <><Btn kind="gold" href={look ? `#/review/${s.id}` : '#/play'}>{look ? 'Look back with Pip' : 'Back to play'}</Btn><Btn kind="soft" onClick={again}>Play again</Btn></> : <>{s.coach && <><Btn kind="soft" icon="hint" disabled={busy || step > 2} onClick={hint}>{['Hint', 'More help', 'The move', 'Your move!'][step]}</Btn><Btn kind="soft" icon="undo" disabled={busy || moves.current.length < 2 || (mine === 1 && moves.current.length < 3)} onClick={() => back(2)}>Take back</Btn></>}<Btn kind="plain" icon="flag" onClick={() => setAsk(true)}>Stop</Btn></>}</div>
          <div class="moves" ref={listRef} aria-label="Moves">{sans.length ? sans.map((t, i) => <span key={i} class={i === sans.length - 1 ? 'on' : ''}>{i % 2 === 0 && <i>{i / 2 + 1}.</i>}{t}</span>) : <em>Moves will show here</em>}</div>
        </div>
      </div>
      {ask && <Sheet label="Stop the game?" onClose={() => setAsk(false)}><h2>Stop this game?</h2><p>{long ? 'This is a long game! You can carry on later, or call it a draw.' : `You can also go back and carry on later. ${b.name} will wait for you.`}</p><div class="row center"><Btn onClick={() => setAsk(false)}>Keep playing</Btn>{long && <Btn kind="soft" onClick={() => { setAsk(false); turnId.current++; finish({ winner: null, reason: 'agreed' }); }}>Call it a draw</Btn>}<Btn kind="soft" onClick={() => { setAsk(false); turnId.current++; finish({ winner: theirs, reason: 'resign' }); }}>Give up</Btn></div></Sheet>}
      {close && end && <Sheet label="Game over" onClose={() => setClose(false)}>{res === 'win' && <Confetti />}<div class={`versus ${res === 'win' ? 'won' : ''}`}><Bird outfit={p.outfit} size={100} mood={res === 'win' ? 'cheer' : 'happy'} /><Critter kind={b.animal} size={100} /></div><h1>{res === 'win' ? 'You won!' : res === 'draw' ? "It's a draw!" : `${b.name} won this one`}</h1><p>{END[end.reason]}.</p><p class="quote"><b>{b.name}:</b> {talk}</p>
        {out && <p class="earned"><Icon n="star" /> {out.stars} <Icon n="gem" /> {out.gems}</p>}{out && out.met.length > 0 && <p class="note"><b>New opening!</b> {openingById(out.met[out.met.length - 1])!.name} is in your album now.</p>}
        <div class="row center">{look && <Btn kind="gold" href={`#/review/${s.id}`}>Look back with Pip</Btn>}{next && <Btn kind={look ? 'main' : 'gold'} href={`#/setup/${next.id}${races ? '/pawnrace' : ''}`}>{res === 'win' ? 'Meet' : 'Play'} {next.name}</Btn>}{eggReady(p) ? <Btn kind="soft" href="#/">Hatch your egg</Btn> : <Btn kind="soft" onClick={again}>Play again</Btn>}</div></Sheet>}
    </main>
  );
}
