import type { Rank } from '../lesson-types';

export const GRAND: Rank = {
  id: 'grand', name: 'Grand Rook', about: 'Famous games and big ideas', color: '#b8437a', test: [{ tag: 'mateIn3', lo: 900, hi: 1250 }, { tag: 'sacrifice', lo: 980, hi: 1300 }, { tag: 'quietMove', lo: 940, hi: 1250 }],
  lessons: [
    { id: 'opera', name: 'A night at the opera', icon: 'star', about: 'The most famous short game ever', part: 'Famous games', steps: [
      { t: 'say', who: 'quill', text: 'Paris, 1858. Paul Morphy sat in a box at the opera and played chess against a duke and a count. Let us watch!', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
      { t: 'game', who: 'quill', text: 'Morphy is white. Step through his game, and find his best moves yourself.', game: 'e4 e5 Nf3 d6 d4 Bg4 {Black pins the knight. But this bishop will soon be in trouble.} dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 ?{Black guards f7. Can the queen look at two weak pawns at once?} Qb3 {Yes! She looks at f7 and at b7.} Qe7 Nc3 {Morphy could take on b7. He brings out a new piece instead.} c6 Bg5 b5 ?{Black attacks the bishop with a pawn. Morphy wants open roads to the king. What does he take?} Nxb5 cxb5 Bxb5+ Nbd7 O-O-O {King safe, rook on the open file. All in one move!} Rd8 ?{The knight on d7 is pinned. Hit it again, and give a rook for it!} Rxd7 Rxd7 Rd1 {The last sleeping piece joins the attack.} Qe6 Bxd7+ Nxd7 ?{Now the surprise. Give away the queen!} Qb8+ Nxb8 ?{And finish the game.} Rd8# {Checkmate with a rook and a bishop. Every white piece did its job.}' },
      { t: 'quiz', who: 'quill', text: 'Why could Morphy attack so well?', options: ['All his pieces came out to play', 'He had more pieces', 'He moved his queen many times'], no: ['He gave away a knight, a rook and even his queen!', 'She moved only three times. The others helped her.'], why: 'Black left a bishop and a rook asleep at home.' },
      { t: 'drill', text: 'Give something, win everything. Find the sacrifices.', tag: 'sacrifice', lo: 1000, hi: 1350, n: 3 },
    ], page: { text: 'Bring every piece to the party. Then the attack plays itself.', fen: '1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17', arrows: ['g5d8'] } },
    { id: 'long', name: 'Mate in three', icon: 'crown', about: 'Look even deeper', part: 'Deep thinking', steps: [
      { t: 'say', text: 'Mate in three looks hard. But it is only checks, one after the other. Follow the king, and see where he can still go.', fen: '6k1/pp3ppp/8/8/8/8/PP3PPP/3RR1K1 w - - 0 1', arrows: ['e1e8'] },
      { t: 'drill', text: 'Take your time. See the whole way before you move.', tag: 'mateIn3', lo: 900, hi: 1400, n: 3 },
      { t: 'drill', text: 'Now a quiet move is the strongest.', tag: 'quietMove', lo: 950, hi: 1300, n: 3 },
    ] },
  ],
};
