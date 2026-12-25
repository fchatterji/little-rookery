// Holds the pace of the game to the targets in docs/PACING.md. It looks at the real puzzles, lessons and choices, not at the numbers in src/core/pace.ts.
import './browser';
import { readFileSync } from 'node:fs';
import { RANKS, LESSONS } from '../src/content/lessons';
import type { Drill, Step } from '../src/content/lesson-types';
import { BOTS } from '../src/content/bots';
import { HATS, GLASSES, NECKS, BODIES } from '../src/ui/critters';
import { Chess, mFrom } from '../src/core/chess';
import { parse, parseItem, isRiddle, choose, lessonSet, pick, pickRiddle, kindOf, codeOf, dailyFrom, dailySmall, type Puzzle } from '../src/core/library';
import { KINDS, RIDDLES, type Riddle } from '../src/core/riddles';
let bad = 0, n = 0; const ok = (c: unknown, ...a: unknown[]) => { n++; if (!c) { bad++; console.log('✗', ...a); } };
const S = await import('../src/state/store'), P = await import('../src/core/pace'), { earnedNow } = await import('../src/content/badges');
const file = (f: string) => readFileSync(`public/data/${f}.txt`, 'utf8').trim().split('\n'), lib = file('puzzles').map(parse), road = file('worlds').map(parseItem), tree = file('riddles').map(parseItem) as Riddle[];
const words = (t: string) => t.split(/\s+/).filter(Boolean).length, own = (p: { moves: string[] }) => p.moves.length / 2, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const kid = (rank: number, o: object = {}) => Object.assign(S.newProfile('Robin', 'indigo', rank, false), o);

// ---- the journey ----
const puzzles = road.filter((x): x is Puzzle => !isRiddle(x)); ok(new Set([...puzzles, ...lib].map((p) => p.id)).size === 16872 && road.length === 360, 'every puzzle once'); // none was lost when the worlds were laid out again
const slots = Array.from({ length: 12 }, (_, w) => road.slice(w * 30, w * 30 + 30)), W = slots.map((s) => s.filter((x): x is Puzzle => !isRiddle(x))), size = (p: { fen: string }) => p.fen.split(' ')[0].replace(/[^a-z]/gi, '').length;
const mover = (p: { fen: string; moves: string[] }) => { const g = new Chess(p.fen); g.play(p.moves[0]); return g.b[mFrom(g.find(p.moves[1])!)] & 7; };
W.forEach((w, i) => {
  const place = P.ORDER.indexOf(i), prev = place ? W[P.ORDER[place - 1]] : null, near = (l: number) => slots[i].slice(l * 5, l * 5 + 5).filter((x) => !isRiddle(x)), at = (l: number) => mean(near(l).map((p) => p.rating));
  for (let k = 1; k < w.length; k++) { const d = w[k].rating - w[k - 1].rating; ok(d <= 60 && d >= -55, `world ${i + 1} puzzle ${k + 1}: step of ${d}`); ok(Math.abs(size(w[k]) - size(w[k - 1])) <= 14, `world ${i + 1} puzzle ${k + 1}: ${size(w[k - 1])} pieces, then ${size(w[k])}`); }
  for (let l = 1; l < 6; l++) ok(at(l) > at(l - 1) && at(l) - at(l - 1) <= 100, `world ${i + 1} lantern ${l + 1}: ${at(l - 1)} to ${at(l)}`);
  for (let k = 3; k < w.length; k++) ok(own(w[k]) < 3 || [7, 10, 11].includes(i) || w.slice(k - 2, k).filter((p) => own(p) > 2).length < 2, `world ${i + 1} puzzle ${k + 1}: three long ones in a row`);
  if (i > 1) for (let k = 3; k < w.length; k++) ok(new Set(w.slice(k - 3, k + 1).map(mover)).size > 1, `world ${i + 1} puzzle ${k + 1}: the same piece four times`);
  if (prev) { const drop = prev[prev.length - 1].rating - w[0].rating, up = w[0].rating - prev[0].rating; ok(drop >= 0 && drop <= 270 && up >= 40, `world ${i + 1} starts at ${w[0].rating}, after ${prev[prev.length - 1].rating}`); }
  const long = Math.max(...w.map(own)), before = prev ? Math.max(...prev.map(own)) : 1; ok(long - before <= 1, `world ${i + 1} has answers of ${long} moves, the one before ${before}`);
  // Something else in the middle of every lantern, and five different kinds for the last one.
  const kind = (x: (typeof road)[number]) => (isRiddle(x) ? x.kind : 'puzzle'); for (let l = 0; l < 5; l++) ok(slots[i].slice(l * 5, l * 5 + 5).map((x) => +isRiddle(x)).join('') === '00100', `world ${i + 1} lantern ${l + 1} has its riddle in another place`);
  const last = slots[i].slice(25).map(kind); ok(last[4] === 'few' && new Set(last.filter((k) => k !== 'puzzle')).size === last.filter((k) => k !== 'puzzle').length && last.includes('puzzle') && last.filter((k) => k === 'puzzle').length < 3, `world ${i + 1}: the challenge is ${last.join(' ')}`);
  for (let k = 5; k < 30; k += 5) ok(kind(slots[i][k + 2]) !== kind(slots[i][k - 3]) || k === 25, `world ${i + 1}: the same riddle twice in a row`);
});
for (const k of RIDDLES) ok(road.some((x) => isRiddle(x) && x.kind === k), k, 'is not on the journey');
ok([...P.ORDER].sort((a, b) => a - b).join() === [...Array(12).keys()].join() && P.ORDER.filter((w) => w < 8).join() === '0,1,2,3,4,5,6,7', 'the old worlds keep their order'); P.BEFORE.forEach((b, w) => ok(!w || P.ORDER.indexOf(b) < P.ORDER.indexOf(w), 'world', w, 'waits for one that comes later'));
{ const p = kid(0), way: number[] = []; for (let k = 0; k < 360; k++) { const w = P.currentWorld(p); if (way[way.length - 1] !== w) way.push(w); p.worlds[w]++; } ok(way.join() === P.ORDER.join() && p.worlds.every((x) => x === 30), 'the road is walked as', way.join()); }
ok(Math.max(...W[0].slice(0, 12).map(own)) === 1 && W[0].slice(0, 12).every((p) => kindOf(p) === 'd'), 'world 1 starts with free pieces'); ok(slots[0].slice(0, 25).every((x) => !isRiddle(x) || KINDS[x.kind].rank === 0), 'world 1 asks for things that come later');
for (let r = 0; r < 6; r++) { const p = kid(r), w = P.currentWorld(p); ok(P.worldOpen(p, w) && p.rating - W[w][0].rating <= 350 && W[w][0].rating <= p.rating + 40, `start rank ${r} begins with puzzles of ${W[w][0].rating}`); }
// A trick that no lesson has shown yet is explained before its first puzzle.
const TEACH: Record<string, string[]> = { mateIn1: ['mate'], fork: ['fork'], pin: ['pin'], skewer: ['skewer'], backRankMate: ['backrow'], mateIn2: ['matein2'], discoveredAttack: ['discover'], sacrifice: ['sacrifice'], promotion: ['promote'], doubleCheck: ['double'], mateIn3: ['long'] };
const isAt = (x: (typeof road)[number], tag: string) => !isRiddle(x) && x.themes.includes(codeOf(tag));
for (const [tag, ids] of Object.entries(TEACH)) for (const [place, w] of P.ORDER.entries()) { const has = slots[w].filter((x) => isAt(x, tag)).length, fresh = !P.ORDER.slice(0, place).some((v) => slots[v].filter((x) => isAt(x, tag)).length >= 8); if (has < 8 || !fresh) continue; const cards = slots[w].map((_, j) => P.meet(kid(0), w, j)?.id).filter(Boolean); ok(ids.some((id) => cards.includes(id)), `world ${w + 1}: ${tag} comes without a word`); }
for (let w = 0; w < 12; w++) for (let k = 0; k < 30; k++) { const l = P.meet(kid(0), w, k); if (l) { ok(l.steps[0].t === 'say', l.id, 'cannot be shown'); ok(!isRiddle(slots[w][k]), l.id, 'is explained before a riddle'); ok(!P.meet(kid(0, { lessons: { [l.id]: 1 } }), w, k), l.id, 'is explained twice'); } }

// ---- lessons ----
const doing = (s: Step) => s.t !== 'say', talk = (s: Step) => words(s.text.replace(/\*/g, ''));
const used = new Map<string, string>();
for (const l of LESSONS) {
  const first = l.steps.findIndex(doing), early = l.steps.slice(0, first + 1).reduce((a, s) => a + talk(s), 0);
  ok(first >= 0 && first <= 2, l.id, 'talks for', first, 'steps before the child does something'); ok(early <= 65, l.id, early, 'words before the first answer');
  ok(l.steps.some((s) => ['collect', 'take', 'move', 'line', 'mate', 'tap', 'play', 'drill', 'game', 'boards', 'place'].includes(s.t)), l.id, 'never touches the board'); ok(l.steps.length <= 10, l.id, l.steps.length, 'steps');
  l.steps.forEach((s, i) => { ok(talk(s) <= 34, l.id, i + 1, talk(s), 'words in one step'); if (i > 1) ok(!(!doing(s) && !doing(l.steps[i - 1]) && !doing(l.steps[i - 2])), l.id, i + 1, 'third talking step in a row'); if (s.t === 'drill') { const set = lessonSet(lib, s), r = set.map((p) => p.rating); for (const p of set) { ok(!used.has(p.id), l.id, i + 1, 'has a puzzle again from', used.get(p.id)); used.set(p.id, l.id); } ok(set.length === s.n, l.id, i + 1, 'too few puzzles'); r.forEach((x, k) => ok(!k || x - r[k - 1] <= 320, l.id, i + 1, 'drill jumps', r.join(' '))); } });
}
const drills = (rank: number) => RANKS.slice(0, rank + 1).flatMap((r) => r.lessons.flatMap((l) => l.steps.flatMap((s) => (s.t === 'drill' ? [s as Drill, ...(s.mix ?? [])] : []))));
RANKS.forEach((r, i) => {
  // A test asks only for what was practised, and hardly harder.
  for (const t of r.test) { const same = drills(i).filter((d) => d.tag === t.tag); ok(same.length, r.id, 'test asks for', t.tag, 'which was never practised'); ok(t.hi <= Math.max(...same.map((d) => d.hi)) + 160, r.id, t.tag, 'is harder in the test than in practice'); if (t.quick !== undefined || same.every((d) => d.quick)) ok(!same.every((d) => d.quick) || t.quick, r.id, t.tag, 'has longer answers in the test'); }
  const set = [0, 1, 2, 3].map((k) => choose(lib, r.test, 8, 'try' + k)); ok(set.every((x) => x.length === 8 && Math.max(...x.map((p) => p.rating)) - Math.min(...x.map((p) => p.rating)) <= 520), r.id, 'test spreads too wide'); ok(new Set(set.flat().map((p) => p.id)).size > 14, r.id, 'the same test again and again');
  if (i) { const a = mean(choose(lib, RANKS[i - 1].test, 8, '').map((p) => p.rating)), b = mean(set[0].map((p) => p.rating)); ok(b > a && b - a < 280, r.id, 'test goes from', a, 'to', b); }
  if (i > 1) ok(r.lessons.some((l) => l.steps.some((s) => s.t === 'drill' && s.mix)), r.id, 'never looks back at older tricks');
  ok(r.lessons.filter((l) => l.steps.some((s) => s.t === 'drill' || s.t === 'play' || s.t === 'mate')).length * 2 >= r.lessons.length || !i, r.id, 'has too little practice');
});

// ---- puzzles that adapt ----
for (const r of [330, 450, 560, 640, 760, 900, 1200, 1600]) { const past: string[] = [], got = Array.from({ length: 120 }, () => { const p = pick(lib, r, [], { past }, rnd); past.push(kindOf(p)); return p; }); ok(Math.abs(mean(got.map((p) => p.rating)) - r) < 60, 'practice at', r, 'gives', mean(got.map((p) => p.rating))); if (r >= 600) ok(!past.some((k, i) => i > 2 && k === past[i - 1] && k === past[i - 2] && k === past[i - 3]), 'practice at', r, 'gives the same trick four times'); }
const quick = [480, 560, 640, 720, 800, 900, 1000].map((r) => mean(Array.from({ length: 300 }, () => (own(pick(lib, r, [], {}, rnd)) === 1 ? 1 : 0)))); quick.forEach((q, i) => ok(!i || (q <= quick[i - 1] + 0.06 && quick[i - 1] - q <= 0.45), 'one-move puzzles stop all at once', quick.map((x) => x.toFixed(2)).join(' ')));
// ---- riddles ----
{ const past: string[] = [], seen: string[] = [], got = Array.from({ length: 200 }, () => { const r = pickRiddle(tree, RIDDLES, 700, seen, past, rnd); past.push(r.kind); seen.push(r.id); return r; }); ok(new Set(seen).size === 200, 'a riddle comes twice'); ok(got.every((r, i) => i < 4 || new Set(past.slice(i - 4, i + 1)).size === 5), 'five riddles in a row are not five kinds'); }
for (const r of [380, 620, 900]) for (const k of RIDDLES) { const x = pickRiddle(tree, [k], P.practiceAim(r), [], [], rnd), own = tree.filter((y) => y.kind === k).map((y) => Math.abs(y.rating - P.practiceAim(r))).sort((a, b) => a - b); ok(Math.abs(x.rating - P.practiceAim(r)) <= own[7], k, 'for', r, 'is', x.rating); }
const DAY = (d: number) => `2026-01-${String(d + 4).padStart(2, '0')}`; for (let d = 0; d < 7; d++) { const h = P.hostOf(DAY(d)); ok(RIDDLES.some((k) => KINDS[k].who === h.who) && words(h.say) <= 24 && !/[—–]/.test(h.say), 'the friend of the day', h.name); for (const r of [400, 700, 1100, 1600]) { const p = dailyFrom(lib, DAY(d), r); ok(p.rating <= r + 60 || r < 450, 'the daily puzzle', h.name, r, p.rating); } } ok(new Set([0, 1, 2, 3, 4, 5, 6].map((d) => P.hostOf(DAY(d)).name)).size === 7, 'seven days, seven friends');
ok(P.hostOf('2026-01-05').name === 'Mate Monday' && [500, 900, 1300].every((r) => kindOf(dailyFrom(lib, '2026-01-05', r)) === 'mate'), 'Monday brings a mate');
{ const S = Array.from({ length: 60 }, (_, d) => dailySmall(lib, `2026-0${1 + Math.floor(d / 28)}-${String((d % 28) + 1).padStart(2, '0')}`)); ok(S.every((x) => kindOf(x) === 'd' && x.moves.length === 2 && x.rating <= 450) && new Set(S.map((x) => x.id)).size > 40, 'before checkmate the puzzle of the day is one free piece, another each day'); }
const expect = (skill: number, z: number) => 1 / (1 + 10 ** ((z - skill) / 400));
for (const r of [380, 620, 900, 1300]) { const e = expect(r, P.practiceAim(r)); ok(r < 510 || (e > 0.65 && e < 0.85), 'practice for', r, 'comes out right', e); const d = dailyFrom(lib, '2026-01-05', r).rating; ok(d <= r + 60 || r < 450, 'the daily puzzle for', r, 'is', d); }
for (let k = 1; k < 60; k++) ok(P.heartsAim(k) > P.heartsAim(k - 1) && P.heartsAim(k) - P.heartsAim(k - 1) <= 40, 'Three hearts jumps at', k);
for (let l = 1; l < 14; l++) { const a = P.RACE / P.raceSecs(l), b = P.RACE / P.raceSecs(l + 1); ok(b > a && b / a < 1.35, 'race rival', l + 1, a, b); }

// ---- what comes next ----
const first = kid(0); ok(P.nextLesson(first)?.id === 'board' && P.pawnsFirst(first) && P.suggested(first).id === 'dot', 'a new child starts at the board'); ok(P.nextUp(kid(0, { lessons: { board: 3 } }), 'board')?.to === '/lesson/rook', 'nothing to play before a piece is known');
const done = (ids: string[]) => Object.fromEntries(ids.map((x) => [x, 3])), egg = RANKS[0].lessons.map((l) => l.id), pawnAt = egg.indexOf('pawn');
ok(pawnAt >= 0 && pawnAt <= 3 && P.nextUp(kid(0, { lessons: done(egg.slice(0, pawnAt + 1)) }), 'pawn')?.to === '/setup/dot/pawnrace', 'the first game is a pawn race, after the pawn'); ok(P.nextUp(kid(0, { lessons: done(egg) }), 'setup')?.to === '/setup/dot', 'the first whole game comes after the board is set up');
for (const r of [1, 3, 5]) { const p = kid(r); ok(P.nextLesson(p)?.rank === r, 'start rank', r, 'gets lessons of rank', P.nextLesson(p)?.rank); ok(!P.pawnsFirst(p), 'start rank', r, 'gets pawn races'); ok(P.nextTest(kid(r, { lessons: done(RANKS[r].lessons.map((l) => l.id)) })) === r && !P.nextLesson(kid(r, { lessons: done(RANKS[r].lessons.map((l) => l.id)) })), 'start rank', r, 'is not sent to the test'); }
const games = (r: string[]) => ({ games: r.map((x, i) => ({ id: 'g' + i, bot: 'ziggy', variant: 'chess', result: x })), bots: { ziggy: [0, r.length, 0] } }); ok(P.suggested(kid(3, games(['loss', 'loss']))).level < P.suggested(kid(3)).level && P.suggested(kid(3, games(['loss']))).level === P.suggested(kid(3)).level, 'an easier friend after two losses, not after one');
// Until all pieces are known, lessons and pawn races lead. The first lantern comes right after the knight, and a new world opens on its map, where the story begins.
const day1 = (o: object, d: object = {}) => P.nextUp(kid(0, { ...o, days: { [S.today()]: { ...S.emptyDay(), lessons: 1, ...d } } }))?.to;
ok(day1({ lessons: done(['board', 'rook']) }) === '/lesson/pawn', 'a child who knows the rook only is sent to', day1({ lessons: done(['board', 'rook']) })); ok(day1({ lessons: done(['board', 'rook', 'pawn', 'race', 'bishop']) }, { lessons: 2 }) === '/setup/dot/pawnrace', 'two lessons, then a pawn race');
ok(day1({ lessons: done(egg.slice(0, egg.indexOf('knight') + 1)) }) === '/world/0', 'the journey begins on the map, after the knight'); ok(day1({ lessons: done(['board']), worlds: [5, ...Array(11).fill(0)] }) === '/world/0/1', 'who has begun the journey goes on with it'); ok(P.nextUp(kid(2, { days: { [S.today()]: { ...S.emptyDay(), lessons: 1 } } }))?.to === '/world/1', 'who knows the pieces starts at once');
const ok2 = kid(0, { lessons: done(['board', 'rook']), days: { [S.today()]: { ...S.emptyDay(), lessons: 1, puzzles: 5 } } }); ok(P.nextUp(ok2)?.text === 'Hatch your egg', 'the egg comes first'); ok(P.nextUp({ ...ok2, egg: S.today() }) === null, 'after the egg nothing asks for more');
ok(BOTS.every((b, i) => !i || (b.noise <= BOTS[i - 1].noise && b.oops <= BOTS[i - 1].oops && b.depth >= BOTS[i - 1].depth)), 'bots grow step by step');

// ---- rewards: three weeks of short visits, through the real bookkeeping ----
S.setBadgeCheck(earnedNow); S.importSave(JSON.stringify({ v: 1, profiles: [kid(0)] })); S.updateSave((s) => { s.active = s.profiles[0].id; });
const real = Date, start = new real(2026, 0, 5, 15).getTime(); let dayNo = 0, dry = 0, dryMax = 0, most = 0; (globalThis as any).Date = class extends real { constructor(...a: any[]) { super(...((a.length ? a : [start + dayNo * 864e5]) as [])); } static now() { return start + dayNo * 864e5; } };
const big = () => Object.keys(S.me().badges).length + S.level(S.me().stars).level; let firstBig = 0;
for (dayNo = 0; dayNo < 21; dayNo++) { const was = big(); let acts = 0; const act = (f: (p: ReturnType<typeof S.me>) => void) => { const b = big(); S.update(f); acts++; most = Math.max(most, big() - b); if (!firstBig && big() > b) firstBig = dayNo * 100 + acts; };
  const l = P.nextLesson(S.me()), t = P.nextTest(S.me()); if (l) act((p) => { p.lessons[l.id] = 2; S.log(p, 'lessons'); S.reward(p, 2, 5); }); else if (t >= 0) act((p) => { p.tests[RANKS[t].id] = true; S.log(p, 'lessons'); S.reward(p, 10, 25); });
  for (let k = 0; k < 5; k++) act((p) => { const w = P.currentWorld(p); p.worlds[w]++; p.tried++; if (k % 2) p.solved++; S.log(p, 'puzzles'); S.reward(p, k % 2 ? 2 : 1, 1); if (p.worlds[w] % 5 === 0) S.reward(p, 3, 8); });
  if (dayNo % 2) act((p) => { const b = P.suggested(p), r = (p.bots[b.id] ??= [0, 0, 0]), w = dayNo % 4 === 1; r[w ? 0 : 1]++; S.log(p, 'games'); S.reward(p, w ? 4 : 1, w ? 9 : 2); }); act((p) => { p.egg = S.today(); p.gems += 14; });
  dry = big() > was ? 0 : dry + 1; dryMax = Math.max(dryMax, dry); }
(globalThis as any).Date = real; const me = S.me(), prices = [...HATS, ...GLASSES, ...NECKS, ...BODIES].map((x) => x.cost).filter(Boolean).sort((a, b) => a - b);
ok(firstBig > 0 && firstBig <= 1, 'the first badge comes with the first thing finished', firstBig); ok(dryMax <= 3, 'days without a badge or level', dryMax); ok(most <= 3, 'badges and levels at the same moment', most);
ok(prices[0] <= 60 && me.gems / 21 > 10 && prices[prices.length - 1] / (me.gems / 21) < 40, 'gems', me.gems, 'after 21 days, prices', prices[0], 'to', prices[prices.length - 1]);

// ---- time to read and look ----
const notes = S.mergeNotes([{ kind: 'reward', text: 'Lantern lit!', stars: 5, gems: 9 }, { kind: 'badge', text: 'Lamplighter', gems: 5, badges: ['lantern-1'] }, { kind: 'badge', text: 'Puzzler', gems: 5, badges: ['puzzle-10'] }, { kind: 'level', text: 'Level 2' }, { kind: 'reward', text: '', stars: 2, gems: 1 }]);
ok(notes.length === 3 && notes[0].stars === 7 && notes[0].gems === 10 && notes[1].badges?.length === 2 && notes[1].gems === 10, 'notes of one moment are put together', notes); for (const x of notes) ok(P.noteMs(x.kind !== 'reward', x.text) >= P.readMs(x.text) * 0.75 + 1000, 'a note is gone too soon', x.text);
for (const l of LESSONS) for (const s of l.steps) if (s.t === 'say' && s.demo) { const T = P.demoStarts(s.text, s.demo.length), calm = P.demoStarts(s.text, s.demo.length, true); ok(T[T.length - 1] >= P.readMs(s.text) && T[0] < P.readMs(s.text) && T[0] >= 1000, l.id, 'demo does not wait for a slow reader', T); ok(calm.length === 1, l.id, 'plays twice in calm mode'); }
ok(P.LOOK >= 900 && P.OPENING_MOVE >= 900 && P.REPLY >= 700 && P.REPLY <= 1200, 'puzzle pauses');
console.log(`pacing: ${n} checks, problems ${bad}`); process.exit(bad ? 1 : 0);
