// One thing of the wardrobe on its own: on a hook, on a shelf, or on its way to the bird.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BODIES, GLASSES, HATS, NECKS, SCENES, type Wear } from './critters';
import { Twigs } from './nest';
import { mix } from './small';
import '../styles/gifts.css';

/** Where each thing lies in the drawing of the bird. It is measured once. */
const BOX = new Map<string, string>();
const Feather = ({ id }: { id: string }) => { const b = BODIES.find((x) => x.id === id) ?? BODIES[0], ink = mix(b.s, 72); return <svg viewBox="0 0 100 100" class="alone" aria-hidden="true"><path d="M16 92Q28 70 40 58" fill="none" stroke={ink} stroke-width="5" stroke-linecap="round" /><path d="M30 72Q18 40 46 20 70 4 90 8 94 34 76 56 58 76 30 72z" fill={b.f} stroke={ink} stroke-width="3" stroke-linejoin="round" /><path d="M31 71Q46 72 58 66 84 48 90 9 72 34 31 71z" fill={b.s} /><path d="M30 72Q52 48 78 22M44 58l-3-15M56 46l-2-14M47 55l16 2M59 43l15 1" fill="none" stroke={b.belly} stroke-width="3" stroke-linecap="round" /></svg>; };
export function Alone({ slot, id }: { slot: string; id: string }) {
  const key = `${slot}:${id}`, w = ((slot === 'hat' ? HATS : slot === 'eyes' ? GLASSES : NECKS) as Wear[]).find((x) => x.id === id), g = useRef<SVGGElement>(null), [box, set] = useState(BOX.get(key) ?? '18 -10 86 60');
  useLayoutEffect(() => { let v = BOX.get(key); const b = !v && g.current?.getBBox(); if (b && b.width) { const s = Math.max(b.width, b.height) + 9; BOX.set(key, (v = [b.x + b.width / 2 - s / 2, b.y + b.height / 2 - s / 2, s, s].map((n) => n.toFixed(1)).join(' '))); } if (v) set(v); }, [key]);
  if (slot === 'body') return <Feather id={id} />;
  if (slot === 'bg') return <svg viewBox="0 0 120 120" class="alone card-of" aria-hidden="true">{SCENES.find((x) => x.id === id)?.draw()}</svg>;
  if (slot === 'nest') return <span class="alone thing-nest"><Twigs lining={id} /><Twigs front lining={id} /></span>;
  if (id === 'none') return <svg viewBox="0 0 100 100" class="alone none" aria-hidden="true"><circle cx="50" cy="50" r="29" fill="none" stroke="#9aa9b5" stroke-width="7" stroke-dasharray="1 15.200" stroke-linecap="round" /><path d="M37 50h26" stroke="#9aa9b5" stroke-width="7" stroke-linecap="round" /></svg>;
  return <svg viewBox={box} class="alone" aria-hidden="true"><g ref={g}>{w?.back?.(true)}{w?.draw()}</g></svg>;
}
