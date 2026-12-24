import type { Rank } from '../lesson-types';

export const GLIDER: Rank = {
  id: 'glider', name: 'Glider', about: 'Tricks that win pieces', color: '#2f9488', test: [{ tag: 'fork', lo: 600, hi: 850 }, { tag: 'pin', lo: 650, hi: 900 }, { tag: 'skewer', lo: 600, hi: 900 }],
  lessons: [
    { id: 'fork', name: 'Forks', icon: 'fork', about: 'Two targets, one piece', steps: [
      { t: 'say', text: 'A *fork* is one piece attacking two things at once. They can only save one!', fen: '2r3k1/8/8/3N4/8/8/8/6K1 w - - 0 1', demo: ['d5e7'], arrows: ['d5e7'] },
      { t: 'move', text: 'Fork the king and the rook with your knight.', fen: 'r3k3/8/8/3N4/8/8/5PPP/6K1 w - - 0 1', ok: ['d5c7'], hint: 'Find a square that hits e8 and a8 together.' },
      { t: 'move', text: 'Pawns can fork too! Attack both knights at once.', fen: '6k1/5ppp/8/2n1n3/8/3P4/5PPP/6K1 w - - 0 1', ok: ['d3d4'] },
      { t: 'move', text: 'Queens love to fork. Give check and hit the loose rook.', fen: '6k1/5p1p/6p1/r7/8/8/5PPP/3Q2K1 w - - 0 1', ok: ['d1d8'], free: true, no: 'Look for a check that also looks at the rook.', hint: 'Go to the back row. Which square sees the king and the rook on a5?', praise: 'Check! The king must move, and then you take the rook.' },
      { t: 'line', text: 'Fork, then take the prize.', fen: 'r3k3/8/8/3N4/8/8/5PPP/6K1 w - - 0 1', moves: ['d5c7', 'e8d7', 'c7a8'] },
      { t: 'drill', text: 'Find the forks! These take two moves: fork first, then take the prize.', tag: 'fork', lo: 600, hi: 720, n: 4 },
    ] },
    { id: 'pin', name: 'Pins', icon: 'pin', about: 'Stuck to the spot', steps: [
      { t: 'say', text: 'A *pin* is when a piece cannot move, because something bigger stands behind it. This knight is pinned to the king.', fen: '4k3/3n4/8/1B6/8/8/8/6K1 w - - 0 1', arrows: ['b5e8'], marks: { d7: 'look' } },
      { t: 'move', text: 'Pin the knight to the king with your bishop.', fen: '4k3/8/2n5/8/8/8/6PP/5BK1 w - - 0 1', ok: ['f1b5'], hint: 'Line up your bishop, the knight and the king.' },
      { t: 'move', text: 'Pin the queen to her king! She cannot run.', fen: '4k3/8/4q3/8/8/8/5KPP/R7 w - - 0 1', ok: ['a1e1'] },
      { t: 'move', text: 'The knight on c6 is pinned. It cannot run away. Win it with a pawn!', fen: '4k3/2p5/2n5/1B1P4/8/8/6PP/6K1 w - - 0 1', ok: ['d5c6'], free: true, hint: 'Take it on a slant with the d5 pawn.' },
      { t: 'quiz', text: 'Can the black knight take the pawn on e5?', options: ['No, it is pinned to the king', 'Yes'], fen: '4k3/8/2n5/1B2P3/8/8/6PP/6K1 b - - 0 1' },
      { t: 'drill', text: 'Pins from real games.', tag: 'pin', lo: 600, hi: 900, n: 4 },
    ] },
    { id: 'skewer', name: 'Skewers', icon: 'skewer', about: 'A pin back to front', steps: [
      { t: 'say', text: 'A *skewer* attacks the big piece first. When it moves away, you take what was behind.', fen: '8/8/8/4k3/8/8/8/q5KR w - - 0 1', arrows: ['a1g1'], marks: { h1: 'look' } },
      { t: 'line', text: 'Skewer the king and queen!', fen: '3q4/8/8/3k4/8/8/8/R5K1 w - - 0 1', moves: ['a1d1', 'd5e4', 'd1d8'], hint: 'Put your rook on the same file as both of them.' },
      { t: 'line', text: 'A bishop can do it on a slant.', fen: '7r/8/8/4k3/8/8/6PP/2B3K1 w - - 0 1', moves: ['c1b2', 'e5e4', 'b2h8'], hint: 'Line up on the long diagonal from a1 to h8.' },
      { t: 'quiz', text: 'What is the difference between a pin and a skewer?', options: ['In a skewer the big piece is in front', 'Skewers only work with rooks', 'There is no difference'] },
      { t: 'drill', text: 'Skewer time.', tag: 'skewer', lo: 600, hi: 850, n: 4 },
    ] },
    { id: 'discover', name: 'Discovered attack', icon: 'curtain', about: 'Open the curtain', steps: [
      { t: 'say', text: 'Move one piece, and the piece behind it attacks! It is like opening a curtain.', fen: '4k3/4q3/8/8/4N3/8/8/4R1K1 w - - 0 1', arrows: ['e1e7'], demo: ['e4c5'] },
      { t: 'line', text: 'Move the bishop with check. Then your queen takes hers!', fen: '3q2k1/5ppp/8/n7/8/3B4/5PPP/3Q2K1 w - - 0 1', moves: ['d3h7', 'g8h7', 'd1d8'], hint: 'The bishop can take a pawn with check.' },
      { t: 'say', text: 'If the hidden piece attacks the king, it is *discovered check*. The moving piece gets a free turn, and here it attacks the queen!', fen: '3qk3/8/8/4N3/8/8/8/4R1K1 w - - 0 1', demo: ['e5c6'], arrows: ['e1e8'], marks: { d8: 'look' } },
      { t: 'move', text: 'Give discovered check and win the queen.', fen: '4k3/1q6/8/8/4B3/8/5PPP/4R1K1 w - - 0 1', ok: ['e4b7', 'e4c6'], free: true, hint: 'Move the bishop out of the way, and take something with it.' },
      { t: 'drill', text: 'Open the curtain!', tag: 'discoveredAttack', lo: 600, hi: 900, n: 4 },
    ] },
    { id: 'double', name: 'Double check', icon: 'bell', about: 'Two checks at once', steps: [
      { t: 'say', text: 'In a *double check* two pieces check the king together. You cannot block both or take both, so the king must move.', fen: '4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', demo: ['e4f6'], marks: { e8: 'bad' } },
      { t: 'move', text: 'Give a double check with your knight and rook.', fen: '4k3/3p1p2/8/8/4N3/8/5PPP/4R1K1 w - - 0 1', ok: ['e4f6', 'e4d6'], free: true, hint: 'Your knight must check the king too.' },
      { t: 'quiz', text: 'How can you answer a double check?', options: ['Only by moving the king', 'By blocking', 'By taking one of them'] },
      { t: 'drill', text: 'Two checks in real games.', tag: 'doubleCheck', lo: 680, hi: 1220, n: 3 },
    ] },
    { id: 'guard', name: 'Remove the guard', icon: 'shield', about: 'Take the defender first', steps: [
      { t: 'say', text: 'If something is guarded, look at the guard. Take the guard first, and the prize is free!', fen: '6k1/5ppp/2n5/1B2b3/8/8/5PPP/4R1K1 w - - 0 1', arrows: ['c6e5'], marks: { c6: 'look' } },
      { t: 'line', text: 'The knight guards the bishop. Remove the knight, then take the bishop.', fen: '6k1/5ppp/2n5/1B2b3/8/8/5PPP/4R1K1 w - - 0 1', moves: ['b5c6', 'g7g6', 'e1e5'], free: true },
      { t: 'move', text: 'The knight is pinned to its king, and one pawn guards it. Take the guard!', fen: '2k5/6pp/1p3p2/2n5/8/8/2R2PPP/1R4K1 w - - 0 1', ok: ['b1b6'], free: true, hint: 'Which pawn could take back on c5?', praise: 'Now nobody guards the knight, and it cannot run away.' },
      { t: 'drill', text: 'Knock out the guards.', tag: 'capturingDefender', lo: 700, hi: 1100, n: 4 },
    ] },
    { id: 'threat', name: 'What do they want?', icon: 'eye', about: 'Stop the other side', steps: [
      { t: 'say', text: 'After every move the other side makes, ask: "What do they want?" Here black wants the queen on g2 for mate.', fen: '6k1/5ppp/8/8/8/5p1q/PP3P1P/R4RK1 w - - 0 1', arrows: ['h3g2'], marks: { g2: 'bad' } },
      { t: 'move', text: 'Black has a bishop on b7 and a queen on g4, both looking at g2. Stop the mate!', fen: '5rk1/1b3ppp/8/8/6q1/8/PP3PPP/3R1RK1 w - - 0 1', ok: ['f2f3'], free: true, no: 'Black would still give mate soon. Close the slant from b7 to g2!', hint: 'Which pawn can stand in front of the bishop and hit the queen too?', praise: 'The slant is closed, and the queen is under attack!' },
      { t: 'move', text: 'White wants the queen to take f7 with mate. Defend, black!', flip: true, fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 1', ok: ['g7g6', 'd8e7', 'd8f6', 'g8h6'], hint: 'You can guard f7, or chase the queen with a pawn.', praise: 'You stopped the four-move checkmate!' },
      { t: 'quiz', text: 'Now knight to f6 looks tempting. What happens then?', flip: true, options: ['The queen takes f7: checkmate', 'Nothing, it is a great move'], fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 1', arrows: ['g8f6'] },
      { t: 'drill', text: 'You are in danger. Find the saving move!', tag: 'defensiveMove', lo: 700, hi: 1000, n: 3 },
    ] },
    { id: 'rookmate', name: 'King and rook win', icon: 'p4', about: 'Mate with just one rook', steps: [
      { t: 'say', text: 'One rook is enough to win! The rook builds a fence, and your king helps push.', fen: '8/8/8/4k3/8/3R4/8/3K4 w - - 0 1', marks: { d8: 'look', d7: 'look', d6: 'look', d5: 'look', d4: 'look', d2: 'look' } },
      { t: 'say', text: 'When the two kings stand face to face, give check from the side. The king must step back.', fen: '8/8/3k4/8/3K4/8/8/7R w - - 0 1', demo: ['h1h6', 'd6d7'] },
      { t: 'mate', text: 'Kings are face to face at the edge. Finish it!', fen: '3k4/8/3K4/8/8/8/8/7R w - - 0 1' },
      { t: 'move', text: 'If the kings are not face to face yet, make a waiting move with the rook along row 7.', fen: '4k3/7R/3K4/8/8/8/8/8 w - - 0 1', ok: ['h7a7', 'h7b7', 'h7c7', 'h7g7'], free: true, no: 'Keep the rook on row 7, and do not let the king take it.', hint: 'Keep the fence on row 7 and let him walk.', praise: 'Patience wins.' },
      { t: 'play', text: 'Checkmate with king and rook.', fen: '8/8/8/3k4/8/8/8/3KR3 w - - 0 1', goal: 'mate', max: 50, hint: 'Fence, king up, check when face to face.' },
      { t: 'drill', text: 'Look back! A fork, a pin or a skewer? You find out.', tag: 'fork', lo: 660, hi: 800, mix: [{ tag: 'pin', lo: 700, hi: 900 }, { tag: 'skewer', lo: 660, hi: 860 }], n: 3 },
    ] },
  ],
};
