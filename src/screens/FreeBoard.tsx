import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Board } from '../ui/Board';
import { Btn, Top, Sheet } from '../ui/common';
import { Side } from '../ui/stage';
import { Icon } from '../ui/icons';
import { Critter } from '../ui/critters';
import { Piece } from '../ui/pieces';
import { moveSound } from '../ui/Solver';
import { Chess, START, sqOf, positionProblem, fromPgn, gameEnd, type Color } from '../core/chess';
import { think } from '../core/brain';
import { why } from '../core/coach';
import { inWords } from '../core/story';
import { winPct } from '../core/review';
import { begin } from '../core/games';
import type { Line } from '../core/engine';
import { openingOf, isReal } from '../content/openings';
import { BOTS } from '../content/bots';
import { suggested } from '../core/pace';
import { OpeningTag } from './Openings';
import { sfx } from '../core/sound';
import { useMe, update } from '../state/store';

const IDEAS: { name: string; fen: string }[] = [
  { name: 'Start of a game', fen: START }, { name: 'Queens and pawns', fen: '3qk3/pppppppp/8/8/8/8/PPPPPPPP/3QK3 w - - 0 1' }, { name: 'Rook ending', fen: '4k3/pp3ppp/8/8/8/8/PP3PPP/R3K3 w - - 0 1' }, { name: 'Knights against bishops', fen: '1n2k1n1/pppppppp/8/8/8/8/PPPPPPPP/2B1KB2 w - - 0 1' }, { name: 'Two rooks, one king', fen: '4k3/8/8/8/8/8/8/R3K2R w - - 0 1' }, { name: 'Empty board', fen: '8/8/8/8/8/8/8/8 w - - 0 1' },
];
/** Who is better, in words a child can use. */
function standing(l: Line, turn: Color) {
  if (l.mate) return `${(l.mate > 0) === (turn === 0) ? 'White' : 'Black'} can give checkmate in ${Math.abs(l.mate)}.`;
  const w = winPct(turn ? -l.score : l.score), who = w > 50 ? 'White' : 'Black', d = Math.abs(w - 50); return d < 8 ? 'Both sides are fine.' : d < 20 ? `${who} is a little better.` : d < 40 ? `${who} is much better.` : `${who} is winning.`;
}
export function FreeBoard() {
  const p = useMe(), [start, setStart] = useState(START), [moves, setMoves] = useState<string[]>([]), [at, setAt] = useState(0), [edit, setEdit] = useState(false), [brush, setBrush] = useState<number | 'x'>(5), [flip, setFlip] = useState(false), [helper, setHelper] = useState(false), [lines, setLines] = useState<Line[]>([]), [sheet, setSheet] = useState<'open' | 'save' | 'play' | null>(null), [text, setText] = useState(''), [err, setErr] = useState(''), [name, setName] = useState(''), [draft, setDraft] = useState(START), [saved, setSaved] = useState(false);
  const { fen, sans } = useMemo(() => { const g = new Chess(start), sans: string[] = []; let f = g.fen(); moves.forEach((u, i) => { const m = g.find(u); if (m === undefined) return; sans.push(g.san(m)); g.make(m); if (i + 1 === at) f = g.fen(); }); return { fen: at ? f : new Chess(start).fen(), sans }; }, [start, moves, at]);
  const g = useMemo(() => new Chess(fen), [fen]), end = useMemo(() => gameEnd(g), [g]), op = useMemo(() => (at ? openingOf(moves.slice(0, at), start) : null), [start, moves, at]), best = lines[0];
  useEffect(() => { setLines([]); if (!helper || edit || end) return; let on = true; void (async () => { for (const ms of [250, 1200]) { const L = await think(fen, { ms, multipv: 3 }); if (!on) return; setLines(L); } })(); return () => { on = false; }; }, [fen, helper, edit]);
  const row = useRef<HTMLDivElement>(null); useEffect(() => { const el = row.current?.querySelector<HTMLElement>('.on'); if (el && row.current) row.current.scrollTo({ left: el.offsetLeft - row.current.clientWidth / 2, top: el.offsetTop - row.current.clientHeight / 2 }); }, [at, moves]);
  const paint = (s: string) => { const d = new Chess(draft), q = sqOf(s), k = brush === 'x' ? 0 : brush; if (k && (k & 7) === 6) for (let i = 0; i < 64; i++) if (d.b[i] === k) d.b[i] = 0; d.b[q] = d.b[q] === k ? 0 : k; setDraft(new Chess(d.fen()).fen()); setErr(''); sfx('move'); };
  const turn = (t: Color) => { const f = draft.split(' '); f[1] = t ? 'b' : 'w'; f[3] = '-'; setDraft(f.join(' ')); setErr(''); };
  const castles = (f: string) => { const x = f.split(' '); x[2] = 'KQkq'; return new Chess(x.join(' ')).fen(); };
  const use = (f: string, m: string[] = []) => { setStart(f); setMoves(m); setAt(0); setEdit(false); setErr(''); setSheet(null); };
  const done = () => { const f = castles(draft), pr = positionProblem(f); if (pr) { setErr(pr); sfx('oops'); return; } use(f); };
  const read = () => { const t = text.trim(); try { if (/^([pnbrqkPNBRQK1-8]+\/){7}[pnbrqkPNBRQK1-8]+(\s|$)/.test(t)) { const pr = positionProblem(t); if (pr) throw new Error(pr); use(new Chess(t).fen()); } else { const r = fromPgn(t); if (!r.moves.length) throw new Error('I could not find any moves in there.'); use(r.fen, r.moves); } setText(''); } catch (e) { setErr((e as Error).message || 'I could not read that.'); } };
  const pickIdea = (f: string) => { if (positionProblem(f)) { setDraft(f); setErr(''); setSheet(null); setEdit(true); } else use(f); };
  const reason = best ? why(g, best.move, best)?.text : '', words = best ? inWords(g, best.move) : '', friend = suggested(p, false), pals = [...new Set([BOTS[0], friend, BOTS[Math.min(BOTS.length - 1, friend.level + 2)]])];
  const line = end ? (end.reason === 'checkmate' ? `Checkmate! ${end.winner ? 'Black' : 'White'} wins.` : end.reason === 'stalemate' ? 'Stalemate! Nobody wins.' : 'This is a draw.') : helper ? (best ? `${standing(best, g.turn)} My idea for ${g.turn ? 'Black' : 'White'}: ${words}. ${reason ?? ''}` : 'Let me think.') : moves.length ? `${g.turn ? 'Black' : 'White'} to move.` : 'Move for both sides and try anything. Here you can never lose!';
  return <main class="page game free"><Top title={edit ? 'Build a position' : 'Free board'} back="#/play" onBack={edit ? () => { setEdit(false); setErr(''); } : undefined}>{!edit && op && isReal(op.o) && <OpeningTag o={op.o} />}<Btn kind="plain" icon="flip" label="Turn the board" onClick={() => setFlip(!flip)} /></Top>
    <div class={`duo ${edit ? '' : 'ask'}`}><Board fen={edit ? draft : fen} flip={flip} can={edit || end ? null : 'both'} onTap={edit ? paint : undefined} onMove={(u) => { const m = [...moves.slice(0, at), u], x = new Chess(fen); x.play(u); moveSound(x); setMoves(m); setAt(m.length); }} last={edit || !at ? null : moves[at - 1]} arrows={!edit && helper && best ? [best.move.slice(0, 4) + ':good'] : undefined} label="Free board" />
      {edit ? <div class="side">
        <p class="q">Pick a piece, then tap a square. Tap it again to remove it.</p>
        <div class="brushes">{[1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14].map((k) => <button type="button" key={k} class={brush === k ? 'on' : ''} aria-pressed={brush === k} aria-label={(k > 8 ? 'black ' : 'white ') + ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'][k & 7]} onClick={() => setBrush(k)}><Piece p={k} set={p.pieces} /></button>)}<button type="button" class={brush === 'x' ? 'on' : ''} aria-pressed={brush === 'x'} aria-label="eraser" onClick={() => setBrush('x')}><Icon n="trash" size={28} /></button></div>
        <div class="chips" role="group" aria-label="Who moves first?"><button type="button" class={draft.split(' ')[1] === 'w' ? 'on' : ''} aria-pressed={draft.split(' ')[1] === 'w'} onClick={() => turn(0)}>White moves</button><button type="button" class={draft.split(' ')[1] === 'b' ? 'on' : ''} aria-pressed={draft.split(' ')[1] === 'b'} onClick={() => turn(1)}>Black moves</button></div>
        {err && <p class="err" role="alert">{err}</p>}<div class="row"><Btn big onClick={done}>Ready</Btn><Btn kind="soft" onClick={() => { setDraft('8/8/8/8/8/8/8/8 w - - 0 1'); setErr(''); }}>Empty board</Btn><Btn kind="soft" onClick={() => { setDraft(START); setErr(''); }}>All pieces</Btn></div></div>
      : <Side full text={line} mood={helper && !best && !end ? 'think' : 'happy'} speak={helper || !!end || !moves.length}>
        {sans.length > 0 && <div class="moves" ref={row}>{sans.map((t, i) => <button type="button" key={i} class={i + 1 === at ? 'on' : ''} onClick={() => setAt(i + 1)}>{t}</button>)}</div>}
        {/* These are there from the start, so that the board never moves when the first piece does. */}
        <div class="row steps"><Btn kind="soft" icon="first" label="Start" disabled={!at} onClick={() => setAt(0)} /><Btn kind="soft" icon="back" label="Back one move" disabled={!at} onClick={() => setAt(at - 1)} /><Btn kind="soft" icon="next" label="Next move" disabled={at === moves.length} onClick={() => setAt(at + 1)} /><label class="toggle"><span><b>Ask Pip</b><small class="sr">He shows who is better and a good move.</small></span><input type="checkbox" role="switch" checked={helper} onChange={(e) => setHelper((e.target as HTMLInputElement).checked)} /><b /></label></div>
        <div class="row works"><Btn kind="gold" icon="play" disabled={!!end} onClick={() => setSheet('play')}>Play from here</Btn><Btn kind="soft" icon="pencil" onClick={() => { setDraft(fen); setErr(''); setEdit(true); }}>Build</Btn><Btn kind="soft" icon="star" onClick={() => { setName(''); setSaved(false); setSheet('save'); }}>Keep</Btn><Btn kind="soft" icon="learn" onClick={() => { setErr(''); setSheet('open'); }}>Open</Btn></div></Side>}</div>
    {sheet === 'play' && <Sheet label="Play from here" onClose={() => setSheet(null)}><h2>Who will you play?</h2><p>{g.turn ? 'Black' : 'White'} moves first, and that is you.</p>{p.current?.moves.length ? <p class="muted">Your open game with {BOTS.find((b) => b.id === p.current!.bot)?.name} will be replaced.</p> : null}<div class="pals">{pals.map((b) => <button type="button" key={b.id} onClick={() => { sfx('tap'); begin({ bot: b.id, mode: 'chess', me: g.turn, coach: true, start: fen }); }}><Critter kind={b.animal} size={72} /><b>{b.name}</b><small>Level {b.level}</small></button>)}</div></Sheet>}
    {sheet === 'save' && <Sheet label="Keep this position" onClose={() => setSheet(null)}>{saved ? <><h2>Saved!</h2><p>You find it again under Open.</p><Btn onClick={() => setSheet(null)}>Good</Btn></> : <><h2>Keep this position</h2><Board fen={fen} quiet flip={flip} /><label class="field">Name<input value={name} maxLength={30} onInput={(e) => setName((e.target as HTMLInputElement).value)} placeholder="My position" /></label><Btn onClick={() => { update((q) => { q.positions = [{ name: name.trim() || 'My position', fen }, ...q.positions].slice(0, 40); }); setSaved(true); sfx('good'); }}>Save</Btn></>}</Sheet>}
    {sheet === 'open' && <Sheet label="Open a position" wide onClose={() => { setSheet(null); setErr(''); }}><h2>What shall we look at?</h2><div class="saved">{IDEAS.map((x) => <div key={x.name}><button type="button" onClick={() => pickIdea(x.fen)}><Board fen={x.fen} quiet coords={false} /><b>{x.name}</b></button></div>)}</div>
      {p.positions.length > 0 && <><h3>Kept by you</h3><div class="saved">{p.positions.map((x, i) => <div key={i}><button type="button" onClick={() => use(x.fen)}><Board fen={x.fen} quiet coords={false} /><b>{x.name}</b></button><Btn kind="plain" icon="trash" label={`Delete ${x.name}`} onClick={() => update((q) => { q.positions.splice(i, 1); })} /></div>)}</div></>}
      <details class="paste"><summary>For grown-ups: paste a game</summary><label class="field">FEN or PGN<textarea rows={4} value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} /></label>{err && <p class="err" role="alert">{err}</p>}<Btn disabled={!text.trim()} onClick={read}>Open</Btn></details></Sheet>}
  </main>;
}
