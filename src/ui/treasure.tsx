// The moment when something comes that cannot be bought: a treasure of a world, or the present of a friend.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Btn, Sheet } from './common';
import { Bird, type Mood } from './critters';
import { Twigs } from './nest';
import { act, calm, middle, useScript } from './motion';
import { burst } from '../anim/particles';
import { glide, pose } from '../anim/keys';
import { perform } from '../anim/actor';
import { feel, hit, jump, mark, party } from '../anim/joy';
import { WRAP } from '../content/friends';
import { WORLDS } from '../content/worlds';
import { autoSay, sayNext, sfx } from '../core/sound';
import { giftName, isWorn, waiting, withGift, worldOf, type Gift } from '../content/gifts';
import { useMe, update, type Outfit } from '../state/store';
import '../styles/gifts.css';

/** The bird in the mirror, or in its nest when there is something new to lie on. */
export const Fitting = ({ outfit, nest, size = 186, mood = 'happy' }: { outfit: Outfit; nest?: boolean; size?: number; mood?: Mood }) => (nest
  ? <div class="nest-spot small fitting" key={outfit.nest}><Twigs lining={outfit.nest} /><span class="nest-bird"><Bird outfit={outfit} round={false} size="100%" mood={mood} /></span><Twigs front lining={outfit.nest} /></div>
  : <Bird key={outfit.bg} outfit={outfit} size={size} mood={mood} />);

/** A present, still wrapped. The bow, the lid and the box can move on their own. */
const Wrapped = ({ paper, ribbon }: { paper: string; ribbon: string }) => <svg class="wrapped" viewBox="0 0 56 56" aria-hidden="true"><g stroke="#22304a" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"><g class="box"><path d="M9 24h38l-3 25H12z" fill={paper} /><path d="M24 24h8v25h-8z" fill={ribbon} />{[[15, 34], [19, 43], [38, 34], [41, 43]].map(([x, y]) => <circle cx={x} cy={y} r="1.700" fill="#fff" opacity=".7" stroke="none" />)}</g><g class="lid"><path d="M6 17h44v9H6z" fill={paper} /><path d="M24 17h8v9h-8z" fill={ribbon} /><g class="bow"><path d="M28 17Q12 18 14 9q6-6 14 8zM28 17q16 1 14-8-6-6-14 8z" fill={ribbon} /><circle cx="28" cy="16.500" r="3.600" fill={ribbon} /></g></g></g></svg>;
/** A new present comes wrapped: something moves in it, the bow goes, the lid flies off and the gift jumps out. A tap opens it at once. What the child has already is shown without the paper. */
export function GiftSheet({ gifts, title, text, onClose }: { gifts: Gift[]; title: string; text: string; onClose: () => void }) {
  const p = useMe(), [i, setI] = useState(0), g = gifts[i], [slot] = g.key.split(':'), glass = useRef<HTMLDivElement>(null), on = isWorn(p.outfit, g.key), more = gifts.length > 1, [fresh] = useState(() => !calm() && !p.owned.includes(g.key)), [k0, skip] = useScript([620, 1200, 1750, 2350]), k = fresh ? k0 : 4, open = k > 2;
  const [paper, ribbon] = g.friend ? WRAP[g.friend] : [WORLDS[g.world ?? 0].hills[1], '#ffcf4a'];
  useEffect(() => { autoSay(`${title} ${text}`); if (!fresh) sfx('lantern'); }, []);
  useEffect(() => { if (open) sayNext(more ? '' : `${giftName(g.key)}. ${g.text}`); }, [open]);
  useLayoutEffect(() => {
    const el = glass.current!, box = el.querySelector('.wrapped'), q = (c: string) => el.querySelector('.wrapped ' + c), wag = (d: number, ms: number) => pose(box, [0, -d, d, -d * 0.7, d * 0.5, 0].map((r) => ({ rotate: `${r}deg` })), ms, { easing: 'ease-in-out' }); if (!fresh) return;
    if (k === 1) { sfx('lift'); feel('drop'); wag(6, 460); jump(box, 8, 0, 1, 400); } if (k === 2) { sfx('lift'); feel('take'); wag(9, 430); jump(box, 18, 0, 1, 470); glide(q('.bow'), (e) => ({ scale: `${1 + 0.3 * (1 - e)} ${1 - 0.3 * (1 - e)}` }), { hz: 4, z: 0.25, early: false }); }
    if (k !== 3) return; const at = middle(el); sfx('lantern'); setTimeout(() => sfx('win'), 380); feel('win'); mark(at, 76, true); burst(at, { kind: 'paper', n: 26, speed: 760, dir: -90, fan: 230, colors: [paper, paper, ribbon], size: 15 }); if (more) party(60, 160); hit([...(el.parentElement?.children ?? [])].filter((e) => e !== el), 8, at);
    pose(q('.lid'), [{ transform: 'none', easing: 'cubic-bezier(.1, .7, .5, 1)' }, { transform: 'translate(13px, -33px) rotate(48deg)', offset: 0.45, easing: 'cubic-bezier(.6, 0, .9, .6)' }, { transform: 'translate(30px, 50px) rotate(150deg)' }], 640, { fill: 'forwards' }); pose(q('.box'), [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.2, .72)', opacity: 1, offset: 0.2, easing: 'ease-in' }, { transform: 'translateY(26px) scale(1.24, .3)', opacity: 0, offset: 0.7 }, { transform: 'translateY(26px)', opacity: 0 }], 600, { fill: 'forwards' });
  }, [k]);
  useLayoutEffect(() => { if (!open || calm()) return; const e = glass.current?.querySelector('.rig, .fitting'); pose(e, [{ translate: '0 54px', scale: '.24 .2', easing: 'cubic-bezier(.1, .7, .4, 1)' }, { translate: '0 -26px', scale: '.97 1.14', offset: 0.4, easing: 'cubic-bezier(.6, 0, .9, .5)' }, { translate: '0 4px', scale: '1.12 .88', offset: 0.66, easing: 'ease-out' }, { translate: '0 -3px', scale: '.98 1.03', offset: 0.83 }, { translate: '0 0', scale: '1 1' }], 780); const t = setTimeout(() => { if (i || !fresh) mark(middle(glass.current), 60); act(glass.current?.querySelector('svg.rig'), 'poke', 700); void perform(glass.current, 'spin'); }, 330); return () => clearTimeout(t); }, [i, open]);
  const pick = (j: number) => { setI(j); sfx('tap'); autoSay(`${giftName(gifts[j].key)}. ${gifts[j].text}`); };
  return <Sheet label={title} onClose={onClose}><h1>{title}</h1><p>{text}</p>
    <div class={`unpack ${open ? 'open' : ''}`} ref={glass} onClick={skip}><i class="sunrays" />{open && <Fitting outfit={withGift(p.outfit, g.key)} nest={slot === 'nest'} size={150} mood="cheer" />}{k < 4 && <Wrapped paper={paper} ribbon={ribbon} />}</div>
    {more && open && <div class="unpacked">{gifts.map((x, j) => <button type="button" key={x.key} class={j === i ? 'on' : ''} aria-pressed={j === i} aria-label={giftName(x.key)} onClick={() => pick(j)}><Thing g={x} /></button>)}</div>}
    <div class="unpack-say" aria-live="polite">{open ? <><h2>{giftName(g.key)}</h2>{more && <small>{worldOf(g)}</small>}<p>{g.text}</p></> : <><h2>What can it be?</h2><p>Something is moving in there.</p></>}</div>
    <div class="row center">{!open ? <Btn kind="gold" onClick={skip}>Open it</Btn> : on ? <Btn kind="gold" onClick={onClose}>{more ? 'Done' : 'Lovely!'}</Btn> : <><Btn kind="gold" onClick={() => { update((q) => { q.outfit = withGift(q.outfit, g.key); }); sfx('good'); feel('good'); const m = middle(glass.current); burst(m, { kind: 'heart', n: 9, speed: 300 }); jump(glass.current?.querySelector('.rig, .fitting'), 20); }}>{slot === 'nest' ? 'Put it in my nest' : slot === 'bg' ? 'Go there' : 'Put it on'}</Btn><Btn kind="soft" onClick={onClose}>{more ? 'Done' : 'Later'}</Btn></>}</div>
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
