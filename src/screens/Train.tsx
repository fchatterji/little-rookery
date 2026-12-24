import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { GYM, WORDS } from '../content/training';
import { lessonById } from '../content/lessons';
import { Board } from '../ui/Board';
import { Btn, Pip, Top, Confetti, Say, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird } from '../ui/critters';
import { Piece } from '../ui/pieces';
import { Card } from './Puzzles';
import { PlayOut } from './Steps';
import { rankOpen } from '../core/pace';
import { moveSound } from '../ui/Solver';
import { Chess, START, KN, sqName, sqOf, isLight, positionProblem, fromPgn, gameEnd, type Color } from '../core/chess';
import { think } from '../core/brain';
import type { Line } from '../core/engine';
import { sfx, say, autoSay } from '../core/sound';
import { useMe, update, reward, log } from '../state/store';

export function Train() {
  const p = useMe(), g = Object.keys(p.gym).length;
  return <main class="page"><Top title="Training" read />
    <h2 class="sub">Quick games</h2>
    <div class="cards">
      <Card to="#/vision/find" icon="eye" c="#2f9488" t="Find the square" d={best(p.vision.find, 'squares')} />
      <Card to="#/vision/colour" icon="board" c="#7d4fb0" t="Light or dark?" d={best(p.vision.colour, 'right')} />
      <Card to="#/vision/hops" icon="p2" c="#ef6351" t="Knight hops" d={best(p.vision.hops, 'stars')} />
      <Card to="#/vision/danger" icon="shield" c="#d6478a" t="Who needs help?" d={best(p.vision.danger, 'found')} />
    </div>
    <h2 class="sub">Endgame gym <small>{g} of {GYM.length} done</small></h2>
    <div class="cards">{GYM.map((e) => <Card key={e.id} to={`#/gym/${e.id}`} icon={GYM_ICON[e.id] ?? 'gym'} c={['#71a84d', '#f5a524', '#ef6351'][e.level - 1]} t={e.name} d={p.gym[e.id] ? `Best: ${p.gym[e.id]} moves` : ['Easy', 'Medium', 'Hard'][e.level - 1]} done={!!p.gym[e.id]} />)}</div>
    <h2 class="sub">Explore</h2>
    <div class="cards"><Card to="#/words" icon="pencil" c="#3a86c8" t="Chess word book" d={`${p.words.length} of ${WORDS.length} words read`} /><Card to="#/board" icon="board" c="#2f9488" t="Free board" d="Set up any position and explore" /></div>
  </main>;
}
const GYM_ICON: Record<string, string> = { qq: 'p5', rr: 'p4', qr: 'ladder', q: 'crown', race: 'flag', r: 'p4', kp: 'p6', opp: 'shield', pp: 'p1', qp: 'p5', bb: 'p3', rp: 'p4' };
const best = (n: number | undefined, u: string) => (n ? `Best: ${n} ${u}` : 'One minute. Ready?');
export function Gym({ id }: { id: string }) {
  const e = GYM.find((x) => x.id === id), [n, setN] = useState(0), [won, setWon] = useState(0); const p = useMe(); if (!e) return <main class="page"><Top title="Gym" back="#/train" /></main>;
  return <main class="page game"><Top title={e.name} back="#/train">{p.gym[e.id] && <span class="count">Best {p.gym[e.id]}</span>}</Top>{won > 0 && <Confetti />}
    <PlayOut key={n} s={{ t: 'play', text: e.text, hint: e.hint, fen: e.fen, goal: e.goal, max: e.max }} slip={() => {}} next={() => { const i = GYM.indexOf(e); location.hash = i + 1 < GYM.length ? `/gym/${GYM[i + 1].id}` : '/train'; }} onWin={(m) => { setWon(m); update((q) => { const first = !q.gym[e.id]; q.gym[e.id] = Math.min(q.gym[e.id] ?? 999, m); log(q, 'training'); reward(q, first ? 2 + e.level : 1, first ? 3 * e.level : 1, first ? 'Exercise done!' : ''); }); }} />
    {won > 0 && <div class="row center"><Btn kind="soft" icon="again" onClick={() => { setWon(0); setN(n + 1); }}>Do it again</Btn></div>}</main>;
}

// ---- one-minute games ----
const GAMES: Record<string, { name: string; text: string }> = { find: { name: 'Find the square', text: 'You see the name of a square. Tap that square! How many can you find in one minute?' }, colour: { name: 'Light or dark?', text: 'Is the square light or dark? No peeking at the board!' }, hops: { name: 'Knight hops', text: 'Hop your knight to the star. Take the shortest way to win extra time!' }, danger: { name: 'Who needs help?', text: 'Tap the white piece that is attacked and has no guard.' } };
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
export function Vision({ kind }: { kind: string }) {
  const G = GAMES[kind], p = useMe(); const [on, setOn] = useState(false), [left, setLeft] = useState(60), [n, setN] = useState(0), [miss, setMiss] = useState(0), [sq, setSq] = useState(28), [flash, setFlash] = useState<Record<string, 'good' | 'bad'>>({}), [flip, setFlip] = useState(false), [pos, setPos] = useState<{ fen: string; ans: string } | null>(null), [hop, setHop] = useState({ a: 1, b: 18, n: 0, best: 1 }); const t0 = useRef(0), extra = useRef(0), saved = useRef(false), prev = useRef(0);
  const over = on && left <= 0;
  useEffect(() => { if (!on || over) return; const t = setInterval(() => setLeft(Math.max(0, 60 + extra.current - (Date.now() - t0.current) / 1000)), 200); return () => clearInterval(t); }, [on, over]);
  useEffect(() => { if (!over || saved.current) return; saved.current = true; prev.current = p.vision[kind] ?? 0; sfx(n > prev.current ? 'win' : 'good'); update((q) => { q.vision[kind] = Math.max(q.vision[kind] ?? 0, n); log(q, 'training'); reward(q, Math.min(4, Math.ceil(n / 5)), n > prev.current ? 3 : 1, n > prev.current && n ? 'New record!' : ''); }); }, [over]);
  if (!G) return <main class="page"><Top title="Training" back="#/train" /></main>;
  const newSq = () => { let s = rand(64); while (s === sq) s = rand(64); setSq(s); if (kind === 'find' && p.set.sound) say(sqName(s).split('').join(' ')); };
  const newHop = () => { const h = hopsPos(); setHop({ ...h, n: 0, best: hopDist(h.a, h.b) }); };
  const start = () => { extra.current = 0; saved.current = false; setN(0); setMiss(0); setLeft(60); t0.current = Date.now(); setOn(true); setFlash({}); if (kind === 'danger') setPos(dangerPos()); else if (kind === 'hops') newHop(); else newSq(); };
  const good = (s: string) => { setN((x) => x + 1); sfx('star'); setFlash({ [s]: 'good' }); setTimeout(() => setFlash({}), 260); }, bad = (s: string) => { setMiss((x) => x + 1); extra.current -= 2; sfx('oops'); setFlash({ [s]: 'bad' }); setTimeout(() => setFlash({}), 350); };
  if (!on) return <main class="page"><Top title={G.name} back="#/train" /><Pip text={G.text} />{kind === 'find' && <div class="sides two"><button type="button" class={!flip ? 'on' : ''} aria-pressed={!flip} onClick={() => setFlip(false)}><Piece p={6} set={p.pieces} />White side</button><button type="button" class={flip ? 'on' : ''} aria-pressed={flip} onClick={() => setFlip(true)}><Piece p={14} set={p.pieces} />Black side</button></div>}<p class="found">{p.vision[kind] ? `Your best: ${p.vision[kind]}` : ''}</p><Btn big kind="gold" icon="clock" onClick={start}>Start</Btn></main>;
  if (over) return <main class="page finish"><Say text={`${n} ${n === 1 ? 'point' : 'points'}! ${n > prev.current ? 'A new record!' : ''}`} />{n > prev.current && <Confetti />}<Bird outfit={p.outfit} round={false} size={150} mood="cheer" /><h1>{n} {n === 1 ? 'point' : 'points'}!</h1><p>{n > prev.current ? 'That is a new record!' : `Your best is ${p.vision[kind]}.`}{miss ? ` ${miss} slip${miss > 1 ? 's' : ''}.` : ' No slips at all!'}</p><div class="row center"><Btn big kind="gold" onClick={start}>Again</Btn><Btn big kind="soft" href="#/train">Done</Btn></div></main>;
  const empty = '8/8/8/8/8/8/8/8 w - - 0 1';
  return <main class="page game"><Top title={G.name} onBack={() => setOn(false)}><span class={`count ${left < 10 ? 'hurry' : ''}`} role="timer"><Icon n="clock" size={18} /> {Math.ceil(left)}</span><span class="count">{n}</span></Top>
    {kind === 'colour' ? <div class="quizbig"><div class={`bigsq ${Object.values(flash)[0] ?? ''}`} aria-live="assertive">{sqName(sq)}</div><div class="row center">{[true, false].map((l) => <button type="button" key={String(l)} class={`lightdark ${l ? 'l' : 'd'}`} onClick={() => { (isLight(sq) === l ? good : bad)(sqName(sq)); newSq(); }}>{l ? 'Light' : 'Dark'}</button>)}</div></div>
      : <div class="duo"><Board fen={kind === 'danger' ? pos!.fen : kind === 'hops' ? (() => { const g = new Chess(empty); g.b[hop.a] = 2; return g.fen(); })() : empty} flip={flip && kind === 'find'} coords={kind !== 'find' ? undefined : false} marks={flash} stars={kind === 'hops' ? [sqName(hop.b)] : undefined} can={kind === 'hops' ? 0 : null}
          onTap={kind === 'find' ? (s) => { if (s === sqName(sq)) { good(s); newSq(); } else bad(s); } : kind === 'danger' ? (s) => { if (s === pos!.ans) { good(s); setPos(dangerPos()); } else if (new Chess(pos!.fen).b[sqOf(s)]) bad(s); } : undefined}
          onMove={(u) => { const t = sqOf(u.slice(2)); if (t === hop.b) { good(u.slice(2, 4)); if (hop.n + 1 === hop.best) extra.current += 2; newHop(); } else { sfx('move'); setHop({ ...hop, a: t, n: hop.n + 1 }); } }} />
        <div class="side">{kind === 'find' && <div class="bigsq" aria-live="assertive">{sqName(sq)}</div>}{kind === 'danger' && <p class="q">{G.text}</p>}{kind === 'hops' && <p class="q">Shortest way: {hop.best} hop{hop.best > 1 ? 's' : ''}. Hops so far: {hop.n}.</p>}</div></div>}
  </main>;
}

export function Words() {
  const p = useMe(); const [q, setQ] = useState(''), [at, setAt] = useState<number | null>(null); const L = WORDS.filter((w) => (w.w + w.t).toLowerCase().includes(q.trim().toLowerCase())); const w = at !== null ? WORDS[at] : null; const les = w?.lesson ? lessonById(w.lesson) : null;
  const open = (i: number) => { setAt(i); sfx('tap'); const x = WORDS[i]; autoSay(`${x.w}. ${x.t}`); if (!p.words.includes(x.w)) update((s) => { s.words.push(x.w); }); };
  return <main class="page"><Top title="Chess word book" back="#/train" /><label class="searchbox"><Icon n="search" /><input type="search" placeholder="Look for a word" aria-label="Look for a word" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></label>
    <div class="words">{L.map((x) => { const i = WORDS.indexOf(x); return <button type="button" key={x.w} onClick={() => open(i)} class={p.words.includes(x.w) ? 'seen' : ''}>{x.w}{p.words.includes(x.w) && <Icon n="check" size={16} />}</button>; })}{!L.length && <p>No words like that. Try fewer letters.</p>}</div>
    {w && <Sheet label={w.w} wide={!!w.fen} onClose={() => setAt(null)}><h2>{w.w}</h2><div class={w.fen ? 'word-body' : ''}>{w.fen && <Board fen={w.fen} arrows={w.arrows} marks={w.marks} quiet />}<div><p>{w.t}</p><div class="row center"><Btn kind="soft" icon="sound" onClick={() => say(`${w.w}. ${w.t}`)}>Listen</Btn>{les && rankOpen(p, les.rank) && <Btn href={`#/lesson/${w.lesson}`}>Go to the lesson</Btn>}</div></div></div><div class="row center"><Btn kind="plain" icon="back" label="Word before" disabled={!at} onClick={() => open(at! - 1)} /><Btn kind="plain" icon="next" label="Next word" disabled={at === WORDS.length - 1} onClick={() => open(at! + 1)} /></div></Sheet>}</main>;
}

// ---- free board ----
export function FreeBoard() {
  const p = useMe(); const [start, setStart] = useState(START), [moves, setMoves] = useState<string[]>([]), [at, setAt] = useState(0), [edit, setEdit] = useState(false), [brush, setBrush] = useState<number | 'x'>(5), [flip, setFlip] = useState(false), [helper, setHelper] = useState(false), [lines, setLines] = useState<Line[]>([]), [load, setLoad] = useState(false), [text, setText] = useState(''), [err, setErr] = useState(''), [name, setName] = useState(''), [saving, setSaving] = useState(false), [draft, setDraft] = useState(START);
  const { fen, sans } = useMemo(() => { const g = new Chess(start), sans: string[] = []; let f = g.fen(); moves.forEach((u, i) => { const m = g.find(u); if (m === undefined) return; sans.push(g.san(m)); g.make(m); if (i + 1 === at) f = g.fen(); }); return { fen: at ? f : new Chess(start).fen(), sans }; }, [start, moves, at]);
  const g = useMemo(() => new Chess(fen), [fen]); const end = useMemo(() => gameEnd(g), [g]);
  useEffect(() => { setLines([]); if (!helper || edit || end) return; let on = true; void (async () => { for (const ms of [250, 1200]) { const L = await think(fen, { ms, multipv: 3 }); if (!on) return; setLines(L); } })(); return () => { on = false; }; }, [fen, helper, edit]);
  const paint = (s: string) => { const d = new Chess(draft); const q = sqOf(s), k = brush === 'x' ? 0 : brush; if (k && (k & 7) === 6) for (let i = 0; i < 64; i++) if (d.b[i] === k) d.b[i] = 0; d.b[q] = d.b[q] === k ? 0 : k; const c = new Chess(d.fen()); setDraft(c.fen()); sfx('move'); };
  const turn = (t: Color) => { const f = draft.split(' '); f[1] = t ? 'b' : 'w'; f[3] = '-'; setDraft(f.join(' ')); };
  const castles = (f: string) => { const x = f.split(' '); x[2] = 'KQkq'; return new Chess(x.join(' ')).fen(); };
  const use = (f: string, m: string[] = []) => { setStart(f); setMoves(m); setAt(m.length ? 0 : 0); setEdit(false); setErr(''); };
  const done = () => { const f = castles(draft), pr = positionProblem(f); if (pr) { setErr(pr); sfx('oops'); return; } use(f); };
  const read = () => { const t = text.trim(); try { if (/^([pnbrqkPNBRQK1-8]+\/){7}[pnbrqkPNBRQK1-8]+(\s|$)/.test(t)) { const pr = positionProblem(t); if (pr) throw new Error(pr); use(new Chess(t).fen()); } else { const r = fromPgn(t); if (!r.moves.length) throw new Error('I could not find any moves in there.'); use(r.fen, r.moves); } setLoad(false); setText(''); } catch (e) { setErr((e as Error).message || 'I could not read that.'); } };
  const ev = (l: Line) => { const s = g.turn ? -l.score : l.score; if (l.mate) return `Mate in ${Math.abs(l.mate)}`; const v = s / 100; return Math.abs(v) < 0.4 ? 'Even' : `${v > 0 ? 'White' : 'Black'} +${Math.abs(v).toFixed(1)}`; };
  return <main class="page game"><Top title="Free board" back="#/play"><Btn kind="plain" icon="flip" label="Turn the board" onClick={() => setFlip(!flip)} /></Top>
    <div class="duo"><Board fen={edit ? draft : fen} flip={flip} can={edit || end ? null : 'both'} onTap={edit ? paint : undefined} onMove={(u) => { const m = [...moves.slice(0, at), u]; const x = new Chess(fen); x.play(u); moveSound(x); setMoves(m); setAt(m.length); }} last={edit || !at ? null : moves[at - 1]} arrows={helper && lines[0] ? [lines[0].move.slice(0, 4) + ':good'] : undefined} label="Free board" />
      <div class="side">{edit ? <>
        <p class="q">Pick a piece, then tap a square. Tap it again to remove it.</p>
        <div class="brushes">{[1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14].map((k) => <button type="button" key={k} class={brush === k ? 'on' : ''} aria-pressed={brush === k} aria-label={(k > 8 ? 'black ' : 'white ') + ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'][k & 7]} onClick={() => setBrush(k)}><Piece p={k} set={p.pieces} /></button>)}<button type="button" class={brush === 'x' ? 'on' : ''} aria-label="eraser" onClick={() => setBrush('x')}><Icon n="trash" size={28} /></button></div>
        <div class="chips"><button type="button" class={draft.split(' ')[1] === 'w' ? 'on' : ''} onClick={() => turn(0)}>White moves</button><button type="button" class={draft.split(' ')[1] === 'b' ? 'on' : ''} onClick={() => turn(1)}>Black moves</button></div>
        <div class="row"><Btn kind="soft" onClick={() => setDraft('8/8/8/8/8/8/8/8 w - - 0 1')}>Empty board</Btn><Btn kind="soft" onClick={() => setDraft(START)}>Start position</Btn></div>{err && <p class="err" role="alert">{err}</p>}<div class="row"><Btn onClick={done}>Use this position</Btn><Btn kind="plain" onClick={() => { setEdit(false); setErr(''); }}>Cancel</Btn></div></>
      : <>{end ? <p class="q">{end.reason === 'checkmate' ? `Checkmate! ${end.winner ? 'Black' : 'White'} wins.` : 'This is a draw.'}</p> : <p class="turnline">{g.turn ? 'Black' : 'White'} to move</p>}
        <Toggle2 on={helper} set={setHelper} />{helper && !end && <ul class="lines">{lines.map((l) => <li key={l.move}><b>{ev(l)}</b> {(() => { const x = new Chess(fen); return l.pv.slice(0, 5).map((u) => { const m = x.find(u); if (m === undefined) return ''; const t = x.san(m); x.make(m); return t; }).join(' '); })()}</li>)}{!lines.length && <li>Thinking...</li>}</ul>}
        {sans.length > 0 && <div class="moves">{sans.map((t, i) => <button type="button" key={i} class={i + 1 === at ? 'on' : ''} onClick={() => setAt(i + 1)}>{t}</button>)}</div>}
        <div class="row steps"><Btn kind="soft" icon="first" label="Start" onClick={() => setAt(0)} /><Btn kind="soft" icon="back" label="Back one move" onClick={() => setAt(Math.max(0, at - 1))} /><Btn kind="soft" icon="next" label="Next move" onClick={() => setAt(Math.min(moves.length, at + 1))} /></div>
        <div class="row"><Btn kind="soft" icon="pencil" onClick={() => { setDraft(fen); setErr(''); setEdit(true); }}>Set up pieces</Btn><Btn kind="soft" icon="again" onClick={() => use(START)}>New board</Btn><Btn kind="soft" icon="star" onClick={() => { setName(''); setSaving(true); }}>Save</Btn><Btn kind="soft" icon="learn" onClick={() => { setErr(''); setLoad(true); }}>Open</Btn></div></>}
      </div></div>
    {saving && <Sheet label="Save this position" onClose={() => setSaving(false)}><h2>Save this position</h2><Board fen={fen} quiet flip={flip} /><label class="field">Name<input value={name} maxLength={30} onInput={(e) => setName((e.target as HTMLInputElement).value)} placeholder="My position" /></label><Btn onClick={() => { update((q) => { q.positions = [{ name: name.trim() || 'My position', fen }, ...q.positions].slice(0, 40); }); setSaving(false); }}>Save</Btn></Sheet>}
    {load && <Sheet label="Open a position" wide onClose={() => { setLoad(false); setErr(''); }}><h2>Open a position or game</h2>{p.positions.length > 0 && <div class="saved">{p.positions.map((x, i) => <div key={i}><button type="button" onClick={() => { use(x.fen); setLoad(false); }}><Board fen={x.fen} quiet coords={false} /><b>{x.name}</b></button><Btn kind="plain" icon="trash" label={`Delete ${x.name}`} onClick={() => update((q) => { q.positions.splice(i, 1); })} /></div>)}</div>}<label class="field">Paste a FEN or PGN<textarea rows={4} value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} /></label>{err && <p class="err" role="alert">{err}</p>}<Btn disabled={!text.trim()} onClick={read}>Open</Btn></Sheet>}
  </main>;
}
function Toggle2({ on, set }: { on: boolean; set: (v: boolean) => void }) { return <label class="toggle"><span><b>Show best moves</b></span><input type="checkbox" role="switch" checked={on} onChange={(e) => set((e.target as HTMLInputElement).checked)} /><b /></label>; }
