// The first thing on the training page: Pip on the playground, and beside him what comes next.
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Bird, PIP } from './critters';
import { useTalk } from './motion';
import { calm } from '../anim/loop';
import { Body, beats, hush, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { glide } from '../anim/keys';
import { Ambience } from '../anim/ambience';
import { burst, mid } from '../anim/particles';
import { sfx } from '../core/sound';

const O = { stroke: '#22304a', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
export function Yard({ text, children }: { text: string; children: ComponentChildren }) {
  const ref = useRef<HTMLElement>(null), who = useRef<HTMLButtonElement>(null), body = useRef<Body | null>(null), nr = useRef(0), talk = useTalk(text);
  useLayoutEffect(() => { body.current = new Body(who.current!); if (calm()) return; const T = beats([[0.5, () => { body.current!.hop(who.current!.offsetWidth * 0.14, 0.4); perform(who.current, 'wave'); }]]); return () => { T(); body.current?.free(); }; }, []);
  useTurn(() => ref.current, () => {
    const b = body.current!, el = who.current!, S = el.offsetWidth, sign = ref.current!.querySelector('.sign.next'), k = nr.current++ % 3;
    // Knee bends, jumping jacks, and a look at what comes next.
    if (k === 0) { beats([0, 0.5, 1, 1.5].map((t, i) => [t, () => { b.to({ s: i % 2 ? 0.06 : -0.17 }); if (!(i % 2)) perform(el, 'tap'); }])); setTimeout(() => b.to({ s: 0 }), 1900); return 2.3; }
    if (k === 1) { beats([[0, () => { b.hop(S * 0.18, 0.34); perform(el, 'cheer'); }], [0.5, () => b.hop(S * 0.18, 0.34)], [1, () => { b.hop(S * 0.24, 0.4); burst(mid(el, 0.5, 0.9), { kind: 'dust', n: 4, speed: 90, dir: -90, fan: 180 }); }]]); return 2; }
    beats([[0, () => { lookAt(el, sign, 1500); b.to({ r: 5 }); perform(el, 'point', { at: sign }); }], [0.6, () => glide(sign, (q) => ({ rotate: `${(1.6 * (1 - q)).toFixed(2)}deg` }), { hz: 3, z: 0.2, early: false })], [1.6, () => { b.to({ r: 0 }); perform(el, 'nod'); }]]); return 2.4;
  }, 1.3);
  const poke = () => { sfx('tap'); hush(2.5); if (calm()) return; body.current?.hop(who.current!.offsetWidth * 0.2, 0.4); perform(who.current, 'spin'); };
  return <section class="yard" ref={ref}><svg class="yard-bg" viewBox="0 0 600 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect x="-600" width="1800" height="330" fill="#bfe6f5" /><circle cx="520" cy="50" r="30" fill="#ffe27a" /><g fill="#fff"><path d="M70 74q2-22 26-20 10-18 32-10 24-6 26 16 18 0 16 14z" /><path d="M360 44q2-16 20-14 8-12 24-6 18-4 20 12 14 0 12 8z" opacity=".8" /></g><path d="M-600 220Q-200 130 60 196T640 176T1200 200V330H-600z" fill="#a8dba0" /><g fill="#7cc07e"><circle cx="30" cy="190" r="34" /><circle cx="66" cy="200" r="24" /><circle cx="560" cy="176" r="38" /><circle cx="600" cy="190" r="28" /><circle cx="-160" cy="180" r="40" /><circle cx="780" cy="180" r="40" /></g>
    <g {...O} fill="#fff"><path d="M-600 232H1200M-600 256H1200" stroke-width="13" /><path d="M-600 232H1200M-600 256H1200" stroke="#fff" stroke-width="6" />{Array.from({ length: 40 }, (_, i) => <path key={i} d={`M${-590 + i * 46} 276v-52l8-9 8 9v52z`} />)}</g><path d="M-600 270Q300 250 1200 270V330H-600z" fill="#8fce74" /></svg><Ambience kind="day" class="in-glade" />
    <div class="yard-in"><button type="button" class="yard-who" ref={who} aria-label="Pip" onClick={poke}><Bird outfit={PIP} round={false} size="100%" talk={talk} /></button><p class="yard-says" aria-live="polite">{text}</p>{children}</div></section>;
}
