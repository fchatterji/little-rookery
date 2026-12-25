import { Component, type ComponentChildren } from 'preact';

interface Paint { f: string; s: string; o: string; e: string } // fill, shade, outline, extra (trim)
export interface PieceSet { id: string; name: string; shape: 'round' | 'block'; face?: boolean; w: Paint; b: Paint; cost: number }
export const PIECE_SETS: PieceSet[] = [
  { id: 'storybook', name: 'Storybook', shape: 'round', cost: 0, w: { f: '#fffaf0', s: '#e3d3b4', o: '#22304a', e: '#f2b134' }, b: { f: '#4a5a86', s: '#33406a', o: '#161f38', e: '#f2b134' } },
  { id: 'friends', name: 'Little friends', shape: 'round', face: true, cost: 60, w: { f: '#fff6e6', s: '#f0cfa8', o: '#5a3a2e', e: '#ef6351' }, b: { f: '#7a5ca8', s: '#5a3f86', o: '#2b1a48', e: '#ffd166' } },
  { id: 'blocks', name: 'Toy blocks', shape: 'block', cost: 80, w: { f: '#ffe9b8', s: '#f0bd62', o: '#6b4310', e: '#ef6351' }, b: { f: '#2f8f83', s: '#1f6b62', o: '#0c3530', e: '#ffd166' } },
  { id: 'ginger', name: 'Gingerbread', shape: 'round', face: true, cost: 120, w: { f: '#f6dcb4', s: '#dfb47c', o: '#7a4a1e', e: '#fff' }, b: { f: '#8b5328', s: '#693a16', o: '#36190a', e: '#fff' } },
  { id: 'frost', name: 'Frost and coal', shape: 'round', cost: 120, w: { f: '#eefaff', s: '#a9d8ea', o: '#1f5674', e: '#58b7d8' }, b: { f: '#46424d', s: '#2d2a33', o: '#0f0d13', e: '#ff7a45' } },
  { id: 'garden', name: 'Garden', shape: 'block', cost: 160, w: { f: '#ffe1ea', s: '#f5a3bd', o: '#7c2346', e: '#fff' }, b: { f: '#5b9a3e', s: '#3f7328', o: '#1c3a0f', e: '#ffe066' } },
  { id: 'galaxy', name: 'Galaxy', shape: 'round', cost: 240, w: { f: '#fff2b8', s: '#f5c542', o: '#5b4300', e: '#fff' }, b: { f: '#4b2a86', s: '#331a63', o: '#130729', e: '#5fe3e0' } },
];
export const pieceSet = (id: string) => PIECE_SETS.find((p) => p.id === id) ?? PIECE_SETS[0];

const foot = (c: Paint, w = 27) => (
  <><path d={`M${50 - w} 90q0-11 9-12h${2 * w - 18}q9 1 9 12z`} fill={c.f} /><path d={`M50 78h${w - 9}q9 1 9 12H50q6-5 0-12z`} fill={c.s} stroke="none" /><path d={`M${50 - w} 90q0-11 9-12h${2 * w - 18}q9 1 9 12z`} fill="none" /></>
);
function Round({ k, c }: { k: number; c: Paint }): ComponentChildren {
  switch (k) {
    case 1: return <>
      <path d="M37 78q8-12 7-28h12q-1 16 7 28z" fill={c.f} /><path d="M52 50h4q-1 16 7 28H52z" fill={c.s} stroke="none" /><path d="M37 78q8-12 7-28h12q-1 16 7 28z" fill="none" />
      {foot(c, 24)}<path d="M36 52h28" stroke-width="7" stroke={c.o} /><path d="M37 52h26" stroke-width="2.6" stroke={c.e} />
      <circle cx="50" cy="35" r="15" fill={c.f} /><path d="M54 21a15 15 0 0 1 0 28q8-14 0-28z" fill={c.s} stroke="none" /><circle cx="50" cy="35" r="15" fill="none" /></>;
    case 2: return <>
      <path d="M31 78q0-14 10-23 5-5 4-9-8 7-14 9-8 2-10-5-1-5 5-10l12-15q3-6 9-8l3-8 7 7q20 3 22 30 1 17-8 32z" fill={c.f} />
      <path d="M62 19q16 7 17 27 1 17-8 32H58q12-14 11-32-1-16-9-28z" fill={c.s} stroke="none" />
      <path d="M31 78q0-14 10-23 5-5 4-9-8 7-14 9-8 2-10-5-1-5 5-10l12-15q3-6 9-8l3-8 7 7q20 3 22 30 1 17-8 32z" fill="none" />
      <path d="M58 21q12 10 12 30" stroke={c.e} stroke-width="4" fill="none" /><path d="M52 20l4-6 5 7" fill={c.f} /><circle class="eye" cx="44" cy="32" r="3.4" fill={c.o} stroke="none" /><circle cx="45" cy="31" r="1.1" fill="#fff" stroke="none" /><path d="M26 47l4-2" />{foot(c)}</>;
    case 3: return <>
      <path d="M36 78q9-8 8-20h12q-1 12 8 20z" fill={c.f} /><path d="M53 58h3q-1 12 8 20H54z" fill={c.s} stroke="none" /><path d="M36 78q9-8 8-20h12q-1 12 8 20z" fill="none" />{foot(c)}
      <path d="M50 17q19 15 19 29 0 13-19 13T31 46q0-14 19-29z" fill={c.f} /><path d="M52 19q17 14 17 27 0 12-15 13 12-18-2-40z" fill={c.s} stroke="none" /><path d="M50 17q19 15 19 29 0 13-19 13T31 46q0-14 19-29z" fill="none" />
      <path d="M57 27l-10 14" stroke={c.e} stroke-width="4.5" /><circle cx="50" cy="13" r="5" fill={c.e} /><path d="M35 60h30" stroke-width="7" /><path d="M36 60h28" stroke-width="2.6" stroke={c.e} /></>;
    case 4: return <>
      <path d="M33 78l4-35h26l4 35z" fill={c.f} /><path d="M55 43h8l4 35H56z" fill={c.s} stroke="none" /><path d="M33 78l4-35h26l4 35z" fill="none" />{foot(c)}
      <path d="M28 18h11v8h6v-8h10v8h6v-8h11v20q0 6-6 6H34q-6 0-6-6z" fill={c.f} /><path d="M61 18h11v20q0 6-6 6h-9q5-8 4-18z" fill={c.s} stroke="none" /><path d="M28 18h11v8h6v-8h10v8h6v-8h11v20q0 6-6 6H34q-6 0-6-6z" fill="none" />
      <path d="M34 36h32" stroke={c.e} stroke-width="3.5" /><path d="M46 78V66q4-6 8 0v12z" fill={c.o} stroke="none" /></>;
    case 5: return <>
      <path d="M34 78q7-12 4-24h24q-3 12 4 24z" fill={c.f} /><path d="M54 54h8q-3 12 4 24H55z" fill={c.s} stroke="none" /><path d="M34 78q7-12 4-24h24q-3 12 4 24z" fill="none" />{foot(c, 29)}
      <path d="M20 25l13 14 6-22 11 19 11-19 6 22 13-14-9 31H29z" fill={c.f} /><path d="M61 17l6 22 13-14-9 31H56q8-16 5-39z" fill={c.s} stroke="none" /><path d="M20 25l13 14 6-22 11 19 11-19 6 22 13-14-9 31H29z" fill="none" />
      {[[20, 23], [39, 14], [61, 14], [80, 23]].map(([x, y]) => <circle cx={x} cy={y} r="4.4" fill={c.e} />)}<path d="M31 56h38" stroke-width="7" /><path d="M32 56h36" stroke-width="2.6" stroke={c.e} /></>;
    default: return <>
      <path d="M33 78q6-10 4-20h26q-2 10 4 20z" fill={c.f} /><path d="M55 58h8q-2 10 4 20H56z" fill={c.s} stroke="none" /><path d="M33 78q6-10 4-20h26q-2 10 4 20z" fill="none" />{foot(c, 29)}
      <path d="M50 58H31Q17 47 23 35q6-10 18-5 6 3 9 9 3-6 9-9 12-5 18 5 6 12-8 23z" fill={c.f} /><path d="M50 58q12-12 9-28 12-5 18 5 6 12-8 23z" fill={c.s} stroke="none" /><path d="M50 58H31Q17 47 23 35q6-10 18-5 6 3 9 9 3-6 9-9 12-5 18 5 6 12-8 23z" fill="none" />
      <path d="M50 8v22M42 16h16" stroke-width="9" /><path d="M50 9v20M43 16h14" stroke={c.e} stroke-width="4.5" /><path d="M31 59h38" stroke-width="7" /><path d="M32 59h36" stroke-width="2.6" stroke={c.e} /></>;
  }
}
function Block({ k, c }: { k: number; c: Paint }): ComponentChildren {
  const base = <><path d="M24 74h52v14q0 3-3 3H27q-3 0-3-3z" fill={c.f} /><path d="M62 74h14v14q0 3-3 3H62z" fill={c.s} stroke="none" /><path d="M24 74h52v14q0 3-3 3H27q-3 0-3-3z" fill="none" /></>;
  const body = (d: string, sh: string) => <><path d={d} fill={c.f} /><path d={sh} fill={c.s} stroke="none" /><path d={d} fill="none" /></>;
  switch (k) {
    case 1: return <>{base}{body('M36 74V48h28v26z', 'M55 48h9v26h-9z')}<circle cx="50" cy="36" r="13" fill={c.e} /></>;
    case 2: return <>{base}{body('M36 74V56L22 50l4-14 18-20 6-6 4 8q18 4 18 26v30z', 'M56 18q16 6 16 26v30H60V44q0-14-6-22z')}<circle class="eye" cx="44" cy="32" r="4" fill={c.o} stroke="none" /><path d="M64 26v12M66 44v12" stroke={c.e} stroke-width="5" /></>;
    case 3: return <>{base}{body('M50 12l22 38-10 24H38L28 50z', 'M50 12l22 38-10 24H54q10-30-4-62z')}<circle cx="50" cy="50" r="8" fill={c.e} /></>;
    case 4: return <>{base}{body('M34 74V44h-6V18h12v9h5v-9h10v9h5v-9h12v26h-6v30z', 'M60 18h12v26h-6v30H56V44z')}<rect x="43" y="52" width="14" height="14" rx="2" fill={c.e} /></>;
    case 5: return <>{base}{body('M32 74l-10-46 15 12 13-24 13 24 15-12-10 46z', 'M63 40l15-12-10 46H56q8-14 7-34z')}<path d="M50 48l8 10-8 10-8-10z" fill={c.e} /></>;
    default: return <>{base}{body('M30 74V34h40v40z', 'M58 34h12v40H58z')}{body('M43 34V24h-8V14h8V5h14v9h8v10h-8v10z', 'M53 5h4v9h8v10h-8v10h-4z')}<path d="M36 46h28" stroke={c.e} stroke-width="6" /></>;
  }
}
const FACE_Y = [0, 34, 0, 44, 53, 44, 45];
/** A soft light on the left side, so the pieces look round. */
const SHINE = { round: ['', 'M40 33q1-6 7-8', 'M36 34l8-10', 'M36 45q1-9 7-15', 'M33 23v11M42 48l-2 22', 'M29 37l4 13', 'M28 45q-3-7 3-10'], block: ['', 'M41 53v16M43 32q2-4 5-4', 'M41 60v9M31 38l8-9', 'M35 49l8-16', 'M39 48v21M33 23v15', 'M33 45l5 22', 'M35 39v29'] };
function Face({ k, c }: { k: number; c: Paint }) {
  if (k === 2) return null;
  const y = FACE_Y[k], dark = c.o, onDark = c.f < '#a';
  const ink = onDark ? '#fff8ea' : dark;
  return <g stroke="none"><circle class="eye" cx="44" cy={y} r="3" fill={ink} /><circle class="eye" cx="56" cy={y} r="3" fill={ink} /><path d={`M46 ${y + 4.5}q4 4 8 0`} stroke={ink} stroke-width="2.4" fill="none" stroke-linecap="round" /><circle cx="39" cy={y + 5} r="2.6" fill="#ff8f8f" opacity=".7" /><circle cx="61" cy={y + 5} r="2.6" fill="#ff8f8f" opacity=".7" /></g>;
}
/** piece code: 1-6 white, 9-14 black. `bare` leaves out the shadow, for a board where the shadow stays on the ground. */
export class Piece extends Component<{ p: number; set: string; class?: string; bare?: boolean }> {
  // The board draws itself again at every touch, the 32 pictures need not.
  shouldComponentUpdate(n: { p: number; set: string; class?: string }) { const q = this.props; return n.p !== q.p || n.set !== q.set || n.class !== q.class; }
  render() {
    const { p, set, class: cls, bare } = this.props, s = pieceSet(set), c = p > 8 ? s.b : s.w, k = p & 7;
    return (
      <svg viewBox="0 0 100 100" class={cls} aria-hidden="true">
        {!bare && <ellipse cx="50" cy="90" rx="30" ry="5" fill="#000" opacity=".16" />}
        <g stroke={c.o} stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">{s.shape === 'round' ? <Round k={k} c={c} /> : <Block k={k} c={c} />}</g>
        <path d={SHINE[s.shape][k]} stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity={p > 8 ? 0.34 : 0.8} />
        {s.face && <Face k={k} c={c} />}
      </svg>
    );
  }
}
export interface BoardTheme { id: string; name: string; l: string; d: string; edge: string; cost: number }
export const BOARDS: BoardTheme[] = [
  { id: 'meadow', name: 'Meadow', l: '#f3f0d2', d: '#7fb069', edge: '#4f7a3f', cost: 0 },
  { id: 'lake', name: 'Lake', l: '#e6f2f7', d: '#6fa8c9', edge: '#3d7391', cost: 20 },
  { id: 'honey', name: 'Honey', l: '#fdecc4', d: '#dd9a45', edge: '#9c6423', cost: 30 },
  { id: 'berry', name: 'Berry', l: '#fbe6ee', d: '#cf7a9b', edge: '#8f3f61', cost: 40 },
  { id: 'plum', name: 'Plum', l: '#ece4f6', d: '#9279bd', edge: '#59407f', cost: 40 },
  { id: 'bark', name: 'Tree bark', l: '#ecdcc3', d: '#a47551', edge: '#6b4527', cost: 50 },
  { id: 'coral', name: 'Coral reef', l: '#fff0e3', d: '#f08a6c', edge: '#a9482d', cost: 60 },
  { id: 'night', name: 'Night sky', l: '#b9c4e6', d: '#5a6a9e', edge: '#2b3761', cost: 80 },
];
export const boardTheme = (id: string) => BOARDS.find((b) => b.id === id) ?? BOARDS[0];
