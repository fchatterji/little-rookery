// The home of a friend: who they are, what they give, and what the two of you did together.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { botById } from '../content/bots';
import { daresOf, type Dare } from '../content/dares';
import { FRIENDS, NEXT, WRAP, hearts, heard, news, tokensOf } from '../content/friends';
import { giftOf, giftName } from '../content/gifts';
import { WORLDS, Backdrop, Spot } from '../content/worlds';
import '../content/worlds2';
import { Btn, Sheet, Top } from '../ui/common';
import { AtHome, play } from '../ui/clearing';
import { calm } from '../anim/loop';
import { beats, hush, useTurn, type Body } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { glide } from '../anim/keys';
import { DareSheet, Replace, onTable } from '../ui/dare';
import { Icon } from '../ui/icons';
import { useTalk } from '../ui/motion';
import { Stage } from '../ui/story';
import { GiftSheet, Thing } from '../ui/treasure';
import { Parcel, Token } from '../ui/tokens';
import { Mini } from './Openings';
import { begin, replay } from '../core/games';
import { hello, lineFor } from '../core/talk';
import { autoSay, sfx } from '../core/sound';
import { pawnsFirst } from '../core/pace';
import { useMe, update, type Profile, type SavedGame } from '../state/store';
import '../styles/friends.css';

const HEART = 'M12 20.500C5 15.500 2.500 12 2.500 8.500a5 5 0 0 1 9.500-2 5 5 0 0 1 9.500 2c0 3.500-2.500 7-9.500 12z';
const Hearts = ({ n }: { n: number }) => <span class="hearts" role="img" aria-label={`Friendship: ${n} of 5 hearts`}>{[1, 2, 3, 4, 5].map((k) => <svg key={k} viewBox="0 0 24 24" width="26" height="26" class={k <= n ? 'on' : ''}><path d={HEART} /></svg>)}</span>;
/** The best win: with the most careful moves, or else the shortest. */
export const bestWin = (p: Profile, id: string) => p.games.filter((g) => g.bot === id && g.result === 'win' && g.variant !== 'pawnrace').sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0) || a.moves.length - b.moves.length)[0] as SavedGame | undefined;

export function Friend({ id, tale }: { id: string; tale?: string }) {
  const p = useMe(), F = FRIENDS[id], n = F ? hearts(p, id) : 0, k = Number(tale) - 1, [gift, setGift] = useState(false);
  if (!F) return <main class="page finish"><h1>Nobody lives here</h1><Btn href="#/play">Find a friend</Btn></main>;
  const g = giftOf(id), b = botById(id);
  if (tale !== undefined && F.tales[k] && k < n) {
    const t = F.tales[k], home = `#/friend/${id}`, last = k === 4;
    const done = () => { const first = last && !p.owned.includes(g.key); update((q) => { q.friends[id] = (q.friends[id] ?? 0) | (1 << k); if (first) q.owned.push(g.key); }); if (first) setGift(true); else location.hash = home; };
    return <><Stage key={k} w={t.w} scene={t.scene} end={last && !p.owned.includes(g.key) ? 'Open the present' : `Back to ${b.name}`} done={done} />{gift && <GiftSheet gifts={[g]} title={`A present from ${b.name}!`} text="You did all four challenges. This is for you, from a friend." onClose={() => { setGift(false); location.hash = home; }} />}</>;
  }
  return <Home key={id} id={id} />;
}

function Home({ id }: { id: string }) {
  const p = useMe(), b = botById(id), F = FRIENDS[id], [w, i] = F.home, n = hearts(p, id), toks = tokensOf(p, id), next = news(p, id), pawns = pawnsFirst(p), g = giftOf(id), mine = p.owned.includes(g.key);
  const [dare, setDare] = useState<Dare | null>(null), [ask, setAsk] = useState(false), [look, setLook] = useState(false), [line, setLine] = useState(() => lineFor(b, hello(p, b), { n: p.name })), talk = useTalk(line);
  const [won, lost, drawn] = p.bots[id] ?? [0, 0, 0], best = useMemo(() => bestWin(p, id), [p.games.length]), last = p.games.find((x) => x.bot === id);
  const go = () => begin({ bot: id, mode: pawns ? 'pawnrace' : 'chess', me: 0, coach: last ? !!last.coach : b.level < 9 });
  const box = useRef<HTMLElement>(null), body = useRef<Body | null>(null), nr = useRef(0), home = () => box.current?.querySelector('.in-home');
  const acts = () => { const k = nr.current++ % 3; if (k === 1) { void perform(body.current?.el, 'habit'); return 2.6; } if (k === 2) { const sign = document.querySelector('.friend .sign.next'); lookAt(body.current?.el, sign, 1500); beats([[0.3, () => perform(body.current?.el, 'point', { at: sign })], [0.8, () => glide(sign, (q) => ({ rotate: `${(1.5 * (1 - q)).toFixed(2)}deg` }), { hz: 3, z: 0.2, early: false })]]); return 2.2; } return play(home(), body.current); };
  useTurn(() => box.current, acts, 1.4);
  useEffect(() => { if (!calm()) return beats([[0.55, () => { body.current?.hop(body.current.el.clientWidth * 0.1, 0.36); perform(body.current?.el, 'wave'); }]]); }, []);
  const poke = () => { const t = lineFor(b, 'poke', { n: p.name }); setLine(t); autoSay(t); sfx('tap'); if (calm()) return; hush(3); if (nr.current++ % 2) play(home(), body.current); else { perform(body.current?.el, 'poke'); body.current?.hop(body.current.el.clientWidth * 0.1, 0.36); } };
  return <main class="page friend outdoors"><Top title={b.name} back="#/play" read />
    <section class={`visit ${WORLDS[w].dark ? 'dark' : ''}`} ref={box}><Backdrop w={w} class="view" lit={1} live /><div class="visit-far"><Spot w={w} i={i - 1} lit size="100%" /></div>
      <button type="button" class="visit-who" aria-label={`Say hi to ${b.name}`} onClick={poke}><AtHome id={id} body={body} talk={talk} /></button><p class="inviter-says" key={line} aria-live="polite">{line}</p></section>
    <div class="sign next visit-sign"><div class="about-top"><Hearts n={n} /><span>Level {b.level}</span></div><div class="row"><Btn kind="gold" big onClick={() => (onTable(p.current) ? setAsk(true) : go())}>Play!</Btn><a class="other" href={`#/setup/${id}`} onClick={() => sfx('tap')}>Choose how</a></div></div>
    <div class="friend-cols"><div>
      <section class="panel about"><h2>About {b.name}</h2>
        <dl><div><dt>Lives</dt><dd>{F.lives}</dd></div><div><dt>Loves</dt><dd>{F.loves}</dd></div><div><dt>Is afraid of</dt><dd>{n > 3 ? F.fears : <em>a secret</em>}</dd></div><div><dt>Plays</dt><dd>{b.opens.likes}</dd></div></dl></section>
      <section class="panel"><h2>{b.name} tells</h2><ol class="tales">{F.tales.slice(0, n + 1).map((t, k) => { const open = k < n, fresh = open && !heard(p, id, k); return <li key={k}>{open ? <a class={fresh ? 'untold' : ''} href={`#/friend/${id}/${k + 1}`} onClick={() => sfx('tap')}><Thumb w={t.w} at={t.scene.at} /><b>{t.name}</b>{fresh ? <em>New</em> : <Icon n="again" size={20} />}</a> : <p class="to-come"><i class="to-come-pic"><Icon n="lock" size={20} /></i><span>{NEXT[k]}</span></p>}</li>; })}</ol></section>
    </div><div>
      <section class="panel"><h2>Challenges <small>{toks} of 4</small></h2>{pawns ? <p class="muted">First learn how all the pieces move. Then {b.name} has four challenges for you.</p> : null}
        <div class="dares">{daresOf(id).map((d) => <button type="button" key={d.id} class={`dare ${d.id in p.tokens ? 'got' : ''}`} disabled={pawns} onClick={() => { sfx('tap'); setDare(d); }}><Token id={d.id} size={58} got={d.id in p.tokens} /><span><b>{d.name}</b><small>{d.goal}</small></span></button>)}</div>
        <button type="button" class={`keepsake ${mine ? 'got' : ''}`} onClick={() => { sfx('tap'); if (mine) setLook(true); else if (next === 4) location.hash = `/friend/${id}/5`; }} disabled={!mine && next !== 4}>{mine ? <Thing g={g} /> : <Parcel paper={WRAP[id][0]} ribbon={WRAP[id][1]} />}<span><b>{mine ? giftName(g.key) : next === 4 ? 'A present is waiting!' : 'A present from ' + b.name}</b><small>{mine ? g.text : next === 4 ? `${b.name} wants to give it to you.` : 'For all four tokens'}</small></span></button></section>
      <section class="panel"><h2>You and {b.name}</h2>{won + lost + drawn ? <p class="score"><span><b>{won}</b> won</span><span><b>{drawn}</b> {drawn === 1 ? 'draw' : 'draws'}</span><span><b>{lost}</b> lost</span></p> : <p class="muted">You have not played a whole game yet. Say hello with a pawn!</p>}
        {best && <a class="best-game" href={`#/review/${best.id}`} onClick={() => sfx('tap')}><Mini fen={replay(best).g.fen()} flip={best.me === 1} /><span><b>Your best win</b><small>{Math.ceil(best.moves.length / 2)} moves{best.accuracy === undefined ? '' : `, ${best.accuracy}% careful`}, {new Date(best.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</small></span></a>}</section>
    </div></div>
    {dare && <DareSheet d={dare} onClose={() => setDare(null)} />}{ask && <Replace go={go} onClose={() => setAsk(false)} />}
    {look && <GiftSheet gifts={[g]} title={giftName(g.key)} text={`From ${b.name}, for four tokens.`} onClose={() => setLook(false)} />}</main>;
}
const Thumb = ({ w, at }: { w: number; at: number }) => <span class="thumb" style={{ background: `linear-gradient(${WORLDS[w].sky[0]}, ${WORLDS[w].sky[1]})` }}><Spot w={w} i={at - 1} lit size={44} /></span>;
