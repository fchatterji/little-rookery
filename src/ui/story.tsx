// The stage on which the story of the Lantern Journey is told, and the two friends who live only there.
import { useState } from 'preact/hooks';
import { Bird, Critter, PIP } from './critters';
import { Btn, Pip } from './common';
import { Backdrop, Spot, WORLDS } from '../content/worlds';
import { botById } from '../content/bots';
import type { Scene, Line } from '../content/story';

const K = { stroke: '#22304a', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
/** Two eyes and a mouth. Tired, sad or happy. */
const Look = ({ x, y, d, mood }: { x: number; y: number; d: number; mood?: Line['mood'] }) => <g {...K} fill="none">{mood === 'cheer' ? <path d={`M${x - d - 3} ${y}q3-4 6 0M${x + d - 3} ${y}q3-4 6 0`} /> : <path d={`M${x - d} ${y}h.1M${x + d} ${y}h.1`} stroke-width="6" />}{mood === 'oops' ? <path d={`M${x - 4} ${y + 10}q4-4 8 0`} /> : <path d={`M${x - 4} ${y + 7}q4 ${mood === 'cheer' ? 6 : 4} 8 0`} />}</g>;
/** Wisp the moth: grey, soft and always a little sleepy. */
export const Wisp = ({ mood }: { mood?: Line['mood'] }) => <svg viewBox="0 0 100 100" width="100%" height="100%" class="moth" aria-hidden="true"><g {...K}>
  <g class="wing l"><path d="M44 52Q18 14 6 30q-6 18 12 30-10 10 0 20 14 8 26-14z" fill="#b9a7d6" /><circle cx="19" cy="38" r="6" fill="#ffe27a" /><circle cx="25" cy="70" r="4" fill="#ffe27a" /></g>
  <g class="wing r"><path d="M56 52Q82 14 94 30q6 18-12 30 10 10 0 20-14 8-26-14z" fill="#b9a7d6" /><circle cx="81" cy="38" r="6" fill="#ffe27a" /><circle cx="75" cy="70" r="4" fill="#ffe27a" /></g>
  <path d="M43 26Q36 12 26 12M57 26q7-14 17-14" fill="none" /><path d="M30 8l-5 5 7 2M70 8l5 5-7 2" fill="none" stroke-width="2" />
  <ellipse cx="50" cy="66" rx="13" ry="22" fill="#d9cdea" /><path d="M39 64q11 5 22 0M39 74q11 5 22 0" stroke="#a390c4" fill="none" /><circle cx="50" cy="38" r="17" fill="#ece4f6" /><path d="M36 50q14 9 28 0-2 9-14 9T36 50z" fill="#fff" /></g><Look x={50} y={37} d={7} mood={mood} /></svg>;
/** Glim, the little star. */
export const Glim = ({ mood }: { mood?: Line['mood'] }) => <svg viewBox="0 0 100 100" width="100%" height="100%" class="glim" aria-hidden="true"><circle cx="50" cy="52" r="44" fill="#fff3b8" opacity=".45" class="halo" /><path {...K} d="M50 12q4 0 6 6l6 15 16 1q11 1 4 10L70 55l4 16q2 11-8 6l-16-9-16 9q-10 5-8-6l4-16-12-11q-7-9 4-10l16-1 6-15q2-6 6-6z" fill="#ffd84d" /><circle cx="35" cy="54" r="4" fill="#ff9f8a" /><circle cx="65" cy="54" r="4" fill="#ff9f8a" /><Look x={50} y={46} d={8} mood={mood} /></svg>;

const NAME: Record<string, string> = { pip: 'Pip', wisp: 'Wisp', glim: 'Glim' };
export const nameOf = (who: string) => NAME[who] ?? botById(who).name;
export function Actor({ who, mood, talk }: { who: string; mood?: Line['mood']; talk?: boolean }) {
  // Critters learn to stand without their coloured tile, to talk and to change their face in ui/critters.tsx. Until then these are simply ignored.
  const face = { bare: true, mood: mood ?? 'happy', talk } as object;
  return who === 'pip' ? <Bird outfit={PIP} round={false} size="100%" mood={mood ?? 'happy'} {...face} /> : who === 'wisp' ? <Wisp mood={mood} /> : who === 'glim' ? <Glim mood={mood} /> : <Critter kind={botById(who).animal} size="100%" {...face} />;
}
/** Tells one scene, line by line. The child goes on with a tap, back with another, and can leave at any time. */
export function Stage({ w, scene, lit = 1, end = 'Go on', done }: { w: number; scene: Scene; lit?: number; end?: string; done: () => void }) {
  const [i, setI] = useState(0), l = scene.lines[i], cast = [...new Set(scene.lines.map((x) => x.who))], W = WORLDS[w], last = i === scene.lines.length - 1;
  return <main class={`page stage ${W.dark ? 'dark' : ''}`} key={w + '-' + scene.at}><Backdrop w={w} class="scene-bg" lit={lit} /><h1 class="sr">{W.name}</h1>
    <div class="stage-spot"><Spot w={w} i={Math.max(0, scene.at - 1)} lit={scene.at > 0} size="100%" /></div>
    <div class="cast">{cast.map((c) => <span key={c} class={`actor ${c === l.who ? 'on' : ''} ${c}`}><Actor who={c} mood={c === l.who ? l.mood : undefined} talk={c === l.who} /><small>{nameOf(c)}</small></span>)}</div>
    <div class="tale"><Pip key={i} text={l.say} who={<Actor who={l.who} mood={l.mood} />} mood={l.mood} read={`${nameOf(l.who)}: ${l.say}`} />
      <div class="row center">{i > 0 && <Btn kind="soft" icon="back" label="One line back" onClick={() => setI(i - 1)} />}<Btn big kind="gold" onClick={() => (last ? done() : setI(i + 1))}>{last ? end : 'Go on'}</Btn>{!last && <Btn kind="soft" onClick={done}>Skip</Btn>}</div></div></main>;
}
