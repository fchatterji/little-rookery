import { VOICES, type Event } from './voices';
export type Style = 'none' | 'capture' | 'pawns' | 'knights' | 'queen' | 'check' | 'shy' | 'king';
export interface Bot {
  id: string; name: string; animal: string; level: number; blurb: string; tip: string;
  depth: number; ms: number; noise: number; oops: number; oopsMax: number; seesMate: number; style: Style; taste: number;
  /** How a game likes to start: lines it knows, and moves it makes anyway when they are not bad. See `OPENS`. */ opens: Opens;
  /** 1 is the usual time for a move. */ tempo: number;
  /** What it says, by event. See voices.ts. */ voice: Record<Event, string[]>;
  say: { win: string; lose: string };
}
export interface Opens { /** For the child: "Marzipan likes ..." */ likes: string; w: string[]; b: string[]; hw: string; hb: string }
/** Lines in chess notation, a star for a line it plays more often. The habits (`hw`, `hb`) are squares: the first one that is still possible and not bad is played. */
const OPENS: Record<string, Opens> = {
  dot: { likes: 'starting with the horsey', w: ['Nc3', 'Nf3'], b: ['e4 Nc6', 'd4 Nc6', 'e4 Nf6'], hw: 'b1c3 a2a3 h2h3', hb: 'b8c6 h7h6 a7a6' },
  tumble: { likes: 'little steps that keep everybody close', w: ['e3', 'd3'], b: ['e4 d6', 'd4 d6', 'e4 e6'], hw: 'd2d3 e2e3 g1e2 b1d2 c2c3', hb: 'd7d6 e7e6 g8e7 b8d7 c7c6' },
  waffles: { likes: 'running to the middle', w: ['e4 e5 d4 exd4 Qxd4', 'e4 d5 exd5 Qxd5'], b: ['e4 d5 exd5 Qxd5', 'd4 e5 dxe5 Nc6'], hw: 'e2e4 d2d4', hb: 'd7d5 e7e5' },
  pebble: { likes: 'moving pawn after pawn', w: ['c4 e5 e3', 'c4 c5 e3', 'c3'], b: ['e4 c6 d4 d5', 'd4 c6 c4 d5'], hw: 'c2c4 e2e3 d2d4 h2h3 a2a3', hb: 'c7c6 d7d5 e7e6 h7h6 a7a6' },
  ziggy: { likes: 'jumping out with both knights', w: ['Nf3 d5 Nc3', 'e4 e5 Nf3 Nc6 Nc3 Nf6'], b: ['e4 Nf6', 'e4 e5 Nf3 Nc6', 'd4 Nf6 c4 Nc6'], hw: 'g1f3 b1c3 e2e4', hb: 'g8f6 b8c6 e7e5' },
  marzipan: { likes: 'taking her queen for an early walk', w: ['e4 e5 Qh5 Nc6 Bc4', 'e4 e5 Qf3', 'e4 c5 Qh5'], b: ['e4 d5 exd5 Qxd5 Nc3 Qa5', 'd4 d5 c4 dxc4', 'e4 e5 Nf3 Qf6'], hw: 'e2e4 d1h5 f1c4', hb: 'd7d5 d8d5 d8f6' },
  bramble: { likes: 'building a wall of pawns', w: ['d4 d5 e3 Nf6 Bd3 e6 f4', 'd4 Nf6 e3', 'd4 d5 Bf4'], b: ['e4 e6 d4 d5', 'd4 d5 c4 e6', 'd4 e6'], hw: 'd2d4 e2e3 f1d3 c2c3 g1f3', hb: 'e7e6 d7d5 g8f6 f8e7' },
  fizz: { likes: 'giving a pawn away for an attack', w: ['e4 e5 f4 exf4 Nf3', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5', 'e4 c5 d4 cxd4 c3'], b: ['d4 Nf6 c4 e5', 'e4 e5 Nf3 Nc6 Bc4 Nf6', 'e4 e5 Nf3 Nc6 Bb5 Bc5'], hw: 'e2e4 f1c4 g1f3', hb: 'e7e5 b8c6 g8f6 f8c5' },
  juniper: { likes: 'racing to your king', w: ['e4 e5 Nf3 Nc6 Bc4 Bc5 b4', 'e4 e5 Nc3 Nf6 f4', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4'], b: ['d4 f5 c4 Nf6 g3 e6', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6', 'd4 f5'], hw: 'e2e4 g1f3 f1c4 e1g1', hb: 'c7c5 b8c6 g8f6' },
  otis: { likes: 'the quiet Italian way', w: ['e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3', 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3', 'e4 c5 c3', 'e4 e6 d4 d5 Nc3'], b: ['e4 e5 Nf3 Nc6 Bc4 Bc5', 'e4 e5 Nf3 Nc6 Bb5 a6', 'd4 d5 c4 c6'], hw: 'e2e4 g1f3 f1c4 e1g1 d2d3', hb: 'e7e5 b8c6 g8f6 f8c5 e8g8' },
  maple: { likes: 'long games with healthy pawns', w: ['c4 e5 Nc3 Nf6 g3', 'd4 d5 c4 e6 Nc3 Nf6', 'd4 Nf6 c4 e6 g3 d5 Bg2'], b: ['e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5', 'e4 c6 d4 d5 e5 Bf5', 'd4 Nf6 c4 e6 Nc3 Bb4'], hw: 'd2d4 c2c4 g1f3 b1c3', hb: 'c7c6 d7d5 g8f6' },
  sable: { likes: 'the Sicilian, where everybody attacks', w: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4', 'e4 e6 d4 d5 e5'], b: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6'], hw: 'e2e4 g1f3', hb: 'c7c5 g8f6' },
  quill: { likes: 'the Spanish Game, straight from the book', w: ['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1', 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O', 'd4 d5 c4 e6 Nc3 Nf6 Bg5'], b: ['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7', 'd4 Nf6 c4 g6 Nc3 d5', 'd4 d5 c4 e6 Nc3 Nf6'], hw: 'e2e4 g1f3', hb: 'e7e5 g8f6' },
  ember: { likes: 'openings that are older than the forest', w: ['e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4', 'e4 e5 Nf3 Nc6 Bb5', 'd4 d5 c4 c6 Nf3 Nf6 Nc3'], b: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'e4 e5 Nf3 Nc6 Bb5 Nf6', 'd4 Nf6 c4 e6 Nc3 Bb4'], hw: 'e2e4 g1f3', hb: 'c7c5 g8f6' },
};
const TEMPO: Record<string, number> = { waffles: 0.7, pebble: 1.9, marzipan: 1.2, bramble: 1.3, fizz: 0.8, juniper: 0.45, maple: 1.3, ember: 1.4 };
const b = (id: string, name: string, animal: string, level: number, depth: number, noise: number, oops: number, oopsMax: number, seesMate: number, style: Style, taste: number, blurb: string, tip: string): Bot =>
  ({ id, name, animal, level, depth, ms: level > 12 ? 1200 : 700, noise, oops, oopsMax, seesMate, style, taste, blurb, tip, opens: OPENS[id], tempo: TEMPO[id] ?? 1, voice: VOICES[id], say: { win: VOICES[id].win[0], lose: VOICES[id].lose[0] } });

export const BOTS: Bot[] = [
  b('dot', 'Dot', 'ladybird', 1, 1, 900, 0.75, 9999, 0.1, 'none', 0, 'Brand new to chess. Moves wherever the wind blows.', 'Look for pieces Dot forgets to guard.'),
  b('tumble', 'Tumble', 'hedgehog', 2, 1, 560, 0.47, 9999, 0.25, 'shy', 80, 'A shy hedgehog who likes to stay near home.', 'Bring your pieces out. Tumble will not stop you.'),
  b('waffles', 'Waffles', 'puppy', 3, 1, 520, 0.455, 9999, 0.35, 'capture', 170, 'Chases every piece like it is a ball.', 'Waffles takes everything. Set a trap with a guarded piece!'),
  b('pebble', 'Pebble', 'turtle', 4, 1, 370, 0.33, 900, 0.5, 'pawns', 90, 'Slow and steady. Loves pushing pawns.', 'Use your knights and bishops while Pebble moves pawns.'),
  b('ziggy', 'Ziggy', 'frog', 5, 2, 330, 0.28, 750, 0.6, 'knights', 90, 'Bounces around the board with leaping knights.', 'Watch out for knight forks. Check where each knight can land.'),
  b('marzipan', 'Marzipan', 'cat', 6, 2, 240, 0.21, 600, 0.7, 'queen', 60, 'Her queen goes everywhere. Naturally.', 'Chase the queen with small pieces and gain time.'),
  b('bramble', 'Bramble', 'badger', 7, 2, 170, 0.145, 440, 0.8, 'pawns', 25, 'Digs in and defends. A solid wall of pawns.', 'Be patient. Open a line for your rooks.'),
  b('fizz', 'Captain Fizz', 'fox', 8, 3, 165, 0.13, 410, 0.86, 'check', 60, 'A fox who can never say no to a check.', 'A check is not always good. Step aside and win the attacker.'),
  b('juniper', 'Juniper', 'rabbit', 9, 3, 105, 0.082, 330, 0.94, 'king', 40, 'Rushes straight at your king.', 'Castle early, and keep the pawns in front of your king.'),
  b('otis', 'Otis', 'otter', 10, 3, 68, 0.052, 260, 1, 'none', 0, 'Plays by the book and floats along happily.', 'Look for two-move tricks. Otis rarely drops a piece.'),
  b('maple', 'Maple', 'deer', 11, 4, 52, 0.038, 210, 1, 'none', 0, 'Graceful, careful, and good at endings.', 'Keep your pawns healthy. Maple will notice weak ones.'),
  b('sable', 'Sable', 'wolf', 12, 5, 28, 0.017, 150, 1, 'king', 10, 'Leads the whole pack in an attack.', 'Do not leave any piece alone. Sable hunts strays.'),
  b('quill', 'Professor Quill', 'owl', 13, 7, 8, 0, 0, 1, 'none', 0, 'Has read every chess book in the forest.', 'Trade pieces only when it helps you. Think about your plan.'),
  b('ember', 'Old Ember', 'dragon', 14, 40, 0, 0, 0, 1, 'none', 0, 'The oldest player in the land. Hardly ever wrong.', 'Even grown-ups lose to Ember. Try to last thirty moves!'),
];
export const botById = (id: string) => BOTS.find((x) => x.id === id) ?? BOTS[0];
