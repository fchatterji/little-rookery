import { useLayoutEffect, useState } from 'preact/hooks';
import { GYM, PARTS, WORDS } from '../content/training';
import { Top, Stars, Bar } from '../ui/common';
import { Icon } from '../ui/icons';
import { Toy } from '../ui/gear';
import { Yard } from '../ui/yard';
import { Trail } from '../ui/trail';
import { useWave } from '../ui/wave';
import '../styles/climb.css';
import '../styles/clearing.css';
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
  return <main class="page train outdoors"><Top title="Training" read />
    <Yard text={!done ? 'Welcome to my training place! Learn how to finish a game, or play with the board.' : next ? 'Good to see you! Shall we go on?' : 'You did the whole gym! Go for three stars everywhere.'}>
      {next ? <a class="sign next" href={`#/gym/${next.id}`} onClick={() => sfx('tap')}><small>{done ? 'Next in the gym' : 'Start in the gym'}</small><b>{next.name}</b><span class="btn gold"><span>Start</span></span><span class="pic"><Icon n={PARTS[next.part - 1].icon} size={26} /></span></a> : <a class="sign next" href="#/train/gym" onClick={() => sfx('tap')}><small>Endgame gym</small><b>Three stars are waiting</b><span class="btn gold"><span>Start</span></span></a>}</Yard>
    <div class="playfield">
      <Toy id={game.id} to={`#/vision/${game.id}`} name={game.name} c={game.c} wide><small>A game for today</small></Toy>
      <Toy id="gym" to="#/train/gym" name="Endgame gym" c="#7d4fb0" wide><small>{done ? `${done} of ${GYM.length} exercises done` : `${GYM.length} exercises. How to win the game that you are winning`}</small><Bar v={done} max={GYM.length} label="Gym exercises done" /></Toy>
      {GAME_GROUPS.map((G) => <section key={G.name} class="corner"><h2 class="board-sign">{G.name}</h2><div class="things">{G.games.map((x) => <Tile key={x.id} x={x} n={p.vision[x.id] ?? 0} />)}</div></section>)}
      <section class="corner"><h2 class="board-sign">Look it up</h2><div class="things"><Toy id="words" to="#/words" name="Chess word book" c="#3a86c8" wide><small>{read ? `${read} of ${WORDS.length} words read` : `${WORDS.length} words, each with a picture`}</small></Toy></div></section></div>
  </main>;
}
/** Dots show the levels, a clock game shows the best result. */
function Tile({ x, n }: { x: GameInfo; n: number }) {
  const top = LEVELS[x.id] ?? 0, how = x.clock ? (n ? `Best: ${n} ${x.clock}` : '') : `${n} of ${top} levels done`;
  return <Toy id={x.id} to={`#/vision/${x.id}`} name={x.name} c={x.c} label={`${x.name}${how ? '. ' + how : ''}`}>{x.clock ? how && <small>{how}</small> : <span class="lvs">{Array.from({ length: top }, (_, i) => <i key={i} class={i < n ? 'on' : ''} />)}</span>}</Toy>;
}
/** The whole path of the gym. The part where the child is stands open, a tap opens another. */
function GymPath() {
  const p = useMe(), at = GYM.findIndex((e) => !p.gym[e.id]), done = GYM.filter((e) => p.gym[e.id]).length, [open, setOpen] = useState(at < 0 ? 1 : GYM[at].part);
  return <main class="page train outdoors"><Top title="Endgame gym" back="#/train" read />
    <Yard text={!done ? 'Many games are won here, at the very end. Go step by step. Every part can be opened.' : at < 0 ? 'You did the whole gym! Go for three stars everywhere.' : `${done} of ${GYM.length} done. Next: ${GYM[at].name}.`}>
      {at >= 0 && <a class="sign next" href={`#/gym/${GYM[at].id}`} onClick={() => sfx('tap')}><small>{done ? 'Next in the gym' : 'Start in the gym'}</small><b>{GYM[at].name}</b><span class="btn gold"><span>Start</span></span><span class="pic"><Icon n={PARTS[GYM[at].part - 1].icon} size={26} /></span></a>}</Yard>
    <div class="playfield courses">{PARTS.map((part, i) => { const L = GYM.filter((e) => e.part === i + 1), n = L.filter((e) => p.gym[e.id]).length, on = open === i + 1; return <section key={part.name} class={`course ${on ? 'open' : ''}`} style={{ '--c': part.c }}>
      <button type="button" class="course-head" aria-expanded={on} onClick={() => { sfx('tap'); setOpen(on ? 0 : i + 1); }}><span class="pic"><Icon n={part.icon} size={30} /></span><span><b>{part.name}</b><small>{part.text}</small></span>{n === L.length ? <Icon n="check" class="done" /> : <em>{n} / {L.length}</em>}</button>
      {on && <Course L={L} at={at < 0 ? '' : GYM[at].id} />}</section>; })}</div>
  </main>;
}
/** The stones of one part, in rows that wind through the sand. */
function Course({ L, at }: { L: typeof GYM; at: string }) {
  const p = useMe(), ref = useWave<HTMLDivElement>(L[0].id, '.knot', true), [cols, setCols] = useState(3), rows: (typeof GYM)[] = []; for (let i = 0; i < L.length; i += cols) rows.push(L.slice(i, i + cols));
  useLayoutEffect(() => { const f = () => setCols(ref.current!.clientWidth < 270 ? 2 : ref.current!.clientWidth < 620 ? 3 : 5); f(); const o = new ResizeObserver(f); o.observe(ref.current!); return () => o.disconnect(); }, []);
  let lit = 0; while (lit < L.length && p.gym[L[lit].id]) lit++;
  return <div class="stones" ref={ref}><Trail look="grass" lit={lit} sig={`${cols}${L[0].id}`} />{rows.map((R, r) => <div key={r} class={`knots ${r % 2 ? 'back' : ''}`}>{R.map((e, j) => { const n = p.gym[e.id], k = L.indexOf(e) + 1; return <a key={e.id} class={`knot ${n ? 'done' : ''} ${e.id === at ? 'now' : ''} ${j % 2 ? 'up' : ''}`} href={`#/gym/${e.id}`} onClick={() => sfx('tap')}><span class="pin" data-stop={k}>{GYM.indexOf(e) + 1}</span>{n ? <Stars n={gymStars(e, n)} size={19} /> : null}<b>{e.name}</b>{e.id === at && <i class="new">Next</i>}</a>; })}{Array.from({ length: r ? cols - R.length : 0 }, (_, x) => <i key={x} class="knot" />)}</div>)}</div>;
}
