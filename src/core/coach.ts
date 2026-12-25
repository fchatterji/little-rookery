// What Pip says about moves: a reason for praise, a question before the answer, hints that grow step by step. Only words and squares here; the engine gives the lines.
import { Chess, mFrom, type Color } from './chess';
import type { Line } from './engine';
import { asOther, at, deed, lineWins, list, loose, nameAt, points, takes, NAME, WORTH, type Deed } from './spot';

type Marks = Record<string, 'good' | 'bad' | 'look'>;
export type Tag = 'mate' | 'net' | 'free' | 'take' | 'swap' | 'gift' | 'fork' | 'pin' | 'skewer' | 'open' | 'save' | 'castle' | 'wake' | 'queen' | 'check' | 'centre' | 'win' | 'chase' | 'road' | 'king' | 'step' | 'room' | 'view' | 'stop';
export interface Word { tag: Tag; text: string; arrows: string[]; marks?: Marks; /** The entry in the word book. */ word?: string }
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const hit = (d: Deed, to: number[], how: string) => to.map((s) => at(d.to) + at(s) + how);

/** The same thing said in different words, so that it does not get dull. The same move always gets the same words. */
const one = (g: Chess, d: Deed, ...ways: string[]) => ways[(g.full + d.to) % ways.length];

/** In a game with other rules a line can win without checkmate, so it must not be told as one. */
export const plain = (l: Line): Line => (l.mate ? { ...l, mate: undefined, score: l.mate > 0 ? 2000 : -2000 } : l);
/** Can the side to move checkmate at once? */
export const matesNow = (g: Chess) => g.legal().some((m) => { g.make(m); const x = g.inCheck() && !g.legal().length; g.undo(); return x; });
/** Squares a piece can go to. */
const reach = (g: Chess, s: number) => { const h = g.b[s] >> 3 === g.turn ? g : asOther(g); return h.gen().filter((m) => mFrom(m) === s).length; };
const passed = (g: Chess, s: number) => { const c = g.b[s] >> 3; for (let q = 0; q < 64; q++) if (g.b[q] === (c ? 1 : 9) && Math.abs((q & 7) - (s & 7)) < 2 && (c ? q >> 3 < s >> 3 : q >> 3 > s >> 3)) return false; return true; };
/** How far a square is from the middle of the board. */
const middle = (s: number) => Math.abs((s & 7) - 3.5) + Math.abs((s >> 3) - 3.5);
const ending = (g: Chess) => g.b.reduce((n, x) => n + ((x & 7) > 1 && (x & 7) < 6 ? WORTH[x & 7] : 0), 0) <= 16;
/** The line really brings something, more than the pieces that are ahead already. */
const pays = (g: Chess, line: Line) => line.score - 100 * points(g, g.turn) >= 150;

/** Why a move is good, told to the child who can play it or has played it. `had` is what the other side wanted to do. Null when there is nothing special to say. */
export function why(g: Chess, u: string, line?: Line | null, had?: Danger | null): Word | null {
  const d = deed(g, u), p = NAME[d.piece], mv = u.slice(0, 4), h = new Chess(g.fen()); h.play(u); const big = Math.max(0, ...d.fork.map((s) => WORTH[h.b[s] & 7]));
  const say = (tag: Tag, text: string, arrows: string[] = [mv + ':good'], word?: string, marks?: Marks): Word => ({ tag, text, arrows, word, marks });
  if (d.mate) return say('mate', 'It is checkmate! The king has nowhere to go.', undefined, 'Checkmate');
  if (line?.mate && line.mate > 0 && line.mate < 5) return say('net', line.mate === 2 ? 'The king is caught. Next move can be checkmate.' : 'The king is caught. Checkmate is only a few moves away.', undefined, 'Checkmate');
  if (had?.tag === 'mate' && !matesNow(h)) return say('stop', 'It stops the checkmate. That was the most important thing!');
  if (d.promo === 5) return say('queen', 'The pawn becomes a queen.', undefined, 'Promotion');
  if (d.fork.length && (d.gain > 0 || big > WORTH[d.piece] || d.check)) return say('fork', `The ${p} attacks ${list(h, d.fork, 'the')} at the same time. That is a fork!`, hit(d, d.fork.slice(0, 3), ':good'), 'Fork');
  if (d.took && d.free && d.gain > 0) return say('free', d.took === 1 ? one(g, d, 'That pawn had no guard. A free snack!', 'Nobody guarded that pawn. Yum!') : one(g, d, `The ${NAME[d.took]} had no guard. That one is free!`, `Nobody guarded the ${NAME[d.took]}. Snap!`), undefined, 'Hanging piece');
  if (d.took && d.gain > 0) return say('take', WORTH[d.took] > WORTH[d.piece] ? `A ${NAME[d.took]} is worth more than a ${p}. A very good swap!` : `You win a ${NAME[d.took]}, and it is safe.`, undefined, 'Trade');
  if (d.skewer) return say('skewer', `The ${nameAt(h, d.skewer[0])} must step away, and then the ${nameAt(h, d.skewer[1])} behind it falls.`, hit(d, [d.skewer[1]], ':good'), 'Skewer');
  if (d.pin) return say('pin', `The ${nameAt(h, d.pin[0])} is stuck. ${(h.b[d.pin[1]] & 7) === 6 ? 'It must stay in front of the king.' : `If it moves, you take the ${nameAt(h, d.pin[1])} behind it.`}`, hit(d, [d.pin[1]], ':good'), 'Pin');
  if (d.open && WORTH[h.b[d.open[1]] & 7] > 3) return say('open', `The ${p} steps away, and now the ${nameAt(h, d.open[0])} behind it attacks the ${nameAt(h, d.open[1])}.`, [mv + ':good', at(d.open[0]) + at(d.open[1]) + ':good'], 'Discovered attack');
  if (d.saved !== null) return say('save', one(g, d, `Your ${nameAt(h, d.saved)} was in danger, and now it is safe.`, `Your ${nameAt(h, d.saved)} was in trouble. Not any more!`), d.ran ? undefined : [mv + ':good', at(d.to) + at(d.saved) + ':good'].filter((x) => x.slice(0, 2) !== x.slice(2, 4)));
  const w = line && pays(g, line) ? lineWins(g, line.pv) : null;
  if (w && w.won >= 2 && w.first && w.first.at > 0) return say('win', `It takes a few moves, but this wins a ${NAME[w.first.k]}.`);
  if (d.castle) return say('castle', one(g, d, 'The king is safe now, and the rook wakes up.', 'The king is in his house, and the rook comes out of the corner.'), undefined, 'Castling');
  // In a game that is lost or won anyway nearly every move does no harm. A gift is only good when it is the best move.
  if (d.took && d.gain < 0 && !d.back) return !line ? null : say('gift', `You give a ${p} for a ${NAME[d.took]}. That is brave, and here it is worth it!`);
  if (d.took) return say('swap', d.back ? one(g, d, 'You take back. Now it is fair again.', 'You take back. That is only fair.', 'They took one, and you take one too.') : one(g, d, `A ${NAME[d.took]} for a ${p}. That is a fair trade.`, `You trade a ${p} for a ${NAME[d.took]}. That is fair.`), undefined, 'Trade');
  if (d.wakes) return say('wake', one(g, d, `The ${p} comes out to play. The more friends, the better.`, `Good morning, ${p}! Now it can help the others.`, `The ${p} leaves home and joins the game.`), undefined, 'Development');
  if (d.piece === 1 && [27, 28, 35, 36].includes(d.to) && g.full < 8 && g.king[0] >= 0) return say('centre', one(g, d, 'A pawn in the middle makes room for everybody.', 'The middle of the board is a good place for a pawn.'), undefined, 'Centre');
  const o = (1 - g.turn) as Color, prey = [...h.b.keys()].filter((s) => h.b[s] && h.b[s] >> 3 === o && (h.b[s] & 7) !== 6 && WORTH[h.b[s] & 7] > WORTH[d.piece] && h.attackers(s, g.turn).includes(d.to));
  if (prey.length && !takes(h, d.to)) return say('chase', one(g, d, `It chases the ${nameAt(h, prey[0])} away.`, `It attacks the ${nameAt(h, prey[0])}, so they have to do something.`), [mv + ':good', at(d.to) + at(prey[0]) + ':good'], 'Attack');
  if (d.check) return say('check', one(g, d, 'It gives check, so they must answer you.', 'Check! They have to look after their king first.'), undefined, 'Check');
  if (d.piece === 1 && passed(h, d.to) && (g.turn ? d.to >> 3 < 4 : d.to >> 3 > 3)) return say('step', 'One step closer to becoming a queen.', undefined, 'Passed pawn');
  const home = g.turn * 7; if (d.piece === 1 && g.full < 15) for (const s of [home * 8 + 2, home * 8 + 5]) if ((g.b[s] & 7) === 3 && g.b[s] >> 3 === g.turn && !reach(g, s) && reach(h, s)) return say('room', 'Now the bishop has room to come out.', undefined, 'Development');
  if (d.piece === 4 && ![...h.b].some((x, s) => (x & 7) === 1 && (s & 7) === (d.to & 7)) && [...h.b].filter((x) => (x & 7) === 1).length > 4) return say('road', 'A rook loves a road without pawns.', undefined, 'Open file');
  if (d.piece === 6 && ending(g) && !g.inCheck() && middle(d.to) < middle(d.from)) return say('king', 'In the endgame the king is a fighter. He walks into the middle.', undefined, 'Endgame');
  if (d.piece > 1 && d.piece < 6 && reach(h, d.to) >= reach(g, d.from) + 3) return say('view', one(g, d, `From there the ${p} can reach many more squares.`, `The ${p} has a much better view from there.`));
  return null;
}
/** Is this move worth a word of praise? The bigger the number, the rarer the thing. */
export const RARE: Record<Tag, number> = { mate: 9, net: 6, fork: 6, skewer: 6, pin: 5, open: 6, win: 5, queen: 5, free: 4, take: 4, save: 4, castle: 4, gift: 5, swap: 1, wake: 2, centre: 1, check: 1, chase: 3, stop: 8, road: 2, king: 2, step: 2, room: 1, view: 1 };

export interface Danger { tag: Tag; /** A question that lets the child look first. */ ask: string; tell: string; arrows: string[]; marks: Marks; word?: string }
/** What the other side can do now. `g` is the position with the other side to move, `line` its best answer, `who` its name. */
export function danger(g: Chess, line: Line, who: string): Danger | null {
  const u = line.move; if (g.find(u) === undefined) return null; const d = deed(g, u), p = NAME[d.piece], mv = u.slice(0, 4) + ':bad', k = g.king[1 - g.turn], me = (1 - g.turn) as Color, h = new Chess(g.fen()); h.play(u);
  const safe = [`Are all your pieces safe? Look at what ${who} can take.`, 'One of your pieces is in danger. Can you see which one?', `What would ${who} like to take now?`][g.full % 3], king: Marks = k >= 0 ? { [at(k)]: 'bad' } : {};
  if (d.mate) return { tag: 'mate', ask: 'Look at your king. Can somebody checkmate him now?', tell: `The ${p} can go to ${at(d.to)}. That would be checkmate!`, arrows: [mv], marks: king, word: 'Checkmate' };
  if (line.mate && line.mate > 0) return { tag: 'net', ask: ['Look at your king. Is he safe there?', 'Look at the squares around your king. Who is coming closer?'][g.full % 2], tell: `The ${p} goes to ${at(d.to)}, and ${who} can checkmate you in ${line.mate} moves.`, arrows: [mv], marks: king, word: 'Checkmate' };
  if (d.took && d.gain >= 1) {
    const v = NAME[d.took], more = WORTH[d.took] - WORTH[d.piece];
    return { tag: d.free ? 'free' : 'take', ask: safe, tell: d.free ? `The ${p} on ${at(d.from)} can take your ${v}. Nobody guards it.` : more > 0 ? `The ${p} can take your ${v}. You can take back, but a ${v} is worth more than a ${p}.` : `Your ${v} on ${at(d.to)} has more attackers than guards.`, arrows: [mv], marks: { [at(d.to)]: 'bad' }, word: 'Hanging piece' };
  }
  if (d.fork.length) return { tag: 'fork', ask: `Where can the ${p} go next? Look for a trick.`, tell: `The ${p} can go to ${at(d.to)} and attack ${list(h, d.fork, 'your')} at once. You can save only one.`, arrows: [mv, ...hit(d, d.fork.slice(0, 2), ':bad')], marks: Object.fromEntries(d.fork.slice(0, 3).map((s) => [at(s), 'bad'])), word: 'Fork' };
  if (d.promo === 5) return { tag: 'queen', ask: 'Look at the pawns. Is one of them nearly home?', tell: 'The pawn is about to become a queen.', arrows: [mv], marks: {}, word: 'Promotion' };
  if (d.skewer) return { tag: 'skewer', ask: 'Do two of your pieces stand on one line?', tell: `The ${p} attacks your ${nameAt(h, d.skewer[0])}. When it steps away, your ${nameAt(h, d.skewer[1])} is lost.`, arrows: [mv, ...hit(d, [d.skewer[1]], ':bad')], marks: { [at(d.skewer[1])]: 'bad' }, word: 'Skewer' };
  if (d.pin) return { tag: 'pin', ask: 'Do two of your pieces stand on one line?', tell: `The ${p} comes to ${at(d.to)}, and your ${nameAt(h, d.pin[0])} is stuck in front of your ${nameAt(h, d.pin[1])}.`, arrows: [mv, ...hit(d, [d.pin[1]], ':bad')], marks: { [at(d.pin[0])]: 'bad' }, word: 'Pin' };
  const w = lineWins(g, line.pv); if (w.won >= 2 && w.first && pays(g, line)) { const s = w.first.s, there = g.b[s] && g.b[s] >> 3 === me; return { tag: 'win', ask: safe, tell: `${who} starts with the ${p} to ${at(d.to)}, and soon your ${NAME[w.first.k]} is lost.`, arrows: [mv], marks: there ? { [at(s)]: 'bad' } : {} }; }
  return null;
}
/** What a move gave away, in points: the win that was there before it, and what the other side can do now. The bigger of the two is what the child should hear about. */
export interface Slip { missed: boolean; gain: number; harm: number; /** A rook or a queen falls at once, and not as a gift that ends in checkmate. */ dear: boolean; D: Danger | null }
export function slip(before: Chess, u: string, after: Chess, best: Line, reply: Line, who: string): Slip {
  // What falls at once counts more than what falls later. The words for a danger name what can be taken now, so only that counts there.
  const D = danger(after, reply, who), now = (g: Chess, l: Line) => deed(g, l.move).gain, won = (g: Chess, l: Line) => (l.mate && l.mate > 0 ? 100 - l.mate : Math.max(now(g, l), 0.75 * lineWins(g, l.pv).won)), took = WORTH[deed(before, u).took];
  const gain = won(before, best), harm = (D && (D.tag === 'free' || D.tag === 'take') ? now(after, reply) : won(after, reply)) - took, dear = !!D && best.mate !== 1 && !(reply.mate && reply.mate < 0) && now(after, reply) - took > 4; return { missed: !D || (!dear && gain > Math.max(harm, 0)), gain, harm, dear, D };
}
/** Far ahead, and nothing left to take: what next? Many children win a lot of pieces and then walk around. */
export function plan(g: Chess): { text: string; marks: Marks } {
  const c = g.turn, all = [...g.b.keys()].filter((s) => g.b[s]), mine = (k: number) => all.filter((s) => g.b[s] === k + c * 8), foes = all.filter((s) => g.b[s] >> 3 !== c && (g.b[s] & 7) > 1 && (g.b[s] & 7) < 6).length, look = (...s: number[]): Marks => Object.fromEntries(s.map((x) => [at(x), 'look']));
  const Q = mine(5), R = mine(4), big = [...Q, ...R], far = (s: number) => (c ? 7 - (s >> 3) : s >> 3), run = mine(1).filter((s) => passed(g, s)).sort((a, b) => far(b) - far(a))[0];
  if (foes > 2) return { text: 'You are far ahead! Look for things you can take safely. When it is fair, trade. Then fewer of them are left to bother you.', marks: {} };
  if (big.length > 1) return { text: `You are far ahead. Now catch the king! Your ${nameAt(g, big[0])} and your ${nameAt(g, big[1])} can climb like a ladder: one shuts a row, the other gives check.`, marks: look(big[0], big[1]) };
  if (!Q.length && run !== undefined) return { text: 'You are far ahead. This pawn has a free road. Bring it home, and you have a new queen!', marks: look(run) };
  if (big.length) return { text: `You are far ahead. Now catch the king! Your ${nameAt(g, big[0])} makes his room smaller, and your king comes to help. Leave him one square until the very end.`, marks: look(big[0], g.king[c]) };
  return { text: 'You are far ahead. Bring your king and your pieces closer to their king, all together.', marks: look(g.king[c]) };
}
/** Something the other side wants to do next, seen before the child moves: a mate, or a piece that is in danger. `line` is their best move if the child did nothing. */
export function threat(g: Chess, line: Line | undefined, who: string): Danger | null {
  if (!line || g.inCheck()) return null; const h = asOther(g), z = danger(h, line, who); if (!z) return null;
  if (z.tag === 'mate' || (z.tag === 'net' && line.mate! < 4)) return z;
  if (!['free', 'take'].includes(z.tag)) return null; const l = loose(g, g.turn)[0]; return l && l.gain >= 2 && deed(h, line.move).gain >= 2 ? z : null;
}

export interface Clue { text: string; marks?: Marks; arrows?: string[] }
/** Three clues that grow: something to look for, the piece, the move with its reason. */
export function clues(g: Chess, best: Line, had?: Danger | null): Clue[] {
  const u = best.move, d = deed(g, u), w = why(g, u, best, had), p = NAME[d.piece], from = at(d.from), tag = w?.tag, bad = loose(g, g.turn).find((x) => x.gain > 1);
  const look = g.inCheck() ? 'You are in check. Can the king step away? Can a friend stand in between? Can you take the attacker?'
    : tag === 'mate' ? 'One move ends the game. Look at every check!'
    : tag === 'net' ? (d.check ? 'Their king is in trouble. Which check leaves him the fewest squares?' : 'Their king is nearly caught. Which quiet move shuts the last door?')
    : tag === 'stop' ? 'What would they like to do next? Stop that first!'
    : tag === 'free' ? 'One of their pieces has no guard. Can you see which one?'
    : tag === 'take' ? 'Something can be taken here. Count who guards it, then count who attacks it.'
    : tag === 'fork' ? `Can one of your pieces attack two things at once?`
    : tag === 'skewer' || tag === 'pin' ? 'Two of their pieces stand on one line. Who can use that?'
    : tag === 'open' ? 'One of your pieces stands in the way of another. Move it with a purpose!'
    : tag === 'queen' ? 'One of your pawns is nearly home.'
    : tag === 'save' || bad ? 'One of your pieces is in danger. Which one?'
    : tag === 'castle' ? 'Your king is still in the middle. Do you know the special move that hides him?'
    : tag === 'wake' ? one(g, d, 'Which of your knights and bishops are still asleep at home?', 'Somebody at home would like to come out and play. Who?')
    : tag === 'centre' ? 'Who would like to stand in the middle of the board?'
    : tag === 'win' ? (d.check ? 'There is a trick here that takes a few moves. Start with a check!' : 'There is a trick here that takes a few moves. Which move makes the biggest trouble?')
    : tag === 'chase' ? 'One of their pieces does not like to be attacked. Who can chase it?'
    : tag === 'room' ? 'A bishop at home would like to come out. Who stands in the way?'
    : tag === 'step' ? 'One of your pawns has a free road. Do you see it?'
    : tag === 'king' ? 'Not many pieces are left. Now the king can help!'
    : tag === 'road' ? 'Rooks love roads without pawns. Is there one?'
    : tag === 'gift' ? 'Is there something brave you can do? Sometimes a gift is worth it.'
    : tag === 'swap' ? 'You can trade a piece here. Is it a fair trade?'
    : points(g, g.turn) >= 5 ? 'You have more pieces. Look for a safe move that brings another friend to help.'
    : one(g, d, 'Which of your pieces has the least to do? Find it a better place.', 'Look at all your pieces. Who would like a better square?');
  return [{ text: look }, { text: `Look at your ${p} on ${from}. ${d.took ? 'It can take something.' : d.check ? 'It can give check.' : d.castle ? 'He can hop to safety.' : 'Where would it like to go?'}`, marks: { [from]: 'look' } },
    { text: `${d.castle ? 'Castle!' : `${cap(p)} ${d.took ? `takes on` : 'to'} ${at(d.to)}.`} ${w ? w.text : one(g, d, 'That is a good and quiet move.', 'A calm, strong move.')}`, arrows: [u.slice(0, 4)], marks: w?.marks }];
}
/** Words for a question about a move that was not found: a win that was left on the board. */
export function missedAsk(tag: Tag | undefined): string {
  return tag === 'mate' ? 'Hold on, there was a checkmate! Want to look for it?' : tag === 'net' ? 'Their king was in big trouble. Want to look again?' : tag === 'fork' ? 'One of your pieces could attack two things at once. Want to look again?' : tag === 'free' || tag === 'take' ? 'There was something nice to take. Want to look again?' : tag === 'queen' ? 'One of your pawns could become a queen. Want to look again?' : tag === 'pin' || tag === 'skewer' || tag === 'open' || tag === 'win' ? 'There was a clever trick here. Want to look for it?' : 'You can do even better here. Want to look again?';
}
