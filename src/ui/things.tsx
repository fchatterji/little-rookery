// What can be found on an empty square: a lamp, a friend at home, a treasure, a star. They pop up where the child taps.
import { Critter } from './critters';

const O = { stroke: '#22304a', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
/** It glows a little from the start. Touched, it shines. */
const Lamp = ({ on }: { on: boolean }) => <span class={`thing lamp ${on ? 'on' : ''}`}><i class="shine" /><svg viewBox="0 0 80 80"><g {...O}><path d="M40 12V6M30 22q0-10 10-10t10 10" fill="none" /><path d="M24 30l6-9h20l6 9z" fill="#39435f" /><path d="M27 30h26l5 6-5 30H27l-5-30z" fill={on ? '#ffe27a' : '#ffedb5'} /><path d="M24 66h32v7H24z" fill="#39435f" /></g><path class="fire" d="M40 38q9 9 7 16a7 7 0 0 1-14 0q-1-4 3-7 1 3 3 3 2-5 1-12z" fill="#f58a1f" /><path d="M40 50q4 4 3 7a3 3 0 0 1-6 0q0-3 3-7z" fill="#fff3b0" /></svg></span>;
const JEWEL = ['#58b7e8', '#ef6f9a', '#6fc36a'];
const Chest = ({ k }: { k: number }) => <span class="thing chest"><svg viewBox="0 0 80 80"><path d="M12 38q0-24 28-24t28 24z" fill="#8a5a30" {...O} /><path d="M20 36q2-14 20-14t20 14z" fill="#4f3320" /><g class="jewel" {...O} stroke-width="2.400"><path d="M30 22h20l7 9-17 20-17-20z" fill={JEWEL[k % 3]} /><path d="M23 31h34M34 31l6 20 6-20-4-9h-4z" fill="none" stroke="#fff" stroke-width="1.800" opacity=".75" /></g><g fill="#ffc93c" stroke="#a86b08" stroke-width="2"><circle cx="22" cy="42" r="6" /><circle cx="58" cy="42" r="6" /><circle cx="33" cy="44" r="6" /><circle cx="48" cy="44" r="6" /></g><path d="M10 44h60v24q0 5-5 5H15q-5 0-5-5z" fill="#b07a45" {...O} /><path d="M10 54h60" stroke="#7a4a2a" stroke-width="3" /><path d="M34 48h12v14H34z" fill="#ffc93c" {...O} /></svg></span>;
const Star = () => <span class="thing found-star"><svg viewBox="0 0 24 24"><path d="M12 2.500l2.900 6 6.600.8-4.900 4.500 1.300 6.500L12 17.100 6.100 20.300l1.300-6.500L2.500 9.300l6.600-.8z" fill="#ffc93c" stroke="#b57a00" stroke-width="1.300" stroke-linejoin="round" /><path d="M12 5.500l1.700 3.800" stroke="#fff3c4" stroke-width="1.500" stroke-linecap="round" /></svg></span>;
/** The friend comes out and waves. */
const Home = ({ kind }: { kind: string }) => <span class="thing friend"><Critter kind={kind} size="100%" bare mood="cheer" /></span>;

/** What lies on the squares of a task on the empty board. `lamps` are there from the start, everything else shows when it is found. */
export function things(all: string[], got: string[], { friend, lamps, hunt }: { friend?: string; lamps: boolean; hunt: boolean }) {
  return Object.fromEntries((lamps ? all : got).map((q) => [q, lamps ? <Lamp on={got.includes(q)} /> : friend ? <Home kind={friend} /> : hunt ? <Chest k={all.indexOf(q)} /> : <Star />]));
}
