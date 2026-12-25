// Opens saves written by the version before the pacing update, and checks that nothing a child had is lost, locked or moved.
import './browser';
import { readFileSync } from 'node:fs';
import type { Save, Profile } from '../src/state/store';
import { LESSONS, RANKS } from '../src/content/lessons';
import { parse, isRiddle, parseItem } from '../src/core/library';
let bad = 0, n = 0; const ok = (c: unknown, ...a: unknown[]) => { n++; if (!c) { bad++; console.log('✗', ...a); } };
const json = (f: string) => JSON.parse(readFileSync(`tests/${f}.json`, 'utf8')), same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const OLD: Record<string, Save> = json('old-saves');
const S = await import('../src/state/store'), P = await import('../src/core/pace');
// The rules of the old version, written out once more: what was open, and the nest level.
const wasOpen = (p: Profile, i: number) => i <= p.startRank || !!p.tests[RANKS[i - 1].id] || !!p.tests[RANKS[i].id], wasWorld = (p: Profile, w: number) => w === 0 || w <= p.startRank || p.worlds[w - 1] >= 20;
const wasLevel = (stars: number) => { let l = 1, need = 10; while (stars >= need) { stars -= need; l++; need = Math.min(120, need + 6); } return l; };
const lib = new Set([...readFileSync('public/data/puzzles.txt', 'utf8').split('\n'), ...readFileSync('public/data/worlds.txt', 'utf8').split('\n')].map((l) => (l[0] === '!' ? parseItem(l) : parse(l))).filter((x) => !isRiddle(x)).map((x) => x.id));

const check = (name: string, a: Profile, b: Profile) => {
  for (const k of ['id', 'name', 'stars', 'gems', 'lessons', 'tests', 'badges', 'owned', 'outfit', 'board', 'pieces', 'bots', 'games', 'current', 'days', 'daily', 'egg', 'rating', 'solved', 'tried', 'bestRace', 'raceWins', 'bestSurvival', 'bestStreak', 'gym', 'vision', 'words', 'reviews', 'positions', 'startRank', 'seen', 'missed'] as (keyof Profile)[]) ok(same(a[k], b[k]), name, 'changed', k, a[k], b[k]);
  ok(same(b.worlds.slice(0, a.worlds.length), a.worlds) && b.worlds.length === 12 && b.worlds.slice(a.worlds.length).every((x) => x === 0), name, 'lanterns moved', a.worlds, b.worlds); ok(same(b.riddles, a.riddles ?? {}) && b.tale === (a.tale ?? 0), name, 'riddles');
  ok(same({ ...b.set, ...a.set }, b.set) && (a.set.buzz ?? b.set.buzz) === true, name, 'settings', a.set, b.set); // a setting that is new is on
  ok(S.level(b.stars).level === wasLevel(a.stars), name, 'nest level', S.level(b.stars).level, wasLevel(a.stars));
  RANKS.forEach((_, i) => ok(!wasOpen(a, i) || P.rankOpen(b, i), name, 'rank closed', i)); a.worlds.forEach((_, w) => ok(!wasWorld(a, w) || P.worldOpen(b, w), name, 'world closed', w));
  ok(a.missed.every((x) => lib.has(x)), name, 'a puzzle in the try again box is gone'); ok(a.seen.every((x) => lib.has(x)), name, 'a seen puzzle is gone');
  ok(P.rankOpen(b, Math.max(0, P.nextTest(b))) && (!P.nextLesson(b) || P.rankOpen(b, P.nextLesson(b)!.rank)), name, 'sent to a closed rank'); ok(P.worldOpen(b, P.currentWorld(b)), name, 'sent to a closed world');
  ok((a.place === null) === (b.place === null), name, 'half-finished lesson', b.place);
};
for (const [name, old] of Object.entries(OLD)) {
  // as a backup file, and as the save the browser finds at the start
  S.importSave(JSON.stringify(old)); const p = S.getSave().profiles[0]; ok(S.getSave().profiles.length === old.profiles.length, name, 'players'); check(name + ' (backup)', old.profiles[0], p);
  const again = JSON.parse(S.exportSave()); S.importSave(JSON.stringify(again)); check(name + ' (twice)', old.profiles[0], S.getSave().profiles[0]); ok(same(S.getSave().profiles[0].place, p.place), name, 'the place moved again on the second visit', p.place);
  // the first thing a child does must not take anything away or bring badges out of nowhere
  S.updateSave((s) => { s.active = s.profiles[0].id; }); const had = Object.keys(old.profiles[0].badges); S.update(() => {}); ok(had.every((x) => S.me().badges[x]), name, 'a badge is gone');
}
{ const n = P.nextLesson(OLD.all.profiles[0]); ok(n && n.rank === RANKS.length - 1, 'a child who has finished every old lesson goes on to the new rank', n?.id); } const first = OLD.first.profiles[0]; S.importSave(JSON.stringify(OLD.first)); ok(S.getSave().profiles[0].current?.moves.length === first.current!.moves.length && first.current!.moves.length > 0, 'the game in progress');

// Every place in every older shape of a lesson leads to the same step, or to one that took its place, and never backwards.
let moved = 0, turned = 0, skipped = 0;
for (const [v, shape] of [json('old-lessons'), json('old-lessons-2')].entries()) for (const [id, steps] of Object.entries(shape as Record<string, string[]>)) {
  const l = LESSONS.find((x) => x.id === id); ok(l, 'lesson is gone', id); if (!l) continue; let last = -1;
  steps.forEach((old, i) => { const q = S.movePlace({ id, i, slips: 1, ...(v ? { v: v + 1 } : {}) })!; ok(q && q.i < l.steps.length && q.slips === 1, id, i, 'no place'); ok(q.i >= last, id, i, 'goes backwards'); last = q.i; if (q.i !== i) moved++; const s = l.steps[q.i], was = old.split('|').slice(1).join('|'); if (s.text.slice(0, 24) !== was) { turned++; if (l.steps.some((x) => x.text.slice(0, 24) === was)) skipped++; } ok(same(S.movePlace(q), q), id, i, 'moves twice'); });
}
ok(skipped < 12, 'steps that still exist are passed over, run scripts/places.ts', skipped);
ok(S.movePlace({ id: 'gone', i: 2, slips: 0 }) === null, 'unknown lesson');

// The play time that all children once shared goes to each of them. After that every child keeps its own.
{ const kid = (o: object) => ({ id: 'k', name: 'Robin', stars: 1, outfit: { body: 'indigo' }, set: {}, ...o }); S.importSave(JSON.stringify({ v: 1, active: null, limit: 45, extra: {}, profiles: [kid({}), kid({ id: 'l', limit: 0 }), kid({ id: 'm', limit: 20 })] })); ok(S.getSave().profiles.map((p) => p.limit).join() === '45,0,20', 'play time', S.getSave().profiles.map((p) => p.limit)); }

// Damaged or strange files still open, or are refused without touching the save.
for (const x of ['{"v":2,"profiles":[]}', '{"v":1,"profiles":[]}', 'x']) { let threw = false; const before = S.exportSave(); try { S.importSave(x); } catch { threw = true; } ok(threw && S.exportSave() === before, 'took a bad file', x); }
console.log(`saves: ${n} checks, ${moved} places moved, ${turned} steps replaced, problems ${bad}`); process.exit(bad ? 1 : 0);
