// What a parent should know about the last weeks, worked out from one profile. Nothing is drawn here, so that a test can read every sentence.
// It has to be true: a sentence is only there when there is enough behind it, and it says so when there is not.
import { Chess } from './chess';
import { why } from './coach';
import { inWords } from './story';
import { nextLesson, nextTest, playLink, suggested } from './pace';
import type { Puzzle } from './library';
import { BOTS, botById } from '../content/bots';
import { dareById } from '../content/dares';
import { LESSONS, RANKS, lessonById } from '../content/lessons';
import { LESSON_PLAIN, PLAIN, TAG_PLAIN } from '../content/plain';
import { THEMES } from '../content/themes';
import { today, type Profile } from '../state/store';

export interface Fact { b: string; t: string }
export interface Example { fen: string; u: string; flip: boolean; head: string; text: string; code?: string; /** What the child reads about it. */ pip?: string }
export interface Tip { b: string; t: string; /** A question that needs no chess. */ ask: string; to: string; go: string }
export interface Week { name: string; mins: number; what: string }
export interface Tale { early: boolean; now: string; stands: string; learned: { t: string; list: Fact[] }; well: Fact[]; hard: Fact[]; example: Example | null; tips: Tip[]; weeks: Week[]; trend: string }

const DAY = 864e5, back = (now: number, n: number) => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
export const dayName = (d: Date | number) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
const n = (k: number, one: string, many = one + 's') => `${k} ${k === 1 ? one : many}`;
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const time = (m: number) => (m < 1 ? 'less than a minute' : m < 100 ? n(m, 'minute') : `${n(Math.floor(m / 60), 'hour')}${m % 60 >= 5 ? ` and ${n(m % 60, 'minute')}` : ''}`);
const mean = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
const lessonPlain = (l: { id: string; about: string }) => LESSON_PLAIN[l.id] ?? `${l.about}${/[.!?]$/.test(l.about) ? '' : '.'}`;
const low = (t: string) => t[0].toLowerCase() + t.slice(1);

/** The tricks with enough tries to say something, the best first. */
export const tricks = (p: Profile) => Object.entries(p.themes).filter(([c, v]) => PLAIN[c] && v[1] >= 5).map(([c, [ok, all]]) => ({ c, ok, all, r: ok / all })).sort((a, b) => b.r - a.r || b.all - a.all);
const weakest = (p: Profile) => tricks(p).filter((x) => x.r < 0.6).pop();

/** A move in words for somebody who does not know the names of the squares: the arrow shows them. */
const move = (g: Chess, u: string) => { const w = inWords(g, u); return w === 'castles' ? 'the king hides in the corner, which is called castling' : `the ${w}`; };
/** From the child's own games, if there is one that is not too old. */
export function ownExample(p: Profile, now = Date.now()): Example | null {
  const x = p.mine.find((m) => now - m.date < 60 * DAY); if (!x) return null;
  const g = new Chess(x.fen), black = g.turn === 1, code = TAG_PLAIN[why(g, x.ok[0])?.tag ?? ''];
  return { fen: x.fen, u: x.ok[0], flip: black, code, head: `From the game against ${botById(x.bot).name} on ${dayName(x.date)}`, text: `${p.name} had the ${black ? 'black' : 'white'} pieces and played something else. The arrow shows the better move: ${move(g, x.ok[0])}. ${code ? PLAIN[code].is : ''}`.trim(), pip: x.tell };
}
/** Else a puzzle that was not solved at the first try, about the weakest trick if there is one. */
export function puzzleExample(p: Profile, all: Puzzle[]): Example | null {
  const w = weakest(p)?.c, code = (x: Puzzle) => [...x.themes].find((c) => PLAIN[c]), x = all.find((y) => w && y.themes.includes(w)) ?? all.find(code); if (!x) return null;
  const g = new Chess(x.fen); g.play(x.moves[0]); const c = w && x.themes.includes(w) ? w : code(x)!, black = g.turn === 1;
  return { fen: g.fen(), u: x.moves[1], flip: black, code: c, head: 'From a puzzle that did not work at the first try', text: `${black ? 'Black' : 'White'} moves. The arrow shows the answer: ${move(g, x.moves[1])}. ${PLAIN[c].is}` };
}

export function weeksOf(p: Profile, now = Date.now(), max = 6): Week[] {
  const first = Object.keys(p.days).sort()[0], out: Week[] = [];
  for (let w = 0; w < max; w++) {
    const days = Array.from({ length: 7 }, (_, i) => today(back(now, w * 7 + i))); if (!first || days[0] < first) break;
    const sum = (k: 'sec' | 'lessons' | 'puzzles' | 'games') => days.reduce((m, d) => m + (p.days[d]?.[k] ?? 0), 0), mins = Math.round(sum('sec') / 60);
    const what = [[sum('lessons'), 'lesson'], [sum('puzzles'), 'puzzle'], [sum('games'), 'game']].filter(([k]) => k).map(([k, t]) => n(k as number, t as string));
    out.push({ name: w === 0 ? 'Last 7 days' : w === 1 ? 'The week before' : `From ${back(now, w * 7 + 6).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`, mins, what: list(what) || (mins ? 'A look around' : 'A break') });
  }
  return out;
}

export function reportOf(p: Profile, example: Example | null, now = Date.now()): Tale {
  const N = p.name, weeks = weeksOf(p, now), days = Array.from({ length: 7 }, (_, i) => p.days[today(back(now, i))]).filter((d) => d && d.sec + d.puzzles + d.lessons + d.games + d.training > 0).length;
  const done = Object.keys(p.lessons).filter(lessonById), early = done.length < 2 && p.tried < 15 && p.games.length < 2;
  const seven = weeks[0], did = seven && seven.what !== 'A break' && seven.what !== 'A look around' ? seven.what : '';
  const nowText = days ? `${N} played on ${days === 7 ? 'every one' : days} of the last 7 days, ${time(seven.mins)} in all${did ? `: ${did}` : ''}.` : Object.keys(p.days).length ? `${N} did not play in the last 7 days. A break is fine. Everything is still here.` : `${N} has not started yet.`;
  const t = nextTest(p), stands = t < 0 ? `${N} has passed every test of the lessons.` : `${N} is in the group "${RANKS[t].name}" now. It is about this: ${low(RANKS[t].about)}.`;

  // ---- learned lately ----
  const fresh = Object.entries(p.learned).filter(([id, d]) => lessonById(id) && p.lessons[id] && d >= today(back(now, 20))).reverse().sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0));
  const fact = (id: string, d?: string): Fact => { const l = lessonById(id)!; return { b: l.name, t: `${lessonPlain(l)}${d ? ` (${dayName(new Date(d + 'T12:00'))})` : ''}` }; };
  const learned = fresh.length ? { t: 'The newest lessons:', list: fresh.slice(0, 3).map(([id, d]) => fact(id, d)) }
    : done.length ? { t: `${N} has finished ${done.length} of ${LESSONS.length} lessons so far, ${Object.keys(p.learned).length ? 'but none in the last three weeks. The latest ones were' : 'among them'}:`, list: done.slice(-3).reverse().map((id) => fact(id)) }
    : { t: 'No lesson is finished yet. The first ones show the board and how each piece moves. Each takes a few minutes.', list: [] };

  // ---- what goes well ----
  const well: Fact[] = [], good = tricks(p).find((x) => x.r >= 0.75), tok = Object.entries(p.tokens).filter(([id, d]) => dareById(id) && now - d < 30 * DAY).sort((a, b) => b[1] - a[1])[0];
  if (good) well.push({ b: THEMES[good.c].name, t: `${PLAIN[good.c].is} ${N} saw it at the first try in ${good.ok} of ${good.all} puzzles.` });
  const acc = p.games.filter((g) => g.accuracy !== undefined && !g.dare).map((g) => g.accuracy!), a = acc.slice(0, 5), b = acc.slice(5, 10);
  if (a.length > 3 && b.length > 3 && mean(a) - mean(b) >= 4) well.push({ b: 'More careful moves', t: `The game looks at how careful the moves were. In the last ${a.length} games it says ${mean(a)}%, and ${mean(b)}% in the ${b.length} games before.` });
  if (tok) { const d = dareById(tok[0])!; well.push({ b: `A challenge from ${botById(d.bot).name}`, t: `${d.goal} Done on ${dayName(tok[1])}.` }); }
  const best = [...BOTS].reverse().find((x) => p.bots[x.id]?.[0]); if (best) { const g = p.games.filter((x) => x.bot === best.id && x.result === 'win').pop(); well.push({ b: `Won against ${best.name}`, t: `The strongest friend so far, level ${best.level} of ${BOTS.length}${g ? `, on ${dayName(g.date)}` : ''}.` }); }
  if (p.reviews > 2) well.push({ b: 'Looks back', t: `${N} has looked at ${p.reviews} finished games once more. That is where a lot of the learning happens.` });
  if (!good && p.tried >= 15 && p.solved / p.tried >= 0.7) well.push({ b: 'Puzzles', t: `${p.solved} of ${p.tried} puzzles were right at the first try.` });

  // ---- what is hard ----
  const hard: Fact[] = [], w = weakest(p), six = p.games.filter((g) => g.result && now - g.date < 30 * DAY).slice(0, 6), lost = six.filter((g) => g.result === 'loss').length, heavy = lost > 4;
  if (w) hard.push({ b: THEMES[w.c].name, t: `${example?.code === w.c ? '' : PLAIN[w.c].is + ' '}So far ${w.ok} of ${w.all} at the first try.` });
  if (heavy) hard.push({ b: 'The last games', t: `${lost} of ${six.length} were lost. An easier friend can be more fun for a while.` });

  // ---- together ----
  const tips: Tip[] = [], open = p.mine.filter((x) => !x.done).length, l = nextLesson(p), easy = suggested(p), played = p.games.some((g) => now - g.date < 14 * DAY);
  if (!early) {
    const code = w?.c ?? example?.code;
    if (open) tips.push({ b: `Moments from ${N}'s own games`, t: `The game keeps positions where a better move was there. ${open === 1 ? 'One is' : `${open} are`} waiting to be tried again. Look at one or two, without hurry.`, ask: example?.code ? PLAIN[example.code].ask : 'What do they want to do next? And what do you want?', to: '/again', go: 'Have a look' });
    else if (code) tips.push({ b: `Five puzzles: ${THEMES[code].name}`, t: 'Sit next to each other and let the hands stay off the board until both have looked.', ask: PLAIN[code].ask, to: `/practice/${code}`, go: 'Open the puzzles' });
  }
  if (!early && (heavy || !played)) tips.push({ b: `A game against ${easy.name}, as a team`, t: `${N} decides, you ask. It does not matter who wins.`, ask: 'Which of our pieces has nothing to do yet?', to: playLink(p), go: 'Open the game' });
  else if (l) tips.push({ b: `${done.length ? 'The next lesson' : 'The first lesson'}: ${l.name}`, t: `${lessonPlain(l)} Let ${N} be the teacher. You do not need to know any chess.`, ask: 'Can you show me how that works?', to: `/lesson/${l.id}`, go: 'Open the lesson' });
  else tips.push({ b: 'The puzzle of the day', t: 'One puzzle, the same for the whole day. Both think, then compare.', ask: 'What did you look at first?', to: '/daily', go: 'Open the puzzle' });

  // ---- the last weeks ----
  const old = Object.entries(p.days).filter(([d, v]) => v.at && d >= today(back(now, 42)) && d <= today(back(now, 6))).sort((x, y) => (x[0] < y[0] ? -1 : 1))[0], at = old?.[1].at;
  const trend = at && p.tried - at[2] >= 10 ? `Since ${dayName(new Date(old[0] + 'T12:00'))} the puzzle score went from ${at[0]} to ${p.rating}, and ${p.solved - at[1]} of ${p.tried - at[2]} puzzles were right at the first try. The game uses the score to choose puzzles that fit. Going up and down is normal.` : '';
  return { early, now: nowText, stands, learned, well: well.slice(0, 3), hard, example, tips: tips.slice(0, 2), weeks, trend };
}
