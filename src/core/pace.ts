// The choices and numbers that set the pace of the game. docs/PACING.md has the reasons, tests/pacing.test.ts holds them.
import { RANKS, LESSONS } from '../content/lessons';
import { BOTS, type Bot } from '../content/bots';
import { today, goalCount, goalsDone, GOALS, type Profile } from '../state/store';

// ---- what is open, and what comes next ----
export const rankOpen = (p: Profile, i: number) => i <= p.startRank || !!p.tests[RANKS[i - 1].id] || !!p.tests[RANKS[i].id];
/** The highest open rank whose test is still to do, or -1. This is where the child is now. */
export function nextTest(p: Profile) { for (let i = RANKS.length - 1; i >= 0; i--) if (i >= p.startRank && rankOpen(p, i) && !p.tests[RANKS[i].id]) return i; return -1; }
/** The next lesson of that rank. There is none when only the test is left, or when every test is passed. Lessons of a rank that was skipped or passed stay open, but nobody is sent back to them. */
export function nextLesson(p: Profile) { const r = nextTest(p); return LESSONS.find((l) => l.rank === r && !p.lessons[l.id]); }

const ASK = new Set(['quiz', 'tap', 'move', 'mate', 'boards', 'place']);
/** Five questions for the warm-up, from five finished lessons: the ones that were asked about longest ago first. A new day brings new questions. */
export function warmSteps(p: Profile, n = 5, day = today()) {
  const seed = [...day].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7), done = LESSONS.filter((l) => p.lessons[l.id] && l.steps.some((s) => ASK.has(s.t))), mix = (i: number) => ((seed + i * 7919) * 2654435761) >>> 0;
  const pick = done.map((l, i) => ({ l, last: p.warm[l.id] ?? '', r: mix(i) })).sort((a, b) => (a.last < b.last ? -1 : a.last > b.last ? 1 : a.r - b.r)).slice(0, n).map((x) => x.l).sort((a, b) => a.rank - b.rank);
  const out = pick.map((l, i) => { const q = l.steps.filter((s) => ASK.has(s.t)); return { lesson: l, step: q[mix(i + 50) % q.length] }; });
  for (let k = 0; out.length < n && k < done.length; k++) for (const step of done[k].steps) if (out.length < n && ASK.has(step.t) && !out.some((x) => x.step === step)) out.push({ lesson: done[k], step });
  return out;
}

/** The journey as the child walks it. Worlds are saved by number, and the four that came later have the last numbers, so nobody's lanterns move. */
export const ORDER = [0, 1, 2, 3, 4, 8, 5, 9, 6, 7, 10, 11];
/** The first eight worlds open after the one with the number before. A later one opens after its neighbour on the road, so it never stands in the way of an old one. */
export const BEFORE = [-1, 0, 1, 2, 3, 4, 5, 6, 4, 5, 7, 10];
/** Later worlds are open from the start for a child who knows this rank already. */
const SKIP = [0, 1, 2, 3, 4, 5, 6, 7, 5, 6, 9, 9];
export const worldOpen = (p: Profile, w: number) => w === 0 || p.startRank >= SKIP[w] || p.worlds[BEFORE[w]] >= 20;
/** Where the journey begins, for each starting rank. All worlds before it stay open. */
export const FIRST_WORLD = [0, 0, 1, 2, 4, 5, 7];
export function currentWorld(p: Profile) {
  const todo = ORDER.filter((w) => worldOpen(p, w) && p.worlds[w] < 30), from = ORDER.indexOf(FIRST_WORLD[p.startRank]);
  return todo.find((w) => p.worlds[w] > 0) ?? todo.find((w) => ORDER.indexOf(w) >= from) ?? todo[0] ?? 11;
}
/** The rank a child is working on. Riddles ask only for things that come up to there. */
export const rankNow = (p: Profile) => { const t = nextTest(p); return t < 0 ? RANKS.length - 1 : t; };
/** Which of the five puzzles of a round is a riddle: the middle one, as a change of air. */
export const RIDDLE_AT = 2;

export const wins = (p: Profile, id: string) => p.bots[id]?.[0] ?? 0;
const pawnWins = (p: Profile, id: string) => p.games.filter((g) => g.bot === id && g.variant === 'pawnrace' && g.result === 'win').length;
/** Games won with all the pieces. A pawn race is a different, easier thing. */
export const chessWins = (p: Profile, id: string) => Math.max(0, wins(p, id) - pawnWins(p, id));
/** A new child plays pawn races until the lessons have shown how a whole game starts. */
export const pawnsFirst = (p: Profile) => p.startRank === 0 && !p.lessons.setup && !p.tests.egg && !BOTS.some((b) => chessWins(p, b.id));
/** The level of the first character to meet, for each starting rank. */
export const FIRST_BOT = [1, 2, 3, 5, 7, 9, 10];
/** The next character to beat. After two losses in a row an easier one gets a turn. */
export function suggested(p: Profile, pawns = pawnsFirst(p)): Bot {
  const beaten = (b: Bot) => (pawns ? pawnWins : chessWins)(p, b.id) > 0, list = pawns ? BOTS.slice(0, 4) : BOTS;
  const next = list.find((b) => b.level >= (pawns ? 1 : FIRST_BOT[p.startRank]) && !beaten(b)) ?? list.find((b) => !beaten(b)) ?? list[list.length - 1];
  const last = p.games.filter((g) => (g.variant === 'pawnrace') === pawns && BOTS.findIndex((b) => b.id === g.bot) < next.level); let lost = 0; while (last[lost]?.result === 'loss') lost++;
  return BOTS[Math.max(0, next.level - 1 - Math.floor(lost / 2))];
}
export const playLink = (p: Profile) => `/setup/${suggested(p).id}${pawnsFirst(p) ? '/pawnrace' : ''}`;

export interface Next { text: string; to: string }
export const eggReady = (p: Profile) => goalsDone(p) >= 2 && p.egg !== today();
/** The rank whose lessons teach the tricks of each world. */
export const WORLD_RANK = [0, 1, 3, 3, 3, 4, 4, 5, 4, 4, 5, 6];
/** Runs the journey far ahead of the lessons? Then practice, which adapts to the child, is the better thing to offer. The world itself stays open. */
const ahead = (p: Profile, w: number) => { const t = nextTest(p); return t >= 0 && p.worlds[w] % 5 === 0 && WORLD_RANK[w] > t + 1; };
/** A new world begins on its map, where its story is told first. */
const lantern = (p: Profile): Next => { const w = currentWorld(p), n = p.worlds[w]; return n >= 30 || ahead(p, w) ? { text: 'Puzzle practice', to: '/practice' } : { text: n % 5 ? 'Finish a lantern' : 'Light a lantern', to: `/world/${w}${n ? '/' + Math.min(5, Math.floor(n / 5)) : ''}` }; };
/** Has a new child met all six pieces? The knight is the last one. Until then the first lanterns would ask for things nobody has shown. */
export const piecesKnown = (p: Profile) => p.startRank > 0 || !!p.lessons.knight || !!p.tests.egg || p.worlds.some((n) => n > 0);
/** A new child who has not learned what checkmate is. */
export const beforeMate = (p: Profile) => !p.startRank && !p.lessons.mate && !p.tests.egg && p.solved < 30;
const race = (p: Profile): Next => ({ text: `Pawn race with ${suggested(p).name}`, to: playLink(p) });
/** What to offer when something is finished: an egg that is ready, a game the lesson was about, or what today still misses. */
export function nextUp(p: Profile, lesson?: string): Next | null {
  if (lesson === 'pawn' && pawnsFirst(p)) return race(p);
  if (lesson === 'setup' && !BOTS.some((b) => chessWins(p, b.id))) return { text: `Play ${suggested(p, false).name}`, to: `/setup/${suggested(p, false).id}` };
  if (eggReady(p)) return { text: 'Hatch your egg', to: '/hatch' };
  if (p.egg === today()) return null;
  const need = GOALS.filter((g) => goalCount(p, g.key) < g.need).map((g) => g.key), l = nextLesson(p), t = nextTest(p);
  // Until all pieces are known, the way leads through the lessons, with a pawn race as a change after two of them.
  const small = !piecesKnown(p) && l?.rank === 0;
  if (small && need.includes('games') && p.lessons.pawn && pawnsFirst(p) && goalCount(p, 'lessons') > 1) return race(p);
  if (l && (need.includes('lessons') || small)) return { text: `Next: ${l.name}`, to: `/lesson/${l.id}` };
  if (!l && t >= 0 && need.includes('lessons')) return { text: `${RANKS[t].name} test`, to: `/test/${RANKS[t].id}` };
  return need.includes('puzzles') ? lantern(p) : null;
}

/** Tricks a world asks for, and the lesson that explains each. `at` is the puzzle where it first comes up. */
const TRICKS: { w: number; at: number; id: string }[] = ([[0, 0, 'snack'], [0, 19, 'mate'], [1, 0, 'mate'], [2, 0, 'fork'], [3, 0, 'skewer'], [3, 1, 'pin'], [4, 0, 'backrow'], [4, 3, 'matein2'], [8, 0, 'promote'], [8, 4, 'square'], [5, 0, 'discover'], [5, 1, 'deflect'], [9, 0, 'threat'], [6, 1, 'sacrifice'], [7, 4, 'long'], [10, 0, 'double'], [10, 3, 'smother'], [11, 6, 'enpassant']] as const).map(([w, at, id]) => ({ w, at, id }));
/** The trick to show before puzzle `n` of a world, if the child has not had that lesson yet. */
export function meet(p: Profile, w: number, n: number) { const t = TRICKS.find((x) => x.w === w && x.at === n), l = t && LESSONS.find((x) => x.id === t.id); return l && l.rank >= p.startRank && !p.lessons[l.id] && !p.tests[RANKS[l.rank].id] ? l : null; }

// ---- how hard ----
/** The puzzle score after one more puzzle. A miss costs little, a clean solve always brings something. Journey and daily puzzles count too, so practice fits from the first day. */
export function newRating(p: Profile, puzzle: number, clean: boolean) {
  const k = p.tried < 20 ? 48 : p.tried < 60 ? 32 : 22, d = Math.round(k * ((clean ? 1 : 0) - 1 / (1 + Math.pow(10, (puzzle - p.rating) / 400))));
  return Math.max(200, p.rating + (clean ? Math.max(3, d) : Math.max(-12, Math.min(-1, d))));
}
/** Practice aims below the child's score, so that about three in four come out right at the first try. */
export const practiceAim = (rating: number) => Math.max(330, rating - 180);
/** How many puzzles out of ten should take one move only. Two-move puzzles arrive bit by bit, not all at once. */
export const quickShare = (rating: number) => Math.max(0.2, Math.min(1, 1 - (rating - 600) / 375));
/** Three hearts: gentle steps at first, longer ones later. */
export const heartsAim = (n: number) => Math.min(2200, 330 + 18 * Math.min(n, 15) + 26 * Math.max(0, n - 15));
/** Three hearts: after so many puzzles there is a resting place, where a lost heart grows back. */
export const REST = 10;
export const raceAim = (rating: number, n: number) => Math.max(330, rating - 260) + n * 18;
/** Seconds a race rival needs for one puzzle, from Dot to Old Ember. */
export const raceSecs = (level: number) => 24 - (level - 1) * 1.47;
export const RACE = 120;
/** A rival who is likely to come close: a little under the child's best, or a guess from the puzzle score. */
export function raceRival(p: Profile) {
  if (!p.bestRace) return Math.max(1, Math.min(14, Math.round((p.rating - 320) / 130)));
  let l = 1; while (l < 14 && RACE / raceSecs(l + 1) <= p.bestRace - 1) l++; return l;
}
/** The daily puzzle is the same for everybody in a band. The band lies 100 to 200 points below the child's score. */
export const dailyBand = (rating: number) => Math.max(350, Math.min(1600, Math.floor(rating / 100 - 1) * 100));

/** Every day of the week has a friend who brings the puzzle, and a kind of trick. Sunday first. */
const HOSTS = [
  { who: 'quill', name: 'Slow Sunday', themes: 'pstr', say: 'Only a few pieces are left on Sundays. Take a deep breath and think it through.' },
  { who: 'otis', name: 'Mate Monday', themes: 'abc', say: 'A new week floats in! Let us start it with a checkmate.' },
  { who: 'ziggy', name: 'Two for Tuesday', themes: 'ei', say: 'Ribbit! On Tuesdays I like two things at once. One jump, two targets!' },
  { who: 'bramble', name: 'Straight Wednesday', themes: 'fg', say: 'Rows, columns, diagonals. Look along the lines today. Somebody stands in the way.' },
  { who: 'fizz', name: 'Tricky Thursday', themes: 'hlnm', say: 'Ahoy! Today is a day for sneaky moves. Who is guarding what? Then pull him away!' },
  { who: 'juniper', name: 'Brave Friday', themes: 'ow', say: 'Quick quick! Fridays are for brave moves. Sometimes you give something away to win.' },
  { who: 'waffles', name: 'Snack Saturday', themes: 'dq', say: 'Snacks! I smell something that nobody guards. Can you find it too?' },
];
export const hostOf = (day: string) => HOSTS[new Date(day + 'T12:00').getDay()];

// ---- how long ----
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
/** Time to read a text at 100 words a minute, the pace of a young reader. */
export const readMs = (t: string) => words(t) * 600;
/** One move of a lesson demo, and the pause to look at its last position. */
export const DEMO_STEP = 1300, DEMO_REST = 2200;
/** When a demo starts, and starts again. The last showing waits until a slow reader is done. In calm mode there is only one. */
export function demoStarts(text: string, moves: number, calm = false): number[] {
  const first = 1200 + words(text) * 180, again = Math.max(first + moves * DEMO_STEP + DEMO_REST, readMs(text));
  return calm ? [Math.max(first, readMs(text) * 0.6)] : [first, again];
}
/** Pauses in puzzles: before the other side starts, before it answers, and while a wrong move stands on the board. */
export const OPENING_MOVE = 950, REPLY = 800, LOOK = 1000;
/** Until a piece stands still. Everything that takes the page a moment (what was wrong with a move, new words, new buttons) waits for it, so that the movement never stops halfway. */
export const LAND = 380;
/** How long the answer to a wrong move stays on the board. The words stay longer: they are still there when the child tries again, and a button ends the wait at once. */
export const answerMs = (say: string) => Math.max(1800, Math.min(4200, readMs(say) * 0.6));
/** How long a note about something earned stays up. */
export const noteMs = (big: boolean, text: string) => (big ? 3000 : 1900) + words(text) * 450;
