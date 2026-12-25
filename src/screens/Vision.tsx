import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Board } from '../ui/Board';
import { Btn, Cheer, Top, Confetti, Say, Stars } from '../ui/common';
import { Side } from '../ui/stage';
import { lift } from '../anim/turn';
import { Icon } from '../ui/icons';
import { Piece } from '../ui/pieces';
import { moveSound } from '../ui/Solver';
import { Chess, KN, sqName, sqOf, isLight } from '../core/chess';
import { MAKE, LEVELS, ROUNDS, TOURS, finish, hopsOn, seen, type Choice, type Taps, type Walk, type Round } from '../core/vision';
import { sfx, say, autoSay } from '../core/sound';
import { LAND } from '../core/pace';
import { useMe, update, reward, log } from '../state/store';

/** The board games of the training page, in the order of the path. `clock` ones are the old one-minute games. */
export interface GameInfo { id: string; name: string; text: string; icon: string; c: string; clock?: string }
export const GAME_GROUPS: { name: string; games: GameInfo[] }[] = [
  { name: 'Know the board', games: [
    { id: 'find', name: 'Find the square', text: 'You see the name of a square. Tap that square!', icon: 'eye', c: '#2f9488', clock: 'squares' },
    { id: 'colour', name: 'Light or dark?', text: 'Is the square light or dark? No peeking at the board!', icon: 'board', c: '#7d4fb0', clock: 'right' },
    { id: 'steps', name: 'How many moves?', text: 'A piece wants to reach the star. How many moves does it need?', icon: 'numbers', c: '#e0971c' },
    { id: 'hops', name: 'Knight hops', text: 'Hop your knight to the star. Take the shortest way!', icon: 'p2', c: '#ef6351', clock: 'stars' } ] },
  { name: 'Look closely', games: [
    { id: 'guards', name: 'Count the guards', text: 'Who looks at this square? Count the friends and the enemies.', icon: 'team', c: '#3a78b8' },
    { id: 'danger', name: 'Who needs help?', text: 'Tap the white piece that is attacked and has no guard.', icon: 'shield', c: '#d6478a', clock: 'found' },
    { id: 'verdict', name: 'Check or checkmate?', text: 'Look at the king. Is it check, checkmate, stalemate or nothing at all?', icon: 'bell', c: '#c96a12' },
    { id: 'sneak', name: 'Tiptoe', text: 'Sneak to the star. Never stop where a black piece can take you.', icon: 'cloud', c: '#5a6b86' } ] },
  { name: 'Think ahead', games: [
    { id: 'snack', name: 'Hungry piece', text: 'One piece, a big plate of snacks. Every move must take one. Find the right order!', icon: 'fork', c: '#71a84d' },
    { id: 'memory', name: 'Remember the board', text: 'Look at the pieces as long as you like. Then they hide. Where were they?', icon: 'curtain', c: '#2a7fb0' },
    { id: 'blind', name: 'Walk in your head', text: 'I tell you how a piece walks. You follow it in your head and tap where it stops.', icon: 'map', c: '#8a5cc2' },
    { id: 'tour', name: 'The knight tour', text: 'Hop to every square of the board once. A riddle that is more than a thousand years old!', icon: 'p2', c: '#d8553f' } ] },
];
export const gameInfo = (id: string) => GAME_GROUPS.flatMap((x) => x.games).find((x) => x.id === id);
export const LEVEL_NAME: Record<string, string[]> = {
  steps: ['Rook and king', 'Bishop and queen', 'Knight', 'Around the pawns'], guards: ['Count the friends', 'Count the enemies', 'Is it safe?'], verdict: ['Check or mate', 'With stalemate', 'More pieces'],
  memory: ['Three pieces', 'Four pieces', 'Five pieces', 'Six pieces'], blind: ['Two walks', 'Three walks', 'Knight hops', 'Three hops'], sneak: ['King', 'Rook', 'Bishop and queen', 'Knight'], snack: ['Rook, 3 snacks', '4 snacks', 'Knight, 4 snacks', '6 snacks'],
  tour: TOURS.map((t) => `${t.w} by ${t.h}`),
};
export function Vision({ kind }: { kind: string }) { const G = gameInfo(kind); if (!G) return <main class="page"><Top title="Training" back="#/train" /></main>; return G.clock ? <Timed kind={kind} G={G} /> : kind === 'tour' ? <Tour G={G} /> : <Rounds kind={kind} G={G} />; }

// ---- games in rounds, without a clock ----
function Levels({ kind, lv, set }: { kind: string; lv: number; set: (n: number) => void }) {
  const p = useMe(), done = p.vision[kind] ?? 0;
  return <div class="levels" role="group" aria-label="Level">{LEVEL_NAME[kind].map((t, i) => <button type="button" key={t} class={lv === i + 1 ? 'on' : ''} aria-pressed={lv === i + 1} onClick={() => { sfx('tap'); set(i + 1); }}><b>{i + 1}</b><span>{t}</span>{i < done && <Icon n="check" size={18} />}</button>)}</div>;
}
function Rounds({ kind, G }: { kind: string; G: GameInfo }) {
  const p = useMe(), top = LEVELS[kind], [lv, setLv] = useState(Math.min(top, (p.vision[kind] ?? 0) + 1)), [k, setK] = useState(-1), [marks, setMarks] = useState<boolean[]>([]), [seed, setSeed] = useState(0), was = useRef(0);
  const round = useMemo<Round | null>(() => (k >= 0 && k < ROUNDS ? MAKE[kind](lv, Math.random) : null), [k, seed]);
  const start = (n = lv) => { lift(); setLv(n); setMarks([]); setK(0); setSeed((x) => x + 1); };
  const next = (clean: boolean) => {
    const L = [...marks, clean]; if (L.length === ROUNDS) lift(); setMarks(L); setK(k + 1); if (L.length < ROUNDS) return; const n = L.filter(Boolean).length; was.current = p.vision[kind] ?? 0; sfx(n > 3 ? 'win' : 'good');
    update((q) => { const up = n > 3 && lv > (q.vision[kind] ?? 0); if (up) q.vision[kind] = lv; log(q, 'training'); reward(q, n > 3 ? 2 : 1, up ? 3 : 1, up ? `Level ${lv} done!` : ''); });
  };
  if (k < 0) return <main class="page"><Top title={G.name} back="#/train" /><div class="duo solo"><Side class="start" text={G.text}><Levels kind={kind} lv={lv} set={setLv} /><Btn big kind="gold" onClick={() => start()}>Start</Btn></Side></div></main>;
  if (!round) { const n = marks.filter(Boolean).length, ok = n > 3, up = ok && lv < top; return <main class="page finish"><Say text={`${n} of ${ROUNDS} at the first try. ${ok ? 'Well done!' : 'Good practice!'}`} />{ok && was.current < lv && <Confetti />}<Cheer outfit={p.outfit} rays={ok} /><h1>{ok ? (was.current < lv ? `Level ${lv} done!` : 'Well done!') : 'Good practice!'}</h1><Stars n={n === ROUNDS ? 3 : ok ? 2 : 1} size={40} /><p>{n} of {ROUNDS} at the first try.</p><div class="row center">{up && <Btn big kind="gold" onClick={() => start(lv + 1)}>Level {lv + 1}</Btn>}<Btn big kind={up ? 'soft' : 'gold'} onClick={() => start()}>Play again</Btn><Btn big kind="soft" href="#/train">Done</Btn></div></main>; }
  return <main class="page game"><Top title={G.name} onBack={() => { lift(); setK(-1); }}><span class="rounds" role="img" aria-label={`Round ${k + 1} of ${ROUNDS}`}>{Array.from({ length: ROUNDS }, (_, i) => <i key={i} class={i === k ? 'now' : i < k ? (marks[i] ? 'yes' : 'done') : ''} />)}</span></Top>
    {round.t === 'choice' ? <Pick key={seed * 99 + k} r={round} next={next} /> : round.t === 'tap' ? <TapIt key={seed * 99 + k} r={round} next={next} /> : <WalkIt key={seed * 99 + k} r={round} next={next} />}</main>;
}
const TRY = ['Look once more!', 'Hmm, not quite. Look again!', 'Nearly! Take another look.'], YES = ['Yes!', 'Right!', 'Well seen!'];
function Pick({ r, next }: { r: Choice; next: (clean: boolean) => void }) {
  const [no, setNo] = useState<number[]>([]), [ok, setOk] = useState(false), short = r.options.every((x) => x.length < 7);
  const pick = (i: number) => { if (ok || no.includes(i)) return; if (i === r.answer) { setOk(true); sfx('good'); } else { setNo([...no, i]); sfx('oops'); } };
  return <div class="duo ask"><Board fen={r.fen} stars={r.stars} marks={r.marks} arrows={ok ? r.arrows : undefined} label="Look at the board" /><Side full text={ok ? `${YES[r.answer % 3]} ${r.why}` : no.length ? TRY[no.length % 3] : r.ask} q={!ok && no.length > 0 && r.ask} mood={ok ? 'cheer' : no.length ? 'oops' : 'think'}>
    <div class={`answers ${short ? 'short' : ''}`}>{r.options.map((o, i) => <button type="button" key={o} class={`option ${ok && i === r.answer ? 'yes' : no.includes(i) ? 'no' : ''}`} disabled={no.includes(i) || (ok && i !== r.answer)} onClick={() => pick(i)}>{o}</button>)}</div>{ok && <Btn big onClick={() => next(!no.length)}>Next</Btn>}</Side></div>;
}
function TapIt({ r, next }: { r: Taps; next: (clean: boolean) => void }) {
  const p = useMe(), [look, setLook] = useState(!!r.show), [i, setI] = useState(0), [bad, setBad] = useState<string | null>(null), [miss, setMiss] = useState(0), [all, setAll] = useState(0), ok = i >= r.asks.length, a = r.asks[i], T = useRef(0); useEffect(() => () => clearTimeout(T.current), []);
  // What was found stays on the board, so it fills up again piece by piece.
  const found = useMemo(() => { const g = new Chess(r.fen); if (r.show) r.asks.slice(0, i).forEach((x) => { g.b[sqOf(x.answer)] = x.piece!; }); return g.fen(); }, [i]);
  const tap = (s: string) => { if (look || ok) return; clearTimeout(T.current); setBad(null); if (s === a.answer) { setI(i + 1); setMiss(0); sfx(i + 1 === r.asks.length ? 'good' : 'star'); return; } setMiss(miss + 1); setAll(all + 1); setBad(s); sfx('oops'); T.current = window.setTimeout(() => setBad(null), 700); };
  const text = look ? 'Look well. Where is everybody? Tap the button when you know it.' : ok ? r.why : miss > 1 ? 'Look, it is near the glowing square.' : miss ? 'Not there. Try again!' : a.text;
  const near = !ok && miss > 1 ? sqName((() => { const s = sqOf(a.answer); return (s & 7) > 3 ? s - 1 : s + 1; })()) : null;
  return <div class="duo"><Board fen={look ? r.show! : ok && r.show ? r.show : found} coords onTap={look || ok ? undefined : tap} marks={bad ? { [bad]: 'bad' } : near ? { [near]: 'look' } : ok && !r.show ? { [r.asks[0].answer]: 'good' } : undefined} arrows={ok ? r.path : undefined} label="Tap a square" /><Side text={text} read={miss ? `${text} ${a?.text ?? ''}` : undefined} q={!look && !ok && miss > 0 && a.text} mood={ok ? 'cheer' : miss ? 'oops' : 'think'}>
    {!look && !ok && a.piece ? <div class="seek"><Piece p={a.piece} set={p.pieces} /><b>{i + 1} of {r.asks.length}</b></div> : null}
    <div class="row">{look ? <Btn big kind="gold" onClick={() => { setLook(false); }}>I know it</Btn> : ok ? <Btn big onClick={() => next(!all)}>Next</Btn> : r.show ? <Btn kind="soft" icon="eye" onClick={() => { setLook(true); setAll(all + 1); setMiss(0); }}>Look again</Btn> : null}</div></Side></div>;
}
function WalkIt({ r, next }: { r: Walk; next: (clean: boolean) => void }) {
  const from = r.best[0].slice(0, 2), me = useMemo(() => new Chess(r.fen).b[sqOf(from)], []), [fen, setFen] = useState(r.fen), [here, setHere] = useState(from), [n, setN] = useState(0), [msg, setMsg] = useState(''), [eyes, setEyes] = useState<string[]>([]), [slips, setSlips] = useState(0), [ok, setOk] = useState(false), [clue, setClue] = useState<string[]>([]), T = useRef(0), undo = useRef(() => {});
  useEffect(() => () => clearTimeout(T.current), []);
  const food = useMemo(() => [...new Chess(fen).b].filter((x) => x > 8).length, [fen]), reset = () => { clearTimeout(T.current); setFen(r.fen); setHere(from); setN(0); setMsg(''); setEyes([]); setClue([]); };
  const move = (u: string) => {
    if (ok || eyes.length) return; const g = new Chess(fen), s = sqOf(u.slice(2, 4)), ate = g.b[s]; g.b[sqOf(here)] = 0; g.b[s] = me; const f = g.fen(); setClue([]);
    if (r.kind === 'snack') {
      if (!ate) { sfx('oops'); setSlips(slips + 1); setMsg('Every move must take a piece.'); setFen(fen); return; }
      sfx('capture'); setFen(f); setHere(u.slice(2, 4)); setN(n + 1); if (n + 1 === r.min) { setOk(true); setMsg('Yummy! All gone.'); setTimeout(() => sfx('good'), 200); return; }
      const h = new Chess(f); if (!h.legal().some((m) => h.b[sqOf(h.uci(m).slice(2, 4))])) { setSlips(slips + 1); setMsg('Nothing to take from here. Start again and try another order!'); sfx('oops'); } else setMsg(''); return;
    }
    const E = seen(f, s); setFen(f); setHere(u.slice(2, 4)); setN(n + 1);
    if (E.length) { sfx('oops'); setSlips(slips + 1); setEyes(E.map((q) => `${sqName(q)}${sqName(s)}:bad`)); setMsg('Oh, somebody saw you! Step back.'); undo.current = () => { clearTimeout(T.current); setFen(fen); setHere(here); setEyes([]); setN(n); }; T.current = window.setTimeout(() => undo.current(), 1900); return; }
    if (u.slice(2, 4) === r.to) { setOk(true); sfx('good'); setMsg(n + 1 <= r.min ? 'Quiet as a mouse, and the shortest way!' : `You made it! The shortest way has ${r.min} moves.`); return; } sfx('move'); setMsg('');
  };
  const stuck = r.kind === 'snack' && !ok && n > 0 && msg.startsWith('Nothing');
  const hint = () => { setSlips(slips + 1); const i = r.best.findIndex((x) => x.slice(0, 2) === here); if (r.kind === 'snack' && r.best.slice(0, n).some((x, j) => j === n - 1 && x.slice(2) !== here)) { setMsg('This order gets stuck. Start again!'); return; } setClue([r.best[i >= 0 ? i : 0]]); setMsg(i >= 0 ? 'Try this one.' : 'Go back to the start. There it begins like this.'); if (i < 0) { setFen(r.fen); setHere(from); setN(0); } };
  return <div class="duo"><Board fen={fen} can={ok || stuck || eyes.length ? null : 0} onlyFrom={here} onMove={move} onTap={eyes.length ? () => undo.current() : undefined} stars={r.to && !ok ? [r.to] : undefined} arrows={eyes.length ? eyes : clue.length ? clue : undefined} marks={ok ? { [here]: 'good' } : undefined} label="Move your piece" /><Side text={msg || r.ask} q={!!msg && !ok && r.ask} mood={ok ? 'cheer' : eyes.length || stuck ? 'oops' : 'think'}>
    <p class="found">{r.kind === 'snack' ? `${food} left` : `Moves: ${n}`}</p><div class="row">{ok ? <Btn big onClick={() => next(!slips)}>Next</Btn> : <>{n > 0 && <Btn kind={stuck ? 'main' : 'soft'} icon="again" onClick={reset}>Start again</Btn>}{!stuck && <Btn kind="soft" icon="hint" onClick={hint}>Hint</Btn>}</>}</div></Side></div>;
}

// ---- the knight's tour ----
function Tour({ G }: { G: GameInfo }) {
  const p = useMe(), [lv, setLv] = useState(Math.min(TOURS.length, (p.vision.tour ?? 0) + 1)), [on, setOn] = useState(false), [path, setPath] = useState<number[]>([]), [cur, setCur] = useState(0), [msg, setMsg] = useState(''), [tip, setTip] = useState<number | null>(null), grid = useRef<HTMLDivElement>(null), T = TOURS[lv - 1], { w, h } = T, N = w * h;
  const here = path[path.length - 1], free = path.length ? hopsOn(w, h, here).filter((q) => !path.includes(q)) : [], won = path.length === N, stuck = on && !won && !free.length;
  const start = (n = lv) => { if (!on || won) lift(); setLv(n); setPath([TOURS[n - 1].from]); setCur(TOURS[n - 1].from); setMsg(''); setTip(null); setOn(true); };
  const hop = (s: number) => {
    setCur(s); if (won || s === here) return; if (!free.includes(s)) { const i = path.indexOf(s); setMsg(i >= 0 ? 'You were here before.' : 'A knight goes two steps and one to the side.'); sfx('oops'); return; }
    const P = [...path, s]; setPath(P); setTip(null); setMsg(''); if (P.length === N) { sfx('win'); const up = lv > (p.vision.tour ?? 0); update((q) => { if (up) q.vision.tour = lv; log(q, 'training'); reward(q, 2 + Math.floor(lv / 2), up ? 2 + lv : 1, up ? 'A whole tour!' : ''); }); } else if (hopsOn(w, h, s).every((q) => P.includes(q))) { sfx('oops'); autoSay('No hop left. Take back a few and try another way.'); } else sfx('move');
  };
  const back = (n = 1) => { const P = path.slice(0, Math.max(1, path.length - n)); setPath(P); setCur(P[P.length - 1]); setTip(null); setMsg(''); };
  const hint = () => { let P = path; for (let i = 0; i < 40; i++) { const rest = finish(w, h, P, 30000); if (rest?.length) { if (P.length < path.length) { setPath(P); setCur(P[P.length - 1]); setMsg(`I took back ${path.length - P.length === 1 ? 'one hop' : `${path.length - P.length} hops`}. From here it works. Try the glowing square!`); } else setMsg('Try the glowing square. It has the fewest ways out, so visit it early.'); setTip(rest[0]); return; } if (P.length < 2) break; P = P.slice(0, -1); } setMsg('Take back some hops, then ask me again.'); };
  const key = (e: KeyboardEvent) => { const d = ({ ArrowUp: w, ArrowDown: -w, ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[e.key]; if (!d) return; e.preventDefault(); const n = cur + d; if (n < 0 || n >= N || (Math.abs(d) === 1 && Math.floor(n / w) !== Math.floor(cur / w))) return; setCur(n); grid.current?.querySelector<HTMLElement>(`[data-s="${n}"]`)?.focus(); };
  if (!on) return <main class="page"><Top title={G.name} back="#/train" /><div class="duo solo"><Side class="start" text={G.text}><Levels kind="tour" lv={lv} set={setLv} /><Btn big kind="gold" onClick={() => start()}>Start</Btn></Side></div></main>;
  const text = won ? `All ${N} squares! What a tour!` : stuck ? `No hop left. You visited ${path.length} of ${N} squares. Take back a few and try another way!` : msg || (path.length === 1 ? 'Hop to every square once. Tip: visit the corners and edges early. They are lonely.' : 'Where next?');
  return <main class="page game"><Top title={G.name} onBack={() => { lift(); setOn(false); }}><span class="count">{path.length} / {N}</span></Top>{won && <Confetti />}<div class="duo"><div class="tour" ref={grid} role="grid" aria-label={`Board of ${w} by ${h} squares`} style={{ '--w': w, '--h': h }} onKeyDown={key}>{Array.from({ length: h }, (_, r) => h - 1 - r).map((r) => <div role="row" key={r}>{Array.from({ length: w }, (_, f) => { const s = r * w + f, i = path.indexOf(s), me = s === here, go = free.includes(s); return <button type="button" role="gridcell" key={s} data-s={s} tabIndex={s === cur ? 0 : -1} class={`${(r + f) % 2 ? 'l' : 'd'} ${i >= 0 ? 'been' : ''} ${go && p.set.dots !== false ? 'hopto' : ''} ${tip === s ? 'hint-sq' : ''}`} aria-label={`${sqName(r * 8 + f)}, ${me ? 'the knight is here' : i >= 0 ? `visited, hop ${i + 1}` : go ? 'you can hop here' : 'not visited'}`} onClick={() => hop(s)}>{me ? <Piece p={2} set={p.pieces} /> : i >= 0 ? <span>{i + 1}</span> : null}</button>; })}</div>)}</div>
    <Side text={text} mood={won ? 'cheer' : stuck ? 'oops' : 'think'}><div class={`row ${won ? '' : 'brief'}`}>{won ? <>{lv < TOURS.length && <Btn big onClick={() => start(lv + 1)}>Bigger board</Btn>}<Btn big={lv === TOURS.length} kind="soft" icon="again" onClick={() => start()}>Again</Btn></> : <><Btn kind={stuck ? 'main' : 'soft'} icon="undo" disabled={path.length < 2} onClick={() => back(stuck ? 2 : 1)}>Take back</Btn><Btn kind="soft" icon="hint" onClick={hint}>Hint</Btn><Btn kind="plain" icon="again" disabled={path.length < 2} onClick={() => start()}>Start again</Btn></>}</div></Side></div></main>;
}

// ---- one-minute games ----
const EXTRA: Record<string, string> = { find: ' How many can you find in one minute?', colour: ' How many do you know in one minute?', hops: ' The shortest way wins extra time.', danger: ' How many can you save in one minute?' };
const rand = (n: number) => Math.floor(Math.random() * n);
function dangerPos(): { fen: string; ans: string } {
  for (;;) {
    const g = new Chess('8/8/8/8/8/8/8/8 w - - 0 1'); const free = () => { let s = rand(64); while (g.b[s]) s = rand(64); return s; };
    for (const k of [2, 3, 4, rand(4) + 2]) g.b[free()] = k; for (let i = 0; i < 3; i++) { const s = 8 + rand(40); if (!g.b[s]) g.b[s] = 1; } for (const k of [3, 4, 2].slice(0, 1 + rand(3))) g.b[free()] = k + 8;
    const h: number[] = []; let hit = 0; for (let s = 0; s < 64; s++) if (g.b[s] && g.b[s] < 8 && g.attackers(s, 1).length) { hit++; if (!g.attackers(s, 0).length) h.push(s); } if (h.length === 1 && hit <= 3) return { fen: g.fen(), ans: sqName(h[0]) };
  }
}
function hopsPos() { const a = rand(64); let b = rand(64); while (b === a) b = rand(64); return { a, b }; }
function hopDist(a: number, b: number) { let Q = [a], d = 0; const S = new Set(Q); while (!S.has(b)) { Q = Q.flatMap((q) => KN[q]).filter((q) => !S.has(q) && S.add(q)); d++; } return d; }
function Timed({ kind, G }: { kind: string; G: GameInfo }) {
  const p = useMe(); const [clock, setClock] = useState((p.vision[kind] ?? 0) > 0), [on, setOn] = useState(false), [left, setLeft] = useState(60), [done, setDone] = useState(false), [n, setN] = useState(0), [miss, setMiss] = useState(0), [sq, setSq] = useState(28), [flash, setFlash] = useState<Record<string, 'good' | 'bad'>>({}), [flip, setFlip] = useState(false), [pos, setPos] = useState<{ fen: string; ans: string } | null>(null), [hop, setHop] = useState({ a: 1, b: 18, n: 0, best: 1 }); const t0 = useRef(0), extra = useRef(0), saved = useRef(false), prev = useRef(0), /** What was found is seen for a moment before the next one comes. */ hold = useRef(0); useEffect(() => () => clearTimeout(hold.current), []);
  const soon = (ms: number, f: () => void) => { extra.current += ms / 1000; hold.current = window.setTimeout(() => { hold.current = 0; f(); }, ms); };
  const over = on && (clock ? left <= 0 : done);
  useEffect(() => { if (!on || over || !clock) return; const t = setInterval(() => { const x = Math.max(0, 60 + extra.current - (Date.now() - t0.current) / 1000); if (!x) { if (hold.current) return; lift(); } setLeft(x); }, 200); return () => clearInterval(t); }, [on, over]);
  useEffect(() => { if (!over || saved.current) return; saved.current = true; if (!clock) { sfx('win'); update((q) => { log(q, 'training'); reward(q, 2, 1); }); return; } prev.current = p.vision[kind] ?? 0; sfx(n > prev.current ? 'win' : 'good'); update((q) => { q.vision[kind] = Math.max(q.vision[kind] ?? 0, n); log(q, 'training'); reward(q, Math.min(4, Math.ceil(n / 5)), n > prev.current ? 3 : 1, n > prev.current && n ? 'New record!' : ''); }); }, [over]);
  const newSq = () => { let s = rand(64); while (s === sq) s = rand(64); setSq(s); if (kind === 'find' && p.set.sound) say(sqName(s).split('').join(' ')); };
  const newHop = () => { const h = hopsPos(); setHop({ ...h, n: 0, best: hopDist(h.a, h.b) }); };
  const start = () => { lift(); clearTimeout(hold.current); hold.current = 0; setDone(false); extra.current = 0; saved.current = false; setN(0); setMiss(0); setLeft(60); t0.current = Date.now(); setOn(true); setFlash({}); if (kind === 'danger') setPos(dangerPos()); else if (kind === 'hops') newHop(); else newSq(); };
  /** Found. The next one comes after `ms`; after the tenth the page turns. */ const good = (s: string, more: () => void, ms = 0) => { setN(n + 1); sfx('star'); setFlash({ [s]: 'good' }); setTimeout(() => setFlash({}), 420); if (!clock && n === 9) soon(Math.max(ms, 700), () => { lift(); setDone(true); }); else if (ms) soon(ms, more); else more(); }, bad = (s: string) => { setMiss((x) => x + 1); extra.current -= 2; sfx('oops'); setFlash({ [s]: 'bad' }); setTimeout(() => setFlash({}), 350); };
  if (!on) return <main class="page"><Top title={G.name} back="#/train" /><div class="duo solo"><Side class="start" text={G.text + (clock ? EXTRA[kind] : ' Take all the time you like.')}><div class="sides two" role="group" aria-label="With or without a clock"><button type="button" class={!clock ? 'on' : ''} aria-pressed={!clock} onClick={() => setClock(false)}><Icon n="cloud" size={34} />No clock, find 10</button><button type="button" class={clock ? 'on' : ''} aria-pressed={clock} onClick={() => setClock(true)}><Icon n="clock" size={34} />One minute</button></div>{kind === 'find' && <div class="sides two"><button type="button" class={!flip ? 'on' : ''} aria-pressed={!flip} onClick={() => setFlip(false)}><Piece p={6} set={p.pieces} />White side</button><button type="button" class={flip ? 'on' : ''} aria-pressed={flip} onClick={() => setFlip(true)}><Piece p={14} set={p.pieces} />Black side</button></div>}{p.vision[kind] ? <p class="found">Your best: {p.vision[kind]}</p> : null}<Btn big kind="gold" icon={clock ? 'clock' : undefined} onClick={start}>Start</Btn></Side></div></main>;
  if (over && !clock) return <main class="page finish"><Say text={miss ? 'Ten found! Well done!' : 'Ten found, and no slip at all!'} /><Confetti /><Cheer outfit={p.outfit} /><h1>Ten found!</h1><p>{miss ? `${miss} slip${miss > 1 ? 's' : ''} on the way. That is how you learn.` : 'No slips at all!'}</p><div class="row center"><Btn big kind="gold" onClick={start}>Again</Btn><Btn big kind="soft" href="#/train">Done</Btn></div></main>;
  if (over) return <main class="page finish"><Say text={`${n} ${n === 1 ? 'point' : 'points'}! ${n > prev.current ? 'A new record!' : ''}`} />{n > prev.current && <Confetti />}<Cheer outfit={p.outfit} rays={n > prev.current} /><h1>{n} {n === 1 ? 'point' : 'points'}!</h1><p>{n > prev.current ? 'That is a new record!' : `Your best is ${p.vision[kind]}.`}{miss ? ` ${miss} slip${miss > 1 ? 's' : ''}.` : ' No slips at all!'}</p><div class="row center"><Btn big kind="gold" onClick={start}>Again</Btn><Btn big kind="soft" href="#/train">Done</Btn></div></main>;
  const empty = '8/8/8/8/8/8/8/8 w - - 0 1', slip = Object.values(flash)[0] === 'bad';
  return <main class="page game"><Top title={G.name} onBack={() => { lift(); setOn(false); }}>{clock && <span class={`count ${left < 10 ? 'hurry' : ''}`} role="timer"><Icon n="clock" size={18} /> {Math.ceil(left)}</span>}<span class="count">{clock ? n : `${n} / 10`}</span></Top>
    {kind === 'colour' ? <div class="duo solo"><Side class="calls" speak={false} text="Light or dark?" mood={slip ? 'oops' : 'happy'} inside={<div class={`bigsq ${Object.values(flash)[0] ?? ''}`} aria-live="assertive" key={sq}>{sqName(sq)}</div>}><div class="row center">{[true, false].map((l) => <button type="button" key={String(l)} class={`lightdark ${l ? 'l' : 'd'}`} onClick={() => { if (hold.current) return; if (isLight(sq) === l) good(sqName(sq), newSq); else { bad(sqName(sq)); newSq(); } }}>{l ? 'Light' : 'Dark'}</button>)}</div></Side></div>
      : <div class="duo"><Board fen={kind === 'danger' ? pos!.fen : kind === 'hops' ? (() => { const g = new Chess(empty); g.b[hop.a] = 2; return g.fen(); })() : empty} flip={flip && kind === 'find'} coords={kind !== 'find' ? undefined : false} marks={flash} stars={kind === 'hops' && hop.a !== hop.b ? [sqName(hop.b)] : undefined} can={kind === 'hops' ? 0 : null}
          onTap={kind === 'find' ? (s) => { if (hold.current) return; if (s === sqName(sq)) good(s, newSq); else bad(s); } : kind === 'danger' ? (s) => { if (hold.current) return; if (s === pos!.ans) good(s, () => setPos(dangerPos()), 420); else if (new Chess(pos!.fen).b[sqOf(s)]) bad(s); } : undefined}
          onMove={(u) => { const t = sqOf(u.slice(2)); if (hold.current) return; if (t === hop.b) { if (hop.n + 1 === hop.best) extra.current += 2; setHop({ ...hop, a: t, n: hop.n + 1 }); good(u.slice(2, 4), newHop, LAND + 160); } else { sfx('move'); setHop({ ...hop, a: t, n: hop.n + 1 }); } }} />
        <Side class="calls" speak={false} mood={slip ? 'oops' : 'happy'} text={kind === 'find' ? 'Where is this square?' : kind === 'danger' ? G.text : `Hop to the star! The shortest way has ${hop.best === 1 ? 'one hop' : `${hop.best} hops`}.`} inside={kind === 'find' && <div class="bigsq" key={sq} aria-live="assertive">{sqName(sq)}</div>}>{kind === 'hops' && <p class="found">Hops: {hop.n}</p>}</Side></div>}
  </main>;
}

