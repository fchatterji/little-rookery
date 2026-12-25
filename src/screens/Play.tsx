import { useEffect, useState } from 'preact/hooks';
import { BOTS, botById } from '../content/bots';
import { MODES, modeById, type Mode } from '../content/variants';
import { OPENINGS, openingById } from '../content/openings';
import { Board } from '../ui/Board';
import { Btn, Pip, Top, Sheet, Toggle } from '../ui/common';
import { Icon } from '../ui/icons';
import { Seat, friend, friendFeels } from '../ui/stage';
import { lookAt } from '../anim/actor';
import { Critter } from '../ui/critters';
import { Piece } from '../ui/pieces';
import { Mini } from './Openings';
import { begin, replay } from '../core/games';
import { hello } from '../core/talk';
import { sfx, autoSay } from '../core/sound';
import { useMe } from '../state/store';
import { suggested, pawnsFirst } from '../core/pace';
import { Card } from '../ui/small';
import { Tokens, Replace, onTable } from '../ui/dare';
import { news } from '../content/friends';
import { dareById } from '../content/dares';
export { Game } from './Game';
export { Review, OwnPuzzles } from './Review';
export { Friend } from './Friend';

const helps = (level: number) => level < 9;
export function Play() {
  const p = useMe(), s = suggested(p), c = p.current, pawns = pawnsFirst(p), waiting = p.mine.filter((x) => !x.done).length, met = OPENINGS.filter((x) => x.id in p.opens).length;
  /** One friend the child has played with but never visited. More flags than this would only be noise. */
  const last = p.games.find((g) => !p.friends[g.bot])?.bot, shy = last ? botById(last) : [...BOTS].reverse().find((b) => p.bots[b.id] && !p.friends[b.id]); const [line] = useState(() => s.voice[hello(p, s)][0].replace('{n}', p.name));
  return (
    <main class="page"><Top title="Play" read />
      {c ? <a class="hero resume" href="#/game"><div><small>Game in progress</small><h2>You against {botById(c.bot).name}</h2><p>{dareById(c.dare)?.name ?? modeById(c.variant).name}, move {Math.floor(c.moves.length / 2) + 1}</p><span class="btn gold"><span>Carry on</span></span></div><Critter kind={botById(c.bot).animal} size={130} /></a>
        : <section class="hero challenge"><div><small>{pawns ? 'A pawn race against' : 'Your next friend'}</small><h2>{s.name}</h2><p class="quote">{line}</p><div class="row"><Btn kind="gold" big onClick={() => begin({ bot: s.id, mode: pawns ? 'pawnrace' : 'chess', me: 0, coach: helps(s.level) })}>Play!</Btn><a class="other" href={`#/setup/${s.id}`} onClick={() => sfx('tap')}>Choose how</a></div></div><Critter kind={s.animal} size={130} /></section>}
      <h2 class="sub">Choose who to play</h2>
      <div class="bots">{BOTS.map((b) => { const [w, l, d] = p.bots[b.id] ?? [0, 0, 0]; return (
        <a key={b.id} class={`bot ${b.id === s.id ? 'next' : ''}`} href={`#/friend/${b.id}`} onClick={() => sfx('tap')}><Critter kind={b.animal} size="100%" /><b>{b.name}</b><small>Level {b.level}</small>{w + l + d > 0 && <Tokens bot={b.id} size={19} />}{w > 0 && <span class="beat" title="Beaten"><Icon n="crown" size={18} /></span>}{b.id === s.id ? <span class="flagn">Try me</span> : w + l + d > 0 && news(p, b.id) >= 0 && (p.friends[b.id] || b === shy) && <span class="flagn tells">New tale</span>}</a>); })}</div>
      <h2 class="sub">Other games <small>with other rules</small></h2>
      <div class="mtiles">{MODES.slice(1).filter((m) => !m.fun).map((m) => <a key={m.id} href={`#/setup/${s.id}/${m.id}`} onClick={() => sfx('tap')}><Mini fen={m.win.fen} /><b>{m.name}</b></a>)}</div>
      <h2 class="sub">A head start <small>dare a stronger friend</small></h2>
      <div class="mtiles">{MODES.filter((m) => m.fun).map((m, i) => { const b = BOTS[Math.min(13, s.level + i * 2)]; return <a key={m.id} href={`#/setup/${b.id}/${m.id}`} onClick={() => sfx('tap')}><Critter kind={b.animal} size={76} /><span><b>{b.name}</b><small>without {['a knight', 'the rooks', 'the queen'][i]}</small></span></a>; })}</div>
      <h2 class="sub">Look back and explore</h2>
      <div class="cards">
        <Card to="#/games" icon="clock" c="#3a86c8" t="My games" d={p.games.length ? `${p.games.length} saved. Read their stories with Pip` : 'Your finished games go here'} />
        <Card to="#/again" icon="puzzle" c="#ef6351" t="My own puzzles" d={waiting ? `${waiting} from your own games` : 'Chances from your games come here'} />
        <Card to="#/openings" icon="learn" c="#7d4fb0" t="My openings" d={`${met} of ${OPENINGS.length} met. Which one is next?`} />
        <Card to="#/board" icon="board" c="#2f9488" t="Free board" d="Set up any position and explore" /></div>
    </main>
  );
}

/** How a game is won, as a picture. */
export function HowTo({ m }: { m: Mode }) { return <div class="howto"><Board fen={m.win.fen} arrows={m.win.arrows} marks={m.win.marks} quiet coords={false} /><div><b>{m.name}</b><p>{m.rule}</p><p class="tip"><Icon n="hint" size={18} /> {m.tip}</p></div></div>; }
/** How the friends ask for a game. */
const INVITE: Record<string, string> = {
  dot: 'Oh, hello! Shall we play? I am still learning, too.', tumble: 'Um, hi. Would you like to play with me?', waffles: 'Play with me! Play with me! I even brought snacks.', pebble: 'Hello. Sit down, take your time. Shall we play?', ziggy: 'Hop, hop! I kept a square free for you!',
  marzipan: 'You may play with me. If you like.', bramble: 'Hmph. A visitor. Well, sit down and show me.', fizz: 'Ahoy! Care for a little adventure?', juniper: 'There you are! Quick, quick, I am ready!', otis: 'Hey! Float over here and play with me.',
  maple: 'What a lovely day for a quiet game.', sable: 'I heard you coming. Shall we begin?', quill: 'Ah, a guest! Come in, the board is ready.', ember: 'Come closer, little one. It has been a long time since my last game.',
};
export function Setup({ bot, mode }: { bot: string; mode?: string }) {
  const p = useMe(), b = botById(bot), last = p.games.find((x) => x.bot === b.id); const [m, setM] = useState(modeById(mode ?? (pawnsFirst(p) ? 'pawnrace' : 'chess')).id), [side, setSide] = useState<'w' | 'b' | '?'>('w'), [coach, setCoach] = useState(last ? !!last.coach : helps(b.level)), [ask, setAsk] = useState(false), [pick, setPick] = useState(false); const [w, l, d] = p.bots[b.id] ?? [0, 0, 0], M = modeById(m);
  const start = () => begin({ bot: b.id, mode: m, me: side === 'w' ? 0 : side === 'b' ? 1 : Math.random() < 0.5 ? 0 : 1, coach });
  useEffect(() => friendFeels(last ? 'again' : 'hi'), []); const took = () => { sfx('tap'); friendFeels('picked'); };
  return <main class="page setup" onPointerDown={(e) => { if (!(e.target as Element).closest('.seat')) lookAt(friend(), { x: e.clientX, y: e.clientY }, 1400); }}><Top title={b.name} back={`#/friend/${b.id}`} read />
    <div class="meet them"><div class="talk"><p class="says">{INVITE[b.id]}</p></div><Seat id={b.id} name={b.name} mood="happy" talk={false} onPoke={() => friendFeels('poke')} /></div>
    <button type="button" class="card modepick" style={{ '--c': M.color }} onClick={() => { sfx('tap'); setPick(true); }}><Mini fen={M.win.fen} /><span><b>{M.name}</b><small>{M.rule}</small></span><em>Change</em></button>
    <fieldset><legend>Your pieces</legend><div class="sides">{([['w', 'White', 6], ['?', 'Surprise', 0], ['b', 'Black', 14]] as const).map(([k, n, pc]) => <button type="button" key={k} class={side === k ? 'on' : ''} aria-pressed={side === k} onClick={() => { setSide(k); took(); }}>{pc ? <Piece p={pc} set={p.pieces} /> : <span class="half"><Piece p={6} set={p.pieces} /><Piece p={14} set={p.pieces} /></span>}{n}</button>)}</div></fieldset>
    <Toggle on={coach} set={(on) => { setCoach(on); friendFeels('picked'); }}><b>Pip helps me</b><small>He asks good questions, gives hints and warns you. Winning alone earns more stars.</small></Toggle>
    <p class="tip"><Icon n="hint" size={18} /> {b.tip}</p>
    <p class="muted likes">{b.blurb} {b.name} likes {b.opens.likes}. Level {b.level} of 14. {w + l + d ? `You won ${w}, lost ${l} and drew ${d}.` : 'You have not played yet.'}</p>
    <div class="stick"><Btn big kind="gold" onClick={() => (onTable(p.current) ? setAsk(true) : start())}>Play!</Btn></div>
    {pick && <Sheet label="Which game?" wide onClose={() => { setPick(false); friendFeels('picked'); }}><h2>Which game?</h2><div class="modes">{MODES.map((x) => <button type="button" key={x.id} class={x.id === m ? 'on' : ''} aria-pressed={x.id === m} style={{ '--c': x.color }} onClick={() => { setM(x.id); sfx('tap'); autoSay(`${x.name}. ${x.rule}`); }}><b>{x.name}</b></button>)}</div><HowTo m={M} /><Btn kind="gold" onClick={() => { setPick(false); friendFeels('picked'); }}>This one</Btn></Sheet>}
    {ask && <Replace go={start} onClose={() => setAsk(false)} />}
  </main>;
}

export function Games() {
  const p = useMe(), [n, setN] = useState(12), day = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return <main class="page"><Top title="My games" back="#/play" />{p.games.length ? <><ul class="glist">{p.games.slice(0, n).map((x) => { const b = botById(x.bot), o = openingById(x.opening); return <li key={x.id}><a href={x.variant === 'pawnrace' ? `#/replay/${x.id}` : `#/review/${x.id}`}><Mini fen={replay(x).g.fen()} flip={x.me === 1} /><Critter kind={b.animal} size={44} /><span class="what"><b>{b.name}</b><small>{dareById(x.dare)?.name ?? (x.variant === 'chess' ? o?.name ?? 'Chess' : modeById(x.variant).name)}, {Math.ceil(x.moves.length / 2)} moves, {day(x.date)}</small>{x.accuracy === undefined ? <small class="unread">{x.variant === 'pawnrace' ? 'Watch it again' : 'Its story is not told yet'}</small> : <small>{x.accuracy}% careful moves</small>}</span><span class={`res ${x.result}`}>{x.result === 'win' ? 'Won' : x.result === 'loss' ? 'Lost' : 'Draw'}</span></a></li>; })}</ul>{p.games.length > n && <Btn kind="soft" onClick={() => setN(n + 12)}>Show older games</Btn>}</> : <><Pip text="No games yet. When you finish one, I will tell you its story here." /><Btn big kind="gold" href="#/play">Find a friend to play</Btn></>}</main>;
}
