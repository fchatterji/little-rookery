// Every character in the game, drawn as SVG on a 120 x 120 canvas.
import type { ComponentChildren } from 'preact';
import type { Outfit } from '../state/store';

const INK = '#22304a';
const Eye = ({ x, y, r = 5, look = 0 }: { x: number; y: number; r?: number; look?: number }) => (
  <g><circle cx={x} cy={y} r={r} fill={INK} /><circle cx={x + r * 0.3 + look} cy={y - r * 0.35} r={r * 0.34} fill="#fff" /></g>
);
const Big = ({ x, y, r = 11, p = 5.5 }: { x: number; y: number; r?: number; p?: number }) => <g><circle cx={x} cy={y} r={r} fill="#fff" stroke={INK} stroke-width="2.5" /><Eye x={x} y={y + 1} r={p} /></g>;
const Blush = ({ x, y }: { x: number; y: number }) => <ellipse cx={x} cy={y} rx="6" ry="3.6" fill="#ff8a7a" opacity=".55" />;
const Smile = ({ x = 60, y, w = 8, d = 6 }: { x?: number; y: number; w?: number; d?: number }) => <path d={`M${x - w} ${y}q${w} ${d} ${w * 2} 0`} fill="none" stroke={INK} stroke-width="2.8" stroke-linecap="round" />;

const A: Record<string, { bg: string; draw: () => ComponentChildren }> = {
  ladybird: { bg: '#cfe8b8', draw: () => <>
    <path d="M46 34Q40 16 28 18M74 34q6-18 18-16" fill="none" stroke={INK} stroke-width="4" stroke-linecap="round" /><circle cx="27" cy="18" r="5" fill={INK} /><circle cx="93" cy="18" r="5" fill={INK} />
    <path d="M12 120q0-52 48-52t48 52z" fill="#e4483a" /><path d="M60 68v52" stroke={INK} stroke-width="4" /><circle cx="34" cy="98" r="8" fill={INK} /><circle cx="86" cy="98" r="8" fill={INK} />
    <circle cx="60" cy="56" r="30" fill="#39435f" /><Big x={48} y={54} /><Big x={72} y={54} /><Smile y={71} /><path d="M52 71q8 6 16 0" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" /></> },
  hedgehog: { bg: '#f7dcae', draw: () => <>
    <path d="M60 14l8 9 12-6 3 12 13 0-2 13 12 6-7 11 9 10-11 7 4 13-13 2 0 28H32l0-28-13-2 4-13-11-7 9-10-7-11 12-6-2-13 13 0 3-12 12 6z" fill="#7b5a43" /><path d="M60 26l6 8 10-4 1 11 11 2-4 10 8 8-9 7 3 11-11 2v39H45V81l-11-2 3-11-9-7 8-8-4-10 11-2 1-11 10 4z" fill="#94705a" />
    <ellipse cx="60" cy="72" rx="31" ry="28" fill="#f6dfc0" /><path d="M34 120q4-22 26-22t26 22z" fill="#f6dfc0" /><circle cx="32" cy="50" r="7" fill="#d9a987" /><circle cx="88" cy="50" r="7" fill="#d9a987" />
    <Eye x={47} y={67} /><Eye x={73} y={67} /><Blush x={38} y={78} /><Blush x={82} y={78} /><ellipse cx="60" cy="77" rx="6.5" ry="5" fill={INK} /><Smile y={86} w={6} d={5} /></> },
  puppy: { bg: '#bfe3ee', draw: () => <>
    <path d="M26 120q2-30 34-30t34 30z" fill="#d9a05b" /><path d="M46 96q14 12 28 0v8q-14 10-28 0z" fill="#ef6351" /><circle cx="60" cy="108" r="6" fill="#f5b52e" />
    <ellipse cx="60" cy="58" rx="34" ry="33" fill="#e9b872" /><path d="M60 25q30 0 33 24-20 2-20 22-13-10-13-46z" fill="#fff3df" /><path d="M30 34Q10 32 12 62q2 18 13 16 11-4 9-28z" fill="#9a6331" /><path d="M90 34q20-2 18 28-2 18-13 16-11-4-9-28z" fill="#9a6331" />
    <ellipse cx="60" cy="74" rx="19" ry="14" fill="#fff3df" /><Eye x={47} y={56} r={5.5} /><Eye x={75} y={56} r={5.5} /><path d="M52 66h16q-2 8-8 8t-8-8z" fill={INK} /><path d="M54 81q0 14 7 14t6-14z" fill="#f2748a" /><Smile y={79} w={9} /></> },
  turtle: { bg: '#f5e3a1', draw: () => <>
    <path d="M8 120q4-44 52-44t52 44z" fill="#4d8a57" /><path d="M42 82l18 14 18-14M60 96v24M42 82l-10 38M78 82l10 38" stroke="#33643d" stroke-width="4" fill="none" /><path d="M18 100q42-20 84 0" stroke="#86bd7a" stroke-width="5" fill="none" />
    <path d="M44 92V66h32v26q-16 10-32 0z" fill="#9ccf86" /><ellipse cx="60" cy="48" rx="31" ry="28" fill="#aedd96" /><Eye x={46} y={46} r={5} /><Eye x={74} y={46} r={5} /><path d="M38 38q7-6 14-2M68 36q7-4 14 2" stroke={INK} stroke-width="2.8" fill="none" stroke-linecap="round" /><Blush x={37} y={57} /><Blush x={83} y={57} /><Smile y={59} w={10} /><circle cx="57" cy="53" r="1.4" fill={INK} /><circle cx="63" cy="53" r="1.4" fill={INK} /></> },
  frog: { bg: '#f6c9d6', draw: () => <>
    <path d="M22 120q2-32 38-32t38 32z" fill="#4aa564" /><path d="M42 120q2-20 18-20t18 20z" fill="#d9f0b4" /><circle cx="36" cy="34" r="17" fill="#5dbb74" /><circle cx="84" cy="34" r="17" fill="#5dbb74" />
    <ellipse cx="60" cy="64" rx="42" ry="31" fill="#5dbb74" /><Big x={36} y={33} r={12} p={6.5} /><Big x={84} y={33} r={12} p={6.5} /><path d="M27 66q33 26 66 0" fill="none" stroke={INK} stroke-width="3.2" stroke-linecap="round" /><Blush x={30} y={76} /><Blush x={90} y={76} /><circle cx="54" cy="56" r="1.8" fill={INK} /><circle cx="66" cy="56" r="1.8" fill={INK} /></> },
  cat: { bg: '#d7c8ee', draw: () => <>
    <path d="M28 120q2-30 32-30t32 30z" fill="#efe1d3" /><path d="M24 48l2-34 26 16zM96 48l-2-34-26 16z" fill="#efe1d3" /><path d="M31 40l1-16 13 9zM89 40l-1-16-13 9z" fill="#f3a6a6" />
    <ellipse cx="60" cy="60" rx="38" ry="32" fill="#f8eee3" /><path d="M60 28q-10 0-14 3l6 14 8-10 8 10 6-14q-4-3-14-3z" fill="#e7a469" /><path d="M34 57q9-9 18 0-9 8-18 0zM68 57q9-9 18 0-9 8-18 0z" fill="#8fc66b" stroke={INK} stroke-width="2.6" /><ellipse cx="43" cy="57" rx="2.4" ry="4.6" fill={INK} /><ellipse cx="77" cy="57" rx="2.4" ry="4.6" fill={INK} />
    <path d="M55 69h10l-5 5z" fill="#e5727f" /><path d="M60 74q-4 6-9 3M60 74q4 6 9 3" fill="none" stroke={INK} stroke-width="2.6" stroke-linecap="round" /><path d="M18 66l16 3M18 76l16-2M102 66l-16 3M102 76l-16-2" stroke={INK} stroke-width="2" stroke-linecap="round" /><path d="M42 94q18 12 36 0" stroke="#7d4fb0" stroke-width="6" fill="none" /><path d="M60 98l6 8-6 8-6-8z" fill="#f5b52e" /></> },
  badger: { bg: '#cfe0c0', draw: () => <>
    <path d="M22 120q2-30 38-30t38 30z" fill="#5d6472" /><circle cx="29" cy="36" r="11" fill="#39404f" /><circle cx="91" cy="36" r="11" fill="#39404f" /><circle cx="29" cy="37" r="5" fill="#e9dcd0" /><circle cx="91" cy="37" r="5" fill="#e9dcd0" />
    <path d="M60 24q38 0 38 34 0 20-20 32-18 8-36 0-20-12-20-32 0-34 38-34z" fill="#faf5ec" /><path d="M40 28q10 24 8 58-24-10-25-30 0-20 17-28zM80 28q-10 24-8 58 24-10 25-30 0-20-17-28z" fill="#39404f" /><circle cx="40" cy="58" r="6.5" fill="#fff" /><circle cx="80" cy="58" r="6.5" fill="#fff" /><Eye x={41} y={58} r={4.4} /><Eye x={79} y={58} r={4.4} /><ellipse cx="60" cy="77" rx="9" ry="6.5" fill={INK} /><Smile y={88} w={7} d={4} /><path d="M34 98l26 10 26-10v10l-26 10-26-10z" fill="#c9583c" /></> },
  fox: { bg: '#bcd6ea', draw: () => <>
    <path d="M26 120q2-30 34-30t34 30z" fill="#d9622b" /><path d="M46 92h28l-14 24z" fill="#fff4e4" /><path d="M20 46l4-34 26 20zM100 46l-4-34-26 20z" fill="#e8743b" /><path d="M28 36l2-14 12 9zM92 36l-2-14-12 9z" fill="#5b2c1a" />
    <path d="M60 26q42 0 42 28-4 14-20 22l-22 18-22-18Q22 68 18 54q0-28 42-28z" fill="#e8743b" /><path d="M18 54q20-6 30 12l12 28-22-18Q22 68 18 54zM102 54q-20-6-30 12L60 94l22-18q16-8 20-22z" fill="#fff4e4" /><Eye x={76} y={55} /><path d="M30 46l30-8" stroke={INK} stroke-width="3" /><path d="M34 47q11-5 20 2 0 12-10 12T34 47z" fill={INK} /><circle cx="60" cy="88" r="5.5" fill={INK} /><path d="M66 76q8 3 12-3" stroke={INK} stroke-width="2.8" fill="none" stroke-linecap="round" />
    <path d="M22 32Q60 0 98 32q-38-10-76 0z" fill="#2c3f6b" /><path d="M34 26Q60 4 86 26" stroke="#f5b52e" stroke-width="3" fill="none" /></> },
  rabbit: { bg: '#ffe09a', draw: () => <>
    <path d="M44 50Q24 8 38 4q14-2 18 40zM76 50Q96 8 82 4 68 2 64 44z" fill="#e9e2ea" /><path d="M46 42Q34 14 41 12q7 0 9 28zM74 42q12-28 5-30-7 0-9 28z" fill="#f4b3c0" /><path d="M28 120q2-28 32-28t32 28z" fill="#e9e2ea" /><ellipse cx="60" cy="68" rx="33" ry="30" fill="#f7f2f6" />
    <Eye x={46} y={64} r={5.6} /><Eye x={74} y={64} r={5.6} /><Blush x={36} y={76} /><Blush x={84} y={76} /><path d="M56 73h8l-4 5z" fill="#e5727f" /><path d="M60 78v4" stroke={INK} stroke-width="2.4" /><path d="M54 82h12v9q-6 3-12 0z" fill="#fff" stroke={INK} stroke-width="2.2" /><path d="M60 82v9" stroke={INK} stroke-width="1.8" /><path d="M40 99q20 10 40 0l4 8q-24 12-48 0z" fill="#3aa17e" /></> },
  otter: { bg: '#a9dcd6', draw: () => <>
    <path d="M26 120q0-34 34-34t34 34z" fill="#80583e" /><path d="M42 120q2-22 18-22t18 22z" fill="#e7cfae" /><circle cx="29" cy="40" r="9" fill="#80583e" /><circle cx="91" cy="40" r="9" fill="#80583e" /><ellipse cx="60" cy="56" rx="36" ry="32" fill="#9a6c4c" /><ellipse cx="60" cy="70" rx="25" ry="17" fill="#f0dcc0" />
    <Eye x={45} y={52} /><Eye x={75} y={52} /><path d="M51 61q9-5 18 0-2 8-9 8t-9-8z" fill={INK} /><Smile y={76} w={9} /><path d="M24 66l13 2M23 74l14-1M96 66l-13 2M97 74l-14-1" stroke={INK} stroke-width="2" stroke-linecap="round" /><path d="M60 98q-14-2-16 10l16 10 16-10q-2-12-16-10z" fill="#f59f86" stroke="#c9583c" stroke-width="2.4" /><path d="M60 98v20M52 100l5 16M68 100l-5 16" stroke="#c9583c" stroke-width="1.8" /></> },
  deer: { bg: '#f3c79f', draw: () => <>
    <path d="M42 30Q24 26 24 6M34 25q-12 0-16-10M78 30q18-4 18-24M86 25q12 0 16-10" stroke="#8a5a34" stroke-width="5.5" fill="none" stroke-linecap="round" /><path d="M28 120q2-28 32-28t32 28z" fill="#b87545" /><path d="M32 50Q10 44 8 56q10 14 28 10zM88 50q22-6 24 6-10 14-28 10z" fill="#c98653" />
    <path d="M60 26q30 0 30 30 0 14-10 26-6 14-20 14t-20-14Q30 70 30 56q0-30 30-30z" fill="#d79a66" /><ellipse cx="60" cy="82" rx="16" ry="12" fill="#fbeedb" /><circle cx="54" cy="36" r="2.6" fill="#fbeedb" /><circle cx="66" cy="36" r="2.6" fill="#fbeedb" /><circle cx="60" cy="43" r="2.6" fill="#fbeedb" /><Eye x={44} y={58} r={5.6} /><Eye x={76} y={58} r={5.6} /><path d="M37 52l-4-4M83 52l4-4" stroke={INK} stroke-width="2.6" stroke-linecap="round" /><ellipse cx="60" cy="77" rx="7" ry="5" fill={INK} /><Smile y={86} w={6} d={4} /><path d="M46 106l14 6 14-6-3 11-11-4-11 4z" fill="#3f7f5a" /></> },
  wolf: { bg: '#4b5d8c', draw: () => <>
    <circle cx="94" cy="24" r="13" fill="#fbe7a8" /><path d="M20 120l8-30 32-4 32 4 8 30z" fill="#6f7c93" /><path d="M22 48l2-38 26 22zM98 48l-2-38-26 22z" fill="#7d8aa1" /><path d="M30 36l1-15 12 11zM90 36l-1-15-12 11z" fill="#3a4358" />
    <path d="M60 26q36 0 40 26l8 14-16 4 2 10-16 0-18 18-18-18-16 0 2-10-16-4 8-14q4-26 40-26z" fill="#8f9cb3" /><path d="M22 60q22-4 30 14l8 24-18-18-16 0 2-10-10-4zM98 60q-22-4-30 14l-8 24 18-18 16 0-2-10 10-4z" fill="#eef1f6" /><path d="M36 56l16 5q-3 7-9 6t-7-11zM84 56l-16 5q3 7 9 6t7-11z" fill="#ffd166" stroke={INK} stroke-width="2.4" /><circle cx="45" cy="61" r="2.6" fill={INK} /><circle cx="75" cy="61" r="2.6" fill={INK} /><path d="M53 82h14l-7 8z" fill={INK} /></> },
  owl: { bg: '#f0d6a2', draw: () => <>
    <path d="M22 120q-4-50 38-50t38 50z" fill="#7a5238" /><path d="M42 120q0-34 18-34t18 34z" fill="#e8cfa4" /><path d="M48 98l6 5 6-5 6 5 6-5M48 110l6 5 6-5 6 5 6-5" stroke="#a87a4e" stroke-width="3" fill="none" /><path d="M22 60q-2-32 2-44 14 4 20 12 16-4 32 0 6-8 20-12 4 12 2 44-6 28-38 28T22 60z" fill="#8f6545" />
    <circle cx="43" cy="54" r="19" fill="#f6e4c0" /><circle cx="77" cy="54" r="19" fill="#f6e4c0" /><circle cx="43" cy="54" r="14" fill="#fff" stroke="#c9962f" stroke-width="4" /><circle cx="77" cy="54" r="14" fill="#fff" stroke="#c9962f" stroke-width="4" /><path d="M57 52q3-3 6 0" stroke="#c9962f" stroke-width="4" fill="none" /><Eye x={44} y={55} r={6.5} /><Eye x={76} y={55} r={6.5} /><path d="M54 66h12l-6 12z" fill="#f2a530" /><path d="M46 90l14 6 14-6v11l-14-5-14 5z" fill="#b23a48" /></> },
  dragon: { bg: '#3d2b56', draw: () => <>
    <path d="M36 32Q18 26 20 4q14 6 26 22zM84 32q18-6 16-28-14 6-26 22z" fill="#f3dba3" /><path d="M20 120q2-36 40-36t40 36z" fill="#b8402f" /><path d="M42 120q0-26 18-26t18 26z" fill="#f6c667" /><path d="M46 104h28M45 113h30" stroke="#cf8a35" stroke-width="3" /><path d="M26 50L8 44l6 14-8 8 18 4zM94 50l18-6-6 14 8 8-18 4z" fill="#8e2c24" />
    <path d="M60 20q38 0 38 34 0 12-10 18-2 20-28 20T32 72Q22 66 22 54q0-34 38-34z" fill="#d4553f" /><path d="M60 14l7 13H53zM60 26l6 11H54z" fill="#f3a93c" /><ellipse cx="60" cy="76" rx="24" ry="14" fill="#e88163" /><path d="M34 50l18 5q-2 9-9 8t-9-13zM86 50l-18 5q2 9 9 8t9-13z" fill="#ffe27a" stroke={INK} stroke-width="2.6" /><ellipse cx="45" cy="57" rx="2" ry="4" fill={INK} /><ellipse cx="75" cy="57" rx="2" ry="4" fill={INK} /><circle cx="51" cy="71" r="2.6" fill={INK} /><circle cx="69" cy="71" r="2.6" fill={INK} /><Smile y={80} w={13} d={7} /><path d="M50 82l3 6 3-4M70 82l-3 6-3-4" fill="#fff" /></> },
};
export function Critter({ kind, size = 72, round = true, class: cls }: { kind: string; size?: number | string; round?: boolean; class?: string }) {
  const a = A[kind];
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} class={cls} aria-hidden="true" style={{ borderRadius: round ? '28%' : 0, flex: 'none', display: 'block' }}>
      <rect width="120" height="120" fill={a.bg} /><circle cx="60" cy="76" r="54" fill="#fff" opacity=".16" />{a.draw()}
    </svg>
  );
}

// ---- the player's bird ----
export const BODIES: { id: string; name: string; f: string; s: string; belly: string; cost: number }[] = [
  { id: 'indigo', name: 'Indigo', f: '#4d5f9a', s: '#36457a', belly: '#c9d4f2', cost: 0 },
  { id: 'teal', name: 'Teal', f: '#2f9488', s: '#1f6f66', belly: '#c9eee2', cost: 0 },
  { id: 'coral', name: 'Coral', f: '#ee7b62', s: '#cc5a42', belly: '#ffe2d3', cost: 0 },
  { id: 'plum', name: 'Plum', f: '#8a5fb5', s: '#68428f', belly: '#ecdcf8', cost: 0 },
  { id: 'gold', name: 'Sunny', f: '#f3b434', s: '#d08f16', belly: '#fff3cd', cost: 0 },
  { id: 'leaf', name: 'Leaf', f: '#71a84d', s: '#527f33', belly: '#e5f3cf', cost: 0 },
  { id: 'coal', name: 'Coal', f: '#40404e', s: '#2a2a36', belly: '#b9bac8', cost: 50 },
  { id: 'snow', name: 'Snow', f: '#eef3f7', s: '#c3d2de', belly: '#ffffff', cost: 50 },
];
interface Wear { id: string; name: string; cost: number; stars?: number; draw: () => ComponentChildren }
export const HATS: Wear[] = [
  { id: 'none', name: 'No hat', cost: 0, draw: () => null },
  { id: 'cap', name: 'Cap', cost: 15, draw: () => <><path d="M34 32q2-24 28-24t26 24z" fill="#ef6351" /><path d="M58 32h42q4 0 2-4-6-6-20-4z" fill="#c94634" /><circle cx="62" cy="8" r="3.4" fill="#fff" /></> },
  { id: 'beanie', name: 'Bobble hat', cost: 20, draw: () => <><path d="M34 30q0-24 27-24t27 24z" fill="#3a86c8" /><path d="M44 12q6 8 6 18M61 7v23M78 12q-6 8-6 18" stroke="#a7d4f5" stroke-width="4" fill="none" /><rect x="30" y="26" width="62" height="10" rx="5" fill="#f4f7fb" /><circle cx="61" cy="5" r="7" fill="#f4f7fb" /></> },
  { id: 'flower', name: 'Flower crown', cost: 25, draw: () => <><path d="M32 32q29-14 58 0" stroke="#4f9e55" stroke-width="6" fill="none" />{[36, 49, 62, 75, 88].map((x, i) => <g><circle cx={x} cy={[29, 24, 22, 24, 29][i]} r="7" fill={['#f48fb1', '#fff', '#ffd166', '#fff', '#f48fb1'][i]} /><circle cx={x} cy={[29, 24, 22, 24, 29][i]} r="2.8" fill={['#fff', '#f5b52e', '#ef6351', '#f5b52e', '#fff'][i]} /></g>)}</> },
  { id: 'party', name: 'Party hat', cost: 30, draw: () => <><path d="M44 32L62 0l18 32q-18 6-36 0z" fill="#7d4fb0" /><circle cx="60" cy="16" r="3" fill="#ffd166" /><circle cx="54" cy="27" r="3" fill="#5fe3c0" /><circle cx="69" cy="26" r="3" fill="#ff8fa3" /><circle cx="62" cy="1" r="5" fill="#ffd166" /></> },
  { id: 'explorer', name: 'Explorer', cost: 40, draw: () => <><ellipse cx="61" cy="30" rx="42" ry="8" fill="#b98a4c" /><path d="M38 29q0-24 23-24t23 24z" fill="#d6a865" /><path d="M38 25h46v5H38z" fill="#6b4a24" /></> },
  { id: 'chef', name: 'Chef', cost: 45, draw: () => <><path d="M40 32V18q-12-2-8-12 6-8 15-3 5-7 14-6 9-1 14 6 9-5 15 3 4 10-8 12v14z" fill="#fff" stroke="#c9d3df" stroke-width="2" /><path d="M40 26h42" stroke="#c9d3df" stroke-width="2.5" /></> },
  { id: 'pirate', name: 'Pirate', cost: 60, draw: () => <><path d="M22 32Q30 4 61 4t39 28q-39-12-78 0z" fill="#2b2f42" /><path d="M24 31q37-12 74 0" stroke="#f5b52e" stroke-width="3" fill="none" /><circle cx="61" cy="15" r="5" fill="#fff" /><path d="M54 24l14-5M54 19l14 5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" /></> },
  { id: 'wizard', name: 'Wizard', cost: 80, draw: () => <><path d="M40 30Q50 4 78-4q-4 16 6 34z" fill="#3b4cad" /><ellipse cx="62" cy="31" rx="38" ry="6.5" fill="#2c3a8a" /><path d="M58 15l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z" fill="#ffd166" /><circle cx="72" cy="12" r="2" fill="#ffd166" /></> },
  { id: 'astronaut', name: 'Astronaut', cost: 100, draw: () => <><circle cx="60" cy="48" r="44" fill="#cfe9ff" opacity=".28" /><circle cx="60" cy="48" r="44" fill="none" stroke="#f2f5fa" stroke-width="6" /><path d="M28 30q8-14 22-18" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8" /><path d="M96 14l10-10" stroke="#9fb0c6" stroke-width="3" /><circle cx="107" cy="4" r="4" fill="#ef6351" /></> },
  { id: 'crown', name: 'Golden crown', cost: 150, draw: () => <><path d="M36 32L32 6l14 12L61 0l15 18L90 6l-4 26q-25 6-50 0z" fill="#ffcf4a" stroke="#c98d12" stroke-width="2.4" stroke-linejoin="round" /><circle cx="61" cy="23" r="4.4" fill="#e5484d" /><circle cx="47" cy="25" r="3" fill="#3aa17e" /><circle cx="75" cy="25" r="3" fill="#3a86c8" /></> },
];
export const GLASSES: Wear[] = [
  { id: 'none', name: 'Nothing', cost: 0, draw: () => null },
  { id: 'round', name: 'Round specs', cost: 15, draw: () => <g fill="none" stroke="#6b4310" stroke-width="3.4"><circle cx="45" cy="48" r="13.5" /><circle cx="76" cy="48" r="13.5" /><path d="M58.500 47q2-2 4 0" /></g> },
  { id: 'star', name: 'Star shades', cost: 35, draw: () => <g fill="#f5b52e" stroke="#a86b08" stroke-width="2.4" stroke-linejoin="round" fill-opacity=".45">{[45, 76].map((x) => <path d={`M${x} 32l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z`} />)}</g> },
  { id: 'cool', name: 'Sunglasses', cost: 40, draw: () => <><path d="M31 42h28q0 18-14 18T31 42zM62 42h28q0 18-14 18T62 42z" fill="#1d2333" /><path d="M31 42h59" stroke="#1d2333" stroke-width="4" /><path d="M37 46l6 6M68 46l6 6" stroke="#8fa3cf" stroke-width="3" stroke-linecap="round" /></> },
  { id: 'mask', name: 'Hero mask', cost: 50, draw: () => <path d="M26 46q10-14 35-6 25-8 35 6-4 18-20 18-10 0-15-9-5 9-15 9-16 0-20-18z M45 41a8.500 8.500 0 1 0 .1 0z M76 41a8.500 8.500 0 1 0 .1 0z" fill="#e5484d" fill-rule="evenodd" /> },
  { id: 'goggles', name: 'Flying goggles', cost: 60, draw: () => <><path d="M22 44h76" stroke="#6b4310" stroke-width="7" /><circle cx="45" cy="48" r="14" fill="#a7e3f0" fill-opacity=".45" stroke="#c9962f" stroke-width="5" /><circle cx="76" cy="48" r="14" fill="#a7e3f0" fill-opacity=".45" stroke="#c9962f" stroke-width="5" /></> },
];
export const NECKS: Wear[] = [
  { id: 'none', name: 'Nothing', cost: 0, draw: () => null },
  { id: 'scarf-red', name: 'Red scarf', cost: 0, draw: () => <><path d="M30 82q30 16 60 0l3 9q-33 18-66 0z" fill="#e5533f" /><path d="M74 90l14 26-14 2-8-24z" fill="#c43f2d" /></> },
  { id: 'scarf-stripe', name: 'Stripy scarf', cost: 15, draw: () => <><path d="M30 82q30 16 60 0l3 9q-33 18-66 0z" fill="#3aa17e" /><path d="M42 88l-3 9M56 91l-1 10M70 90l2 10M82 86l4 8" stroke="#fff" stroke-width="4" /><path d="M74 90l14 26-14 2-8-24z" fill="#2a8064" /></> },
  { id: 'bow', name: 'Bow tie', cost: 20, draw: () => <><path d="M60 92l-20-10v20zM60 92l20-10v20z" fill="#7d4fb0" /><circle cx="60" cy="92" r="5" fill="#5b3585" /></> },
  { id: 'bandana', name: 'Bandana', cost: 25, draw: () => <><path d="M28 82q32 16 64 0L62 116z" fill="#f5a524" /><circle cx="50" cy="95" r="2.6" fill="#fff" /><circle cx="62" cy="103" r="2.6" fill="#fff" /><circle cx="72" cy="94" r="2.6" fill="#fff" /></> },
  { id: 'medal', name: 'Medal', cost: 50, draw: () => <><path d="M38 84l22 20 22-20" stroke="#3a86c8" stroke-width="6" fill="none" /><circle cx="60" cy="107" r="10" fill="#ffcf4a" stroke="#c98d12" stroke-width="2.5" /><path d="M60 101l1.800 4 4.200.4-3 3 1 4-4-2-4 2 1-4-3-3 4.200-.4z" fill="#c98d12" /></> },
  { id: 'cape', name: 'Hero cape', cost: 90, draw: () => <><path d="M30 82q30 14 60 0l4 7q-34 16-68 0z" fill="#e5484d" /><circle cx="60" cy="94" r="6" fill="#ffcf4a" /></> },
];
export const SCENES: { id: string; name: string; cost: number; draw: () => ComponentChildren }[] = [
  { id: 'sky', name: 'Blue sky', cost: 0, draw: () => <><rect width="120" height="120" fill="#bfe3f2" /><path d="M8 34q2-10 12-8 6-10 16-2 10 0 8 10zM84 22q2-8 10-6 8-6 14 2 8 0 6 8z" fill="#fff" opacity=".85" /></> },
  { id: 'meadow', name: 'Meadow', cost: 15, draw: () => <><rect width="120" height="120" fill="#d9efc6" /><path d="M0 84q30-22 60-6t60-8v50H0z" fill="#8cc36c" /><circle cx="16" cy="94" r="4" fill="#fff" /><circle cx="104" cy="88" r="4" fill="#ffd166" /></> },
  { id: 'sunset', name: 'Sunset', cost: 20, draw: () => <><rect width="120" height="120" fill="#ffcf9e" /><circle cx="92" cy="40" r="20" fill="#ff8f5e" /><path d="M0 90q40-20 120-6v36H0z" fill="#d76a6a" /></> },
  { id: 'snowy', name: 'Snowy hill', cost: 25, draw: () => <><rect width="120" height="120" fill="#b7d0ea" /><path d="M0 88q50-24 120 0v32H0z" fill="#fff" />{[[14, 20], [40, 12], [100, 18], [108, 54], [12, 60]].map(([x, y]) => <circle cx={x} cy={y} r="3" fill="#fff" />)}</> },
  { id: 'night', name: 'Starry night', cost: 40, draw: () => <><rect width="120" height="120" fill="#2c3666" /><circle cx="98" cy="22" r="10" fill="#fbe7a8" />{[[14, 18], [30, 44], [12, 72], [104, 56], [60, 6], [110, 90]].map(([x, y]) => <circle cx={x} cy={y} r="2" fill="#fff" />)}</> },
  { id: 'rainbow', name: 'Rainbow', cost: 60, draw: () => <><rect width="120" height="120" fill="#dff2fb" />{['#ef6351', '#f5a524', '#ffe066', '#71a84d', '#3a86c8', '#7d4fb0'].map((c, i) => <circle cx="60" cy="96" r={78 - i * 7} fill="none" stroke={c} stroke-width="7.500" />)}</> },
  { id: 'castle', name: 'Castle', cost: 80, draw: () => <><rect width="120" height="120" fill="#cfd8f0" /><path d="M4 120V40h8v8h8v-8h8v80zM92 120V40h8v8h8v-8h8v80z" fill="#8b96bd" /><path d="M16 40V22l12 6-12 6M104 40V22l12 6-12 6" fill="#ef6351" stroke="#5c6791" stroke-width="2" /></> },
];
/** Pip, and every player's own bird. */
export function Bird({ outfit, size = 96, round = true, mood = 'happy', class: cls }: { outfit: Outfit; size?: number | string; round?: boolean; mood?: 'happy' | 'cheer' | 'think' | 'oops'; class?: string }) {
  const b = BODIES.find((x) => x.id === outfit.body) ?? BODIES[0];
  const get = (l: Wear[], id: string) => (l.find((x) => x.id === id) ?? l[0]).draw();
  const bg = SCENES.find((x) => x.id === outfit.bg) ?? SCENES[0];
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} class={cls} aria-hidden="true" style={{ borderRadius: round ? '28%' : 0, overflow: round ? 'hidden' : 'visible', flex: 'none', display: 'block' }}>
      {round && bg.draw()}
      <g transform="translate(0 6)">
        {outfit.neck === 'cape' && <path d="M30 84L8 116h104L90 84z" fill="#c23338" />}
        <path d="M24 120q-4-46 36-46t36 46z" fill={b.f} /><path d="M40 120q0-32 20-32t20 32z" fill={b.belly} />
        {mood === 'cheer' ? <path d="M26 98Q4 84 6 62q16 6 28 24zM94 98q22-14 20-36-16 6-28 24z" fill={b.s} /> : <path d="M26 90q-12 14-8 30h14q2-18-6-30zM94 90q12 14 8 30H88q-2-18 6-30z" fill={b.s} />}
        <path d="M52 20q2-14 14-16-4 6-2 10 6-4 12 0-8 2-10 8z" fill={b.s} />
        <circle cx="60" cy="50" r="36" fill={b.f} /><path d="M60 14a36 36 0 0 1 0 72q26-34 0-72z" fill={b.s} opacity=".35" /><path d="M60 82q-26 0-27-26 0-16 13-16 10 0 14 10 4-10 14-10 13 0 13 16-1 26-27 26z" fill={b.belly} />
        {mood === 'happy' || mood === 'think' ? <><Eye x={45} y={48} r={6} look={mood === 'think' ? 1 : 0} /><Eye x={76} y={mood === 'think' ? 46 : 48} r={6} look={mood === 'think' ? 1 : 0} /></> : mood === 'cheer' ? <path d="M38 50q7-9 14 0M69 50q7-9 14 0" stroke={INK} stroke-width="4" fill="none" stroke-linecap="round" /> : <><Eye x={45} y={50} r={5} /><Eye x={76} y={50} r={5} /><path d="M38 40l12-3M83 40l-12-3" stroke={INK} stroke-width="3" stroke-linecap="round" /></>}
        {mood === 'cheer' ? <path d="M48 58h25l-12.500 20z M52 61q9 4 17 0l-8.500 12z" fill="#f2a530" stroke="#b8730d" stroke-width="2" stroke-linejoin="round" /> : <path d="M47 59q13-8 27 0L60.500 76z" fill="#f2a530" stroke="#b8730d" stroke-width="2" stroke-linejoin="round" />}
        {mood !== 'cheer' && <path d="M50 61q10 4 21 0" stroke="#b8730d" stroke-width="2" fill="none" />}
        {get(NECKS, outfit.neck)}{get(GLASSES, outfit.eyes)}{get(HATS, outfit.hat)}
      </g>
    </svg>
  );
}
export const PIP: Outfit = { body: 'indigo', hat: 'none', eyes: 'none', neck: 'scarf-red', bg: 'sky' };
