// Names of the ways a game can start. The moves and names are common knowledge; the sentences are ours.
import { Chess, START } from '../core/chess';
/** `by` is the side whose choice gives the opening its name. `lines` are ways to reach it, in chess notation. */
export interface Opening { id: string; name: string; by: 'w' | 'b'; group: Group; lines: string[]; text: string; /** One thing to do next. */ plan?: string }
export type Group = 'king' | 'answer' | 'queen' | 'side' | 'odd';
export const GROUPS: Record<Group, { name: string; about: string; color: string }> = {
  king: { name: 'King pawns', about: 'Both kings\' pawns run into the middle.', color: '#ef6351' },
  answer: { name: 'Clever answers', about: 'White starts with the king\'s pawn. Black has another idea.', color: '#7d4fb0' },
  queen: { name: 'Queen pawns', about: 'White starts with the queen\'s pawn.', color: '#3a86c8' },
  side: { name: 'From the side', about: 'The middle can wait. Pieces look at it from far away.', color: '#2f9488' },
  odd: { name: 'Surprises', about: 'Rare and wild. Careful, some of these are risky!', color: '#f5a524' },
};
const o = (id: string, name: string, by: 'w' | 'b', group: Group, lines: string, text: string, plan?: string): Opening => ({ id, name, by, group, lines: lines.split('|').map((x) => x.trim()), text, plan });
export const OPENINGS: Opening[] = [
  o('kingpawn', 'King\'s Pawn', 'w', 'king', 'e4', 'The pawn in front of the king runs two steps. The queen and a bishop can come out at once.', 'Bring a knight to f3.'),
  o('open', 'Open Game', 'b', 'king', 'e4 e5', 'Two pawns meet nose to nose in the middle. Lots of lines open up.', 'Attack the pawn on e5 with a knight.'),
  o('italian', 'Italian Game', 'w', 'king', 'e4 e5 Nf3 Nc6 Bc4', 'The bishop looks straight at f7, the weakest spot near the black king.', 'Castle soon. Then push the pawn to d3 or d4.'),
  o('quiet', 'Quiet Italian', 'b', 'king', 'e4 e5 Nf3 Nc6 Bc4 Bc5', 'Both bishops look at the other king. Everybody comes out in peace.', 'Play c3 and get ready for d4.'),
  o('evans', 'Evans Gambit', 'w', 'king', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4', 'White gives a pawn away to win time. A sea captain thought of it long ago.', 'After the bishop takes, play c3 and d4.'),
  o('twoknights', 'Two Knights Defence', 'b', 'king', 'e4 e5 Nf3 Nc6 Bc4 Nf6', 'Black brings the second knight and hits the pawn on e4. Things can get wild!', 'White can calmly play d3.'),
  o('friedliver', 'Fried Liver Attack', 'w', 'king', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7', 'A funny name for a fierce attack. White gives a knight to pull the king out of his house.', 'Give check with the queen on f3.'),
  o('spanish', 'Spanish Game', 'w', 'king', 'e4 e5 Nf3 Nc6 Bb5', 'The bishop bothers the knight that guards e5. Champions have played it for hundreds of years. Its other name is Ruy Lopez.', 'Castle, then bring a rook to e1.'),
  o('berlin', 'Berlin Wall', 'b', 'king', 'e4 e5 Nf3 Nc6 Bb5 Nf6', 'Black attacks e4 and builds a strong wall. It is very hard to break.', 'White can castle and let the pawn go for a while.'),
  o('scotch', 'Scotch Game', 'w', 'king', 'e4 e5 Nf3 Nc6 d4', 'White opens the middle right away. No waiting!', 'Take back on d4 with the knight.'),
  o('scotchg', 'Scotch Gambit', 'w', 'king', 'e4 e5 Nf3 Nc6 d4 exd4 Bc4', 'White does not take the pawn back. The bishop comes out fast.', 'Castle quickly and attack f7.'),
  o('fourknights', 'Four Knights Game', 'b', 'king', 'e4 e5 Nf3 Nc6 Nc3 Nf6 | e4 e5 Nf3 Nf6 Nc3 Nc6 | e4 e5 Nc3 Nf6 Nf3 Nc6', 'All four knights come out to dance. A good start for everyone who likes knights.', 'Bring out the bishops, then castle.'),
  o('philidor', 'Philidor Defence', 'b', 'king', 'e4 e5 Nf3 d6', 'Black guards the middle pawn with another pawn. Safe, but the bishop has to wait.', 'White can push d4 and take more room.'),
  o('petrov', 'Russian Game', 'b', 'king', 'e4 e5 Nf3 Nf6', 'You attack my pawn, I attack yours! Black copies White like a mirror.', 'Take on e5, and step back when d6 comes.'),
  o('vienna', 'Vienna Game', 'w', 'king', 'e4 e5 Nc3', 'The other knight goes first. The pawn on f2 can still run.', 'Push the pawn to f4 later.'),
  o('bishops', 'Bishop\'s Opening', 'w', 'king', 'e4 e5 Bc4', 'The bishop is in a hurry. It looks at f7 from the second move on.', 'Bring the knights and castle.'),
  o('centre', 'Centre Game', 'w', 'king', 'e4 e5 d4', 'White opens the middle on move two. The queen will come out early.', 'If the queen is chased, tuck her back safely.'),
  o('danish', 'Danish Gambit', 'w', 'king', 'e4 e5 d4 exd4 c3', 'White offers one pawn, and then another. The bishops get long roads.', 'Put both bishops on long lines.'),
  o('gambit', 'King\'s Gambit', 'w', 'king', 'e4 e5 f4', 'White offers a pawn to open the road for the rook. Brave, and very old.', 'Bring the knight to f3, so the queen cannot give check.'),
  o('ponziani', 'Ponziani Opening', 'w', 'king', 'e4 e5 Nf3 Nc6 c3', 'A small pawn step gets ready for a big one. Next comes d4.', 'Push the pawn to d4.'),
  o('earlyqueen', 'Early Queen Attack', 'w', 'king', 'e4 e5 Qh5 | e4 e5 Bc4 Nc6 Qh5 | e4 e5 Qf3 | e4 e5 Bc4 Nc6 Qf3 | e4 e5 Bc4 Bc5 Qh5', 'The queen runs out to look for a quick checkmate on f7. A good guard stops it, and then she gets chased.', 'If you are Black, guard f7 and chase the queen with a knight.'),
  o('sicilian', 'Sicilian Defence', 'b', 'answer', 'e4 c5 | e4 c5 Nf3', 'Black fights for the middle from the side. It is the most popular answer of the champions.', 'White brings the knight to f3 and pushes d4.'),
  o('opensicilian', 'Open Sicilian', 'w', 'answer', 'e4 c5 Nf3 d6 d4 | e4 c5 Nf3 Nc6 d4 | e4 c5 Nf3 e6 d4', 'White opens the middle. Both sides get chances, and nobody is bored.', 'Develop fast and attack before Black does.'),
  o('dragon', 'Dragon Sicilian', 'b', 'answer', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', 'The black pawns look a little like a dragon. Its bishop breathes fire along the long diagonal.', 'Black puts the bishop on g7 and castles.'),
  o('najdorf', 'Najdorf Sicilian', 'b', 'answer', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'A tiny pawn step with a big idea. No white piece may land on b5 now.', 'Black wants to push b5 or e5.'),
  o('alapin', 'Alapin Sicilian', 'w', 'answer', 'e4 c5 c3', 'White helps the d-pawn first. Then two pawns can stand side by side in the middle.', 'Push the pawn to d4.'),
  o('smithmorra', 'Morra Gambit', 'w', 'answer', 'e4 c5 d4 cxd4 c3', 'White gives a pawn, and every white piece gets a free road.', 'Bring all your pieces out before Black does.'),
  o('french', 'French Defence', 'b', 'answer', 'e4 e6 | e4 e6 d4 | e4 e6 d4 d5 | e4 e6 d4 d5 Nc3', 'A small step that builds a strong chain. Black hits back in the middle with d5.', 'Black plays d5 next.'),
  o('frenchadv', 'French, Pawn Chain', 'w', 'answer', 'e4 e6 d4 d5 e5', 'White locks the middle with a long chain of pawns. Attack a chain at its base!', 'Black plays c5 against the chain.'),
  o('caro', 'Caro-Kann Defence', 'b', 'answer', 'e4 c6 | e4 c6 d4 | e4 c6 d4 d5 | e4 c6 d4 d5 Nc3', 'As solid as a stone house. Black gets ready for d5 and keeps the bishop free.', 'Black plays d5 next.'),
  o('caroadv', 'Caro-Kann, Pawn Chain', 'w', 'answer', 'e4 c6 d4 d5 e5', 'White takes a lot of room. Black brings the bishop out before the door closes.', 'Black puts the bishop on f5.'),
  o('scandi', 'Scandinavian Defence', 'b', 'answer', 'e4 d5', 'Black asks the big question on move one. Often the queen comes out early.', 'Chase the black queen with a knight.'),
  o('pirc', 'Pirc Defence', 'b', 'answer', 'e4 d6 d4 Nf6 | e4 d6 d4 Nf6 Nc3', 'Black lets White take the middle, and plans to attack it later.', 'Black puts a bishop on g7.'),
  o('modern', 'Modern Defence', 'b', 'answer', 'e4 g6 | e4 g6 d4', 'The bishop goes next to the corner and looks across the whole board.', 'Put the bishop on g7.'),
  o('alekhine', 'Alekhine Defence', 'b', 'answer', 'e4 Nf6', 'The knight teases the white pawns: come and catch me!', 'White may chase it, but not too far.'),
  o('knightanswer', 'Nimzowitsch Defence', 'b', 'answer', 'e4 Nc6', 'A knight answers the pawn. Not many people play this.', 'White can take the middle with d4.'),
  o('queenpawn', 'Queen\'s Pawn', 'w', 'queen', 'd4', 'The pawn in front of the queen steps out. The queen guards it from behind.', 'Bring the other pieces out, then push c4.'),
  o('closed', 'Closed Game', 'b', 'queen', 'd4 d5 | d4 d5 Nf3 | d4 d5 Nf3 Nf6', 'Two queens\' pawns meet. The game is often slow and full of plans.', 'White can push c4, or bring out a bishop.'),
  o('qg', 'Queen\'s Gambit', 'w', 'queen', 'd4 d5 c4', 'White offers a pawn at the side to win the middle. Black can take it, but it is hard to keep.', 'Bring the knight to c3.'),
  o('qga', 'Queen\'s Gambit, Taken', 'b', 'queen', 'd4 d5 c4 dxc4', 'Black says thank you and takes the pawn. White gets the middle in return. Chess books call it Accepted.', 'White wins the pawn back with the bishop.'),
  o('qgd', 'Queen\'s Gambit, No Thanks', 'b', 'queen', 'd4 d5 c4 e6 | d4 Nf6 c4 e6 Nc3 d5 | d4 Nf6 c4 e6 Nf3 d5', 'Black keeps the middle pawn safe. One of the strongest walls in chess. Chess books call it Declined.', 'Both sides bring out everybody and castle.'),
  o('slav', 'Slav Defence', 'b', 'queen', 'd4 d5 c4 c6 | d4 Nf6 c4 c6', 'The pawn is guarded, and the bishop on c8 can still come out.', 'Black likes the bishop on f5.'),
  o('london', 'London System', 'w', 'queen', 'd4 d5 Bf4 | d4 Nf6 Bf4 | d4 d5 Nf3 Nf6 Bf4 | d4 Nf6 Nf3 g6 Bf4 | d4 Nf6 Nf3 e6 Bf4 | d4 e6 Bf4', 'White builds a neat pyramid of pawns, with the bishop outside. You can play it against nearly everything.', 'Play e3, Nf3 and Bd3.'),
  o('stonewall', 'Stonewall', 'w', 'queen', 'd4 d5 e3 Nf6 Bd3 e6 f4 | d4 d5 e3 Nf6 Bd3 Nc6 f4 | d4 d5 e3 Nf6 Bd3 c5 f4', 'Four pawns stand like a wall of stone. Behind it White gets ready to attack the king.', 'Bring a knight to e5.'),
  o('blackmar', 'Diemer Gambit', 'w', 'queen', 'd4 d5 e4', 'White gives a pawn to open the game. Quick, fun and risky.', 'Bring the knight to c3.'),
  o('kid', 'King\'s Indian Defence', 'b', 'queen', 'd4 Nf6 c4 g6 Nc3 Bg7 | d4 Nf6 Nf3 g6 c4 Bg7 | d4 Nf6 c4 g6 Nf3 Bg7', 'Black hides the king first, and storms the middle later.', 'Black castles, then plays d6 and e5.'),
  o('grunfeld', 'Grünfeld Defence', 'b', 'queen', 'd4 Nf6 c4 g6 Nc3 d5', 'Black lets White build a big middle, and then shoots at it from far away.', 'Black attacks d4 with everything.'),
  o('nimzo', 'Nimzo-Indian Defence', 'b', 'queen', 'd4 Nf6 c4 e6 Nc3 Bb4', 'The bishop pins the knight, so White cannot push e4 so easily.', 'Black castles and hits the middle.'),
  o('queensindian', 'Queen\'s Indian Defence', 'b', 'queen', 'd4 Nf6 c4 e6 Nf3 b6', 'Black\'s bishop goes to b7 and looks at the middle from the side.', 'Black puts the bishop on b7.'),
  o('catalan', 'Catalan Opening', 'w', 'queen', 'd4 Nf6 c4 e6 g3 | d4 d5 c4 e6 g3 | d4 d5 c4 e6 Nf3 Nf6 g3', 'The white bishop goes to g2. From there it rules the longest diagonal.', 'White plays Bg2 and castles.'),
  o('benoni', 'Benoni Defence', 'b', 'queen', 'd4 Nf6 c4 c5 | d4 c5', 'Black pokes the middle from the side at once. White often steps past with d5.', 'Black puts a bishop on g7.'),
  o('benko', 'Benko Gambit', 'b', 'queen', 'd4 Nf6 c4 c5 d5 b5', 'Black gives a pawn to open roads for the rooks.', 'Black puts the rooks on a8 and b8.'),
  o('budapest', 'Budapest Gambit', 'b', 'queen', 'd4 Nf6 c4 e5', 'A cheeky pawn jumps in on move two. Black will try to win it back.', 'Black\'s knight jumps to g4.'),
  o('dutch', 'Dutch Defence', 'b', 'queen', 'd4 f5', 'Black wants to attack on the king\'s side. Exciting, but the king gets a little cold.', 'Black plays Nf6 and castles soon.'),
  o('trompowsky', 'Trompowsky Attack', 'w', 'queen', 'd4 Nf6 Bg5', 'The bishop goes after the knight at once. Black may never have seen it before.', 'White can take on f6.'),
  o('englund', 'Englund Gambit', 'b', 'odd', 'd4 e5', 'Black gives a pawn on move one and hopes for a trick. White should just say thank you.', 'White takes, then keeps every piece safe.'),
  o('english', 'English Opening', 'w', 'side', 'c4', 'White watches the middle from the side. The game stays quiet for a while.', 'Bring the knight to c3 and the bishop to g2.'),
  o('reti', 'Réti Opening', 'w', 'side', 'Nf3 d5 c4', 'The knight goes first, then a pawn pokes the middle from the side.', 'Put the bishop on g2.'),
  o('knightfirst', 'Knight First', 'w', 'side', 'Nf3', 'A calm first move. The knight already stands on its best square.', 'Push a pawn to the middle, or play g3.'),
  o('kia', 'King\'s Indian Attack', 'w', 'side', 'Nf3 d5 g3 | Nf3 Nf6 g3 | Nf3 g6 g3', 'White hides the king first, then marches in the middle.', 'Play Bg2, castle, and push e4.'),
  o('birds', 'Bird\'s Opening', 'w', 'side', 'f4', 'Our favourite name! A pawn takes hold of the square e5.', 'Bring the knight to f3.'),
  o('larsen', 'Larsen\'s Opening', 'w', 'side', 'b3', 'The bishop goes to b2 and looks across the whole board.', 'Put the bishop on b2.'),
  o('fianchetto', 'Bishop to the Corner', 'w', 'side', 'g3', 'White makes a little window for the bishop on the king\'s side.', 'Put the bishop on g2 and castle.'),
  o('polish', 'Orangutan Opening', 'w', 'odd', 'b4', 'A champion named it after an ape he met in the zoo. The b-pawn climbs up high!', 'Put the bishop on b2.'),
  o('grob', 'Grob\'s Attack', 'w', 'odd', 'g4', 'Very wild! The pawn runs, but the king loses his blanket.', 'Put the bishop on g2 quickly.'),
  o('edge', 'Edge Pawn Start', 'w', 'odd', 'a4 | h4', 'A pawn at the edge wakes up early. The middle is still empty, so Black can take it.', 'Next, send a pawn to the middle.'),
  o('smallstep', 'Little Step', 'w', 'odd', 'a3 | h3 | c3 | d3 | e3 | f3', 'A tiny first step. White waits to see what Black will do.', 'Now bring out a knight.'),
  o('sideknight', 'Side Knight', 'w', 'odd', 'Nh3 | Na3', 'The knight hops to the edge. It sees fewer squares there, but it is a surprise!', 'Bring it closer to the middle later.'),
  o('queenknight', 'Queen\'s Knight First', 'w', 'side', 'Nc3', 'The other knight goes first. Black will ask: which pawn comes next?', 'Push the pawn to e4.'),
  o('damiano', 'Damiano Defence', 'b', 'odd', 'e4 e5 Nf3 f6', 'A shaky shield! Black guards the pawn, but opens a door to the king.', 'If you are Black, guard with a knight next time.'),
  o('foolsmate', 'Fool\'s Mate', 'b', 'odd', 'f3 e5 g4 Qh4 | f3 e6 g4 Qh4 | f4 e6 g4 Qh4 | f4 e5 g4 Qh4', 'The fastest checkmate there is. Only two moves! It happens when White opens the door on f2 and g2.'),
  o('latvian', 'Latvian Gambit', 'b', 'odd', 'e4 e5 Nf3 f5', 'Black attacks like crazy from move two. Fun, but the king stands in the wind.', 'White can take on e5 and stay calm.'),
];
export const openingById = (id: string | undefined) => OPENINGS.find((x) => x.id === id);
/** A line in the short way moves are kept in a game. */
export function toUci(line: string): string[] { const g = new Chess(START); return line.split(/\s+/).map((t) => { const m = g.findSan(t); if (m === undefined) throw new Error(`cannot play ${t} in "${line}"`); const u = g.uci(m); g.make(m); return u; }); }
const key = (g: Chess) => g.fen().split(' ').slice(0, 3).join(' ');
let table: Map<string, Opening> | null = null;
const enter = (T: Map<string, Opening>, x: Opening, l: string) => { const g = new Chess(START); for (const u of toUci(l)) g.play(u); if (!T.has(key(g))) T.set(key(g), x); };
function book() { if (!table) { table = new Map(); for (const x of OPENINGS) for (const l of x.lines) enter(table, x, l); } return table; }
/** Reads the book ahead, line by line, so that nothing on the page has to wait for it when the first move is made. */
export async function readBook() { if (table) return; const T = new Map<string, Opening>(); for (const x of OPENINGS) for (const l of x.lines) { enter(T, x, l); await new Promise((r) => setTimeout(r, 8)); } table ??= T; }
/** The opening of a game: the last named position it went through. Another order of moves gives the same name. `at` counts the moves of both sides. */
export function openingOf(moves: string[], start = START): { o: Opening; at: number } | null {
  if (start !== START) return null; const g = new Chess(start), T = book(); let hit: { o: Opening; at: number } | null = null;
  for (let i = 0; i < moves.length && i < 14; i++) { if (!g.play(moves[i])) break; const x = T.get(key(g)); if (x) hit = { o: x, at: i + 1 }; } return hit;
}
let all: string[][] | null = null; const lines = () => (all ??= OPENINGS.flatMap((x) => x.lines.map(toUci)));
/** Openings that say something. A first move alone hardly does. */
export const isReal = (x: Opening) => x.lines[0].includes(' ') || x.group === 'odd' || x.group === 'side';
