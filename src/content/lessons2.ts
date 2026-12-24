import type { Rank } from './lesson-types';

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

export const SOARER: Rank = {
  id: 'soarer', name: 'Soarer', about: 'Plan ahead and win endings', color: '#3a86c8', test: [{ tag: 'mateIn2', lo: 650, hi: 920 }, { tag: 'deflection', lo: 750, hi: 1040 }, { tag: 'pawnEndgame', lo: 650, hi: 980 }],
  lessons: [
    { id: 'matein2', name: 'Mate in two', icon: 'crown', about: 'See two moves deep', steps: [
      { t: 'say', text: 'To find mate in two, look at checks first. A check leaves them with only a few answers.', fen: '2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', arrows: ['d2d8'] },
      { t: 'line', text: 'Give up the queen, then finish with the rook!', fen: '2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', moves: ['d2d8', 'c8d8', 'd1d8'], hint: 'Black guards d8 twice. You attack it twice too!', praise: 'You gave the queen and got the king!' },
      { t: 'line', text: 'Queen and bishop look at the same square. Check, then mate!', fen: '4r1k1/4bpp1/8/8/4Q3/3B4/5PPP/6K1 w - - 0 1', moves: ['e4h7', 'g8f8', 'h7h8'], hint: 'The bishop guards h7. After the king steps aside, look at the corner.', praise: 'His own pieces blocked the way out.' },
      { t: 'line', text: 'Climb the ladder in two moves.', fen: '8/6k1/R7/1R6/8/8/8/6K1 w - - 0 1', moves: ['b5b7', 'g7g8', 'a6a8'], hint: 'First take row 7 with the rook that is behind.' },
      { t: 'drill', text: 'Mates in two from real games.', tag: 'mateIn2', lo: 600, hi: 850, n: 5 },
    ] },
    { id: 'sacrifice', name: 'Sacrifices', icon: 'gift', about: 'Give a little, win a lot', steps: [
      { t: 'say', text: 'A *sacrifice* gives something away on purpose to get something better, like checkmate or a queen.', fen: '2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', demo: ['d2d8', 'c8d8', 'd1d8'] },
      { t: 'line', text: 'Give your rook to bring the king closer. Then a knight fork wins the queen!', fen: '8/pp1q2k1/4p1p1/8/4N3/7R/PP3PP1/6K1 w - - 0 1', moves: ['h3h7', 'g7h7', 'e4f6', 'h7g7', 'f6d7'], hint: 'Check with the rook on h7. Then find the knight check that also hits d7.', praise: 'You gave a rook and won a queen. That is a sacrifice that works!' },
      { t: 'quiz', text: 'What must you do before you sacrifice?', options: ['Check every answer they have', 'Hope for the best', 'Say it loudly'] },
      { t: 'drill', text: 'Now find sacrifices that work.', tag: 'sacrifice', lo: 650, hi: 950, n: 5 },
    ] },
    { id: 'deflect', name: 'Pull it away', icon: 'curtain', about: 'Distract the defender', steps: [
      { t: 'say', text: 'Some pieces have an important job. The black queen must guard d8, or white mates there. If you force her to leave, the job is not done!', fen: '6k1/4qppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', arrows: ['e7d8'], marks: { d8: 'look' } },
      { t: 'line', text: 'The black king guards his bishop. Pull him away with a check, then eat the bishop!', fen: '7R/r7/3p4/3P3P/2k1P3/3bK3/8/8 w - - 0 1', moves: ['h8c8', 'c4b3', 'e3d3'], hint: 'Give a check from the back row.', praise: 'The king had to leave, and the bishop was alone.' },
      { t: 'line', text: 'The black king guards his knight. Can a pawn pull him away?', fen: '2k5/Kn4pp/1P1P4/5p2/4p3/B6P/8/8 w - - 0 1', moves: ['d6d7', 'c8d7', 'a7b7'], hint: 'Push a pawn with check. He must leave b7 alone.', praise: 'One little pawn, and the guard was gone.' },
      { t: 'drill', text: 'Drag the defenders away.', tag: 'deflection', lo: 700, hi: 980, n: 4 },
    ], was: [0, 1, 3] },
    { id: 'lure', name: 'Lure it in', icon: 'gift', about: 'Come here, little king', steps: [
      { t: 'say', text: 'Sometimes you want a piece to come to a bad square. Offer it something tasty! Here the king takes a rook, and a knight fork wins the queen.', fen: '3q2k1/6p1/8/4N3/8/8/6P1/5K1R w - - 0 1', demo: ['h1h8', 'g8h8', 'e5f7'] },
      { t: 'line', text: 'Take the rook on e8. The king must take back, and then he is stuck on the back row!', fen: '3Rrk2/p4ppp/2N5/2p5/4n3/2P3P1/qr2PP1P/3R2K1 w - - 0 1', moves: ['d8e8', 'f8e8', 'd1d8'], hint: 'You have two rooks on the d-file. One is the bait.', praise: 'You lured him out, and then you closed the door.' },
      { t: 'line', text: 'You are black. Swap rooks to lure the king onto e1. Then your bishop attacks the king and the knight at once!', flip: true, fen: '8/6p1/5bk1/N6p/8/1P6/6PP/3rRK2 b - - 0 1', moves: ['d1e1', 'f1e1', 'f6c3', 'e1d1', 'c3a5'], hint: 'Take the rook first. Then find a check that also looks at a5.', praise: 'You lured the king onto the perfect square.' },
      { t: 'drill', text: 'Set the bait.', tag: 'attraction', lo: 800, hi: 1080, n: 4 },
    ], was: [0, 2, 3] },
    { id: 'square', name: 'The race', icon: 'flag', about: 'Can the king catch the pawn?', steps: [
      { t: 'say', text: 'Draw a box from the pawn to the last row. If the king can step into the box, he catches the pawn.', fen: '8/8/8/1P4k1/8/8/8/6K1 b - - 0 1', marks: { b5: 'look', c5: 'look', d5: 'look', e5: 'look', b6: 'look', b7: 'look', b8: 'look', e6: 'look', e7: 'look', e8: 'look', c8: 'look', d8: 'look' } },
      { t: 'quiz', text: 'It is white to move. Will the pawn become a queen?', options: ['Yes, the king is too far away', 'No, he catches it'], fen: '8/8/8/1P4k1/8/8/8/6K1 w - - 0 1', why: 'After b6 the box goes from b to d. The king is still outside.' },
      { t: 'quiz', text: 'It is black to move. Can the king catch the pawn?', options: ['Yes, he is inside the box', 'No'], fen: '8/8/8/1P2k3/8/8/8/6K1 b - - 0 1' },
      { t: 'play', text: 'Run! Make a queen.', fen: '8/8/8/1P4k1/8/8/8/6K1 w - - 0 1', goal: 'promote', max: 6 },
      { t: 'drill', text: 'Pawn endings from real games.', tag: 'pawnEndgame', lo: 600, hi: 900, n: 4 },
    ] },
    { id: 'opposition', name: 'Face to face', icon: 'p6', about: 'Kings and one pawn', steps: [
      { t: 'say', text: 'When kings stand face to face with one square between them, it is called the *opposition*. The one who does NOT have to move is stronger.', fen: '8/8/4k3/8/4K3/8/4P3/8 b - - 0 1', marks: { e5: 'look' } },
      { t: 'say', text: 'The black king must step aside. Then your king walks past him!', fen: '8/8/4k3/8/4K3/8/4P3/8 b - - 0 1', demo: ['e6d6', 'e4f5'] },
      { t: 'move', text: 'Take the opposition with your king.', fen: '8/4k3/8/8/4K3/8/4P3/8 w - - 0 1', ok: ['e4e5'], hint: 'Stand face to face with one square between.', free: true },
      { t: 'say', text: 'Lead with your king! The king goes in front, and the pawn follows behind.', fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1' },
      { t: 'play', text: 'Win this ending. Walk your king in front and make a queen.', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'promote', max: 12, hint: 'Step to one side with the king, then push the pawn.' },
    ] },
    { id: 'passed', name: 'Passed pawns', icon: 'star', about: 'Pawns nobody can stop', steps: [
      { t: 'say', text: 'A *passed pawn* has no enemy pawns in front of it or beside its path. Passed pawns want to run!', fen: '6k1/5ppp/8/1P6/8/8/5PPP/6K1 w - - 0 1', arrows: ['b5b8'], marks: { b5: 'good' } },
      { t: 'tap', text: 'Tap the white passed pawn.', fen: '6k1/p4ppp/8/8/P2P4/8/5PPP/6K1 w - - 0 1', ask: { squares: ['d4'] }, hint: 'Which pawn has a clear road, with no black pawns next to it?' },
      { t: 'move', text: 'Break through! Black has three pawns, and so do you. Push the middle one.', fen: '7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1', ok: ['b5b6'], hint: 'Give up two pawns so the third can run.' },
      { t: 'line', text: 'Watch the whole trick and play it.', fen: '7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1', moves: ['b5b6', 'a7b6', 'c5c6', 'b7c6', 'a5a6'], free: true, praise: 'Nobody can catch that pawn!' },
      { t: 'drill', text: 'Bring your pawns home.', tag: 'promotion', lo: 600, hi: 1000, n: 4 },
    ] },
    { id: 'italian', name: 'The Italian game', icon: 'flag', about: 'Your first real opening', steps: [
      { t: 'say', text: 'Openings have names. This one is called the *Italian Game*, and it is hundreds of years old.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', demo: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'] },
      { t: 'line', text: 'Play it from the start.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d3'], free: true, hint: 'e4, Nf3, Bc4, then c3 and d3.' },
      { t: 'quiz', text: 'Why does the bishop like c4?', options: ['It looks at f7, the weakest pawn', 'It is close to home', 'It guards the king'], fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 0 1', arrows: ['c4f7'] },
      { t: 'line', text: 'You are black now. Answer with good moves of your own.', flip: true, fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', moves: ['e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1', 'g8f6'], free: true, hint: 'Pawn to e5, knight to c6, bishop to c5, knight to f6.' },
      { t: 'quiz', text: 'White played Ng5, and wants to take on f7. What should black do?', flip: true, options: ['Block the bishop with the pawn to d5', 'Ignore it', 'Take the knight with the f6 knight'], fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 0 1', arrows: ['g5f7', 'c4f7'] },
      { t: 'drill', text: 'Look back! A mate in two, a guard to pull away, or a pawn that runs?', tag: 'mateIn2', lo: 680, hi: 860, mix: [{ tag: 'deflection', lo: 760, hi: 960 }, { tag: 'pawnEndgame', lo: 680, hi: 900 }], n: 3 },
    ] },
  ],
};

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
    ], was: [0, 1, 3, 4, 5] },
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
    ], was: [0, 1, 3, 4, 5] },
  ],
};
