import { GYM, PARTS, WORDS } from '../content/training';
import { Btn, Pip, Top, Stars } from '../ui/common';
import { Icon } from '../ui/icons';
import { Card } from '../ui/small';
import { gymStars } from '../core/gym';
import { LEVELS } from '../core/vision';
import { GAME_GROUPS } from './Vision';
import { sfx } from '../core/sound';
import { useMe } from '../state/store';
export { Gym } from './Gym';
export { Vision } from './Vision';
export { Words } from './Words';
export { FreeBoard } from './FreeBoard';

const games = GAME_GROUPS.flatMap((x) => x.games);
export function Train() {
  const p = useMe(), at = GYM.findIndex((e) => !p.gym[e.id]), next = GYM[at], done = GYM.filter((e) => p.gym[e.id]).length, game = games.find((x) => !p.vision[x.id]) ?? games.filter((x) => LEVELS[x.id]).sort((a, b) => p.vision[a.id] / LEVELS[a.id] - p.vision[b.id] / LEVELS[b.id])[0];
  const said = (id: string, clock?: string) => { const n = p.vision[id] ?? 0; return clock ? (n ? `Best: ${n} ${clock}` : 'With or without a clock') : n >= LEVELS[id] ? `All ${LEVELS[id]} levels done` : `Level ${n + 1} of ${LEVELS[id]}`; };
  return <main class="page"><Top title="Training" read />
    <Pip text={!done ? 'Welcome to my training place! Start with a finish: catch the king.' : next ? `Next in the gym: ${next.name}.` : 'You did the whole gym! Go for three stars everywhere.'} />
    <div class="row">{next && <Btn big kind="gold" href={`#/gym/${next.id}`}>{next.name}</Btn>}<Btn kind="soft" href={`#/vision/${game.id}`}>{game.name}</Btn></div>
    {GAME_GROUPS.map((G) => <section key={G.name} class="path-part"><h2 class="sub">{G.name}</h2><div class="cards">{G.games.map((x) => <Card key={x.id} to={`#/vision/${x.id}`} icon={x.icon} c={x.c} t={x.name} d={said(x.id, x.clock)} done={!!LEVELS[x.id] && (p.vision[x.id] ?? 0) >= LEVELS[x.id]} />)}</div></section>)}
    <h2 class="sub">Endgame gym <small>{done} of {GYM.length} done</small></h2>
    {PARTS.map((part, i) => { const L = GYM.filter((e) => e.part === i + 1), n = L.filter((e) => p.gym[e.id]).length; return <section key={part.name} class="path-part" style={{ '--c': part.c }}><div class="path-head"><span class="card-ic"><Icon n={part.icon} size={28} /></span><div><b>{part.name}</b><small>{part.text}</small></div><span class="count">{n} / {L.length}</span></div>
      <div class="gymtrail">{L.map((e) => { const k = GYM.indexOf(e), here = k === at; return <a key={e.id} href={`#/gym/${e.id}`} class={`${p.gym[e.id] ? 'fin' : ''} ${here ? 'upnext' : ''}`} onClick={() => sfx('tap')}><i>{k + 1}</i><b>{e.name}</b>{p.gym[e.id] ? <Stars n={gymStars(e, p.gym[e.id])} size={15} /> : null}</a>; })}</div></section>; })}
    <h2 class="sub">Explore</h2>
    <div class="cards"><Card to="#/words" icon="pencil" c="#3a86c8" t="Chess word book" d={`${p.words.filter((w) => WORDS.some((x) => x.w === w)).length} of ${WORDS.length} words read`} /><Card to="#/openings" icon="map" c="#c9572f" t="My openings" d="Every start has a name" /><Card to="#/board" icon="board" c="#2f9488" t="Free board" d="Build a position and try things" /></div>
  </main>;
}
