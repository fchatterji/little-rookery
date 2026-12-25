// One game against a character, with or without Pip beside the board.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BOTS, botById } from '../content/bots';
import { modeById } from '../content/variants';
import { openingOf, openingById, isReal, toUci } from '../content/openings';
import type { Event } from '../content/voices';
import { Board } from '../ui/Board';
import { Btn, Top, Confetti, Sheet } from '../ui/common';
import { calm } from '../anim/loop';
import { Seat, Side, friendFeels, helperFeels, quietly, reachFor, thinking, flight, useAfter, QUIET } from '../ui/stage';
import { Icon } from '../ui/icons';
import { Bird, type Mood as Look } from '../ui/critters';
import { Perches, Loot } from '../ui/nest';
import { useTalk } from '../ui/motion';
import { Piece } from '../ui/pieces';
import { moveSound } from '../ui/Solver';
import { OpeningTag } from './Openings';
import { Chess, START, gameEnd, sqName, type Color, type GameEnd } from '../core/chess';
import type { Line } from '../core/engine';
import { think, botMove } from '../core/brain';
import { winPct } from '../core/review';
import { asOther, deed, points, WORTH, type Deed } from '../core/spot';
import { clues, missedAsk, plain, plan, slip, threat, why, RARE, type Danger } from '../core/coach';
import { lineFor, stale, hello, favourite, remark, feeling, lookOf } from '../core/talk';
import { begin, replay } from '../core/games';
import { dareById, dareMoves, track } from '../content/dares';
import { news } from '../content/friends';
import { DareEnd, DareInfo, DareTag, beginDare } from '../ui/dare';
import { sfx, autoSay, sayNext, hush, quiet } from '../core/sound';
import { useMe, update, log, holdNotes, type SavedGame } from '../state/store';
import { suggested, chessWins, pawnsFirst, eggReady, LAND } from '../core/pace';

export const END: Record<string, string> = { checkmate: 'Checkmate', stalemate: 'Stalemate. No moves left', repetition: 'The same position came three times', fifty: 'Fifty moves without a capture', material: 'Not enough pieces to checkmate', hill: 'The king reached the hill', threecheck: 'Three checks', promotion: 'A pawn made it home', captured: 'All pawns are gone', blocked: 'Everyone is stuck', resign: 'You stopped the game', agreed: 'You both said: let us call it a draw' };

/** Pieces a side has lost, compared with the starting position. `at` points at the newest one, where the board lets it land. */
const counts = (b: ArrayLike<number>) => { const n = new Uint8Array(16); for (let i = 0; i < b.length; i++) n[b[i]]++; return n; };
function Lost({ g, start, side, set, at }: { g: Chess; start: string; side: Color; set: string; at: { current: () => Element | null } }) {
  const box = useRef<HTMLSpanElement>(null), had = useRef<number[]>([]);
  const s0 = useMemo(() => counts(new Chess(start).b), [start]), now = counts(g.b); const out: number[] = []; let diff = 0, grown = 0;
  for (const k of [5, 4, 3, 2, 1]) { const c = k + side * 8, o = k + (1 - side) * 8, a = s0[c], b = now[c], d = now[o]; grown += Math.max(0, b - a); for (let i = k === 1 ? grown : 0; i < a - b; i++) out.push(c); diff += WORTH[k] * (d - b); }
  const i = out.length > had.current.length ? out.findIndex((x, k) => x !== had.current[k]) : -1; at.current = () => box.current?.children[i]?.firstElementChild ?? null; useLayoutEffect(() => { had.current = out; });
  return <span class="lost" ref={box}>{out.map((c, i) => <i key={i}><Piece p={c} set={set} /></i>)}{diff > 0 && <small>+{diff}</small>}</span>;
}

export function Game() {
  const p = useMe(), s = p.current; const [fin, setFin] = useState<SavedGame | null>(null);
  // Another tab may have played on. When this one is looked at again, it starts from the newest moves.
  const [tab, setTab] = useState(0), old = useRef(false); useEffect(() => { if (fin) return; const a = () => { if (document.hidden) old.current = true; }, b = () => { if (!document.hidden && old.current) { old.current = false; setTab((n) => n + 1); } }; window.addEventListener('storage', a); document.addEventListener('visibilitychange', b); return () => { window.removeEventListener('storage', a); document.removeEventListener('visibilitychange', b); }; }, [!!fin]);
  if (fin && s && s.id !== fin.id) return <GameRun key={s.id + tab} s={s} onEnd={setFin} />; // a new game was started from this screen
  if (!s && !fin) return <main class="page finish"><Bird outfit={p.outfit} round={false} size={140} mood="think" /><h1>No game right now</h1><Btn big href="#/play">Choose a friend to play</Btn></main>;
  return <GameRun key={(fin ?? s)!.id + tab} s={(fin ?? s)!} onEnd={setFin} />;
}

/** How long before its move a hand reaches out, and how long a piece is on its way at most. */
const REACH = 240, wait = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms))), /** Until the piece that has just been moved stands on its square. */ down = async () => { await wait(LAND); if (flight()) await wait(flight() + 20); };
type Marks = Record<string, 'good' | 'bad' | 'look'>;
/** What Pip is doing right now. `more` is what he shows when the child asks. */
interface Tip { kind: 'praise' | 'ask' | 'tell' | 'warn' | 'hint'; text: string; mood?: 'happy' | 'cheer' | 'think' | 'oops'; arrows?: string[]; marks?: Marks; more?: { text: string; arrows?: string[]; marks?: Marks }; /** A better move was there: the clue comes after the move is taken back. */ missed?: boolean }
const AGAIN = ['Take your time. Look at the whole board once more.', 'Good idea. What do they want to do? And what do you want?', 'Back it goes. Look at every piece, also at the edges.'];
const CHEER = ['Well seen!', 'Yes!', 'Lovely!', 'Clever!', 'Good eyes!', 'Super!'];

function GameRun({ s, onEnd }: { s: SavedGame; onEnd: (g: SavedGame | null) => void }) {
  /** A challenge, and whether it is played like a small exercise: from its own position, so it does not count as a game won against the friend. */
  const dare = dareById(s.dare), small = !!dare?.start;
  const p = useMe(), b = botById(s.bot), M = modeById(s.variant), mine = s.me as Color, theirs = (1 - s.me) as Color, usual = M.engine === 'chess'; const first = useMemo(() => replay(s), []); const g = useRef(first.g), checks = useRef(first.checks), moves = useRef([...s.moves]), sans = useRef(useMemo(() => { const x = new Chess(s.start); return s.moves.map((u) => { const m = x.find(u)!, t = x.san(m); x.make(m); return t; }); }, [])); const alive = useRef(true), turnId = useRef(0);
  const [, draw] = useState(0); const re = () => draw((n) => n + 1);
  const greet = useMemo(() => { const e: Event = s.moves.length ? 'back' : hello(p, b); return lineFor(b, e, { n: p.name }); }, []);
  const [busy, setBusy] = useState(false), [talk, setTalk] = useState(greet), [tip, setTip] = useState<Tip | null>(null), [step, setStep] = useState(0), [end, setEnd] = useState<GameEnd | null>(null), [ask, setAsk] = useState(false), [info, setInfo] = useState(false), [out, setOut] = useState<{ stars: number; gems: number; met: string[]; first: boolean; token?: boolean } | null>(null), [close, setClose] = useState(false);
  const helped = useRef(!!s.helped), once = useRef(new Set<Event>((s.start.split(' ')[0].match(/[qrbn]/gi)?.length ?? 0) < 6 ? ['few'] : [])), still = useRef(0), backs = useRef(0), worst = useRef(0), fav = useMemo(() => favourite(p), []);
  /** How Pip knows when to be quiet: turns since he spoke, dangers the child saw alone, warnings that were waved away. */
  const hushed = useRef(3), saw = useRef(0), waved = useRef(0), asked = useRef<Danger | null>(null), /** Dangers and chances that were named already: nothing is said twice. */ noted = useRef(new Set<string>()), /** Checkmates that were pointed out, and turns without getting anywhere while far ahead. */ mates = useRef(0), drift = useRef(0), idles = useRef(0), /** What the last warning was about. */ about = useRef('');
  /** Two faces: the friend and the child's own bird. They answer to what happens on the board, then look at it again. */
  const [looks, setLooks] = useState<[Look, Look]>([lookOf(b, s.moves.length ? 'back' : 'hi'), 'happy']), rest = useRef(0), chat = useTalk(talk), taken = [useRef<() => Element | null>(() => null), useRef<() => Element | null>(() => null)];
  const feel = (f: (x: [Look, Look]) => [Look, Look], ms = 2800) => { clearTimeout(rest.current); setLooks(f); if (ms) rest.current = window.setTimeout(() => alive.current && setLooks(['happy', 'happy']), ms); };
  const react = (d: Deed, own: boolean) => { const [x, y] = feeling(d), bird = (e: Event | null): Look => (!e ? 'happy' : e === 'gone' ? 'sad' : ['ouch', 'forked', 'checked'].includes(e) ? 'oops' : 'cheer'), [t, m] = own ? [x, y] : [y, x]; if (x || y) feel(() => [t ? lookOf(b, t) : 'happy', bird(m)]); if (t) friendFeels(t); if (m && (!s.coach || ['big', 'queen', 'fork'].includes(m))) helperFeels(m); };
  const fair = (l: Line) => (usual ? l : plain(l));
  const store = () => update((q) => { if (q.current?.id === s.id) { q.current.moves = [...moves.current]; q.current.helped = helped.current; } });
  const speak = (e: Event, aloud = true, fill = {}) => { const t = lineFor(b, e, { n: p.name, ...fill }); setTalk(t); friendFeels(e); once.current.add(e); still.current = 0; if (e === 'idle') idles.current++; else if (e !== 'book' && e !== 'same') feel((x) => [lookOf(b, e), x[1]]); if (aloud) autoSay(t); return t; };
  const mood = () => { const a = points(g.current, mine); worst.current = Math.min(worst.current, a); return { still: still.current, idles: idles.current, once: once.current, ahead: a, worst: worst.current, left: g.current.b.reduce((n, x) => n + ((x & 7) > 1 && (x & 7) < 6 ? WORTH[x & 7] : 0), 0) }; };

  const finish = (e: GameEnd) => {
    setEnd(e); setBusy(false); setTip(null); const res = e.winner === null ? 'draw' : e.winner === mine ? 'win' : 'loss'; speak(res === 'win' ? 'lose' : res === 'loss' ? 'win' : 'draw'); feel((x) => [x[0], res === 'win' ? 'cheer' : 'happy'], 0); setTimeout(() => sfx(res === 'win' ? 'win' : res === 'draw' ? 'good' : 'lose'), 250);
    const op = usual ? openingOf(moves.current, s.start) : null, name = op && isReal(op.o) ? op.o.id : undefined;
    const done: SavedGame = { ...s, moves: [...moves.current], result: res, reason: e.reason, helped: helped.current, opening: name, date: Date.now() }; const way = dare && track(dare, done), won = way?.state === 1, real = won || moves.current.length - dareMoves(dare ?? {}).length >= 10 || (e.reason !== 'resign' && moves.current.length >= 4), fun = M.fun || small; onEnd(done); holdNotes(4600);
    update((q) => {
      if (q.current?.id !== s.id) return; // already counted in another tab
      q.current = null; if (moves.current.length > 1) q.games = [done, ...q.games.filter((x) => x.id !== done.id)].slice(0, 80); if (!real) return;
      const met: string[] = []; for (let i = 1; i <= (op?.at ?? 0); i++) { const x = openingOf(moves.current.slice(0, i), s.start)?.o; if (x && !(x.id in q.opens)) { q.opens[x.id] = 0; if (isReal(x)) met.push(x.id); } } if (name) q.opens[name] = (q.opens[name] ?? 0) + 1;
      const token = won && !(dare!.id in q.tokens); if (token) q.tokens[dare!.id] = Date.now();
      const r = fun ? [1, 0, 0] : (q.bots[b.id] ??= [0, 0, 0]); const firstWin = res === 'win' && !r[0]; r[res === 'win' ? 0 : res === 'loss' ? 1 : 2]++; log(q, 'games');
      const stars = (res === 'win' ? (fun ? 2 : helped.current ? 3 : 5) + (firstWin ? Math.ceil(b.level / 2) : 0) : 1) + (token ? 3 : 0), gems = (res === 'win' ? 3 + (fun ? 0 : Math.ceil(b.level / 2)) + (firstWin ? 5 : 0) : res === 'draw' ? 3 : 2) + (token ? 6 : 0); q.stars += stars; q.gems += gems; setOut({ stars, gems, met, first: firstWin && !fun, token });
    });
    // Time to look at the last position before the result covers it: a checkmate is a scene of its own.
    setTimeout(() => alive.current && setClose(true), e.reason === 'checkmate' && !calm() ? 2300 : 1700);
  };
  /** After the last move: first the piece comes down. */
  const over = useRef(false), ending = async (e: GameEnd) => { over.current = true; setBusy(true); await down(); if (alive.current && over.current) finish(e); };
  const applied = (u: string) => { const c = g.current, m = c.find(u), t = m === undefined ? '' : c.san(m); if (!c.play(u)) return null; moves.current.push(u); sans.current.push(t); if (c.inCheck()) checks.current[1 - c.turn]++; moveSound(c); store(); re(); return gameEnd(c, M.engine, checks.current); };

  // While the child thinks, Pip looks too: for the best move, and for what the other side is up to.
  const mind = useRef<{ fen: string; a: Promise<Line[]>; had: Promise<Danger | null>; /** The move the hints lead to. One for all steps. */ best?: Promise<Line[]> } | null>(null);
  const ponder = () => {
    const c = g.current, fen = c.fen(); if (mind.current?.fen === fen) return mind.current; const now = new Chess(fen), a = think(fen, { ms: 260, variant: M.engine, checks: [...checks.current] });
    return (mind.current = { fen, a, had: usual && !now.inCheck() ? think(asOther(now).fen(), { ms: 140 }).then((L) => threat(now, L[0], b.name)) : Promise.resolve(null) });
  };
  const myTurn = () => {
    setBusy(false); setStep(0); asked.current = null; if (wish.current) { wish.current = false; setTimeout(() => { if (alive.current) help.current(); }, LAND + 120); } setTip((t) => (t?.kind === 'praise' || t?.kind === 'tell' ? { ...t, arrows: undefined, marks: undefined } : null)); if (!s.coach) return;
    const m = ponder(); void Promise.all([m.had, m.a]).then(([d, A]) => {
      // With a checkmate on the board, a warning would point the wrong way.
      if (!alive.current || m.fen !== g.current.fen()) return; const mate = d?.tag === 'mate' || (d?.tag === 'net' && hushed.current > 2), ahead = points(g.current, mine);
      if (!d || (A[0]?.mate ?? 0) > 0 || (!mate && (hushed.current < 2 || saw.current > 2 || ahead > 8))) {
        if (usual && ahead > 7 && drift.current > 5 && hushed.current > 2 && A[0] && !g.current.inCheck()) { const P = plan(g.current), c = clues(g.current, A[0], d)[1]; drift.current = -4; hushed.current = 0; setTip({ kind: 'ask', text: P.text, mood: 'happy', marks: P.marks, more: { text: c.text, marks: c.marks } }); sayNext(P.text); } return;
      }
      asked.current = d; hushed.current = 0; setTip({ kind: 'ask', text: d.ask, mood: 'think', more: { text: d.tell, arrows: d.arrows, marks: d.marks } }); sayNext(d.ask);
    });
  };
  const botTurn = async (answered = false, t = Date.now(), ready?: Promise<string>) => {
    const id = ++turnId.current; setBusy(true); const h = moves.current.length; let u = '';
    try { u = await (ready ?? botMove(s.start, moves.current, b, M.engine, checks.current)); } catch { /* fall through */ }
    if (!u) { const L = g.current.legal(); u = L.length ? g.current.uci(L[Math.floor(Math.random() * L.length)]) : ''; }
    const gone = () => !alive.current || id !== turnId.current || h !== moves.current.length || !u;
    // Before the first move the pieces take their places and there is time for a hello. The hand is on its way before the piece moves: within the time to think, not after it.
    await wait((550 + Math.random() * 500) * b.tempo + (answered ? 700 : 0) + (h ? 0 : 1100) - REACH - (Date.now() - t)); await quiet(2500); if (gone()) return; thinking(false); reachFor(u.slice(0, 2), u.slice(2, 4)); await wait(REACH); if (gone()) return;
    const was = new Chess(g.current.fen()); was.stack.push(...g.current.stack.slice(-1)); const e = applied(u); if (e) { void ending(e); return; } still.current++; myTurn();
    // What it means is found out when the piece has landed, so that nothing holds up its way.
    await down(); if (!alive.current || h + 1 !== moves.current.length) return; const d = deed(was, u); react(d, true);
    const word = remark(d, true, mood()), ev = word && !stale(b, word) ? word : null, op = usual ? openingOf(moves.current, s.start) : null, n = moves.current.length;
    if (ev && (!answered || ['queen', 'big', 'fork', 'castle'].includes(ev))) speak(ev);
    else if (!answered && op && op.o.id === fav && isReal(op.o) && !once.current.has('same')) speak('same', true, { o: op.o.name });
    else if (!answered && s.start === START && n > 2 && n < 9 && !once.current.has('book') && Math.random() < 0.6 && (mine ? b.opens.w : b.opens.b).some((l) => { const L = toUci(l); return L.length >= n && moves.current.every((x, i) => L[i] === x); })) speak('book');
  };
  useEffect(() => { alive.current = true; if (s.result) return; const e = gameEnd(g.current, M.engine, checks.current); if (e) finish(e); else { autoSay(greet); if (g.current.turn !== mine) void botTurn(); else myTurn(); } return () => { alive.current = false; hush(); }; }, []);
  // A long think is a good thing. The friend says so once.
  useEffect(() => { if (busy || end || moves.current.length < 2 || once.current.has('long')) return; const t = setTimeout(() => { if (alive.current) speak('long'); }, 50000); return () => clearTimeout(t); }, [busy, end, moves.current.length]);

  /** Asked for help while the friend is still at it: it comes as soon as his piece is down. */
  const wish = useRef(false), help = useRef<() => void>(() => {});
  const play = async (u: string) => {
    if (busy || end || g.current.turn !== mine) return; const t0 = Date.now(), before = new Chess(g.current.fen()), m = s.coach ? ponder() : null, told = tip?.kind === 'tell' || step > 0; setTip(null); setStep(0);
    const e = applied(u); still.current++; hushed.current++;
    if (e?.reason === 'stalemate' && s.coach && points(g.current, mine) > 2) { const text = `Careful! Now ${b.name} has no move at all. That is stalemate, a draw. Want to look again?`; setBusy(true); setTip({ kind: 'warn', text, mood: 'oops', marks: { [u.slice(2, 4)]: 'bad' } }); autoSay(text); sfx('oops'); return; }
    if (e) { void ending(e); return; }
    // The others think while the piece is on its way. What the move means is worked out when it has landed.
    const id = ++turnId.current, n = moves.current.length, look = m && think(g.current.fen(), { ms: 220, variant: M.engine, checks: [...checks.current] }), ready = m ? undefined : botMove(s.start, moves.current, b, M.engine, checks.current); ready?.catch(() => {}); setBusy(true);
    await down(); if (!alive.current || id !== turnId.current || n !== moves.current.length) return;
    const d = deed(before, u); react(d, false); drift.current = d.took || d.promo || d.piece === 1 ? Math.min(0, drift.current) : drift.current + 1;
    const word = remark(d, false, mood()), ev = word && !stale(b, word) ? word : null, line = ev ? speak(ev, !s.coach) : '';
    if (m) {
      const after = new Chess(g.current.fen()), [A, B, had] = await Promise.all([m.a, look!, m.had]); if (!alive.current || id !== turnId.current) return;
      const a = A[0], z = B[0], loss = a && z && a.move !== u ? winPct(a.score) - winPct(-z.score) : 0, S = a && z && a.move !== u ? slip(before, u, after, fair(a), fair(z), b.name) : null;
      // Far ahead, a lost queen hardly changes who wins, and neither does a checkmate that was not seen. A child should hear about both.
      const mate1 = !!S && a.mate === 1 && !(z.mate && z.mate < 0) && mates.current < 3, costly = !!S?.dear;
      if (S && (loss > (waved.current > 1 ? 28 : 17) || mate1 || costly)) {
        const race = !usual && z.mate === 1, D: Danger | null = race ? { tag: 'net', ask: `What can ${b.name} do now? Remember how this game is won!`, tell: M.id === 'hill' ? 'The king can step onto the hill and win!' : M.id === 'threecheck' ? 'That would be the third check!' : 'A pawn gets home first!', arrows: [z.move.slice(0, 4) + ':bad'], marks: {} } : S.D;
        // Asked before the move, and still there after it: say so, and not the same words again.
        const was = asked.current, on = (x?: Danger | null) => x?.arrows[0]?.slice(2, 4), ask = !D || !was || (was.ask !== D.ask && on(was) !== on(D)) ? D?.ask : D.tag === 'mate' || D.tag === 'net' ? 'Your king is still in danger. Look once more!' : on(was) === on(D) ? 'One of your pieces is still in danger. Look once more!' : 'Now look at your other pieces. Can one of them be taken?';
        const W = why(before, a.move, fair(a), had), missed = !D || (!race && !S.dear && (S.missed || (!!a.mate && a.mate > 0 && !(z.mate && z.mate > 0)))), text = missed ? (!usual && a.mate === 1 ? 'Hold on, you could win at once! Want to look for it?' : missedAsk(W?.tag)) : `Wait! ${ask}`, big = mate1 || (!!z.mate && z.mate > 0), key = missed ? `chance ${a.move.slice(2, 4)}` : `danger ${D.arrows[0]?.slice(0, 4) ?? D.tag}`, chances = [...noted.current].filter((x) => x.startsWith('chance')).length, say = big || (!noted.current.has(key) && !(missed && chances > 2)); noted.current.add(key); about.current = missed ? '' : key;
        if (say) { hushed.current = 0; /* What was taken is on its way to its place beside the board. */ if (d.took) { await wait(t0 + 980 - Date.now()); if (!alive.current || id !== turnId.current) return; } if (missed && mate1) mates.current++; setTip({ kind: 'warn', text, mood: 'oops', missed, more: missed ? clues(before, fair(a), had)[1] : { text: D.tell, arrows: D.arrows, marks: D.marks } }); autoSay(text); sfx('oops'); return; }
      }
      const W = loss < 3 ? why(before, u, a?.move === u ? fair(a) : null, had) : null, rare = W ? RARE[W.tag] : 0, alone = !!asked.current && !told && loss < 9, enough = rare > 5 || (points(after, mine) < 9 && hushed.current > [9, 7, 5, 3, 2, 2][rare]), seen = !told && loss > 0 && g.current.repetitions() > 1 && points(after, mine) > 2; if (alone) saw.current++;
      const praise = alone && saw.current === 3 ? 'You see the dangers by yourself now. I will be quiet and watch.' : W && enough && !told ? `${CHEER[Math.floor(Math.random() * CHEER.length)]} ${W.text}` : alone && (saw.current < 3 || hushed.current > 6) ? 'You saw the danger and did something about it. That is how good players think!' : '';
      if (seen) { const t = 'We were here before. Three times the same position is a draw, so try something new!'; setTip({ kind: 'tell', text: t, mood: 'think' }); autoSay(t); }
      else if (praise) { hushed.current = 0; setTip({ kind: 'praise', text: praise, mood: 'cheer', arrows: rare > 4 ? W!.arrows : undefined }); autoSay(praise); } else if (line) autoSay(line);
    }
    void botTurn(!!line, m ? Date.now() - 150 : t0, ready);
  };
  const back = (n: number, then?: Tip) => { turnId.current++; wish.current = false; thinking(false); for (let i = 0; i < n && moves.current.length; i++) { const wasCheck = g.current.inCheck(); g.current.undo(); if (wasCheck) checks.current[g.current.turn]--; moves.current.pop(); sans.current.pop(); } helped.current = true; if (tip?.kind === 'warn') noted.current.delete(about.current); /* Taken back, so the same slip later needs a word again. */ setBusy(false); setStep(0); asked.current = null; if (n > 1 && !once.current.has('undo')) speak('undo'); else setTalk('...'); /* What was said about a move that is gone is not true any more. */ setTip(then ?? { kind: 'tell', text: AGAIN[backs.current++ % AGAIN.length], mood: 'happy' }); store(); re(); if (s.coach) ponder(); };
  const keep = () => { waved.current++; setTip(null); const e = gameEnd(g.current, M.engine, checks.current); if (e) finish(e); else void botTurn(); };
  const show = () => { if (!tip?.more) return; if (tip.missed) { const m = tip.more; back(1, { kind: 'hint', text: m.text, mood: 'think', marks: m.marks }); setStep(2); autoSay(m.text); return; } if (tip.kind === 'ask' && !asked.current) setStep(2); setTip({ ...tip, kind: tip.kind === 'warn' ? 'warn' : 'tell', text: tip.more.text, arrows: tip.more.arrows, marks: tip.more.marks, more: undefined }); autoSay(tip.more.text); };
  const hint = async () => {
    const f = g.current.fen(), m = ponder(); if (!step) setTip({ kind: 'hint', text: 'Let me look...', mood: 'think' }); m.best ??= think(f, { ms: 600, variant: M.engine, checks: [...checks.current] }); const [A, had] = await Promise.all([m.best, m.had]); if (!alive.current || f !== g.current.fen()) return;
    if (!A[0]) { setTip({ kind: 'hint', text: 'I am not sure. What do you think?', mood: 'think' }); return; }
    const c = clues(g.current, fair(A[0]), had)[Math.min(2, step)]; if (step) { helped.current = true; store(); } hushed.current = 0; setStep(Math.min(3, step + 1)); setTip({ kind: 'hint', text: c.text, mood: 'think', arrows: c.arrows, marks: c.marks }); autoSay(c.text);
  };

  help.current = () => void hint();
  const c = g.current, last = moves.current[moves.current.length - 1] ?? null;
  // The name of the opening can wait until the piece has landed.
  const [op, setOp] = useState<ReturnType<typeof openingOf>>(null); useEffect(() => { const t = setTimeout(() => setOp(usual ? openingOf(moves.current, s.start) : null), 450); return () => clearTimeout(t); }, [Math.min(15, moves.current.length)]);
  const named = op && isReal(op.o) ? op.o : null;
  const inCheck = s.coach && !busy && !end && !tip && c.inCheck(), who = inCheck ? c.attackers(c.king[mine], theirs) : [];
  const res = end ? (end.winner === null ? 'draw' : end.winner === mine ? 'win' : 'loss') : null, races = M.id === 'pawnrace' && pawnsFirst(p), sug = suggested(p);
  // After a win a new friend, after a loss an easier one.
  const next = dare ? undefined : res === 'win' ? (M.id === 'chess' ? BOTS.find((x) => x.level > b.level && !chessWins(p, x.id)) : races && sug.level > b.level ? sug : undefined) : res === 'loss' && (M.id === 'chess' || races) && sug.level < b.level ? sug : undefined, long = moves.current.length >= 80, look = M.id !== 'pawnrace' && moves.current.length > 3;
  const again = () => dare ? beginDare(dare, !!s.coach) : begin({ bot: b.id, mode: M.id, me: s.me, coach: !!s.coach });
  // On a small screen Pip's words can land below the edge, so bring them up.
  const tips = useRef<HTMLDivElement>(null); useEffect(() => { if (tip && tip.kind !== 'praise') tips.current?.scrollIntoView({ block: 'nearest' }); }, [tip]);
  const listRef = useRef<HTMLDivElement>(null); useEffect(() => { const el = listRef.current; if (el) { el.scrollTop = el.scrollHeight; el.scrollLeft = el.scrollWidth; } }, [sans.current.length]);
  const brooding = useAfter(busy && !end && !over.current && tip?.kind !== 'warn'), yours = useAfter(c.turn === mine && !busy); useEffect(() => { thinking(brooding); }, [brooding]); useEffect(() => { quietly(tip?.kind === 'warn' || tip?.kind === 'ask'); return () => quietly(false); }, [tip?.kind]);
  const way = useMemo(() => dare && track(dare, { ...s, moves: moves.current, result: res }), [moves.current.length, last, res]), tells = !!end && news(p, b.id) >= 0;
  const hill: Marks | undefined = M.id === 'hill' ? { d4: 'look', e4: 'look', d5: 'look', e5: 'look' } : undefined;
  const pipText = tip?.text ?? (inCheck ? `Check! The ${['', 'pawn', 'knight', 'bishop', 'rook', 'queen'][c.b[who[0]] & 7]} looks at your king. ${checks.current[theirs] > 3 ? 'What can you do?' : 'Step away, block, or take it.'}` : busy ? '' : !moves.current.length || (moves.current.length === 1 && mine) ? M.tip : '');
  const says = s.coach && !end && pipText ? (pipText.length > 74 ? 'said long' : 'said') : '', said = useAfter(says, says ? 0 : QUIET);
  return (
    <main class="page game playing"><Top title={<>{dare ? <DareTag d={dare} w={way!} onOpen={() => setInfo(true)} /> : named ? <OpeningTag o={named} fresh={!end && !(named.id in p.opens)} /> : M.id === 'chess' ? `You and ${b.name}` : M.name}{M.id === 'threecheck' && <span class="count">{dare ? <span class="sr">Checks</span> : 'Checks'} {checks.current[mine]} : {checks.current[theirs]}</span>}</>} back={dare ? `#/friend/${b.id}` : '#/play'} />
      <div class={`duo match ${said}`}>
        <div class="table">
          <div class="player them"><div class={`talk ${still.current > 5 && !end ? 'old' : ''}`}><span class="who-line"><b>{/* Captain and Professor go when it gets narrow. */}{b.name.includes(' ') && <span class="title-of">{b.name.replace(/\S+$/, '')}</span>}{b.name.split(' ').pop()}</b>{brooding && !end && <span class="dots" aria-label="thinking"><i /><i /><i /></span>}<Lost g={c} start={s.start} side={mine} set={p.pieces} at={taken[mine]} /></span><p class="says" key={talk} aria-live="polite">{talk}</p></div>
            <Seat id={b.id} name={b.name} mood={looks[0] === 'happy' && brooding && !end ? 'think' : looks[0]} talk={chat && talk} onPoke={() => speak('poke')} /></div>
          <Board fen={c.fen()} flip={mine === 1} can={!busy && !end ? mine : null} onMove={play} last={last} arrows={tip?.arrows ?? (inCheck ? who.map((x) => sqName(x) + sqName(c.king[mine]) + ':bad') : [])} marks={tip?.marks ?? hill} tray={(x) => taken[x >> 3].current()} label={`Game against ${b.name}`} />
          <div class="player me">{s.coach && <Bird outfit={p.outfit} size={44} mood={looks[1]} />}<div class="talk"><span class="who-line"><b>{p.name}</b><em>{end || !yours || busy ? '' : 'Your turn'}</em><Lost g={c} start={s.start} side={theirs} set={p.pieces} at={taken[theirs]} /></span>
            <div class="moves" ref={listRef} aria-label="Moves">{sans.current.length ? sans.current.map((t, i) => <span key={i} class={i === sans.current.length - 1 ? 'on' : ''}>{i % 2 === 0 && <i>{i / 2 + 1}.</i>}{t}</span>) : <em>Moves will show here</em>}</div></div></div>
        </div>
        <Side box={tips} class={s.coach ? `coach ${tip?.kind ?? (pipText ? 'calm' : 'still')}` : 'alone'} who={s.coach ? '' : 'me'} text={s.coach && !end && pipText ? pipText : undefined} speak={false} at={tip?.arrows?.[0]?.slice(2, 4) ?? (tip?.marks && Object.keys(tip.marks)[0])} mood={!s.coach ? looks[1] : end ? (res === 'loss' ? 'happy' : 'cheer') : tip?.mood ?? (inCheck ? 'oops' : busy ? 'think' : 'happy')}
          inside={tip?.kind === 'ask' && <div class="row"><Btn kind="soft" icon="eye" onClick={show}>Show me</Btn></div>}>
          {tip?.kind === 'warn' && !end ? <div class="row choice">{tip.more && <Btn kind="gold" icon="eye" onClick={show}>{tip.missed ? 'Give me a clue' : 'Show me'}</Btn>}<Btn icon="undo" onClick={() => back(1)}>Take it back</Btn><Btn kind="soft" onClick={keep}>Keep it</Btn></div>
            : <div class={`row tools ${moves.current.length ? '' : 'fresh'}`}>{end ? <><Btn kind="gold" href={look ? `#/review/${s.id}` : '#/play'}>{look ? 'Look back with Pip' : 'Back to play'}</Btn><Btn kind="soft" onClick={again}>Play again</Btn></> : <>{s.coach && <><Btn kind="soft" icon="hint" disabled={over.current || step > 2} onClick={() => { if (!busy) return void hint(); wish.current = true; helperFeels('picked'); }}>{['Hint', 'More help', 'The move', 'Your move!'][step]}</Btn><Btn kind="soft" icon="undo" disabled={over.current || (busy && c.turn !== mine ? !moves.current.length : busy || moves.current.length < 2 || (mine === 1 && moves.current.length < 3))} onClick={() => back(c.turn === mine ? 2 : 1)}>Take back</Btn></>}<Btn kind="plain" icon="flag" onClick={() => setAsk(true)}>Stop</Btn></>}</div>}
        </Side>
      </div>
      {info && dare && <DareInfo d={dare} w={way!} coach={!!s.coach} over={!!end} onClose={() => setInfo(false)} />}
      {ask && <Sheet label="Stop the game?" onClose={() => setAsk(false)}><h2>Stop this game?</h2><p>{long ? 'This is a long game! You can carry on later, or call it a draw.' : `You can also go back and carry on later. ${b.name} will wait for you.`}</p><div class="row center"><Btn onClick={() => setAsk(false)}>Keep playing</Btn>{long && <Btn kind="soft" onClick={() => { setAsk(false); turnId.current++; finish({ winner: null, reason: 'agreed' }); }}>Call it a draw</Btn>}<Btn kind="soft" onClick={() => { setAsk(false); turnId.current++; finish({ winner: theirs, reason: 'resign' }); }}>Give up</Btn></div></Sheet>}
      {close && end && <Sheet label="Game over" onClose={() => setClose(false)}>{res === 'win' && <Confetti />}<Perches won={res === 'win' ? 1 : res === 'draw' ? 0 : -1} outfit={p.outfit} kind={b.animal} text={talk} them={looks[0]} me={looks[1]} crown={out?.first} /><h1>{res === 'win' ? 'You won!' : res === 'draw' ? "It's a draw!" : `${b.name} won this one`}</h1><p>{END[end.reason]}.{out?.first && <b> Your first win against {b.name}!</b>}</p>
        {out && <Loot stars={out.stars} gems={out.gems} delay={res === 'win' ? 900 : 600} />}{!out?.token && <p class="quote"><b>{b.name}:</b> {talk}</p>}{dare && <DareEnd d={dare} w={way!} fresh={!!out?.token} />}{tells && <a class="tells-link" href={`#/friend/${b.id}`} onClick={() => sfx('tap')}><Icon n="gift" size={22} />{b.name} has something to tell you</a>}{out && out.met.length > 0 && <p class="note"><b>New opening!</b> {openingById(out.met[out.met.length - 1])!.name} is in your album now.</p>}
        <div class="row center">{look && <Btn kind="gold" href={`#/review/${s.id}`}>Look back with Pip</Btn>}{next && <Btn kind={look ? 'main' : 'gold'} href={`#/setup/${next.id}${races ? '/pawnrace' : ''}`}>{res === 'win' ? 'Meet' : 'Play'} {next.name}</Btn>}{eggReady(p) ? <Btn kind="soft" href="#/hatch">Hatch your egg</Btn> : <Btn kind="soft" onClick={again}>{dare && way!.state < 1 ? 'Try again' : 'Play again'}</Btn>}</div></Sheet>}
    </main>
  );
}
