// The album of openings: the ones a child has met light up, the others can be tried.
import { useState } from 'preact/hooks';
import { OPENINGS, GROUPS, openingById, toUci, type Opening, type Group } from '../content/openings';
import { Board } from '../ui/Board';
import { Btn, Pip, Sheet, Top, Bar } from '../ui/common';
import { Icon } from '../ui/icons';
import { Piece, boardTheme } from '../ui/pieces';
import { Say } from './Steps';
import { Chess, START } from '../core/chess';
import { autoSay, say, sfx } from '../core/sound';
import { begin } from '../core/games';
import { suggested } from '../core/pace';
import { useWave } from '../ui/wave';
import { useMe } from '../state/store';
import '../styles/desk.css';

const shown = new Map<string, string>();
/** The position an opening is named after. */
export const boardOf = (x: Opening) => { let f = shown.get(x.id); if (!f) { const g = new Chess(START); for (const u of toUci(x.lines[0])) g.play(u); f = g.fen(); shown.set(x.id, f); } return f; };
export function OpeningSheet({ o, onClose, more }: { o: Opening; onClose: () => void; more?: boolean }) {
  const p = useMe(), n = p.opens[o.id], [ask, setAsk] = useState(false), moves = toUci(o.lines[0]), over = !new Chess(boardOf(o)).legal().length, sug = suggested(p, false);
  const play = () => begin({ bot: sug.id, mode: 'chess', me: o.by === 'w' ? 0 : 1, coach: true, moves });
  return <Sheet label={o.name} wide onClose={onClose}><h2>{o.name}</h2><Board fen={boardOf(o)} last={moves[moves.length - 1]} flip={o.by === 'b'} quiet /><p>{o.text}</p>{o.plan && <p class="tip"><Icon n="hint" size={18} /> {o.plan}</p>}{!!n && <p class="muted">You played it {n === 1 ? 'once' : `${n} times`}.</p>}
    {ask ? <><p><b>Your other game is not finished. A new one takes its place.</b></p><div class="row center"><Btn href="#/game">Finish the old one</Btn><Btn kind="soft" onClick={play}>New game</Btn></div></>
      : <div class="row center">{more && <><Btn kind="gold" href={`#/openings/${o.id}`}>Show me how</Btn>{!over && <Btn onClick={() => (p.current?.moves.length ? setAsk(true) : play())}>Play it against {sug.name}</Btn>}</>}<Btn kind="soft" icon="sound" onClick={() => say(`${o.name}. ${o.text}`)}>Listen</Btn>{!more && <Btn kind="soft" href="#/openings">My openings</Btn>}</div>}</Sheet>;
}
/** The name of the opening beside the board. A tap tells more. */
export function OpeningTag({ o, fresh }: { o: Opening; fresh?: boolean }) {
  const [on, setOn] = useState(false);
  return <><button type="button" key={o.id} class="optag" style={{ '--c': GROUPS[o.group].color }} aria-label={`Opening: ${o.name}. Tell me more`} onClick={() => { sfx('tap'); setOn(true); autoSay(`${o.name}. ${o.text}`); }}><Icon n="learn" size={18} /><span>{o.name}</span>{fresh && <em>New!</em>}</button>{on && <OpeningSheet o={o} onClose={() => setOn(false)} />}</>;
}
/** A road through the album: sound ones that children can play right away come first. */
const FIRST = ['italian', 'fourknights', 'qg', 'london', 'scotch', 'french', 'spanish', 'sicilian', 'vienna', 'caro', 'qgd', 'gambit', 'slav', 'evans', 'opensicilian', 'english', 'kid'];
export function Openings({ id }: { id?: string }) {
  const p = useMe(), one = openingById(id), [at, setAt] = useState<Opening | null>(null), [shelf, setShelf] = useState<Group | 'mine'>(() => (OPENINGS.some((x) => x.id in p.opens) ? 'mine' : 'king')), met = OPENINGS.filter((x) => x.id in p.opens).length;
  if (one) { const moves = toUci(one.lines[0]), text = `${one.lines[0].split(' ').length > 1 ? 'Watch the first moves.' : 'Watch the first move.'} ${one.text}`; return <main class="page game"><Top title={one.name} back="#/openings" /><Say s={{ t: 'say', text, fen: START, demo: moves, flip: one.by === 'b' }} next={() => { location.hash = '/openings'; }} /></main>; }
  const mine = OPENINGS.filter((x) => x.id in p.opens), L = shelf === 'mine' ? mine : OPENINGS.filter((x) => x.group === shelf), G = shelf === 'mine' ? null : GROUPS[shelf], wave = useWave<HTMLDivElement>(shelf, ':scope > *', true), next = FIRST.map(openingById).find((x) => x && !(x.id in p.opens)), look = (x: Opening) => { sfx('tap'); setAt(x); autoSay(`${x.name}. ${x.text}`); }, turn = (k: Group | 'mine') => { sfx('tap'); setShelf(k); };
  return <main class="page paper desk"><Top title="My openings" back="#/play" read />
    <Pip text={met ? `You have met ${met} of ${OPENINGS.length} openings. Play, and new ones will light up!` : 'Every way to start a game has a name. Play a game, and I will tell you the name of yours.'} /><Bar v={met} max={OPENINGS.length} label="Openings met" />
    {next && <a class="card nextup nextopen" href={`#/openings/${next.id}`} style={{ '--c': GROUPS[next.group].color }} onClick={() => sfx('tap')}><Mini o={next} /><span><small>A good one to try next</small><b>{next.name}</b></span><i class="btn gold only" aria-hidden="true"><Icon n="next" size={24} /></i></a>}
    <div class="chips topics">{mine.length > 0 && <button type="button" class={shelf === 'mine' ? 'on' : ''} aria-pressed={shelf === 'mine'} onClick={() => turn('mine')}>Mine: {met}</button>}{(Object.keys(GROUPS) as Group[]).map((k) => <button type="button" key={k} class={shelf === k ? 'on' : ''} aria-pressed={shelf === k} style={{ '--c': GROUPS[k].color }} onClick={() => turn(k)}>{GROUPS[k].name}</button>)}</div>
    {G && <p class="muted">{G.about} {L.filter((x) => x.id in p.opens).length} of {L.length} met.</p>}
    <div class="opens" ref={wave}>{L.map((x) => { const has = x.id in p.opens; return <button type="button" key={x.id} class={`open-card ${has ? 'met' : ''}`} style={{ '--c': GROUPS[x.group].color }} aria-label={`${x.name}${has ? '' : ', not met yet'}`} onClick={() => look(x)}><Mini o={x} /><span><b>{x.name}</b>{p.opens[x.id] ? <small>{p.opens[x.id] === 1 ? 'Played once' : `Played ${p.opens[x.id]} times`}</small> : null}</span>{has && <Icon n="check" size={16} class="done" />}</button>; })}</div>
    {at && <OpeningSheet o={at} more onClose={() => setAt(null)} />}</main>;
}
/** A small picture of a position that a page can show many times. Pieces that never moved are only dots. */
export function Mini({ o, fen, flip = o?.by === 'b' }: { o?: Opening; fen?: string; flip?: boolean }) {
  const p = useMe(), g = new Chess(fen ?? boardOf(o!)), base = o ? new Chess(START) : null, T = boardTheme(p.board), spot = (s: number) => ({ left: `${(flip ? 7 - (s & 7) : s & 7) * 12.5}%`, top: `${(flip ? s >> 3 : 7 - (s >> 3)) * 12.5}%` });
  return <span class="tiny" style={{ '--sq-l': T.l, '--sq-d': T.d, '--edge': T.edge }} aria-hidden="true">{[...g.b].map((k, s) => (!k ? null : base?.b[s] === k ? <i key={s} class={k > 8 ? 'b' : 'w'} style={spot(s)} /> : <span key={s} style={spot(s)}><Piece p={k} set={p.pieces} /></span>))}</span>;
}
