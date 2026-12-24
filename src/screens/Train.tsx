import { useState } from 'preact/hooks';
import { GYM, PARTS, WORDS } from '../content/training';
import { Btn, Pip, Top, Stars, Bar } from '../ui/common';
import { Icon } from '../ui/icons';
import { Card } from '../ui/small';
import { gymStars } from '../core/gym';
import { LEVELS } from '../core/vision';
import { GAME_GROUPS, type GameInfo } from './Vision';
import { sfx } from '../core/sound';
import { useMe } from '../state/store';
export { Gym } from './Gym';
export { Vision } from './Vision';
export { Words } from './Words';
export { FreeBoard } from './FreeBoard';

const games = GAME_GROUPS.flatMap((x) => x.games);
/** One exercise and one game are laid out for today. Behind them is the rest: the gym on its own page, and all the board games. */
export function Train({ part }: { part?: string }) {
  const p = useMe(), next = GYM.find((e) => !p.gym[e.id]), done = GYM.filter((e) => p.gym[e.id]).length, read = p.words.filter((w) => WORDS.some((x) => x.w === w)).length;
  if (part === 'gym') return <GymPath />;
  const game = games.find((x) => !p.vision[x.id]) ?? games.filter((x) => LEVELS[x.id]).sort((a, b) => p.vision[a.id] / LEVELS[a.id] - p.vision[b.id] / LEVELS[b.id])[0];
  return <main class="page train"><Top title="Training" read />
    <Pip text={!done ? 'Welcome to my training place! Learn how to finish a game, or play with the board.' : next ? 'Good to see you! Shall we go on?' : 'You did the whole gym! Go for three stars everywhere.'} />
    <div class="twin">
      {next && <Next to={`#/gym/${next.id}`} c={PARTS[next.part - 1].c} icon={PARTS[next.part - 1].icon} small={done ? 'Next in the gym' : 'Start in the gym'} name={next.name} />}
      <Next to={`#/vision/${game.id}`} c={game.c} icon={game.icon} small="A game for today" name={game.name} /></div>
    <a class="card gymcard" href="#/train/gym" style={{ '--c': '#7d4fb0' }} onClick={() => sfx('tap')}><span class="card-ic"><Icon n="gym" size={32} /></span><span><b>Endgame gym</b><small>{done ? `${done} of ${GYM.length} exercises done` : `${GYM.length} exercises. How to win the game that you are winning`}</small><Bar v={done} max={GYM.length} label="Gym exercises done" /></span></a>
    {GAME_GROUPS.map((G) => <section key={G.name} class="path-part"><h2 class="sub">{G.name}</h2><div class="gtiles">{G.games.map((x) => <Tile key={x.id} x={x} n={p.vision[x.id] ?? 0} />)}</div></section>)}
    <h2 class="sub">Look it up</h2><div class="cards"><Card to="#/words" icon="learn" c="#3a86c8" t="Chess word book" d={read ? `${read} of ${WORDS.length} words read` : `${WORDS.length} words, each with a picture`} /></div>
  </main>;
}
const Next = ({ to, c, icon, small, name }: { to: string; c: string; icon: string; small: string; name: string }) => <a class="card nextup" href={to} style={{ '--c': c }} onClick={() => sfx('tap')}><span class="card-ic"><Icon n={icon} size={38} /></span><span><small>{small}</small><b>{name}</b></span><i class="btn gold only" aria-hidden="true"><Icon n="next" size={24} /></i></a>;
/** Dots show the levels, a clock game shows the best result. */
function Tile({ x, n }: { x: GameInfo; n: number }) {
  const top = LEVELS[x.id] ?? 0, how = x.clock ? (n ? `Best: ${n} ${x.clock}` : '') : `${n} of ${top} levels done`;
  return <a class="card gtile" href={`#/vision/${x.id}`} style={{ '--c': x.c }} aria-label={`${x.name}${how ? '. ' + how : ''}`} onClick={() => sfx('tap')}><span class="card-ic"><Icon n={x.icon} size={28} /></span><span><b>{x.name}</b>{x.clock ? how && <small>{how}</small> : <span class="lvs">{Array.from({ length: top }, (_, i) => <i key={i} class={i < n ? 'on' : ''} />)}</span>}</span></a>;
}
/** The whole path of the gym. The part where the child is stands open, a tap opens another. */
function GymPath() {
  const p = useMe(), at = GYM.findIndex((e) => !p.gym[e.id]), done = GYM.filter((e) => p.gym[e.id]).length, [open, setOpen] = useState(at < 0 ? 1 : GYM[at].part);
  return <main class="page"><Top title="Endgame gym" back="#/train" read />
    <Pip text={!done ? 'Many games are won here, at the very end. Go step by step. Every part can be opened.' : at < 0 ? 'You did the whole gym! Go for three stars everywhere.' : `${done} of ${GYM.length} done. Next: ${GYM[at].name}.`} />
    {at >= 0 && <Btn big kind="gold" href={`#/gym/${GYM[at].id}`}>{GYM[at].name}</Btn>}
    {PARTS.map((part, i) => { const L = GYM.filter((e) => e.part === i + 1), n = L.filter((e) => p.gym[e.id]).length, on = open === i + 1; return <section key={part.name} class="path-part fold" style={{ '--c': part.c }}>
      <button type="button" class="card path-head" aria-expanded={on} onClick={() => { sfx('tap'); setOpen(on ? 0 : i + 1); }}><span class="card-ic"><Icon n={part.icon} size={28} /></span><span><b>{part.name}</b><small>{part.text}</small></span>{n === L.length ? <Icon n="check" class="done" /> : <span class="count">{n} / {L.length}</span>}</button>
      {on && <div class="gymtrail">{L.map((e) => { const k = GYM.indexOf(e); return <a key={e.id} href={`#/gym/${e.id}`} class={`${p.gym[e.id] ? 'fin' : ''} ${k === at ? 'upnext' : ''}`} onClick={() => sfx('tap')}><i>{k + 1}</i><b>{e.name}</b>{p.gym[e.id] ? <Stars n={gymStars(e, p.gym[e.id])} size={15} /> : null}</a>; })}</div>}</section>; })}
  </main>;
}
