import { START, type Variant } from '../core/chess';
export interface Mode { id: string; name: string; rule: string; icon: string; color: string; engine: Variant; start: () => string }
function shuffled(): string {
  const r = Array<string>(8).fill(''); const free = (f: (i: number) => boolean = () => true) => { const a = r.map((x, i) => (x === '' && f(i) ? i : -1)).filter((i) => i >= 0); return a[Math.floor(Math.random() * a.length)]; };
  r[free((i) => i % 2 === 0)] = 'b'; r[free((i) => i % 2 === 1)] = 'b'; r[free()] = 'q'; r[free()] = 'n'; r[free()] = 'n';
  const rest = r.map((x, i) => (x === '' ? i : -1)).filter((i) => i >= 0); r[rest[0]] = 'r'; r[rest[1]] = 'k'; r[rest[2]] = 'r';
  const b = r.join(''); return `${b}/pppppppp/8/8/8/8/PPPPPPPP/${b.toUpperCase()} w - - 0 1`;
}
export const MODES: Mode[] = [
  { id: 'chess', name: 'Chess', rule: 'The real game. Checkmate the king!', icon: 'p6', color: '#2f9488', engine: 'chess', start: () => START },
  { id: 'pawnrace', name: 'Pawn race', rule: 'Only pawns! The first pawn to reach the other side wins.', icon: 'p1', color: '#71a84d', engine: 'pawnrace', start: () => '8/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1' },
  { id: 'knights', name: 'Knight party', rule: 'Kings, pawns and four knights each. Checkmate wins.', icon: 'p2', color: '#ef6351', engine: 'chess', start: () => 'nn2k1nn/pppppppp/8/8/8/8/PPPPPPPP/NN2K1NN w - - 0 1' },
  { id: 'hill', name: 'King of the hill', rule: 'Checkmate, or walk your king to one of the four middle squares.', icon: 'map', color: '#f5a524', engine: 'hill', start: () => START },
  { id: 'threecheck', name: 'Three checks', rule: 'Give check three times and you win. Checkmate works too.', icon: 'bell', color: '#7d4fb0', engine: 'threecheck', start: () => START },
  { id: 'mixed', name: 'Mixed-up chess', rule: 'The back row is shuffled. No castling in this one.', icon: 'again', color: '#3a86c8', engine: 'chess', start: shuffled },
];
export const modeById = (id: string) => MODES.find((m) => m.id === id) ?? MODES[0];
