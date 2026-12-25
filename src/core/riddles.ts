// Riddles: questions about a position that ask for something else than the best move. scripts/riddles.ts makes them from the puzzle library, tests/riddles.test.ts checks them.
import type { Step, Mark } from '../content/lesson-types';
import { Chess, mFrom, mTo, mFlags, F_CAP, sqOf, sqName, type Color } from './chess';
import { whyNot, whyRight, NAMES } from './explain';

/** One line of the file: !kind|rating|position|data. What the data is depends on the kind. */
export interface Riddle { id: string; kind: RiddleKind; rating: number; fen: string; data: string }
export type RiddleKind = 'run' | 'guard' | 'loose' | 'army' | 'pic' | 'last' | 'checks' | 'trap' | 'two' | 'want' | 'save' | 'few';
export interface Kind { name: string; icon: string; who: string; about: string; /** The rank whose lessons cover what is asked. */ rank: number }
export const KINDS: Record<RiddleKind, Kind> = {
  run: { name: 'Run, king, run!', icon: 'map', who: 'dot', about: 'Where can the king go?', rank: 0 },
  loose: { name: 'Nobody at home', icon: 'search', who: 'waffles', about: 'Find everything you can take for free.', rank: 0 },
  guard: { name: 'Bodyguards', icon: 'shield', who: 'bramble', about: 'Who is guarding this piece?', rank: 0 },
  army: { name: 'Two armies', icon: 'chart', who: 'quill', about: 'Which side has more points?', rank: 1 },
  pic: { name: 'Spot the mate', icon: 'board', who: 'otis', about: 'Only one picture shows checkmate.', rank: 1 },
  last: { name: 'The missing piece', icon: 'puzzle', who: 'maple', about: 'Put the last piece down for checkmate.', rank: 1 },
  checks: { name: 'Count the checks', icon: 'bell', who: 'fizz', about: 'How many checks can you give?', rank: 1 },
  trap: { name: 'Snack or trap?', icon: 'gift', who: 'marzipan', about: 'Is it safe to take?', rank: 1 },
  two: { name: 'This way or that way', icon: 'flip', who: 'ziggy', about: 'Two moves. Which one is better?', rank: 1 },
  want: { name: 'What does Sable want?', icon: 'eye', who: 'sable', about: 'Guess the plan of the other side.', rank: 1 },
  save: { name: 'To the rescue', icon: 'heart', who: 'tumble', about: 'One of your pieces is in danger.', rank: 1 },
  few: { name: 'The quick chase', icon: 'bolt', who: 'juniper', about: 'Checkmate in as few moves as you can.', rank: 2 },
};
export const RIDDLES = Object.keys(KINDS) as RiddleKind[];

const who = (c: Color) => (c ? 'black' : 'white'), up = (t: string) => t[0].toUpperCase() + t.slice(1), V = [0, 1, 3, 3, 5, 9, 0];
/** A question with buttons under the board. The first option is right. After an answer the board can show more. */
export interface Ask { t: 'ask'; text: string; who: string; fen: string; flip: boolean; hint: string; options: string[]; why: string; arrows?: string[]; after?: string[]; marks?: Record<string, Mark>; /** Keep the options in this order instead of mixing them. */ order?: number[]; /** The child may also play one of these moves on the board, in the order of the options. */ play?: string[]; /** For each wrong option: what to say, and moves that show it. */ no?: { say: string; moves?: string[] }[]; /** Moves that show the right answer. */ show?: string[] }
export type Question = Ask | Step;

/** How the king could still get out of a check, in words. */
export function wayOut(fen: string): string {
  const g = new Chess(fen), K = g.king[g.turn], L = g.legal(), m = L.find((x) => mFrom(x) === K) ?? L.find((x) => mFlags(x) & F_CAP) ?? L[0]; if (m === undefined) return 'Checkmate!';
  const it = NAMES[g.b[mFrom(m)] & 7]; return mFrom(m) === K ? `Here the king can still go to ${sqName(mTo(m))}.` : mFlags(m) & F_CAP ? `Here the ${it} can still take the piece that gives check.` : `Here the ${it} can still step in between.`;
}
/** The points of both sides, and what one side has more than the other. */
export function armies(fen: string) {
  const g = new Chess(fen), n = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]]; for (const p of g.b) if (p) n[p >> 3][p & 7]++;
  const sum = n.map((a) => a.reduce((s, x, k) => s + x * V[k], 0)), more = [0, 1].map((c) => [5, 4, 3, 2, 1].flatMap((k) => { const d = n[c][k] - n[1 - c][k]; return d > 0 ? [`${d > 1 ? ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][d] : 'one'} ${d > 1 ? NAMES[k] + 's' : NAMES[k]}`] : []; }));
  return { sum, more };
}
const list = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
/** Every move of the side to move that gives check. */
export function checksIn(fen: string): string[] { const g = new Chess(fen); return g.legal().filter((m) => { g.make(m); const c = g.inCheck(); g.undo(); return c; }).map((m) => g.uci(m)); }
/** Can the side to move give checkmate in at most `n` moves, whatever the other side does? `first` is tried first. */
export function mateIn(g: Chess, n: number, first?: string): boolean {
  if (n < 1) return false; const L = g.legal(), m0 = first && g.find(first); if (m0) L.unshift(m0);
  for (const m of L) {
    g.make(m); const check = g.inCheck(); if (n === 1 && !check) { g.undo(); continue; } const R = g.legal(); let good = R.length ? n > 1 : check;
    for (const r of R) { if (!good) break; g.make(r); good = mateIn(g, n - 1); g.undo(); } g.undo(); if (good) return true;
  }
  return false;
}
const say = (g: Chess, u: string) => { const m = g.find(u)!, k = NAMES[g.b[mFrom(m)] & 7]; return mFlags(m) & F_CAP ? `${up(k)} takes ${NAMES[g.b[mTo(m)] & 7] || 'pawn'} on ${sqName(mTo(m))}` : `${up(k)} to ${sqName(mTo(m))}`; };

/** Turns a riddle into something the screen can ask. */
export function build(r: Riddle): Question {
  const g = new Chess(r.fen), me = g.turn, flip = me === 1, w = KINDS[r.kind].who, d = r.data.split(';'), base = { fen: r.fen, flip, who: w }, them = who((1 - me) as Color);
  switch (r.kind) {
    case 'run': return { ...base, t: 'tap', text: `The ${who(me)} king is in check! Tap every square he can run to.`, ask: { moves: sqName(g.king[me]) }, hint: 'He goes one step at a time, and never to a square that is attacked.', praise: 'Yes! Those are all his ways out.' };
    case 'loose': return { ...base, t: 'tap', text: `Can I have that one? Tap every ${them} piece that ${who(me)} can take for free.`, ask: { squares: d }, hint: 'Can you take it? And would somebody take back?', praise: d.length > 1 ? 'Yum! Nobody was guarding those.' : 'Yum! Nobody was guarding that one.' };
    case 'guard': return { ...base, t: 'tap', text: `Look at the ${NAMES[g.b[sqOf(d[0])] & 7]} on ${d[0]}. Tap every ${who((g.b[sqOf(d[0])] >> 3) as Color)} piece that guards it.`, marks: { [d[0]]: 'look' }, ask: { squares: d.slice(1) }, hint: 'If somebody takes it, who could take back?', praise: d.length > 2 ? 'Good work! That is a solid wall.' : 'Right! It has just one guard.' };
    case 'army': {
      const { sum, more } = armies(r.fen), a = sum[0] === sum[1] ? 2 : sum[0] > sum[1] ? 0 : 1, names = ['White', 'Black', 'Both the same'], rest = [0, 1, 2].filter((x) => x !== a);
      const extra = !more[0].length && !more[1].length ? 'Both sides have exactly the same pieces.' : more[0].length && more[1].length ? `White has ${list(more[0])} more, black has ${list(more[1])} more.` : `${more[0].length ? 'White' : 'Black'} has ${list(more[0].length ? more[0] : more[1])} more.`;
      return { ...base, flip: false, t: 'ask', text: 'Two armies! Which side has more points? Pawn 1, knight 3, bishop 3, rook 5, queen 9.', options: [names[a], ...rest.map((x) => names[x])], order: [0, 1, 2].map((x) => [a, ...rest].indexOf(x)), hint: 'Cross out pairs in your head: a rook for a rook, a pawn for a pawn. What is left over?', why: `${extra} White has ${sum[0]} points, black has ${sum[1]}.`, no: rest.map(() => ({ say: 'Count again, one kind of piece at a time.' })) };
    }
    case 'pic': return { t: 'boards', who: w, flip, text: `The ${who(me)} king is in check on every picture. On which one is it checkmate?`, boards: [r.fen, ...d], why: 'There he cannot move away, nothing can step in between, and nobody can take the piece that gives check.', no: d.map(wayOut) };
    case 'last': return { ...base, t: 'place', piece: d[0], aim: 'mate', text: `One piece fell off the board! Put the ${who(me)} ${NAMES['.PNBRQK..pnbrqk'.indexOf(d[0]) & 7]} back so that it is checkmate.`, hint: `Where can the ${them} king go? Those squares must be covered too.`, praise: 'Checkmate! It fits perfectly.' };
    case 'checks': {
      const c = checksIn(r.fen), n = c.length, o = [n, ...d.map(Number)], by = [...o.keys()].sort((a, b) => o[a] - o[b]);
      return { ...base, t: 'ask', text: `En garde! How many different moves give check for ${who(me)}?`, options: o.map(String), order: by, hint: 'Go through your pieces one by one. Look at captures too.', why: n === 1 ? 'There is only one. The arrow shows it.' : `There are ${n}. The arrows show them all.`, after: c.map((u) => u.slice(0, 4) + ':good'), no: d.map((x) => ({ say: +x < n ? 'There are more. Did you try every piece?' : 'Not so many. Does each one really reach the king?' })) };
    }
    case 'trap': {
      const u = d[1], safe = d[0] === 'y', m = g.find(u)!, it = NAMES[g.b[mFrom(m)] & 7], food = NAMES[g.b[mTo(m)] & 7], slip = safe ? null : whyNot(g, u);
      const good = whyRight(g, [u])?.say ?? `The ${it} can take the ${food}, and nothing bad happens.`, bad = slip?.say ?? 'Something bigger would be lost.';
      return { ...base, t: 'ask', text: `A tasty ${food} on ${sqName(mTo(m))}! May your ${it} take it, or is it a trap?`, arrows: [u.slice(0, 4)], options: safe ? ['Yes, take it!', 'No, it is a trap!'] : ['No, it is a trap!', 'Yes, take it!'], order: safe ? [0, 1] : [1, 0], hint: `Who could take your ${it} there? And what are you leaving behind?`, why: safe ? good : bad, show: safe ? [u] : slip ? [u, slip.reply] : [u], no: [safe ? { say: `Look again. ${good}`, moves: [u] } : { say: bad, moves: slip ? [u, slip.reply] : [u] }] };
    }
    case 'two': {
      const line = d[0].split(' '), slip = whyNot(g, d[1], { want: line[0] }), w2 = whyRight(g, line);
      return { ...base, t: 'ask', text: `Hop here or hop there? Which move is better for ${who(me)}?`, play: [line[0], d[1]], arrows: [line[0].slice(0, 4), d[1].slice(0, 4)], options: [say(g, line[0]), say(g, d[1])], hint: 'Try both in your head. What would the other side do next?', why: w2?.say ?? 'That one was much better.', show: line, no: [{ say: slip?.say ?? 'That one brings nothing.', moves: slip ? [d[1], slip.reply] : [d[1]] }] };
    }
    case 'want': return d[0] === 'mate'
      ? { ...base, t: 'tap', text: `I have a plan. If it were my turn, I would give checkmate in one move! On which square? I play ${them}.`, ask: { squares: [d[1]] }, hint: `Look at your ${who(me)} king. Which ${them} piece can come close and is protected there?`, praise: 'You saw through me! Now you can stop it.' }
      : { ...base, t: 'tap', text: `I play ${them}, and I am hungry. Which of your ${who(me)} pieces do I want to take next?`, ask: { squares: [d[1]] }, hint: `Which ${who(me)} piece is attacked, and has no guard or is worth more than what attacks it?`, praise: 'Clever. You see what I see. Now you can save it.' };
    case 'save': return { ...base, t: 'move', ok: d.slice(1), text: `Oh no, your ${NAMES[g.b[sqOf(d[0])] & 7]} on ${d[0]} is in danger! Find a move that saves the day.`, hint: 'You can run away, guard it, take the attacker, or do something even bigger.', praise: 'Phew! Safe again. Thank you!' };
    case 'few': return { ...base, t: 'play', goal: 'mate', max: +d[0] + 6, text: `Quick, catch the ${them} king! It can be done in ${+d[0] === 1 ? 'one move' : `${d[0]} moves`}.`, hint: 'Look at the checks first, and count where the king can run.' };
  }
}
