// Challenges: four reasons to come back to each friend. The needs are plain functions over the moves of a game, see tests/friends.test.ts.
import { Chess, mFlags, mFrom, mTo, mPromo, F_CAP, F_CASTLE, type Color } from '../core/chess';
import { deed, points } from '../core/spot';
import { toUci } from './openings';

/** What happened in a game so far, seen by the child. Lists are by piece: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen. */
export interface Facts {
  /** Own moves. */ n: number; over: boolean; won: boolean; drew: boolean;
  got: number[]; gave: number[];
  /** The own move on which it happened, 0 when it has not. */ castled: number; crowned: number; fork: number; raid: number;
  /** Own checks. */ checks: number; /** The piece that gave checkmate. */ mate: number; /** The furthest row the king has reached, 1 is home. */ king: number;
  /** Own first move: the piece. */ first: number; /** Knights and bishops that left home: the piece, and the own move. */ woke: [number, number][];
  /** Points ahead after own move 20 and the answer, null before that. */ at20: number | null;
}
/** 1 is done, 0 is still open, -1 cannot happen any more in this game. */
export type State = -1 | 0 | 1;
export interface Need { say: string; at: (f: Facts) => State; /** How far it is, for things to count. */ now?: (f: Facts) => string }
export interface Dare {
  id: string; bot: string; name: string; goal: string; tip: string;
  /** The thing the friend gives, drawn in ui/tokens.tsx. */ token: string;
  needs: Need[]; mode?: string; me?: 0 | 1; /** Another start position. */ start?: string; /** Moves of an opening that are on the board already. */ moves?: string;
  /** Without Pip. */ alone?: boolean;
  /** How a player goes for it. Only the strength test looks at this. */ aim?: 'castle' | 'wake' | 'knight';
}

const end = (ok: boolean, f: Facts): State => (f.over ? (ok ? 1 : -1) : 0);
const by = (at: number, n: number, f: Facts): State => (at ? (at <= n ? 1 : -1) : f.over || f.n >= n ? -1 : 0);
const sum = (l: number[], from = 1) => l.slice(from).reduce((a, b) => a + b, 0);
const win: Need = { say: 'Win the game', at: (f) => end(f.won, f) };
const hold: Need = { say: 'Do not lose', at: (f) => end(f.won || f.drew, f) };
const keepQueen: Need = { say: 'Nobody takes your queen', at: (f) => (f.gave[5] ? -1 : end(true, f)) };
const castle: Need = { say: 'Castle with your king', at: (f) => (f.castled ? 1 : f.over ? -1 : 0) };
const castleBy = (n: number): Need => ({ say: `Castle in your first ${n} moves`, at: (f) => by(f.castled, n, f), now: (f) => (f.castled ? '' : `move ${Math.min(n, f.n + 1)} of ${n}`) });
const last = (n: number): Need => ({ say: `Play ${n} moves`, at: (f) => (f.n >= n || (f.over && (f.won || f.drew)) ? 1 : f.over ? -1 : 0), now: (f) => `${Math.min(n, f.n)} of ${n}` });
const within = (n: number): Need => ({ say: `Win in ${n} moves or fewer`, at: (f) => (f.n > n ? -1 : end(f.won, f)), now: (f) => `move ${Math.min(n, Math.max(1, f.n + (f.over ? 0 : 1)))} of ${n}` });
const count = (say: string, n: number, of: (f: Facts) => number): Need => ({ say, at: (f) => (of(f) >= n ? 1 : f.over ? -1 : 0), now: (f) => `${Math.min(n, of(f))} of ${n}` });

const knights = (f: Facts) => f.woke.filter((x) => x[0] === 2);
const MINORS = { say: 'Bring out both knights and both bishops, and castle, in ten moves', at: (f: Facts): State => { const done = f.woke.length === 4 && f.castled ? Math.max(f.castled, ...f.woke.map((x) => x[1])) : 0; return by(done, 10, f); }, now: (f: Facts) => `${f.woke.length + (f.castled ? 1 : 0)} of 5` };
const D = (bot: string, list: Omit<Dare, 'id' | 'bot'>[]): Dare[] => list.map((d, i) => ({ ...d, bot, id: `${bot}${i + 1}` }));

export const DARES: Dare[] = [
  ...D('dot', [
    { name: 'Horsey first', goal: 'Start with a knight, like Dot does. Then win.', tip: 'The horsey can jump over the pawns. So he can go first!', token: 'a lucky clover', needs: [{ say: 'Your first move is a knight', at: (f) => (f.first ? (f.first === 2 ? 1 : -1) : 0) }, win], aim: 'knight' },
    { name: 'Seven spots', goal: 'Dot has seven spots. Catch seven things, one for each spot, and win.', tip: 'Pawns count too. Look at what Dot left alone.', token: 'a spotted button', needs: [count('Catch seven things', 7, (f) => sum(f.got)), win] },
    { name: 'Queen in a bubble', goal: 'Win, and let nobody take your queen.', tip: 'Before your queen lands on a square, look who can take her there.', token: 'a drop of dew', needs: [keepQueen, win] },
    { name: 'Pip takes a nap', goal: 'Win all on your own, while Pip sleeps.', tip: 'Ask yourself what Pip would ask. What can they take? What can I take?', token: 'a dandelion', needs: [win], alone: true },
  ]),
  ...D('tumble', [
    { name: 'The safe burrow', goal: 'Castle with your king, and win.', tip: 'Move the knight and the bishop next to your king. Then he can castle.', token: 'an acorn', needs: [castle, win], aim: 'castle' },
    { name: 'Keep them close', goal: 'Win, and lose no more than two pieces. Pawns do not count.', tip: 'Tumble never leaves a friend alone. Guard every piece you have.', token: 'a warm mitten', needs: [{ say: 'Lose two pieces at most', at: (f) => (sum(f.gave, 2) > 2 ? -1 : end(true, f)), now: (f) => `${sum(f.gave, 2)} lost` }, win] },
    { name: 'A walk with the king', goal: 'Win with only a king and eight pawns each.', tip: 'Your king is strong when the big pieces are gone. Walk with him!', token: 'a blackberry', mode: 'kings', needs: [win] },
    { name: 'The rooks sleep in', goal: 'Win without your two rooks.', tip: 'You still have your queen, and four small pieces. Bring them all.', token: 'a lost prickle', start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBN1 w kq - 0 1', needs: [win] },
  ]),
  ...D('waffles', [
    { name: 'Fetch!', goal: 'Catch five pieces and win. Pawns do not count.', tip: 'Waffles takes whatever he sees. Put a guard behind your pieces, then take back.', token: 'a red ball', needs: [count('Catch five pieces', 5, (f) => sum(f.got, 2)), win] },
    { name: 'Who dug here?', goal: 'Waffles dug up the back row. Win a game of mixed-up chess.', tip: 'Look at your back row first. Which pawn lets the most pieces out?', token: 'an old bone', mode: 'mixed', needs: [win] },
    { name: 'Before dinner', goal: 'Win in 30 moves or fewer. Waffles gets hungry.', tip: 'When you are far ahead, look at the king. Do not chase every pawn.', token: 'a chewed stick', needs: [within(30)] },
    { name: 'The buried rook', goal: 'Waffles has buried one of your rooks. Win without it.', tip: 'Win something back first. Waffles forgets to look who is guarding.', token: 'one slipper', start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR w Kkq - 0 1', needs: [win] },
  ]),
  ...D('pebble', [
    { name: 'A pawn grows up', goal: 'Bring a pawn all the way home, and win.', tip: 'Pick a pawn with nobody in front of it. Then walk with it, step by step.', token: 'a strawberry', needs: [{ say: 'Get a new queen from a pawn', at: (f) => (f.crowned ? 1 : f.over ? -1 : 0) }, win] },
    { name: 'The slowest race', goal: 'Win a pawn race against Pebble.', tip: 'Count the steps. Who gets home first, you or Pebble?', token: 'a smooth stone', mode: 'pawnrace', needs: [win] },
    { name: 'The tidy garden', goal: 'Win, and still have five pawns at the end.', tip: 'Pawns that stand side by side look after each other.', token: 'a watering can', needs: [{ say: 'Keep five pawns', at: (f) => (f.gave[1] > 3 ? -1 : end(true, f)), now: (f) => `${8 - f.gave[1]} left` }, win] },
    { name: 'Three in a row', goal: 'Three pawns march against a rook. Bring one home and win.', tip: 'Move them together, like three friends holding hands. Let the king help.', token: 'a snail shell', start: '6k1/8/8/PPP5/8/8/r7/6K1 w - - 0 1', needs: [win] },
  ]),
  ...D('ziggy', [
    { name: 'Hop, hop!', goal: 'Bring out both knights in your first four moves, and win.', tip: 'Knights like the middle. From there they see eight squares.', token: 'a water lily', needs: [{ say: 'Both knights out in four moves', at: (f) => by(knights(f)[1]?.[1] ?? 0, 4, f), now: (f) => `${knights(f).length} of 2` }, win], aim: 'knight' },
    { name: 'The frog party', goal: 'Win a knight party. Everybody has four knights!', tip: 'Before each move, look where his knights can land next.', token: 'a reed flute', mode: 'knights', needs: [win] },
    { name: 'One hop, two flies', goal: 'Attack two things at once with a knight, and win.', tip: 'Look for a square from where your knight sees the king and one more piece.', token: 'a firefly', needs: [{ say: 'Make a fork with a knight', at: (f) => (f.fork ? 1 : f.over ? -1 : 0) }, win] },
    { name: 'Four frogs and a queen', goal: 'You have four knights. Ziggy has a queen. Win!', tip: 'Keep your knights close, so that each one guards another.', token: 'a tiny crown', start: '3qk3/pppppppp/8/8/8/8/PPPPPPPP/1NN1K1NN w - - 0 1', needs: [win] },
  ]),
  ...D('marzipan', [
    { name: 'Catch her queen', goal: 'Take the queen of Marzipan, and win.', tip: 'Her queen comes out early. Chase her with your small pieces.', token: 'a ball of wool', needs: [{ say: 'Catch a queen', at: (f) => (f.got[5] ? 1 : f.over ? -1 : 0) }, win] },
    { name: 'The queen says it', goal: 'Give checkmate with your queen.', tip: 'A queen next to the king needs a friend who guards her.', token: 'a silver bell', needs: [{ say: 'Checkmate with your queen', at: (f) => end(f.won && f.mate === 5, f) }] },
    { name: 'Two towers', goal: 'You have two rooks. Marzipan has her queen. Win!', tip: 'Two rooks on one line guard each other. Look for pawns that are alone.', token: 'a teacup', start: '3qk3/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1', needs: [win] },
    { name: 'No queen, no problem', goal: 'Win a game that you start without a queen.', tip: 'Do not hurry. Bring everybody out, and wait for a mistake.', token: 'a big pearl', start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1', needs: [win] },
  ]),
  ...D('bramble', [
    { name: 'Walls first', goal: 'Castle in your first ten moves, and win.', tip: 'A king behind three pawns sleeps well. Bramble says so every night.', token: 'a red brick', needs: [castleBy(10), win], aim: 'castle' },
    { name: 'A rook in the kitchen', goal: 'Bring a rook to the row where his pawns began, and win.', tip: 'Find a line without pawns. That is the road for your rook.', token: 'a brass key', needs: [{ say: 'A rook on his pawn row', at: (f) => (f.raid ? 1 : f.over ? -1 : 0) }, win] },
    { name: 'Break the wall', goal: 'Your knight against his bishop, and a long wall of pawns. Win!', tip: 'His bishop only sees one colour. Your knight can hop to all of them.', token: 'a gear', start: '8/5kpp/p1b1p3/PpPpPp2/1P1P1P2/5N2/5KPP/8 w - - 0 1', needs: [win] },
    { name: 'One pawn more', goal: 'A rook each, and you have one pawn more. Win!', tip: 'Push the pawn that is alone. Your rook can walk behind it.', token: 'a little lamp', start: '4r1k1/5ppp/8/8/P7/8/5PPP/1R4K1 w - - 0 1', needs: [win] },
  ]),
  ...D('fizz', [
    { name: 'Check, check, check!', goal: 'Win a game of three checks against the captain.', tip: 'Bring your pieces out first. Then every check counts.', token: 'a gold coin', mode: 'threecheck', needs: [win] },
    { name: 'Five times hello', goal: 'Give check five times in one game, and win.', tip: 'The best check also does something else, like attacking a rook.', token: 'a compass', needs: [count('Give five checks', 5, (f) => f.checks), win] },
    { name: 'The pirate gift', goal: 'Play the favourite opening of the captain, the King\'s Gambit, and win.', tip: 'You gave a pawn away. Now be quick! Knight out, bishop out, castle.', token: 'a red feather', moves: 'e4 e5 f4', needs: [win] },
    { name: 'The great storm', goal: 'Fizz gave a whole knight away to attack your king. Stay safe and win!', tip: 'You are a piece ahead. Give something back if it calms the storm.', token: 'a firework', me: 1, moves: 'e4 e5 f4 exf4 Nf3 g5 Bc4 g4 O-O gxf3 Qxf3', needs: [win] },
  ]),
  ...D('juniper', [
    { name: 'Shut the gate', goal: 'Castle in your first eight moves, and win.', tip: 'Juniper is fast. Your king has to be faster.', token: 'a crunchy radish', needs: [castleBy(8), win], aim: 'castle' },
    { name: 'First on the hill', goal: 'Win a game of king of the hill.', tip: 'Trade the queens. Then your king can go for a walk.', token: 'a little flag', mode: 'hill', needs: [win] },
    { name: 'Stop, then run', goal: 'His pawn is faster than yours. Win anyway!', tip: 'Can your king catch his pawn? Look at that before you run.', token: 'a running shoe', start: '8/7k/8/2PK4/7p/8/8/8 w - - 0 1', needs: [win] },
    { name: 'Faster than a rabbit', goal: 'Win in 40 moves or fewer.', tip: 'Juniper forgets to guard her own king while she runs at yours.', token: 'a flash of lightning', needs: [within(40)] },
  ]),
  ...D('otis', [
    { name: 'The quiet river', goal: 'Play his favourite opening, the Italian way, and win.', tip: 'Castle, then make a small step with the pawn in front of your bishop.', token: 'a scallop shell', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5', needs: [win] },
    { name: 'Everybody in the water', goal: 'In ten moves, bring out both knights and both bishops, and castle. Then win.', tip: 'Move each piece only once. No pawn hunting before the swim!', token: 'a sea star', needs: [MINORS, win], aim: 'wake' },
    { name: 'A river without queens', goal: 'Win a game where nobody has a queen.', tip: 'Without queens the king can come out sooner. Look for pawns that are weak.', token: 'a message in a bottle', start: 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1', needs: [win] },
    { name: 'Hold the boat', goal: 'Otis has two pawns more. Do not lose!', tip: 'Your bishop walks on other squares than his. Block the pawns there.', token: 'a small anchor', start: '8/8/4k3/2bp4/2p5/8/2K1B3/8 w - - 0 1', needs: [hold] },
  ]),
  ...D('maple', [
    { name: 'The dark side', goal: 'Win with the black pieces.', tip: 'Maple moves first. Meet her in the middle, and castle early.', token: 'a maple leaf', me: 1, needs: [win] },
    { name: 'The king takes a walk', goal: 'Bring your king to the middle of the board, row four or higher, and win.', tip: 'Wait until the queens are gone. Then he is safe, and strong.', token: 'a pine cone', needs: [{ say: 'Your king reaches the middle', at: (f) => (f.king >= 4 ? 1 : f.over ? -1 : 0) }, win] },
    { name: 'One quiet step', goal: 'Only one step wins. Find it, and win the game.', tip: 'Do not stand face to face when it is your move. Walk around him.', token: 'a snowflake', start: '8/3p4/4k3/2p1p1K1/2P1P3/8/3P4/8 w - - 0 1', needs: [win] },
    { name: 'Hold the winter', goal: 'Maple has one pawn more. Do not lose!', tip: 'Keep your rook busy. And do not let her king through.', token: 'a sleigh bell', start: '8/5pk1/4p1p1/7p/7P/r4PP1/1R4K1/8 w - - 0 1', needs: [hold] },
  ]),
  ...D('sable', [
    { name: 'Nobody walks alone', goal: 'After twenty moves, have as much as Sable has.', tip: 'Before every move, look for a piece that nobody guards.', token: 'a paw print', needs: [{ say: 'Not behind after twenty moves', at: (f) => (f.at20 === null ? (f.over ? (f.won || f.drew ? 1 : -1) : 0) : f.at20 >= 0 ? 1 : -1), now: (f) => (f.at20 === null ? `${Math.min(20, f.n)} of 20` : '') }] },
    { name: 'Into her forest', goal: 'Play against her favourite opening, the Sicilian, and win.', tip: 'You are quicker, she is stronger later. Castle and attack.', token: 'a moonstone', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3', needs: [win] },
    { name: 'The hunt', goal: 'The king of Sable is in danger. Start the hunt, and win!', tip: 'Look at the pawn next to her king. Who can take it with check?', token: 'a hunting drum', start: 'r1bq1rk1/ppp1nppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1', needs: [win] },
    { name: 'Two against one', goal: 'You have a rook. Sable has a bishop and a knight. Do not lose!', tip: 'Trade pawns and keep your rook on open lines. Watch out for forks.', token: 'the north star', start: '2b1k1n1/pp4pp/8/8/8/8/PPP3PP/R3K3 w Q - 0 1', needs: [hold] },
  ]),
  ...D('quill', [
    { name: 'Page twenty five', goal: 'Play the Spanish Game and stay in it for 25 moves.', tip: 'You do not have to win. Make safe moves, and ask what he wants.', token: 'a feather pen', moves: 'e4 e5 Nf3 Nc6 Bb5', needs: [last(25)] },
    { name: 'The endless page', goal: 'You are far behind. Find the way to a draw!', tip: 'A king who is always in check never finds time to win.', token: 'a pot of ink', start: '6k1/6p1/5p2/8/Q7/3q3P/5PPK/3r4 w - - 0 1', needs: [hold] },
    { name: 'The exam', goal: 'You have one bishop more. Bring it home and win.', tip: 'Walk with your king and bishop together. Then make a new queen.', token: 'a bookmark', start: '6k1/5ppp/8/8/8/8/5PPP/2B3K1 w - - 0 1', needs: [win] },
    { name: 'The missing book', goal: 'The professor plays without one rook. Win!', tip: 'You are ahead. Trade pieces, not pawns.', token: 'a wax seal', start: '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQk - 0 1', needs: [win] },
  ]),
  ...D('ember', [
    { name: 'Thirty moves', goal: 'Stay in the game for thirty moves.', tip: 'Even grown-ups find this hard. Keep everything guarded, and castle early.', token: 'a dragon scale', needs: [last(30)] },
    { name: 'The crazy rook', goal: 'You are losing. But there is a trick. Find a draw!', tip: 'Your king cannot move at all. What happens when your rook is gone too?', token: 'a warm spark', start: '8/4R3/8/6k1/8/p6p/5q1P/7K w - - 0 1', needs: [hold] },
    { name: 'The last ember', goal: 'Only kings and pawns are left. One move wins. Find it, and win!', tip: 'Put your king where he can go to both sides.', token: 'a cave crystal', start: '8/7k/2p5/p3p3/P1P5/3K4/4P3/8 w - - 0 1', needs: [win] },
    { name: 'The queen is dreaming', goal: 'Ember plays without his queen. Win!', tip: 'Keep your queen safe, and trade the other pieces one by one.', token: 'an old crown', start: 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', needs: [win] },
  ]),
];
export const daresOf = (bot: string) => DARES.filter((d) => d.bot === bot);
export const dareById = (id?: string) => DARES.find((d) => d.id === id);
export const dareMoves = (d: Pick<Dare, 'moves'>) => (d.moves ? toUci(d.moves) : []);

export interface Game { start: string; moves: string[]; me: 0 | 1; result: 'win' | 'loss' | 'draw' | null }
export function factsOf(s: Game): Facts {
  const g = new Chess(s.start), me = s.me as Color, home = me * 7, f: Facts = { n: 0, over: !!s.result, won: s.result === 'win', drew: s.result === 'draw', got: Array(7).fill(0), gave: Array(7).fill(0), castled: 0, crowned: 0, fork: 0, raid: 0, checks: 0, mate: 0, king: 1, first: 0, woke: [], at20: null };
  const asleep = new Set(['b', 'c', 'f', 'g'].map((x) => x.charCodeAt(0) - 97 + home * 8).filter((q) => g.b[q] && g.b[q] >> 3 === me && [2, 3].includes(g.b[q] & 7)));
  for (const u of s.moves) {
    const m = g.find(u); if (m === undefined) break; const own = g.turn === me, p = g.b[mFrom(m)] & 7, fl = mFlags(m), took = fl & F_CAP ? g.b[mTo(m)] & 7 || 1 : 0;
    if (took) (own ? f.got : f.gave)[took]++;
    if (own) {
      f.n++; if (!f.first) f.first = p; if (fl & F_CASTLE) f.castled ||= f.n; if (mPromo(m)) f.crowned ||= f.n;
      if (p === 2 && !f.fork && deed(g, u).fork.length) f.fork = f.n;
      if (p === 4 && mTo(m) >> 3 === (me ? 1 : 6)) f.raid ||= f.n;
      if (asleep.delete(mFrom(m))) f.woke.push([p, f.n]);
    } else asleep.delete(mTo(m));
    g.make(m); if (own && g.inCheck()) { f.checks++; if (!g.legal().length) f.mate = p; } if (own) f.king = Math.max(f.king, me ? 8 - (g.king[me] >> 3) : (g.king[me] >> 3) + 1);
    if (!own && f.n === 20) f.at20 = points(g, me);
  }
  return f;
}
export interface Way { state: State; needs: { say: string; state: State; now: string }[] }
/** How a challenge stands: done, still open, or not in this game. */
export function track(d: Dare, s: Game): Way {
  const f = factsOf(s), needs = d.needs.map((n) => ({ say: n.say, state: n.at(f), now: n.now?.(f) ?? '' }));
  return { state: needs.some((n) => n.state < 0) ? -1 : needs.every((n) => n.state > 0) ? 1 : 0, needs };
}
