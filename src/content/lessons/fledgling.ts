import type { Rank } from '../lesson-types';

export const FLEDGLING: Rank = {
  id: 'fledgling', name: 'Fledgling', about: 'Keep pieces safe and finish the game', color: '#71a84d', test: [{ tag: 'mateIn1', lo: 520, hi: 660, quick: true }, { tag: 'hangingPiece', lo: 420, hi: 560, quick: true }, { tag: 'backRankMate', lo: 600, hi: 780, quick: true }],
  lessons: [
    { id: 'safe', name: 'Is it safe?', icon: 'eye', about: 'Look before you leap', steps: [
      { t: 'say', text: 'A piece that nobody guards is *hanging*. Hanging pieces get eaten! Here the knight is hanging.', fen: '6k1/5ppp/8/3n4/8/1B6/5PPP/6K1 w - - 0 1', arrows: ['b3d5'] },
      { t: 'tap', text: 'Tap every black piece that white attacks and nobody guards.', fen: '6k1/2n2ppp/8/6r1/1b6/2N5/5PPB/1R4K1 w - - 0 1', ask: { hanging: 'b' }, hint: 'Check where the rook and the bishop are pointing.' },
      { t: 'say', text: 'Before every move, ask: "What will they do next?" Then look at every check and every capture.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1' },
      { t: 'move', text: 'A pawn attacks your bishop. Step back to the safe square where it still looks at the knight.', fen: 'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1', ok: ['b5a4'], free: true, hint: 'Step back along the slant to a4.' },
      { t: 'quiz', text: 'White wants to play the queen to h5. Is that a safe square?', options: ['No, the knight would take her', 'Yes, it is safe'], fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 0 1', arrows: ['d1h5'] },
      { t: 'drill', text: 'Snap up some hanging pieces.', tag: 'hangingPiece', lo: 400, hi: 560, n: 4 },
    ] },
    { id: 'count', name: 'Count the fighters', icon: 'numbers', about: 'Who wins on this square?', steps: [
      { t: 'say', text: 'Want to take a guarded piece? Count! If you have more attackers than they have guards, you usually win it.', fen: '3r2k1/5ppp/8/3n4/8/8/3R1PPP/3R2K1 w - - 0 1', arrows: ['d2d5', 'd8d5'] },
      { t: 'tap', text: 'Tap every white piece that attacks the pawn on e5.', fen: '6k1/5ppp/3b4/4p3/8/2N2N2/1B3PPP/4R1K1 w - - 0 1', ask: { attackers: 'e5' }, hint: 'Is something blocking the bishop?' },
      { t: 'quiz', text: 'White has 2 attackers on d5. Black has 1 guard. Who wins the knight?', options: ['White wins it', 'Black keeps it'], fen: '3r2k1/5ppp/8/3n4/8/8/3R1PPP/3R2K1 w - - 0 1' },
      { t: 'line', text: 'Take the knight, then take back again!', fen: '3r2k1/5ppp/8/3n4/8/8/3R1PPP/3R2K1 w - - 0 1', moves: ['d2d5', 'd8d5', 'd1d5'], free: true },
      { t: 'quiz', text: 'Should the queen take this pawn?', options: ['No! A pawn guards it', 'Yes, it is free'], fen: '6k1/5ppp/2p5/3p4/8/8/3Q1PPP/6K1 w - - 0 1', why: 'Queen is 9 and pawn is 1. That is a bad trade.' },
      { t: 'move', text: 'One of these pawns is free. Take it safely.', fen: '6k1/5pp1/2p4p/p2p4/8/8/3Q1PPP/6K1 w - - 0 1', ok: ['d2a5'], free: true, hint: 'Which pawn has no friend next to it?' },
    ] },
    { id: 'ladder', name: 'The ladder', icon: 'ladder', about: 'Mate with two rooks', steps: [
      { t: 'say', text: 'Two rooks can walk a king to the edge, like climbing a *ladder*. One rook guards a row, the other gives check.', fen: '8/8/8/3k4/R7/1R6/8/6K1 w - - 0 1', demo: ['b3b5', 'd5c6', 'b5h5', 'c6b6', 'a4g4'] },
      { t: 'move', text: 'Row 6 is guarded. Give check on row 7!', fen: '8/3k4/R7/1R6/8/8/8/6K1 w - - 0 1', ok: ['b5b7'], free: true, hint: 'The rook on a6 guards row 6. Use the other rook.', no: 'Use the rook that is behind.' },
      { t: 'mate', text: 'And now finish on row 8.', fen: '3k4/1R6/R7/8/8/8/8/6K1 w - - 0 1' },
      { t: 'say', text: 'If the king comes to bite your rook, slide the rook far away along the same row.', fen: '8/8/1k6/R7/1R6/8/8/6K1 b - - 0 1', demo: ['b6a5'], marks: { a5: 'bad' } },
      { t: 'play', text: 'You try it! Checkmate with two rooks.', fen: '8/8/8/3k4/8/8/8/R3K2R w - - 0 1', goal: 'mate', max: 20, hint: 'Cut the king off, then climb the ladder.' },
    ] },
    { id: 'queenmate', name: 'King and queen win', icon: 'p5', about: 'The most useful mate to know', steps: [
      { t: 'say', text: 'A queen needs her king to help. First she makes the box smaller and smaller.', fen: '8/8/8/3k4/8/8/1Q6/K7 w - - 0 1', demo: ['b2b4', 'd5e5'] },
      { t: 'move', text: 'A good trick: put the queen a knight hop away from the king. Then copy his steps! Try it.', fen: '8/8/8/4k3/8/8/8/KQ6 w - - 0 1', ok: ['b1d3', 'b1g6'], free: true, no: 'Think of an L shape between the queen and the king.', hint: 'From d3 a knight could hop to e5.', praise: 'Now he has less room, and he cannot touch her.' },
      { t: 'say', text: 'When he is on the edge, stop the queen and bring your king.', fen: '7k/3Q4/8/4K3/8/8/8/8 w - - 0 1', demo: ['e5f6', 'h8g8', 'd7g7'] },
      { t: 'mate', text: 'Deliver the mate.', fen: '6k1/3Q4/5K2/8/8/8/8/8 w - - 0 1' },
      { t: 'mate', text: 'And from the side.', fen: 'k7/3Q4/1K6/8/8/8/8/8 w - - 0 1' },
      { t: 'play', text: 'Your turn. Checkmate with king and queen. Watch out for stalemate!', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', max: 25 },
    ] },
    { id: 'backrow', name: 'Back-row mate', icon: 'wall', about: 'Trapped behind its own pawns', steps: [
      { t: 'say', text: 'After castling, the king hides behind three pawns. But they can also trap him! A rook on the back row is mate.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', demo: ['d1d8'] },
      { t: 'mate', text: 'Find the back-row mate.', fen: '2r3k1/5ppp/8/8/8/8/2Q2PPP/6K1 w - - 0 1' },
      { t: 'line', text: 'The back row is guarded once. Attack twice!', fen: '3r2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', moves: ['d2d8'], praise: 'The rook is taken and it is mate!' },
      { t: 'move', text: 'Now keep YOUR king safe. Make a little window for him.', fen: '3r2k1/5pp1/7p/8/8/8/1R3PPP/6K1 w - - 0 1', ok: ['h2h3', 'g2g3', 'g2g4', 'h2h4', 'f2f3', 'f2f4'], free: true, no: 'He still has no window. Push a pawn!', hint: 'Push a pawn in front of your king.', praise: 'Now the king has a window to escape.' },
      { t: 'drill', text: 'Real back-row mates.', tag: 'backRankMate', lo: 600, hi: 740, quick: true, n: 3 },
    ] },
    { id: 'helper', name: 'Mate with a helper', icon: 'team', about: 'Queen plus a friend', steps: [
      { t: 'say', text: 'The queen is strongest with a helper. The helper guards her, so the king cannot take her.', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1', demo: ['h5f7'], arrows: ['c4f7'] },
      { t: 'mate', text: 'The bishop is the helper. It guards the squares next to the king. Find mate.', fen: '6k1/5p1p/5Bp1/8/8/7Q/5PPP/6K1 w - - 0 1', hint: 'The bishop guards g7, so the king cannot hide there. Can the queen check him on the back row?' },
      { t: 'mate', text: 'A knight can help too. It guards the square where the queen lands.', fen: '5rk1/5ppp/8/6N1/8/3Q4/5PPP/6K1 w - - 0 1', hint: 'The knight on g5 looks at h7.' },
      { t: 'mate', text: 'Even a pawn can be the helper!', fen: '6k1/5p1p/5PpQ/8/8/8/5PPP/6K1 w - - 0 1' },
      { t: 'drill', text: 'More mates from real games.', tag: 'mateIn1', lo: 520, hi: 640, n: 4 },
    ] },
    { id: 'opening', name: 'A good start', icon: 'flag', about: 'Three golden rules', steps: [
      { t: 'say', text: 'Rule one: put a pawn in the middle. Rule two: bring out knights and bishops. Rule three: castle!', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', demo: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'e1g1'] },
      { t: 'line', text: 'Play it yourself: pawn to e4, knight to f3, bishop to c4, castle.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1'], free: true, hint: 'e2 to e4, g1 to f3, f1 to c4, then king to g1.' },
      { t: 'quiz', text: 'Which side has started better?', options: ['White', 'Black'], fen: 'rnbqkbnr/1pp2pp1/p2p3p/4p3/2B1P3/2N2N2/PPPP1PPP/R1BQ1RK1 b kq - 0 1', why: 'White has three pieces out and a safe king. Black only pushed little pawns.' },
      { t: 'quiz', text: 'Should you bring your queen out first?', options: ['No, she will be chased around', 'Yes, she is the strongest'], fen: 'rnbqkb1r/pppp1ppp/5n2/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 0 1' },
      { t: 'move', text: 'What is a good move for black? Bring out a piece and guard the pawn on e5.', flip: true, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 0 1', ok: ['b8c6', 'd7d6'], free: true, no: 'Look for a move that guards e5 and does not block your own pieces.', hint: 'A knight can guard e5 from c6.' },
    ] },
    { id: 'notation', name: 'Reading moves', icon: 'pencil', about: 'Write down your games', steps: [
      { t: 'say', text: 'Chess players write their moves down. A move is the piece letter and the square. Bishop to c4 is *Bc4*.', fen: '4k3/8/8/8/8/8/8/4KB2 w - - 0 1', demo: ['f1c4'] },
      { t: 'say', text: 'K is king, Q is queen, R is rook, B is bishop. Knight is *N*, because K was taken! Pawns have no letter.', fen: '4k3/8/8/8/8/8/4P3/R1BQKBN1 w - - 0 1' },
      { t: 'move', text: 'Play *Nf3*.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ok: ['g1f3'], free: true, hint: 'N is the knight.' },
      { t: 'move', text: 'An x means take. Play *Bxf7*.', fen: '4k3/5p2/8/8/2B5/8/8/4K3 w - - 0 1', ok: ['c4f7'], free: true },
      { t: 'move', text: 'A plus sign means check. Play *Re1+*.', fen: '4k3/8/8/8/8/8/8/3R2K1 w - - 0 1', ok: ['d1e1'], free: true },
      { t: 'move', text: 'The # sign means checkmate. Play *Qg7#*.', fen: '7k/8/5K2/6Q1/8/8/8/8 w - - 0 1', ok: ['g5g7'], free: true },
      { t: 'quiz', text: 'What does O-O mean?', options: ['Castling', 'A surprised face', 'A draw'] },
      { t: 'drill', text: 'Look back! Mates and free pieces, all mixed up.', tag: 'mateIn1', lo: 540, hi: 640, quick: true, mix: [{ tag: 'hangingPiece', lo: 430, hi: 500, quick: true }, { tag: 'backRankMate', lo: 620, hi: 760, quick: true }], n: 3 },
    ] },
  ],
};
