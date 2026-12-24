import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BOTS, botById } from '../content/bots';
import { MODES, modeById } from '../content/variants';
import { Board } from '../ui/Board';
import { Btn, Pip, Top, Confetti, Sheet, Toggle, Bar, Trouble, go } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, Critter } from '../ui/critters';
import { Piece } from '../ui/pieces';
import { moveSound } from '../ui/Solver';
import { Chess, gameEnd, mFlags, F_CAP, mTo, toPgn, type Color, type GameEnd } from '../core/chess';
import { think, botMove } from '../core/brain';
import { review, accuracy, GRADES, winPct, type Ply, type Grade } from '../core/review';
import { sfx, autoSay, hush, quiet } from '../core/sound';
import { useMe, update, reward, log, type SavedGame } from '../state/store';
import { suggested, chessWins, pawnsFirst, eggReady } from '../core/pace';
import { Card } from './Puzzles';

export function Play() {
  const p = useMe(), s = suggested(p), c = p.current;
  return (
    <main class="page"><Top title="Play" read />
      {c && <a class="hero resume" href="#/game"><div><small>Game in progress</small><h2>You against {botById(c.bot).name}</h2><p>{modeById(c.variant).name}, move {Math.floor(c.moves.length / 2) + 1}</p><span class="btn gold"><span>Carry on</span></span></div><Critter kind={botById(c.bot).animal} size={130} /></a>}
      <h2 class="sub">Choose who to play</h2>
      <div class="bots">{BOTS.map((b) => { const [w, l, d] = p.bots[b.id] ?? [0, 0, 0]; return (
        <a key={b.id} class={`bot ${b.id === s.id ? 'next' : ''}`} href={`#/setup/${b.id}`} onClick={() => sfx('tap')}><Critter kind={b.animal} size="100%" /><b>{b.name}</b><small>Level {b.level}</small>{w > 0 && <span class="beat" title="Beaten"><Icon n="crown" size={18} /></span>}{(w + l + d > 0) && <span class="rec">{w} won</span>}{b.id === s.id && <span class="flagn">Try me</span>}</a>); })}</div>
      <h2 class="sub">Other games</h2>
      <div class="cards">{MODES.slice(1).map((m) => <Card key={m.id} to={`#/setup/${s.id}/${m.id}`} icon={m.icon} c={m.color} t={m.name} d={m.rule} />)}</div>
      <h2 class="sub">Tools</h2>
      <div class="cards"><Card to="#/games" icon="clock" c="#3a86c8" t="My games" d={p.games.length ? `${p.games.length} saved. Look at them with the coach` : 'Your finished games go here'} /><Card to="#/board" icon="board" c="#2f9488" t="Free board" d="Set up any position and explore" /></div>
    </main>
  );
}

export function Setup({ bot, mode }: { bot: string; mode?: string }) {
  const p = useMe(), b = botById(bot); const [m, setM] = useState(mode ?? (pawnsFirst(p) ? 'pawnrace' : 'chess')), [side, setSide] = useState<'w' | 'b' | '?'>('w'), [coach, setCoach] = useState(b.level < 9), [ask, setAsk] = useState(false); const [w, l, d] = p.bots[b.id] ?? [0, 0, 0];
  const start = () => { const S = modeById(m); const mine: 0 | 1 = side === 'w' ? 0 : side === 'b' ? 1 : Math.random() < 0.5 ? 0 : 1; update((q) => { q.current = { id: Date.now().toString(36), date: Date.now(), bot: b.id, variant: S.id, start: S.start(), moves: [], me: mine, result: null, coach }; }); go('/game'); };
  return <main class="page setup"><Top title={b.name} back="#/play" read />
    <div class="setup-head"><Critter kind={b.animal} size={150} /><div><p>{b.blurb}</p><p class="tip"><Icon n="hint" size={18} /> {b.tip}</p><p class="muted">Level {b.level} of 14. {w + l + d ? `You won ${w}, lost ${l}, drew ${d}.` : 'You have not played yet.'}</p></div></div>
    <fieldset><legend>Game</legend><div class="chips">{MODES.map((x) => <button type="button" key={x.id} class={m === x.id ? 'on' : ''} aria-pressed={m === x.id} onClick={() => { setM(x.id); sfx('tap'); }}>{x.name}</button>)}</div><p class="muted">{modeById(m).rule}</p></fieldset>
    <fieldset><legend>Your pieces</legend><div class="sides">{([['w', 'White', 6], ['?', 'Surprise', 0], ['b', 'Black', 14]] as const).map(([k, n, pc]) => <button type="button" key={k} class={side === k ? 'on' : ''} aria-pressed={side === k} onClick={() => { setSide(k); sfx('tap'); }}>{pc ? <Piece p={pc} set={p.pieces} /> : <span class="half"><Piece p={6} set={p.pieces} /><Piece p={14} set={p.pieces} /></span>}{n}</button>)}</div></fieldset>
    <Toggle on={coach} set={setCoach}><b>Pip helps me</b><small>Hints, take-backs and a warning before big mistakes. Winning without help earns more stars.</small></Toggle>
    <div class="stick"><Btn big kind="gold" onClick={() => (p.current?.moves.length ? setAsk(true) : start())}>Play!</Btn></div>
    {ask && <Sheet label="Start a new game?" onClose={() => setAsk(false)}><h2>Start a new game?</h2><p>Your game with {botById(p.current!.bot).name} is not finished. A new game will replace it.</p><div class="row center"><Btn href="#/game">Finish the old one</Btn><Btn kind="soft" onClick={start}>New game</Btn></div></Sheet>}
  </main>;
}

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
const VAL = [0, 1, 3, 3, 5, 9, 0], NM = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const ahead = (g: Chess, side: Color) => [...g.b].reduce((n, x) => n + (x >> 3 === side ? 1 : -1) * VAL[x & 7], 0);
function replay(s: SavedGame) { const g = new Chess(s.start), checks: [number, number] = [0, 0]; for (const u of s.moves) { if (!g.play(u)) break; if (g.inCheck()) checks[1 - g.turn]++; } return { g, checks }; }
const END: Record<string, string> = { checkmate: 'Checkmate', stalemate: 'Stalemate. No moves left', repetition: 'The same position came three times', fifty: 'Fifty moves without a capture', material: 'Not enough pieces to checkmate', hill: 'The king reached the hill', threecheck: 'Three checks', promotion: 'A pawn made it home', captured: 'All pawns are gone', blocked: 'Everyone is stuck', resign: 'You stopped the game', agreed: 'You both said: let us call it a draw' };

/** Pieces a side has lost, compared with the starting position. */
function Lost({ g, start, side, set }: { g: Chess; start: string; side: Color; set: string }) {
  const s0 = new Chess(start); const out: number[] = []; let diff = 0;
  for (const k of [5, 4, 3, 2, 1]) { const c = k + side * 8, o = k + (1 - side) * 8, a = [...s0.b].filter((x) => x === c).length, b = [...g.b].filter((x) => x === c).length, d = [...g.b].filter((x) => x === o).length; for (let i = 0; i < a - b; i++) out.push(c); diff += VAL[k] * (d - b); }
  return <span class="lost">{out.map((c, i) => <Piece key={i} p={c} set={set} />)}{diff > 0 && <small>+{diff}</small>}</span>;
}

export function Game() {
  const p = useMe(), s = p.current; const [fin, setFin] = useState<SavedGame | null>(null);
  // Another tab may have played on. When this one is looked at again, it starts from the newest moves.
  const [tab, setTab] = useState(0), old = useRef(false); useEffect(() => { if (fin) return; const a = () => { if (document.hidden) old.current = true; }, b = () => { if (!document.hidden && old.current) { old.current = false; setTab((n) => n + 1); } }; window.addEventListener('storage', a); document.addEventListener('visibilitychange', b); return () => { window.removeEventListener('storage', a); document.removeEventListener('visibilitychange', b); }; }, [!!fin]);
  if (!s && !fin) return <main class="page finish"><Bird outfit={p.outfit} round={false} size={140} mood="think" /><h1>No game right now</h1><Btn big href="#/play">Choose a friend to play</Btn></main>;
  return <GameRun key={(fin ?? s)!.id + tab} s={(fin ?? s)!} onEnd={setFin} />;
}
function GameRun({ s, onEnd }: { s: SavedGame; onEnd: (g: SavedGame | null) => void }) {
  const p = useMe(), b = botById(s.bot), M = modeById(s.variant), mine = s.me as Color; const first = useMemo(() => replay(s), []); const g = useRef(first.g), checks = useRef(first.checks), moves = useRef([...s.moves]); const alive = useRef(true), turnId = useRef(0);
  const [, draw] = useState(0); const re = () => draw((n) => n + 1);
  const [busy, setBusy] = useState(false), [talk, setTalk] = useState(s.moves.length ? 'Welcome back!' : b.say.hi), [warn, setWarn] = useState<{ text: string; sq: string } | null>(null), [arrow, setArrow] = useState<string[]>([]), [end, setEnd] = useState<GameEnd | null>(null), [ask, setAsk] = useState(false), [out, setOut] = useState<{ stars: number; gems: number } | null>(null), [close, setClose] = useState(false), [pip, setPip] = useState('');
  const helped = useRef(!!s.helped);
  const store = () => update((q) => { if (q.current?.id === s.id) { q.current.moves = [...moves.current]; q.current.helped = helped.current; } });
  const chat = (t: string) => { setTalk(t); autoSay(t); };
  const finish = (e: GameEnd) => {
    setEnd(e); setBusy(false); setWarn(null); setArrow([]); const res = e.winner === null ? 'draw' : e.winner === mine ? 'win' : 'loss'; chat(res === 'win' ? b.say.lose : res === 'loss' ? b.say.win : b.say.draw); setTimeout(() => sfx(res === 'win' ? 'win' : res === 'draw' ? 'good' : 'lose'), 250);
    const done: SavedGame = { ...s, moves: [...moves.current], result: res, reason: e.reason, helped: helped.current, date: Date.now() }; const real = moves.current.length >= 10 || (e.reason !== 'resign' && moves.current.length >= 4); onEnd(done);
    update((q) => {
      if (q.current?.id !== s.id) return; // already counted in another tab
      q.current = null; if (moves.current.length > 1) q.games = [done, ...q.games.filter((x) => x.id !== done.id)].slice(0, 80); if (!real) return;
      const r = (q.bots[b.id] ??= [0, 0, 0]); const firstWin = res === 'win' && !r[0]; r[res === 'win' ? 0 : res === 'loss' ? 1 : 2]++; log(q, 'games');
      const stars = res === 'win' ? (helped.current ? 3 : 5) + (firstWin ? Math.ceil(b.level / 2) : 0) : 1, gems = res === 'win' ? 3 + Math.ceil(b.level / 2) + (firstWin ? 5 : 0) : res === 'draw' ? 3 : 2; q.stars += stars; q.gems += gems; setOut({ stars, gems });
    });
    // Time to look at the last position before the result covers it.
    setTimeout(() => alive.current && setClose(true), 1700);
  };
  const applied = (u: string) => { const c = g.current; if (!c.play(u)) return null; moves.current.push(u); if (c.inCheck()) checks.current[1 - c.turn]++; moveSound(c); store(); re(); return gameEnd(c, M.engine, checks.current); };
  const botTurn = async () => {
    const id = ++turnId.current; setBusy(true); const t = Date.now(); const h = moves.current.length; let u = '';
    try { u = await botMove(s.start, moves.current, b, M.engine, checks.current); } catch { /* fall through */ }
    if (!u) { const L = g.current.legal(); u = L.length ? g.current.uci(L[Math.floor(Math.random() * L.length)]) : ''; }
    await new Promise((r) => setTimeout(r, Math.max(0, 550 + Math.random() * 500 - (Date.now() - t)))); await quiet(2500); if (!alive.current || id !== turnId.current || h !== moves.current.length || !u) return;
    const e = applied(u); const last = g.current.stack[g.current.stack.length - 1]; if (e) { finish(e); return; } setBusy(false);
    if (g.current.inCheck()) chat(pick(b.say.check)); else if (last.cap && Math.random() < 0.7) chat(pick(b.say.capture)); else if (Math.random() < 0.18) chat(pick(b.say.idle));
  };
  useEffect(() => { alive.current = true; if (s.result) return; const e = gameEnd(g.current, M.engine, checks.current); if (e) finish(e); else { if (!s.moves.length) autoSay(b.say.hi); if (g.current.turn !== mine) void botTurn(); } return () => { alive.current = false; hush(); }; }, []);
  const play = async (u: string) => {
    if (busy || end || g.current.turn !== mine) return; setArrow([]); setPip(''); const before = g.current.fen(), ch: [number, number] = [...checks.current]; const cap = mFlags(g.current.find(u)!) & F_CAP;
    const e = applied(u);
    if (e?.reason === 'stalemate' && s.coach && ahead(g.current, mine) > 2) { const text = `Careful! Now ${b.name} has no move at all. That is stalemate, a draw. Want to look again?`; setBusy(true); setWarn({ text, sq: u.slice(2, 4) }); autoSay(text); sfx('oops'); return; }
    if (e) { finish(e); return; } if (cap && Math.random() < 0.6) chat(pick(b.say.ouch));
    if (s.coach) {
      const id = ++turnId.current; setBusy(true); const [A, B] = [await think(before, { ms: 220, variant: M.engine, checks: ch }), await think(g.current.fen(), { ms: 220, variant: M.engine, checks: [...checks.current] })]; if (!alive.current || id !== turnId.current) return;
      const a = A[0], z = B[0];
      if (a && z && a.move !== u && winPct(a.score) - winPct(-z.score) > 17) {
        const r = g.current.find(z.move); const v = r !== undefined && mFlags(r) & F_CAP ? NM[g.current.b[mTo(r)] & 7] || 'pawn' : '';
        const text = z.mate && z.mate > 0 ? 'Wait! After that move your king is in big danger.' : v && v !== 'pawn' ? `Careful! ${b.name} can take your ${v}.` : a.mate && a.mate > 0 ? 'Hold on, there was a checkmate! Want to look again?' : 'Hmm, that gives something away. Want to look again?';
        setWarn({ text, sq: v ? z.move.slice(2, 4) : u.slice(2, 4) }); autoSay(text); sfx('oops'); return;
      }
    }
    void botTurn();
  };
  const back = (n: number) => { turnId.current++; for (let i = 0; i < n && moves.current.length; i++) { const wasCheck = g.current.inCheck(); g.current.undo(); if (wasCheck) checks.current[g.current.turn]--; moves.current.pop(); } helped.current = true; setWarn(null); setArrow([]); setBusy(false); store(); re(); };
  const hint = async () => { const f = g.current.fen(); setPip('Let me think...'); const L = await think(f, { ms: 700, variant: M.engine, checks: [...checks.current] }); if (!alive.current || f !== g.current.fen() ) return; if (!L[0]) { setPip('I am not sure. What do you think?'); return; } helped.current = true; store(); if (arrow.length || pip.startsWith('Look')) { setArrow([L[0].move.slice(0, 4)]); setPip('I would play this.'); } else { const q = NM[g.current.b[g.current.find(L[0].move)! & 63] & 7]; setPip(`Look at your ${q} on ${L[0].move.slice(0, 2)}. Tap Hint again to see the move.`); } };
  const c = g.current, last = moves.current[moves.current.length - 1] ?? null; const sans = useMemo(() => { const x = new Chess(s.start); return moves.current.map((u) => { const m = x.find(u)!; const t = x.san(m); x.make(m); return t; }); }, [moves.current.length]);
  const threat = s.coach && !busy && !end && c.inCheck() ? 'Check! Move your king, block, or take the attacker.' : '';
  const res = end ? (end.winner === null ? 'draw' : end.winner === mine ? 'win' : 'loss') : null, races = M.id === 'pawnrace' && pawnsFirst(p), sug = suggested(p);
  // After a win a new friend, after a loss an easier one.
  const next = res === 'win' ? (M.id === 'chess' ? BOTS.find((x) => x.level > b.level && !chessWins(p, x.id)) : races && sug.level > b.level ? sug : undefined) : res === 'loss' && (M.id === 'chess' || races) && sug.level < b.level ? sug : undefined, long = moves.current.length >= 80;
  // On a small screen the warning can land below the edge, so bring it up.
  const tips = useRef<HTMLDivElement>(null); useEffect(() => { if (warn || pip) tips.current?.scrollIntoView({ block: 'nearest' }); }, [warn, pip]);
  const listRef = useRef<HTMLDivElement>(null); useEffect(() => { const el = listRef.current; if (el) { el.scrollTop = el.scrollHeight; el.scrollLeft = el.scrollWidth; } }, [sans.length]);
  return (
    <main class="page game"><Top title={M.id === 'chess' ? `You and ${b.name}` : M.name} back="#/play">{M.id === 'threecheck' && <span class="count">Checks {checks.current[mine]} : {checks.current[1 - mine]}</span>}</Top>
      <div class="duo match">
        <div class="table">
          <div class="player"><Critter kind={b.animal} size={48} /><div class="talk"><b>{b.name}</b><p aria-live="polite">{busy && !warn && !end ? <span class="dots" aria-label="thinking"><i /><i /><i /></span> : talk}</p></div><Lost g={c} start={s.start} side={mine} set={p.pieces} /></div>
          <Board fen={c.fen()} flip={mine === 1} can={!busy && !end ? mine : null} onMove={play} last={last} arrows={arrow} marks={warn ? { [warn.sq]: 'bad' } : M.id === 'hill' ? { d4: 'look', e4: 'look', d5: 'look', e5: 'look' } : undefined} label={`Game against ${b.name}`} />
          <div class="player me"><Bird outfit={p.outfit} size={48} mood={res === 'win' ? 'cheer' : 'happy'} /><div class="talk"><b>{p.name}</b><p>{end ? '' : c.turn === mine && !busy ? 'Your turn' : ''}</p></div><Lost g={c} start={s.start} side={(1 - mine) as Color} set={p.pieces} /></div>
        </div>
        <div class="side">
          <div ref={tips}>{warn ? <Pip text={warn.text} mood="oops" speak={false}><div class="row"><Btn icon="undo" onClick={() => back(1)}>Take it back</Btn><Btn kind="soft" onClick={() => { setWarn(null); const e = gameEnd(g.current, M.engine, checks.current); if (e) finish(e); else void botTurn(); }}>Keep it</Btn></div></Pip> : s.coach && !end && (pip || threat) ? <Pip text={pip || threat} speak={!!pip && !pip.startsWith('Let')} mood="think" /> : null}</div>
          <div class="moves" ref={listRef} aria-label="Moves">{sans.length ? sans.map((t, i) => <span key={i} class={i === sans.length - 1 ? 'on' : ''}>{i % 2 === 0 && <i>{i / 2 + 1}.</i>}{t}</span>) : <em>Moves will show here</em>}</div>
          <div class="row tools">{end ? <><Btn kind="gold" href={M.id !== 'pawnrace' && s.moves.length + moves.current.length > 2 ? `#/review/${s.id}` : '#/play'}>{M.id !== 'pawnrace' && s.moves.length + moves.current.length > 2 ? 'Look back with Pip' : 'Back to play'}</Btn><Btn kind="soft" href={`#/setup/${b.id}/${M.id}`}>Play again</Btn></> : <>{s.coach && <><Btn kind="soft" icon="hint" disabled={busy} onClick={hint}>Hint</Btn><Btn kind="soft" icon="undo" disabled={busy || moves.current.length < 2 || (mine === 1 && moves.current.length < 3)} onClick={() => back(2)}>Take back</Btn></>}<Btn kind="plain" icon="flag" onClick={() => setAsk(true)}>Stop</Btn></>}</div>
        </div>
      </div>
      {ask && <Sheet label="Stop the game?" onClose={() => setAsk(false)}><h2>Stop this game?</h2><p>{long ? 'This is a long game! You can carry on later, or call it a draw.' : `You can also go back and carry on later. ${b.name} will wait for you.`}</p><div class="row center"><Btn onClick={() => setAsk(false)}>Keep playing</Btn>{long && <Btn kind="soft" onClick={() => { setAsk(false); turnId.current++; finish({ winner: null, reason: 'agreed' }); }}>Call it a draw</Btn>}<Btn kind="soft" onClick={() => { setAsk(false); turnId.current++; finish({ winner: (1 - mine) as Color, reason: 'resign' }); }}>Give up</Btn></div></Sheet>}
      {close && end && <Sheet label="Game over" onClose={() => setClose(false)}>{res === 'win' && <Confetti />}<div class={`versus ${res === 'win' ? 'won' : ''}`}><Bird outfit={p.outfit} size={110} mood={res === 'win' ? 'cheer' : 'happy'} /><Critter kind={b.animal} size={110} /></div><h1>{res === 'win' ? 'You won!' : res === 'draw' ? "It's a draw!" : `${b.name} won this one`}</h1><p>{END[end.reason]}.{res === 'loss' && ' Every game makes you stronger.'}</p>{out && <p class="earned"><Icon n="star" /> {out.stars} <Icon n="gem" /> {out.gems}</p>}<div class="row center">{M.id !== 'pawnrace' && moves.current.length > 3 && <Btn kind="gold" href={`#/review/${s.id}`}>Look back with Pip</Btn>}{next && <Btn kind={M.id !== 'pawnrace' && moves.current.length > 3 ? 'main' : 'gold'} href={`#/setup/${next.id}${races ? '/pawnrace' : ''}`}>{res === 'win' ? 'Meet' : 'Play'} {next.name}</Btn>}{eggReady(p) ? <Btn kind="soft" href="#/">Hatch your egg</Btn> : <Btn kind="soft" href={`#/setup/${b.id}/${M.id}`}>Play again</Btn>}</div></Sheet>}
    </main>
  );
}

export function Games() {
  const p = useMe();
  return <main class="page"><Top title="My games" back="#/play" />{p.games.length ? <ul class="glist">{p.games.map((x) => { const b = botById(x.bot); return <li key={x.id}><a href={x.variant === 'pawnrace' ? `#/replay/${x.id}` : `#/review/${x.id}`}><Critter kind={b.animal} size={56} /><span><b>{b.name}</b><small>{modeById(x.variant).name}, {Math.ceil(x.moves.length / 2)} moves, {new Date(x.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small></span>{x.accuracy !== undefined && <em>{x.accuracy}%</em>}<span class={`res ${x.result}`}>{x.result === 'win' ? 'Won' : x.result === 'loss' ? 'Lost' : 'Draw'}</span></a></li>; })}</ul> : <Pip text="No games yet. Finish a game and it will be saved here." />}</main>;
}

export function Review({ id, plain }: { id: string; plain?: boolean }) {
  const p = useMe(), s = p.games.find((x) => x.id === id); const [ps, setPs] = useState<Ply[] | null>(null), [n, setN] = useState(0), [at, setAt] = useState(-1), [tryIt, setTry] = useState<{ fen: string; msg: string; ok?: boolean; last?: string; arrow?: string[] } | null>(null), [flip, setFlip] = useState(false), [bad, setBad] = useState(0); const alive = useRef(true);
  const V = s ? modeById(s.variant) : MODES[0];
  useEffect(() => {
    alive.current = true; if (!s) return;
    if (plain) { const g = new Chess(s.start); setPs(s.moves.map((u) => { const m = g.find(u)!, san = g.san(m), by = g.turn; g.make(m); return { uci: u, san, fen: g.fen(), by, cp: 0, best: '', bestSan: '', loss: 0, grade: 'good', note: '' } as Ply; })); }
    else void review(s.start, s.moves, V.engine, setN, () => alive.current, s.moves.length > 90 ? 90 : 160).then((r) => { if (!r) return; setPs(r); update((q) => { const x = q.games.find((y) => y.id === id); if (x && x.accuracy === undefined) { x.accuracy = accuracy(r, s.me as Color); q.reviews++; reward(q, 2, 2, 'Good thinking!'); } }); }).catch(() => { if (alive.current) setBad(-1); });
    return () => { alive.current = false; };
  }, [id, Math.max(0, bad)]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!ps || (e.target as HTMLElement).closest('.board,input,textarea')) return; if (e.key === 'ArrowLeft') setAt((a) => Math.max(-1, a - 1)); if (e.key === 'ArrowRight') setAt((a) => Math.min(ps.length - 1, a + 1)); }; document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, [ps]);
  useEffect(() => { setTry(null); if (ps && at >= 0) { const q = ps[at]; if (!plain && s && q.by === s.me) autoSay(q.note); } }, [at]);
  const row = useRef<HTMLDivElement>(null); useEffect(() => { const el = row.current?.querySelector<HTMLElement>('.on'); if (el && row.current) row.current.scrollTo({ left: el.offsetLeft - row.current.clientWidth / 2, top: el.offsetTop - row.current.clientHeight / 2 }); }, [at]);
  if (!s) return <main class="page"><Top title="Look back" back="#/games" /><p>I could not find that game.</p></main>;
  const b = botById(s.bot), mine = s.me as Color;
  if (bad < 0) return <Trouble text="I could not think that game through. Shall we try again?" again={() => setBad(Date.now())} />;
  if (!ps) return <main class="page finish"><Bird outfit={p.outfit} round={false} size={150} mood="think" /><h1>Pip is looking at your game</h1><div style={{ width: 'min(340px,80vw)' }}><Bar v={n} max={s.moves.length} label="Looking at the game" /></div><p class="muted">Move {Math.ceil(n / 2)} of {Math.ceil(s.moves.length / 2)}</p><Btn kind="plain" href="#/games">Stop</Btn></main>;
  const my = ps.filter((x) => x.by === mine), cur = at >= 0 ? ps[at] : null, weak = cur && cur.by === mine && ['oops', 'uhoh', 'ok'].includes(cur.grade); const bads = ps.map((x, i) => (x.by === mine && (x.grade === 'oops' || x.grade === 'uhoh') ? i : -1)).filter((i) => i >= 0); const nextBad = bads.find((i) => i > at); const count = (g: Grade) => my.filter((x) => x.grade === g).length; const prevFen = at > 0 ? ps[at - 1].fen : s.start;
  const attempt = async (u: string) => {
    if (!cur || !tryIt || tryIt.ok) return; const g = new Chess(prevFen); const san = g.san(g.find(u)!); g.play(u); moveSound(g); const f = g.fen();
    if (u === cur.best) { sfx('good'); setTry({ fen: f, last: u, ok: true, msg: `Yes! ${san} is the best move.` }); return; }
    setTry({ ...tryIt, fen: f, last: u, msg: 'Let me look...' }); const e = gameEnd(g, V.engine); const L = e ? [{ score: e.winner === mine ? -30000 : 0 }] : await think(f, { ms: 400, variant: V.engine }); if (!alive.current) return; const A = await think(prevFen, { ms: 400, variant: V.engine }); if (!alive.current) return; if (!L[0] || !A[0]) { setTry(null); return; }
    const loss = winPct(A[0].score) - winPct(-L[0].score); if (loss < 5) { sfx('good'); setTry({ fen: f, last: u, ok: true, msg: `Good one! ${san} is strong too.` }); } else { sfx('oops'); setTry({ fen: prevFen, msg: 'There is something even better. Try again!', arrow: tryIt.msg.startsWith('There') ? [cur.best.slice(0, 4)] : undefined }); }
  };
  const evalNow = cur ? cur.cp : 20, W = Math.max(1, ps.length - 1), pts = ps.map((x, i) => `${(i / W) * 100},${100 - winPct(x.cp)}`);
  const summary = accuracy(ps, mine) >= 85 ? 'What a careful game!' : accuracy(ps, mine) >= 65 ? 'A good game with a few slips.' : 'A wild game! Let us find the turning points.';
  return (
    <main class="page game"><Top title={plain ? 'Watch again' : 'Look back'} back="#/games"><Btn kind="plain" icon="flip" label="Turn the board" onClick={() => setFlip(!flip)} /></Top>
      <div class="duo"><div class="table evalwrap">{!plain && <div class="evalbar" role="img" aria-label={`White's chances ${Math.round(winPct(evalNow))}%`}><i style={{ height: `${mine === (flip ? 1 : 0) ? winPct(evalNow) : 100 - winPct(evalNow)}%` }} class={mine === (flip ? 1 : 0) ? 'w' : 'b'} /></div>}
        <Board fen={tryIt?.fen ?? cur?.fen ?? s.start} flip={(mine === 1) !== flip} last={tryIt ? tryIt.last ?? null : cur?.uci ?? null} can={tryIt && !tryIt.ok && tryIt.fen === prevFen ? mine : null} onMove={attempt} arrows={tryIt ? tryIt.arrow : weak && cur ? [cur.best.slice(0, 4) + ':good'] : undefined} marks={!tryIt && cur && !plain ? { [cur.uci.slice(2, 4)]: cur.grade === 'uhoh' || cur.grade === 'oops' ? 'bad' : cur.grade === 'ok' ? 'look' : 'good' } : undefined} label="Game board" /></div>
        <div class="side">
          {tryIt ? <Pip text={tryIt.msg} mood={tryIt.ok ? 'cheer' : 'think'}><div class="row"><Btn kind={tryIt.ok ? 'main' : 'soft'} onClick={() => setTry(null)}>{tryIt.ok ? 'Great' : 'Show me'}</Btn></div></Pip>
            : cur && !plain ? <Pip text={cur.by === mine ? cur.note : `${b.name} played ${cur.san}.`} speak={false} mood={cur.by !== mine ? 'happy' : weak ? 'think' : 'cheer'}>{cur.by === mine && <span class="grade" style={{ background: GRADES[cur.grade].color }}>{GRADES[cur.grade].name}</span>}{weak && cur.grade !== 'ok' && <div class="row"><Btn kind="gold" onClick={() => setTry({ fen: prevFen, msg: 'Can you find a better move?' })}>Try again here</Btn></div>}</Pip>
            : !plain ? <Pip text={summary}><div class="score"><b>{accuracy(ps, mine)}%</b><span>careful moves</span></div><ul class="tally">{(['wow', 'best', 'good', 'ok', 'oops', 'uhoh'] as Grade[]).map((x) => <li key={x}><i style={{ background: GRADES[x].color }}>{GRADES[x].mark}</i>{GRADES[x].name}<b>{count(x)}</b></li>)}</ul></Pip> : null}
          {!plain && <svg class="graph" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Who was winning through the game" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.round(((e.clientX - r.left) / r.width) * W)); }}><rect width="100" height="100" fill="#3d4a6b" /><path d={`M0,100L${pts.join('L')}L100,100z`} fill="#fdf8ec" /><path d="M0 50h100" stroke="#f5a524" stroke-width=".8" vector-effect="non-scaling-stroke" stroke-dasharray="4 4" />{at >= 0 && <path d={`M${(at / W) * 100} 0v100`} stroke="#ef6351" stroke-width="3" vector-effect="non-scaling-stroke" />}</svg>}
          <div class="moves" ref={row}>{ps.map((x, i) => <button type="button" key={i} class={i === at ? 'on' : ''} onClick={() => setAt(i)}>{i % 2 === 0 && <i>{i / 2 + 1}.</i>}{x.san}{!plain && x.by === mine && x.grade !== 'good' && x.grade !== 'forced' && <u style={{ background: GRADES[x.grade].color }} />}</button>)}</div>
          <div class="row steps"><Btn kind="soft" icon="first" label="Start" onClick={() => setAt(-1)} /><Btn kind="soft" icon="back" label="Back one move" onClick={() => setAt(Math.max(-1, at - 1))} /><Btn icon="next" label="Next move" onClick={() => setAt(Math.min(ps.length - 1, at + 1))} /><Btn kind="soft" icon="last" label="End" onClick={() => setAt(ps.length - 1)} />{nextBad !== undefined && !plain && <Btn kind="gold" onClick={() => setAt(nextBad)}>Next slip</Btn>}</div>
          <Btn kind="plain" icon="down" onClick={() => { const t = toPgn(s.start, s.moves, { Event: 'Little Rookery', White: mine ? b.name : 'Me', Black: mine ? 'Me' : b.name, Date: new Date(s.date).toISOString().slice(0, 10).replace(/-/g, '.'), Result: s.result === 'draw' ? '1/2-1/2' : (s.result === 'win') === (mine === 0) ? '1-0' : '0-1' }); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/x-chess-pgn' })); a.download = 'game.pgn'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }}>Save game file</Btn>
        </div></div>
    </main>
  );
}
