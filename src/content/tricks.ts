// The picture that explains each trick before its puzzles, by the letter of the trick in content/themes.ts. tests/riddles.test.ts plays every one.
export interface Trick { fen: string; demo: string[]; text: string }
const t = (fen: string, demo: string, text: string): Trick => ({ fen: fen + ' 0 1', demo: demo.split(' '), text });
export const TRICK: Record<string, Trick> = {
  a: t('1k6/5Q2/2K5/8/8/8/8/8 w - -', 'f7b7', 'One move, and the game is over. The queen stands right next to the king, and he cannot take her. *Checkmate!*'),
  b: t('8/5K1k/8/6r1/8/8/5R2/8 w - -', 'f2h2 g5h5 h2h5', 'Give *check* first. Black has just one answer. And then your second move is checkmate.'),
  c: t('8/1r3pkp/R7/5PK1/6P1/8/8/8 w - -', 'f5f6 g7h8 a6a8 b7b8 a8b8', 'Three moves in a row, and the king never gets a rest. Look for a check, then the next one, then the last.'),
  d: t('8/8/4k3/8/2R5/3K4/8/2q5 w - -', 'c4c1', 'Is there a piece that *nobody guards*? Then you can take it, and nobody takes back.'),
  e: t('8/8/8/8/5k2/5PN1/5K2/2q5 w - -', 'g3e2 f4f5 e2c1', 'One piece attacks *two things* at once. The king must run, and then you take the other one.'),
  f: t('8/8/R7/3p1p2/1b2k1p1/1P6/4K3/8 w - -', 'a6a4 d5d4 a4b4', 'The bishop is *stuck*. If it moves, the king behind it is in check. So the rook can come and win it.'),
  g: t('2R5/8/1k6/8/K7/8/8/1r6 w - -', 'c8b8 b6c6 b8b1', 'Attack the king. When he *steps aside*, you take the piece that stood behind him.'),
  h: t('8/8/8/r3kPR1/1p6/3K4/8/8 w - -', 'f5f6 e5f6 g5a5', 'The pawn steps *out of the way*, and the rook behind it gives check. The king is busy, so you win the other rook.'),
  i: t('8/R2N3k/2p3pp/8/P2b4/2p4P/1r2nPPK/8 w - -', 'd7f6 h7h8 a7h7', 'The knight jumps and gives check. The rook behind it gives check *as well*! Against two checks, only running helps.'),
  j: t('k7/pp6/2r4p/6p1/6P1/7P/8/4R2K w - -', 'e1e8 c6c8 e8c8', 'His *own pawns* stand in front of the king. A rook on the last row, and he cannot get out.'),
  k: t('1n3r1k/6pp/7N/8/3q4/8/Q4RPP/1q3BK1 w - -', 'a2g8 f8g8 h6f7', 'The king is shut in by his *own friends*. Nobody can stop a knight, because a knight jumps.'),
  l: t('8/7k/8/3R2KP/8/8/3pr3/8 b - -', 'e2e5 d5e5 d2d1q', 'The white rook guards the square where the pawn wants to go. Black gives a rook to *pull it away*.'),
  m: t('4r3/K1B4R/P1kP2p1/8/8/r5P1/7P/8 b - -', 'a3a6 a7a6 e8a8', 'Black gives a rook, and the king has to take it. Now he stands *exactly where black wants him*. Checkmate!'),
  n: t('8/4k1p1/pn1p1p2/4n3/8/3b2BP/5PP1/3R2K1 w - -', 'g3e5 f6e5 d1d3', 'The knight guards the bishop. Take the *guard* first. Then nobody looks after the bishop.'),
  o: t('R7/P7/5kp1/5p2/8/7P/2p2PPK/2r5 b - -', 'c1h1 h2h1 c2c1q', 'Black *gives* a whole rook away! The king takes it, and now the pawn becomes a queen with check.'),
  p: t('8/7K/6P1/8/p7/1k6/8/8 w - -', 'g6g7 a4a3 g7g8q', 'A pawn that reaches the last row becomes a *queen*. Who gets there first?'),
  q: t('8/8/8/8/2k2p1p/p2p1P1P/N7/2K5 b - -', 'c4b3 c1d2 b3a2', 'The knight has *nowhere to go*. So there is no hurry. Just walk up to it and take it.'),
  r: t('8/6P1/4rK2/3k4/8/8/8/8 w - -', 'f6f7 e6e5 g7g8q', 'You are in check! Find the square where the king is *safe* and still guards his pawn.'),
  s: t('8/8/8/5K2/3k4/5p2/5P2/8 w - -', 'f5f4 d4d5 f4f3', 'Only kings and pawns are left. Now the *king* is strong. Walk over and take that pawn.'),
  t: t('8/8/8/1r2k3/8/1p1K4/8/6R1 w - -', 'g1g5 e5d6 g5b5', 'Rooks love long, *open lines*. This one gives check from far away, and wins the rook behind the king.'),
  u: t('8/8/8/8/Kpk5/1P6/8/8 b - -', 'c4c3 a4b5 c3b3', 'White would love to stay where he is. But he *has to move*, and every move leaves the pawn alone.'),
  v: t('8/8/8/8/n1p4P/6k1/2K5/8 w - -', 'h4h5 a4b6 h5h6', 'No check and no capture. The pawn just *walks*, and the knight is too far away to stop it.'),
  w: t('6k1/1pp2r1p/p1n3pB/1N1p1b1n/8/3P4/PPP5/4RNK1 w - -', 'e1e8 f7f8 e8f8', 'The bishop already guards the squares next to the king. Then the rook *joins in*. Together they give checkmate.'),
  x: t('3NK3/4p3/5k1p/5Pp1/6P1/b6P/8/8 b - -', 'e7e5 f5e6', 'A pawn runs *two steps* and lands right next to your pawn. Now, and only now, you may take it like this.'),
  y: t('6k1/5ppp/8/8/3q4/4P3/5PPP/2R3K1 w - -', 'c1c8 d4d8 c8d8', 'Your pawn could take the queen. But wait! A *check* comes first, and it is even better: checkmate.'),
};
/** The tricks in groups, from first to clever. */
export const GROUPS: { name: string; about: string; codes: string }[] = [
  { name: 'First tricks', about: 'Win a piece', codes: 'defgh' },
  { name: 'Checkmates', about: 'Catch the king', codes: 'ajbckw' },
  { name: 'Clever tricks', about: 'Give to win, and other surprises', codes: 'nlmoqivy' },
  { name: 'Saving and finishing', about: 'When you are in trouble, and when few pieces are left', codes: 'rpstux' },
];
