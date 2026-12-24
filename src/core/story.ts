// Turns a finished game into a short story: up to three moments that mattered, one thing done well, one thing to try next.
import { Chess, START, type Color } from './chess';
import type { Line } from './engine';
import { winPct, accuracy, type Ply } from './review';
import { clues, plain, slip, why, RARE, type Tag, type Word } from './coach';
import { deed, points, NAME, WORTH } from './spot';
import { openingOf, isReal, type Opening } from '../content/openings';
import { modeById } from '../content/variants';
import type { SavedGame } from '../state/store';

export type Kind = 'great' | 'missed' | 'slip';
export interface Moment {
  i: number; kind: Kind; /** Before the move. */ fen: string; u: string; best: string; line: Line;
  title: string; /** What happened. */ text: string; /** Shown with the text, after the move. */ arrows: string[]; marks: Record<string, 'good' | 'bad' | 'look'>;
  /** The question that goes with "try again", and what to say when it is solved. */ ask: string; tell: string; tag?: Tag; word?: string; loss: number;
}
export interface Story { opening: Opening | null; moments: Moment[]; /** Every slip and missed chance, the biggest first: these can become puzzles. */ chances: Moment[]; well: string; next: { text: string; lesson?: string; gym?: string } }

/** "knight to f3", "knight takes on f3" */
export function inWords(g: Chess, u: string): string { const d = deed(g, u); return d.castle ? 'castles' : `${NAME[d.piece]} ${d.took ? 'takes on' : 'to'} ${u.slice(2, 4)}${d.promo ? `, and it becomes a ${NAME[d.promo]}` : ''}`; }
/** What happened, in a whole sentence: "Your queen took the knight on a6." */
function happened(g: Chess, u: string) { const d = deed(g, u), p = NAME[d.piece]; return d.castle ? 'You castled.' : d.promo ? `Your pawn walked all the way to ${u.slice(2, 4)}.` : d.took ? `Your ${p} took the ${NAME[d.took]} on ${u.slice(2, 4)}.` : `Your ${p} went to ${u.slice(2, 4)}.`; }
const special = (s: SavedGame, line: Line, g: Chess) => modeById(s.variant).engine !== 'chess' && line.mate === 1 && !deed(g, line.move).mate;
const TITLE: Partial<Record<Tag, string>> = { mate: 'The big finish', fork: 'What a fork!', free: 'A free snack', take: 'A very good swap', save: 'A narrow escape', stop: 'You saw it coming', pin: 'Stuck!', skewer: 'Two on one line', open: 'A hidden helper', net: 'The king is caught', win: 'A clever plan', queen: 'A new queen', castle: 'Home, safe home', chase: 'Shoo!' };
const WINS: Record<string, string> = { hill: 'The king could step onto the hill and win.', threecheck: 'One more check wins the game.' }, WON: Record<string, string> = { hill: 'The king stands on the hill. That wins the game!', threecheck: 'That was the third check, and it wins the game!' };

export function tell(s: SavedGame, ps: Ply[], name: string): Story {
  const me = s.me as Color, fens = [s.start, ...ps.map((x) => x.fen)], usual = modeById(s.variant).engine === 'chess', op = usual ? openingOf(s.moves, s.start) : null, opening = op && isReal(op.o) ? op.o : null;
  const all: (Moment & { weight: number; clear?: boolean })[] = [], saw: Tag[] = []; let behind = 0;
  ps.forEach((x, i) => {
    if (x.by !== me || !x.line || x.grade === 'forced') return; const g = new Chess(fens[i]), before = winPct(x.line.score), after = before - x.loss, gift = i ? ps[i - 1].loss : 0, no = Math.floor(i / 2) + 1, you = happened(g, x.uci); behind = Math.min(behind, points(g, me));
    const L = usual ? x.line : plain(x.line), best = why(g, x.best, L), win = special(s, x.line, g), put = (m: Omit<Moment, 'i' | 'fen' | 'u' | 'best' | 'line' | 'loss'> & { weight: number; clear?: boolean }) => all.push({ i, fen: fens[i], u: x.uci, best: x.best, line: x.line!, loss: gone ? Math.max(20, x.loss) : x.loss, ...m }),
      /** A checkmate that was not played is worth a look, however far ahead the child is. */ gone = x.line.mate === 1 && (x.grade === 'ok' || x.loss >= 11), h = new Chess(x.fen), prize = x.reply && x.best !== x.uci && !(x.reply.mate && x.reply.mate < 0) ? deed(h, x.reply.move) : null,
      /** So is a queen or a rook given away for nothing, even if the game was won anyway. */ dear = usual && !!prize && prize.gain - WORTH[deed(g, x.uci).took] > 4 && x.loss < 11 && before > 90;
    if ((x.loss >= 11 && before > 8) || gone || dear) {
      const S = x.reply ? slip(g, x.uci, h, L, usual ? x.reply : plain(x.reply), name) : null, D = S?.D ?? null, was = (!S?.dear && !!x.line.mate && x.line.mate > 0) || win || !D || S!.missed || (gift > 11 && after > 40 && S!.harm < 3);
      const weight = x.loss * (before > 95 && after > 80 ? 0.4 : before < 20 ? 0.5 : 1) + (x.line.mate === 1 ? 12 : 0) + (dear ? 14 : 0), after2 = win ? WINS[s.variant] ?? 'That wins the game.' : best?.text ?? 'That is calmer and stronger.';
      if (was) put({ kind: 'missed', weight, clear: !!best || win, title: 'A chance was hiding here', text: `Move ${no}. ${you} ${x.line.mate === 1 && !win ? 'But the king could be caught at once!' : win ? 'But you could win at once!' : gift > 11 ? `${name} had just made a slip, and there was something nice to find.` : 'There was something even better.'}`, arrows: [], marks: { [x.uci.slice(2, 4)]: 'look' }, ask: win ? 'You can win the game with one move here. Can you find it?' : clues(g, L)[0].text, tell: after2, tag: best?.tag, word: best?.word });
      else put({ kind: 'slip', weight, clear: !!best && RARE[best.tag] >= 3, title: (D!.tag === 'free' || D!.tag === 'take') && prize && prize.took > 1 ? `Oops, the ${NAME[prize.took]}!` : 'Here it got tricky', text: `Move ${no}. ${you} But look! ${D!.tell}`, arrows: D!.arrows, marks: D!.marks, ask: `What could you play instead? ${D!.tag === 'mate' || D!.tag === 'net' ? 'Think of your king.' : 'Think of your pieces.'}`, tell: after2, tag: D!.tag, word: D!.word });
    } else if (x.loss < 3) {
      const w: Word | null = win && i === ps.length - 1 ? { tag: 'mate', text: WON[s.variant] ?? 'That wins the game!', arrows: [x.uci.slice(0, 4) + ':good'] } : why(g, x.uci, x.best === x.uci ? L : null); if (!w && x.grade !== 'wow') return; const rare = w ? RARE[w.tag] : 3; if (w) saw.push(w.tag);
      const weight = rare * 3.2 + (gift > 11 ? gift / 2 : 0) + (x.grade === 'wow' ? 18 : 0) + (w?.tag === 'mate' ? 25 : 0) - (before > 97 && rare < 6 ? 8 : 0) + (rare < 3 ? -6 : 0);
      put({ kind: 'great', weight, title: x.grade === 'wow' ? 'A brave gift' : TITLE[w!.tag] ?? 'A great move', text: `Move ${no}. ${you} ${x.grade === 'wow' ? `You offered your ${NAME[deed(g, x.uci).piece]}, and it works!` : w!.text}`, arrows: w?.arrows ?? [], marks: { [x.uci.slice(2, 4)]: 'good' }, ask: 'Do you remember it? Play it once more!', tell: w?.text ?? 'What a brave move!', tag: w?.tag, word: w?.word });
    }
  });
  const by = (f: (m: Moment) => boolean) => all.filter(f).sort((a, b) => b.weight - a.weight), far = (L: Moment[], m: Moment) => L.every((x) => Math.abs(x.i - m.i) > 3), pick: Moment[] = [];
  const good = by((m) => m.kind === 'great'), bad = by((m) => m.kind !== 'great');
  // The worst slip always belongs into the story, and the best move from another part of the game, if there is one.
  if (bad[0]) pick.push(bad[0]); const star = good[0]?.tag === 'mate' ? good[0] : good.find((m) => far(pick, m)) ?? good[0]; if (star) pick.push(star);
  for (const m of [...bad.slice(1), ...good.filter((x) => x.weight > 6)]) if (pick.length < 3 && far(pick, m)) pick.push(m);
  if (!good.length && all.length < 3) for (const m of all) if (pick.length < 3 && !pick.includes(m)) pick.push(m);
  const moments = pick.sort((a, b) => a.i - b.i), my = ps.filter((x) => x.by === me), acc = accuracy(ps, me), castled = my.findIndex((x) => x.san.startsWith('O-O')), slips = my.filter((x) => x.loss >= 11), big = by((m) => m.kind === 'slip' || m.kind === 'missed');
  const mated = s.result === 'win' && s.reason === 'checkmate', has = (...t: Tag[]) => saw.some((x) => t.includes(x)), woke = my.slice(0, 10).filter((x) => /^[NB]/.test(x.san)).length;
  const well = mated && s.moves.length < 60 ? 'You went after the king and finished with checkmate.' : behind <= -5 && s.result !== 'loss' ? 'You were behind, and you never gave up. That is a champion\'s heart.' : has('fork') ? 'You found a fork! Two targets with one move.' : acc >= 85 && my.length > 9 && !all.some((m) => m.kind === 'slip' && m.loss < 11) && slips.length < (s.result === 'loss' ? 1 : 2) ? 'You played a very careful game. Hardly any slips!' : has('net', 'win', 'skewer', 'open', 'pin') ? 'You saw a trick that takes more than one move.' : has('stop') ? 'You looked at what the other side wanted, and stopped it.' : saw.filter((x) => x === 'free' || x === 'take').length > 1 ? 'You kept your eyes open and picked up pieces that nobody guarded.' : mated ? 'You brought the game home with checkmate.' : castled >= 0 && castled < 12 ? 'You castled early, so your king had a safe home.' : has('save') ? 'You saw that a piece was in danger, and you saved it.' : woke > 2 ? 'You brought your knights and bishops out to play.' : my.length > 24 ? 'You kept fighting for a long time. That makes you strong.' : 'You finished the game and looked back at it. That is how good players learn.';
  const worst = big[0], t = worst?.tag, T = (text: string, lesson?: string, gym?: string) => ({ text, lesson, gym });
  const next = s.reason === 'stalemate' && points(new Chess(fens[fens.length - 1]), me) > 3 ? T('When you are far ahead, leave the king one square to walk to. Then it is no stalemate.', 'stalemate', 'q')
    : s.reason === 'repetition' && points(new Chess(fens[fens.length - 1]), me) > 3 ? T('You were far ahead! When a position comes back a second time, play something new.', 'queenmate', 'q')
    : worst?.kind === 'missed' ? (t === 'mate' ? T('Look at every check. One of them could be checkmate!', 'mate') : t === 'net' ? T('When their king is in trouble, look for checks that leave him no squares.', 'matein2') : t === 'fork' ? T('Look for squares where one piece attacks two things.', 'fork') : t === 'pin' || t === 'skewer' ? T('Look for two of their pieces on one line.', t) : t === 'open' ? T('Look for a piece that hides behind another one.', 'discover') : t === 'free' || t === 'take' ? T('After each of their moves, ask: is something free now?', 'snack') : T('Before you move, look for a second good idea. Then choose.', 'threat'))
    : worst ? (t === 'mate' || t === 'net' ? T('Before you move, look at your king. Can somebody give check?', 'threat') : t === 'queen' ? T('Keep an eye on their pawns. Stop them before they get home.', 'square') : t === 'fork' ? T('Watch where their knights and queen can jump. They like two targets!', 'fork') : t === 'pin' || t === 'skewer' ? T('Try not to put your king or queen on one line with other pieces.', t) : T('Before you let go of a piece, ask: can anybody take it?', 'safe'))
    : usual && s.start === START && castled < 0 && my.length > 12 ? T('Castle in the first ten moves. Your king will thank you.', 'castling') : usual && s.start === START && woke < 2 && my.length > 8 ? T('Bring your knights and bishops out early. They are bored at home.', 'opening')
    : s.result === 'win' ? T(s.helped ? 'You are ready to win without any help. Try it!' : 'You are ready for a stronger friend.') : T('Play the same friend again. You know the tricks now!');
  return { opening, moments, chances: big.filter((m) => m.clear && m.loss >= 14).slice(0, 5), well, next };
}
/** Moves that are as good as the best one, for a moment that can be tried again. */
export function goodMoves(L: Line[]): string[] { const a = L[0]; if (!a) return []; return L.filter((x) => (a.mate && a.mate > 0 ? !!x.mate && x.mate > 0 && x.mate <= a.mate + (a.mate > 1 ? 1 : 0) : winPct(a.score) - winPct(x.score) < 5)).map((x) => x.move); }
/** Is this moment a fair puzzle? One clear idea, not many good moves, and a real difference. */
export const fair = (m: Moment, ok: string[]) => m.kind !== 'great' && ok.length > 0 && ok.length < (m.kind === 'slip' ? 3 : 4) && m.loss >= 14 && !!m.tag;
