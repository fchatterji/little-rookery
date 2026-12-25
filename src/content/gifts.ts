// Things that cannot be bought. Every world leaves one behind when all its lanterns shine, and every friend gives one for four tokens.
import { HATS, GLASSES, NECKS, BODIES, SCENES } from '../ui/critters';
import { NESTS } from '../ui/nest';
import { WORLDS } from './worlds';
import type { Outfit, Profile } from '../state/store';

export interface Gift { /** The place on the bird and the thing, as in `owned`. */ key: string; world?: number; friend?: string; text: string }
export const GIFTS: Gift[] = [
  { key: 'hat:acorn', world: 0, text: 'The old oak let its best cap fall. Just for you.' },
  { key: 'neck:pearl', world: 1, text: 'The whale brought it up from the deep. It shines like the lighthouse.' },
  { key: 'nest:moss', world: 2, text: 'Some fireflies want to stay with you. They live in this moss.' },
  { key: 'eyes:clockwork', world: 3, text: 'Two wheels and a spring. Now you see how everything works.' },
  { key: 'hat:muffs', world: 4, text: 'Warm ears for cold mountains. The snow owl chose them.' },
  { key: 'bg:deep', world: 5, text: 'The books kept a place free for you. Sit down whenever you like.' },
  { key: 'hat:flame', world: 6, text: 'A little fire from the great forge. It is warm, and it never burns you.' },
  { key: 'hat:planets', world: 7, text: 'The planets like you. Now they fly around you.' },
  { key: 'hat:sprout', world: 8, text: 'You can wear it, and you can water it.' },
  { key: 'neck:leaves', world: 9, text: 'One leaf from every tree in the wood. Nobody will see you coming.' },
  { key: 'hat:showman', world: 10, text: 'The carnival needs somebody to open the show. That is you!' },
  { key: 'body:dawn', world: 11, text: 'The first light of the day stayed in your feathers.' },
  { key: 'hat:feelers', friend: 'dot', text: 'With feelers like Dot. Do you feel the wind?' },
  { key: 'nest:patchwork', friend: 'tumble', text: 'A patch from every friend, and the one in the middle is yours.' },
  { key: 'neck:collar', friend: 'waffles', text: 'It says: best friend.' },
  { key: 'hat:shell', friend: 'pebble', text: 'Wherever you go, you are at home.' },
  { key: 'hat:lily', friend: 'ziggy', text: 'Good against the sun, and very good against the rain.' },
  { key: 'nest:cushion', friend: 'marzipan', text: 'The second cushion of Marzipan. Nobody else ever got it.' },
  { key: 'hat:digger', friend: 'bramble', text: 'For digging, for reading, and for looking under the bed.' },
  { key: 'eyes:patch', friend: 'fizz', text: 'For the first mate of Captain Fizz.' },
  { key: 'neck:carrot', friend: 'juniper', text: 'The prize of the great summer run.' },
  { key: 'bg:bend', friend: 'otis', text: 'A quiet place on the river, where the reeds sing.' },
  { key: 'hat:blossom', friend: 'maple', text: 'Antlers that bloom, even in the snow.' },
  { key: 'bg:moonhill', friend: 'sable', text: 'Only the pack knows this hill. And you.' },
  { key: 'hat:scholar', friend: 'quill', text: 'Wear it a little crooked. The best ones always do.' },
  { key: 'neck:wings', friend: 'ember', text: 'The first wings of Old Ember, from when he was small.' },
];
const LISTS: Record<string, { id: string; name: string }[]> = { hat: HATS, eyes: GLASSES, neck: NECKS, body: BODIES, bg: SCENES, nest: NESTS };
export const giftName = (key: string) => { const [slot, id] = key.split(':'); return LISTS[slot].find((x) => x.id === id)!.name; };
export const giftByKey = (key: string) => GIFTS.find((g) => g.key === key);
export const giftOf = (friend: string) => GIFTS.find((g) => g.friend === friend)!;
export const withGift = (o: Outfit, key: string): Outfit => { const [slot, id] = key.split(':'); return { ...o, [slot]: id }; };
export const isWorn = (o: Outfit, key: string) => { const [slot, id] = key.split(':'); return o[slot as keyof Outfit] === id; };
/** What is waiting for the child: the treasures of finished worlds. A friend gives a present in person, at the end of the last tale. */
export const waiting = (p: Profile) => GIFTS.filter((g) => g.world !== undefined && p.worlds[g.world] >= 30 && !p.owned.includes(g.key));
export const worldOf = (g: Gift) => WORLDS[g.world!].name;
