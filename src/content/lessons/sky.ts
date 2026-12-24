import type { Rank } from '../lesson-types';

export const SKY: Rank = {
  id: 'sky', name: 'Sky Rook', about: 'Think like a real chess player', color: '#7d4fb0', test: [{ tag: 'kingsideAttack', lo: 880, hi: 1250 }, { tag: 'sacrifice', lo: 850, hi: 1100 }, { tag: 'rookEndgame', lo: 800, hi: 1180 }, { tag: 'quietMove', lo: 720, hi: 1160 }],
  lessons: [
    { id: 'structure', name: 'Healthy pawns', icon: 'p1', about: 'Strong chains and weak spots', steps: [
      { t: 'say', text: 'Pawns are the bones of your position. A row of pawns that guard each other is a *pawn chain*. It is strong.', fen: '6k1/5ppp/4p3/3pP3/3P4/2P5/1P3PPP/6K1 w - - 0 1', marks: { b2: 'good', c3: 'good', d4: 'good', e5: 'good' } },
      { t: 'say', text: 'An *isolated* pawn has no friends on the files beside it. *Doubled* pawns stand on the same file. Both are easier to attack.', fen: '6k1/2p2ppp/2p5/8/3P4/8/5PPP/6K1 w - - 0 1', marks: { d4: 'bad', c6: 'bad', c7: 'bad' } },
      { t: 'tap', text: 'Tap the black isolated pawn.', fen: '6k1/1p3ppp/p7/3p4/8/2P5/PP3PPP/6K1 w - - 0 1', ask: { squares: ['d5'] }, hint: 'Which one has no black pawns on the files next to it?' },
      { t: 'quiz', text: 'Where should you attack a pawn chain?', options: ['At its base, the last pawn', 'At the tip', 'Anywhere'], fen: '6k1/5ppp/4p3/3pP3/3P4/2P5/1P3PPP/6K1 b - - 0 1', marks: { b2: 'look' }, why: 'The base is the only one no pawn guards.' },
      { t: 'move', text: 'Two of your pawns can take the knight. Pick the one that keeps your pawns together.', fen: '6k1/pp3ppp/8/8/3n4/2P1P3/PP4PP/6K1 w - - 0 1', ok: ['e3d4'], free: true, no: 'That splits your pawns into three small groups. Try the other pawn!', hint: 'Think of each take. Which one leaves fewer groups of pawns?', praise: 'Four pawns in one strong group: a2, b2, c3 and d4!' },
      { t: 'drill', text: 'Look back! Find the mates in two.', tag: 'mateIn2', lo: 760, hi: 940, n: 3 },
    ] },
    { id: 'outpost', name: 'Outposts', icon: 'p2', about: 'A home for your knight', steps: [
      { t: 'say', text: 'An *outpost* is a square deep in enemy land that no enemy pawn can attack. Knights love to live there.', fen: 'r4rk1/pp3ppp/3p4/3N4/4P3/8/PP3PPP/R4RK1 w - - 0 1', marks: { d5: 'good' }, arrows: ['e4d5'] },
      { t: 'quiz', text: 'Can a black pawn ever chase the knight from d5?', options: ['No, the c and e pawns are gone', 'Yes'], fen: 'r4rk1/pp3ppp/3p4/3N4/4P3/8/PP3PPP/R4RK1 w - - 0 1' },
      { t: 'move', text: 'Jump your knight into the outpost.', fen: 'r4rk1/pp3ppp/3p4/8/4P3/2N5/PP3PPP/R4RK1 w - - 0 1', ok: ['c3d5'], free: true },
      { t: 'quiz', text: 'Knights are best...', options: ['In the middle on a safe square', 'On the edge', 'In the corner'], why: 'A knight in the corner has two moves. In the middle it has eight.' },
      { t: 'tap', text: 'Tap every square this knight can reach. See how strong it is!', fen: '6k1/pp3ppp/3p4/3N4/4P3/8/PP3PPP/6K1 w - - 0 1', ask: { moves: 'd5' } },
      { t: 'drill', text: 'Look back! Find the forks. Knights are very good at them.', tag: 'fork', lo: 780, hi: 960, n: 3 },
    ] },
    { id: 'files', name: 'Open files', icon: 'p4', about: 'Roads for your rooks', steps: [
      { t: 'say', text: 'A file with no pawns is an *open file*. It is a road for your rooks, straight into enemy land.', fen: '3r2k1/pp3ppp/8/8/8/8/PP3PPP/2R3K1 w - - 0 1', marks: { c1: 'good', c2: 'look', c3: 'look', c4: 'look', c5: 'look', c6: 'look', c7: 'look', c8: 'look' } },
      { t: 'move', text: 'Put your rook on the open file.', fen: '6k1/pp2bppp/4p3/8/8/4P3/PP2BPPP/R5K1 w - - 0 1', ok: ['a1c1', 'a1d1'], free: true, hint: 'Which files have no pawns at all?' },
      { t: 'move', text: 'A rook on the seventh row eats pawns. Go there!', fen: '6k1/pp3pp1/4p2p/8/8/4P3/PP3PPP/2R3K1 w - - 0 1', ok: ['c1c7'], free: true, hint: 'The black pawns on a7, b7 and f7 stand in a row. Slide next to them.', no: 'Look for the row that is full of black pawns.' },
      { t: 'quiz', text: 'Two rooks on the same file are called...', options: ['Doubled rooks', 'Twin towers of doom', 'Isolated rooks'], fen: '6k1/pp3ppp/8/8/8/2R5/PP3PPP/2R3K1 w - - 0 1' },
      { t: 'drill', text: 'Rook endings from real games.', tag: 'rookEndgame', lo: 700, hi: 1100, n: 4 },
    ] },
    { id: 'bishops', name: 'Good and bad bishops', icon: 'p3', about: 'Do not block your own bishop', steps: [
      { t: 'say', text: 'A bishop stuck behind its own pawns is a *bad bishop*. This black bishop can hardly move.', fen: '2b3k1/pp3ppp/2p1p3/3pP3/3P4/3B4/PP3PPP/6K1 w - - 0 1', marks: { c8: 'bad', d3: 'good' } },
      { t: 'quiz', text: 'Which bishop is better?', options: ['White, it has open slants', 'Black, it has more friends'], fen: '2b3k1/pp3ppp/2p1p3/3pP3/3P4/3B4/PP3PPP/6K1 w - - 0 1' },
      { t: 'tap', text: 'Where can the black bishop go? Tap every square.', fen: '2b3k1/pp3ppp/2p1p3/3pP3/3P4/3B4/PP3PPP/6K1 w - - 0 1', ask: { moves: 'c8' }, hint: 'His own pawns on b7 and e6 are in the way.', praise: 'Only one square! What a sad bishop.' },
      { t: 'say', text: 'Put your pawns on the other colour from your bishop. Then they work as a team and guard all the squares.', fen: '6k1/8/8/3P1P2/4B3/8/8/6K1 w - - 0 1' },
      { t: 'quiz', text: 'Your last bishop walks on light squares. Where do your pawns belong?', options: ['On dark squares', 'On light squares'] },
      { t: 'say', text: 'Two bishops together are very strong, because they cover both colours.', fen: '6k1/8/8/8/3BB3/8/8/6K1 w - - 0 1', arrows: ['d4a7', 'd4h8', 'e4a8', 'e4h7'] },
      { t: 'drill', text: 'Look back! Bishops love pins and skewers. Rooks do too.', tag: 'pin', lo: 760, hi: 960, mix: [{ tag: 'skewer', lo: 760, hi: 960 }], n: 4 },
    ] },
    { id: 'smother', name: 'Smothered mate', icon: 'p2', about: 'The most beautiful mate', steps: [
      { t: 'say', text: 'In a *smothered mate* the king is boxed in by his own pieces, and a knight gives mate.', fen: '6rk/6pp/8/6N1/8/8/5PPP/6K1 w - - 0 1', demo: ['g5f7'] },
      { t: 'mate', text: 'Do it yourself.', fen: '6rk/6pp/7N/8/8/8/5PPP/6K1 w - - 0 1' },
      { t: 'line', text: 'The famous trick: give the queen first!', fen: '5r1k/6pp/7N/8/2Q5/8/5PPP/6K1 w - - 0 1', moves: ['c4g8', 'f8g8', 'h6f7'], hint: 'The queen goes right next to the king. The rook must take her.' },
      { t: 'drill', text: 'Smother some kings.', tag: 'smotheredMate', lo: 650, hi: 1050, n: 3 },
    ] },
    { id: 'attack', name: 'Storm the castle', icon: 'fire', about: 'Attack a castled king', steps: [
      { t: 'say', text: 'To attack a king, bring friends. Count: do you have more attackers near him than he has guards?', fen: 'r4rk1/ppp2ppp/8/8/8/3B1N2/PPP2PPP/R2Q1RK1 w - - 0 1' },
      { t: 'line', text: 'A classic: open the king up with the bishop, then bring queen and knight.', fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1', moves: ['d3h7', 'g8h7', 'f3g5', 'h7g8', 'd1h5'], free: true, hint: 'Bishop takes h7, knight to g5, queen to h5.', praise: 'This is called the Greek gift.' },
      { t: 'quiz', text: 'What helps most in an attack?', options: ['More pieces near the king', 'Moving the same piece again and again', 'Trading everything'] },
      { t: 'drill', text: 'Attack!', tag: 'kingsideAttack', lo: 850, hi: 1250, n: 5 },
    ] },
    { id: 'zugzwang', name: 'Zugzwang', icon: 'cloud', about: 'When any move hurts', steps: [
      { t: 'say', text: '*Zugzwang* is a German word. It means you must move, but every move makes things worse. You would love to pass!', fen: '3k4/3P4/4K3/8/8/8/8/8 b - - 0 1', marks: { d8: 'look' } },
      { t: 'say', text: 'It is black to move. The king must leave the pawn alone, and white makes a queen.', fen: '3k4/3P4/4K3/8/8/8/8/8 b - - 0 1', demo: ['d8c7', 'e6e7', 'c7b6', 'd7d8q'] },
      { t: 'move', text: 'If the pawn reaches row 7 WITHOUT check, you win. Which king move helps?', fen: '4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', ok: ['d6e6'], hint: 'Stand face to face.', free: true },
      { t: 'drill', text: 'Squeeze them!', tag: 'zugzwang', lo: 740, hi: 1200, n: 3 },
    ] },
    { id: 'plan', name: 'Make a plan', icon: 'map', about: 'What to do when nothing is happening', steps: [
      { t: 'say', text: 'No checks, no captures, no threats? Then ask: "Which of my pieces is the laziest?" Give it a better job.', fen: 'r1b2rk1/ppp2ppp/2n2n2/3p4/3P4/2N1PN2/PP3PPP/R1B2RK1 w - - 0 1' },
      { t: 'quiz', text: 'Which white piece is the laziest here?', options: ['The bishop on c1', 'The knight on f3', 'The king'], fen: 'r4rk1/pppb1ppp/2n2n2/3p4/3P4/2N1PN2/PP3PPP/R1B2RK1 w - - 0 1', why: 'It cannot move out past the e3 pawn, and it blocks the rook.' },
      { t: 'move', text: 'So wake that bishop up. Make a calm move that gives him a road.', fen: 'r4rk1/pppb1ppp/2n2n2/3p4/3P4/2N1PN2/PP3PPP/R1B2RK1 w - - 0 1', ok: ['c1d2', 'b2b3'], free: true, no: 'That is a move for another piece. Help the bishop on c1!', hint: 'He can go to d2. Or push the b-pawn, and he comes out on b2.', praise: 'Now every piece has something to do.' },
      { t: 'quiz', text: 'You are a rook ahead. What is a good plan?', options: ['Trade pieces and head for an ending', 'Avoid all trades', 'Attack with only the queen'], why: 'With fewer pieces left, your extra rook counts for more.' },
      { t: 'quiz', text: 'You are behind. What is a good plan?', options: ['Keep pieces on and make it tricky', 'Trade everything', 'Give up'] },
      { t: 'drill', text: 'These need a calm, strong move.', tag: 'quietMove', lo: 650, hi: 1000, n: 3 },
    ] },
  ],
};
