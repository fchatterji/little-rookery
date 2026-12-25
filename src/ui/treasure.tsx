// The moment when something comes that cannot be bought: a treasure of a world, or the present of a friend.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Btn, Sheet } from './common';
import { Bird, type Mood } from './critters';
import { Twigs } from './nest';
import { act, burst, calm, middle } from './motion';
import { autoSay, sfx } from '../core/sound';
import { giftName, isWorn, waiting, withGift, worldOf, type Gift } from '../content/gifts';
import { useMe, update, type Outfit } from '../state/store';
import '../styles/gifts.css';

/** The bird in the mirror, or in its nest when there is something new to lie on. */
export const Fitting = ({ outfit, nest, size = 186, mood = 'happy' }: { outfit: Outfit; nest?: boolean; size?: number; mood?: Mood }) => (nest
  ? <div class="nest-spot small fitting" key={outfit.nest}><Twigs lining={outfit.nest} /><span class="nest-bird"><Bird outfit={outfit} round={false} size="100%" mood={mood} /></span><Twigs front lining={outfit.nest} /></div>
  : <Bird key={outfit.bg} outfit={outfit} size={size} mood={mood} />);

export function GiftSheet({ gifts, title, text, onClose }: { gifts: Gift[]; title: string; text: string; onClose: () => void }) {
  const p = useMe(), [i, setI] = useState(0), g = gifts[i], [slot] = g.key.split(':'), glass = useRef<HTMLDivElement>(null), on = isWorn(p.outfit, g.key), more = gifts.length > 1;
  useEffect(() => { autoSay(`${title} ${text} ${more ? '' : `${giftName(g.key)}. ${g.text}`}`); sfx('lantern'); const t = setTimeout(() => sfx('win'), 420); return () => clearTimeout(t); }, []);
  useEffect(() => { if (calm()) return; const t = setTimeout(() => { burst(middle(glass.current), { n: i ? 10 : 18, r: 130, size: 20 }); act(glass.current?.querySelector('svg.rig'), 'poke', 700); }, 260); return () => clearTimeout(t); }, [i]);
  const pick = (k: number) => { setI(k); sfx('tap'); autoSay(`${giftName(gifts[k].key)}. ${gifts[k].text}`); };
  return <Sheet label={title} onClose={onClose}><h1>{title}</h1><p>{text}</p>
    <div class="unpack" ref={glass}><i class="sunrays" /><Fitting outfit={withGift(p.outfit, g.key)} nest={slot === 'nest'} size={150} mood="cheer" /></div>
    {more && <div class="unpacked">{gifts.map((x, k) => <button type="button" key={x.key} class={k === i ? 'on' : ''} aria-pressed={k === i} aria-label={giftName(x.key)} onClick={() => pick(k)}><Thing g={x} /></button>)}</div>}
    <div class="unpack-say" aria-live="polite"><h2>{giftName(g.key)}</h2>{more && <small>{worldOf(g)}</small>}<p>{g.text}</p></div>
    <div class="row center">{on ? <Btn kind="gold" onClick={onClose}>{more ? 'Done' : 'Lovely!'}</Btn> : <><Btn kind="gold" onClick={() => { update((q) => { q.outfit = withGift(q.outfit, g.key); }); sfx('good'); }}>{slot === 'nest' ? 'Put it in my nest' : slot === 'bg' ? 'Go there' : 'Put it on'}</Btn><Btn kind="soft" onClick={onClose}>{more ? 'Done' : 'Later'}</Btn></>}</div>
    <p class="muted">You find {more ? 'them' : 'it'} in My nest, Dress up.</p></Sheet>;
}
const BARE: Outfit = { body: 'snow', hat: 'none', eyes: 'none', neck: 'none', bg: 'sky' };
/** One present on its own, small. */
export const Thing = ({ g, size = 56 }: { g: Pick<Gift, 'key'>; size?: number }) => g.key.startsWith('nest:') ? <span class="thing-nest" style={{ width: `${size}px`, height: `${size}px` }}><Twigs lining={g.key.slice(5)} /><Twigs front lining={g.key.slice(5)} /></span> : <Bird outfit={withGift(BARE, g.key)} size={size} />;

const NUM = ['', 'One treasure', 'Two treasures', 'Three treasures', 'Four treasures', 'Five treasures', 'Six treasures', 'Seven treasures', 'Eight treasures', 'Nine treasures', 'Ten treasures', 'Eleven treasures', 'Twelve treasures'];
/** Waits for a quiet moment. Somebody who finished worlds long ago gets everything at once. It counts as given when the sheet closes: this part is only on the page while something waits. */
export function Treasures() {
  const p = useMe(), n = waiting(p).length, [got, setGot] = useState<Gift[]>([]);
  useEffect(() => {
    if (!n || got.length) return;
    const t = setInterval(() => { if (document.hidden || document.querySelector('.veil:not(.gone), .toast')) return; clearInterval(t); setGot(waiting(p)); }, 900);
    return () => clearInterval(t);
  }, [n, !!got.length]);
  if (!got.length) return null; const one = got.length === 1;
  return <GiftSheet gifts={got} title={one ? 'A treasure!' : `${NUM[got.length]}!`} text={one ? `All six lanterns of ${worldOf(got[0])} shine. This was left for you.` : 'In these worlds you lit every lantern. Each of them left something for you.'} onClose={() => { const keys = got.map((x) => x.key); setGot([]); update((q) => { q.owned.push(...keys); }); }} />;
}
