// How a challenge is shown: before the game, beside the board, and at the end.
import { useState } from 'preact/hooks';
import { Btn, Pip, Sheet, Toggle } from './common';
import { Icon } from './icons';
import { Token } from './tokens';
import { botById } from '../content/bots';
import { dareById, dareMoves, daresOf, type Dare, type State, type Way } from '../content/dares';
import { tokensOf } from '../content/friends';
import { begin } from '../core/games';
import { sfx } from '../core/sound';
import { useMe, type SavedGame } from '../state/store';
import '../styles/friends.css';

/** Starts a challenge, always from its own first position. */
export const beginDare = (d: Dare, coach: boolean) => begin({ bot: d.bot, mode: d.mode ?? 'chess', me: d.me ?? 0, coach: coach && !d.alone, start: d.start, moves: dareMoves(d), dare: d.id });
/** A game waits on the table, and the child has played in it. */
export const onTable = (c: SavedGame | null) => !!c && c.moves.length > dareMoves(dareById(c.dare) ?? {}).length + c.me;
/** Asks before a new game takes the place of one that is not finished. */
export function Replace({ go, onClose }: { go: () => void; onClose: () => void }) {
  const c = useMe().current; if (!c) return null;
  return <Sheet label="Start a new game?" onClose={onClose}><h2>Start a new game?</h2><p>Your game with {botById(c.bot).name} is not finished. A new game will replace it.</p><div class="row center"><Btn href="#/game">Finish the old one</Btn><Btn kind="soft" onClick={go}>New game</Btn></div></Sheet>;
}
const Tick = ({ s }: { s: State }) => <i class={`tickbox ${s > 0 ? 'yes' : s < 0 ? 'no' : ''}`}>{s > 0 && <Icon n="check" size={16} />}</i>;
const Needs = ({ w }: { w: Way }) => <ul class="needs">{w.needs.map((n) => <li key={n.say} class={n.state < 0 ? 'past' : ''}><Tick s={n.state} /><span>{n.say}{n.now && <small>{n.now}</small>}</span></li>)}</ul>;
/** One short line about how it goes. */
const short = (w: Way) => { if (w.state > 0) return 'Done!'; if (w.state < 0) return 'Not this time. Play on!'; const n = w.needs.find((x) => !x.state && x.now) ?? w.needs.find((x) => !x.state)!; return n.now || n.say; };

/** Stands where the name of the friend is, on top of the page. A tap tells more. */
export const DareTag = ({ d, w, onOpen }: { d: Dare; w: Way; onOpen: () => void }) => <button type="button" class={`dare-tag ${w.state > 0 ? 'yes' : w.state < 0 ? 'past' : ''}`} onClick={() => { sfx('tap'); onOpen(); }}><Token id={d.id} size={34} got={w.state >= 0} key={w.state} /><span><b>{d.name}</b><small>{short(w)}</small></span></button>;
export const DareInfo = ({ d, w, coach, over, onClose }: { d: Dare; w: Way; coach: boolean; over: boolean; onClose: () => void }) => <Sheet label={d.name} onClose={onClose}><Token id={d.id} size={74} got={w.state >= 0} /><h2>{d.name}</h2><p>{d.goal}</p><Needs w={w} />
  {w.state < 0 && !over ? <p class="note">It does not work in this game any more. That is all right. Play on, or start again.</p> : <p class="tip"><Icon n="hint" size={18} /> {d.tip}</p>}
  <div class="row center"><Btn onClick={onClose}>{over ? 'Close' : 'Keep playing'}</Btn><Btn kind="soft" icon="again" onClick={() => { onClose(); beginDare(d, coach); }}>Start again</Btn></div></Sheet>;
/** At the end of the game. A miss is told in one friendly line. */
export function DareEnd({ d, w, fresh }: { d: Dare; w: Way; /** Won for the first time. */ fresh: boolean }) {
  const b = botById(d.bot);
  return w.state > 0 ? <div class="dare-end yes"><Token id={d.id} size={64} /><div><b>{fresh ? 'You did it!' : 'Done once more!'}</b><p>{fresh ? `${b.name} gives you ${d.token}.` : `You have ${d.token} already, and it shines even more.`}</p>{fresh && <Tokens bot={d.bot} />}</div></div>
    : <div class="dare-end"><Token id={d.id} size={52} got={false} /><div><b>{d.name}</b><p>{w.needs.length > 1 && w.needs.some((x) => x.state > 0) ? 'Not this time, but one part worked already!' : 'Not this time.'} It will wait for you.</p></div></div>;
}
/** The four tokens of a friend, won or still to win. */
export const Tokens = ({ bot, size = 26 }: { bot: string; size?: number }) => { const p = useMe(); return <span class="tokens" role="img" aria-label={`${tokensOf(p, bot)} of 4 tokens`}>{daresOf(bot).map((d) => <Token key={d.id} id={d.id} got={d.id in p.tokens} size={size} />)}</span>; };

/** What it is about, before it starts. */
export function DareSheet({ d, onClose }: { d: Dare; onClose: () => void }) {
  const b = botById(d.bot), p = useMe(), last = p.games.find((x) => x.bot === b.id), [coach, setCoach] = useState(last ? !!last.coach : b.level < 9), [ask, setAsk] = useState(false), got = d.id in p.tokens, go = () => beginDare(d, coach);
  if (ask) return <Replace go={go} onClose={() => setAsk(false)} />;
  return <Sheet label={d.name} onClose={onClose}><Token id={d.id} size={84} got={got} /><h2>{d.name}</h2><Pip text={d.goal} />
    <p class="tip"><Icon n="hint" size={18} /> {d.tip}</p>
    {!d.alone && <Toggle on={coach} set={setCoach}><b>Pip helps me</b></Toggle>}
    <Btn kind="gold" big onClick={() => (onTable(p.current) ? setAsk(true) : go())}>{got ? 'Play it again' : 'Try it!'}</Btn></Sheet>;
}
