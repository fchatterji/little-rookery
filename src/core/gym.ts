// The rules of the endgame gym, shared by the screen and the tests: when an exercise is won, lost or still going.
import { Chess, gameEnd, mPromo, mTo, sqOf, type Color } from './chess';
import { WORTH } from './spot';
import type { Exercise } from '../content/training';

export interface Verdict { won: boolean; text: string }
const sum = (g: Chess, c: Color) => { let n = 0; for (const x of g.b) if (x && x >> 3 === c && (x & 7) < 6) n += WORTH[x & 7]; return n; };
const pawnOrQueen = (g: Chess, c: Color) => g.b.includes(1 + c * 8) || g.b.includes(5 + c * 8);
/** Can the side to move take on this square? */
const takes = (g: Chess, s: number) => g.attackers(s, g.turn).some((q) => g.legal(q).some((m) => mTo(m) === s));

/** `count` is the number of moves the child has made, `mine` says that the child has just moved. */
export function judge(x: Exercise, g: Chess, count: number, mine: boolean): Verdict | null {
  const me = (x.fen.split(' ')[1] === 'b' ? 1 : 0) as Color, them = (1 - me) as Color, end = gameEnd(g), last = g.stack[g.stack.length - 1].m, yes = (text: string) => ({ won: true, text }), no = (text: string) => ({ won: false, text });
  if (end?.reason === 'checkmate') return end.winner === me ? yes('Checkmate! Fantastic!') : no('They caught your king this time. Try again!');
  if (x.goal === 'take') {
    const was = new Chess(x.fen).b[sqOf(x.target!)], gone = !g.b.includes(was) && !((was & 7) === 1 && g.b.includes(5 + them * 8));
    if (!mine && mPromo(last) && !takes(g, mTo(last))) return no('The pawn got home. Try again!'); if (gone && mine && !takes(g, mTo(last))) return yes('Got it! Well caught!'); if (gone && !mine) return no('It got away this time. Try again!');
  }
  if (end) {
    if (x.goal === 'draw' || (x.goal === 'stalemate' && end.reason === 'stalemate')) return yes(end.reason === 'stalemate' ? 'Stalemate! You saved the game!' : 'A draw! You saved the game!');
    return no(end.reason === 'stalemate' ? 'Stalemate! The king had no moves left. Leave him some space next time.' : end.reason === 'repetition' ? 'The same picture three times is a draw. Try a new way!' : 'That is a draw. Try again!');
  }
  if (x.goal === 'promote') {
    if (mine && mPromo(last) && !takes(g, mTo(last))) return yes('A new queen! You did it!');
    const lead = sum(g, me) - sum(g, them) >= 5 && sum(g, them) < 5;
    if (mine && !pawnOrQueen(g, me) && lead) return yes('You gave the pawn and won a rook. That is a win too!');
    if (!mine && !pawnOrQueen(g, me)) { if (lead) return yes('They gave a rook to stop your pawn. That is a win too!'); if (!takes(g, mTo(last))) return no('Oh no, the pawn is gone. Try again!'); }
    if (mine && !pawnOrQueen(g, me) && !lead) return no('Oh no, the pawn is gone. Try again!');
  }
  if (!mine && count >= x.max) return x.goal === 'draw' ? yes('You held on! That is a draw.') : no(`That took more than ${x.max} moves. Try again!`);
  return null;
}
/** Three stars for the short way, two for a good way, one for getting there. */
export const gymStars = (x: Exercise, n: number | undefined) => (!n ? 0 : x.goal === 'draw' || x.goal === 'stalemate' || n <= x.par ? 3 : n <= Math.ceil((x.par * 2 + x.max) / 3) ? 2 : 1);
