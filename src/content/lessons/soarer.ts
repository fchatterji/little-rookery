import type { Rank } from '../lesson-types';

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
    ] },
    { id: 'lure', name: 'Lure it in', icon: 'gift', about: 'Come here, little king', steps: [
      { t: 'say', text: 'Sometimes you want a piece to come to a bad square. Offer it something tasty! Here the king takes a rook, and a knight fork wins the queen.', fen: '3q2k1/6p1/8/4N3/8/8/6P1/5K1R w - - 0 1', demo: ['h1h8', 'g8h8', 'e5f7'] },
      { t: 'line', text: 'Take the rook on e8. The king must take back, and then he is stuck on the back row!', fen: '3Rrk2/p4ppp/2N5/2p5/4n3/2P3P1/qr2PP1P/3R2K1 w - - 0 1', moves: ['d8e8', 'f8e8', 'd1d8'], hint: 'You have two rooks on the d-file. One is the bait.', praise: 'You lured him out, and then you closed the door.' },
      { t: 'line', text: 'You are black. Swap rooks to lure the king onto e1. Then your bishop attacks the king and the knight at once!', flip: true, fen: '8/6p1/5bk1/N6p/8/1P6/6PP/3rRK2 b - - 0 1', moves: ['d1e1', 'f1e1', 'f6c3', 'e1d1', 'c3a5'], hint: 'Take the rook first. Then find a check that also looks at a5.', praise: 'You lured the king onto the perfect square.' },
      { t: 'drill', text: 'Set the bait.', tag: 'attraction', lo: 800, hi: 1080, n: 4 },
    ] },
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
