// Holds the friends, their challenges, the presents and the report for the parents.
// tests/dares.txt has two real games for each challenge, one in which it was done and one in which it was not (friend against a somewhat stronger
// player): challenge | done | side | result | its needs, y or n | moves. What happened in them is counted here once more with another chess program.
// `npx tsx tests/friends.test.ts <file>` does the same for a longer file of games.
import './browser';
import { readFileSync } from 'node:fs';
import { Chess as Other } from 'chess.js';
import { Chess, START, positionProblem } from '../src/core/chess';
import { BOTS } from '../src/content/bots';
import { DARES, daresOf, dareMoves, factsOf, track, type Facts, type Game } from '../src/content/dares';
import { FRIENDS, WRAP, hearts, news } from '../src/content/friends';
import { GIFTS, giftByKey, giftName, waiting, withGift } from '../src/content/gifts';
import { LESSONS } from '../src/content/lessons';
import { LESSON_PLAIN, PLAIN, TAG_PLAIN } from '../src/content/plain';
import { THEMES } from '../src/content/themes';
import { modeById } from '../src/content/variants';
import { WORLDS } from '../src/content/worlds';
import '../src/content/worlds2';
import { ownExample, puzzleExample, reportOf } from '../src/core/report';
import { parse } from '../src/core/library';
import { BODIES, GLASSES, HATS, NECKS, SCENES } from '../src/ui/critters';
import { NESTS } from '../src/ui/nest';
import { Token } from '../src/ui/tokens';
import { exportSave, getSave, importSave, newProfile, today, type Profile } from '../src/state/store';

let bad = 0; const err = (...a: unknown[]) => { bad++; console.log('✗', ...a); }, part = (t: string) => console.log(t);
const plain = (w: string, t: string, max: number) => { if (!t.trim()) err(w, 'is empty'); if (/[—–]/.test(t)) err(w, 'has a dash:', t); if (t.length > max) err(w, `is ${t.length} characters long:`, t); if (/undefined|null|NaN|\$\{/.test(t)) err(w, 'has a hole:', t); };
/** Out of a file and in again, as a backup does it. */
const reload = (p: Profile) => { importSave(JSON.stringify({ v: 1, active: null, limit: 0, extra: {}, profiles: [p] })); return (JSON.parse(exportSave()) as { profiles: Profile[] }).profiles[0] ?? getSave().profiles[0]; };
const fresh = (rank = 0) => newProfile('Robin', 'indigo', rank, false);

part('challenges'); {
  if (new Set(DARES.map((d) => d.id)).size !== DARES.length || new Set(DARES.map((d) => d.name)).size !== DARES.length || new Set(DARES.map((d) => d.token)).size !== DARES.length) err('a challenge, a name or a token is there twice');
  for (const b of BOTS) if (daresOf(b.id).length !== 4) err(b.name, 'has', daresOf(b.id).length, 'challenges');
  for (const d of DARES) {
    plain(d.id, d.name, 26); plain(d.id, d.goal, 95); plain(d.id, d.tip, 95); plain(d.id, d.token, 26); if (!/^(an?|one|the) /.test(d.token)) err(d.id, 'token reads badly after "gives you":', d.token);
    if (!d.needs.length) err(d.id, 'asks for nothing'); for (const n of d.needs) plain(d.id, n.say, 70);
    const M = modeById(d.mode ?? 'chess'), start = d.start ?? M.start(d.me ?? 0), g = new Chess(start), moves = dareMoves(d); if (M.id !== 'pawnrace') { const p = positionProblem(start); if (p) err(d.id, p); }
    if (d.start) new Other(d.start); // throws at a position that cannot be
    for (const m of moves) if (!g.play(m)) err(d.id, 'illegal move', m); if (!moves.length && g.turn !== (d.me ?? 0) && d.me !== 1) err(d.id, 'does not start with the child');
    const w = track(d, { start, moves, me: d.me ?? 0, result: null }); if (w.state) err(d.id, 'is over before it began'); for (const n of w.needs) if (/undefined|NaN/.test(n.now)) err(d.id, 'counts', n.now);
    if (JSON.stringify(Token({ id: d.id })).length < 400) err(d.id, 'has no drawing');
  }
}

part('what happens in a game'); {
  /** The same facts, counted with chess.js. */
  const again = (s: Game): Partial<Facts> => {
    const g = new Other(s.start), me = 'wb'[s.me], K = ' pnbrq', f = { n: 0, got: Array(7).fill(0), gave: Array(7).fill(0), castled: 0, crowned: 0, raid: 0, checks: 0, mate: 0, king: 1, first: 0, at20: null as number | null }, V: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    for (const u of s.moves) {
      const m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), own = m.color === me, row = me === 'w' ? +u[3] : 9 - +u[3]; if (m.captured) (own ? f.got : f.gave)[K.indexOf(m.captured)]++;
      if (own) { f.n++; f.first ||= K.indexOf(m.piece) < 0 ? 6 : K.indexOf(m.piece); if (/^O-O/.test(m.san)) f.castled ||= f.n; if (m.promotion) f.crowned ||= f.n; if (m.piece === 'r' && row === 7) f.raid ||= f.n; const k = g.findPiece({ type: 'k', color: m.color })[0]; if (k) f.king = Math.max(f.king, me === 'w' ? +k[1] : 9 - +k[1]); if (g.isCheck()) f.checks++; if (g.isCheckmate()) f.mate = K.indexOf(m.piece) < 0 ? 6 : K.indexOf(m.piece); }
      else if (f.n === 20 && f.at20 === null) f.at20 = g.board().flat().reduce((t, x) => t + (x ? V[x.type] * (x.color === me ? 1 : -1) : 0), 0);
    }
    return f;
  };
  const file = process.argv[2] ?? new URL('./dares.txt', import.meta.url), seen = new Map<string, Set<string>>(); let N = 0;
  for (const l of readFileSync(file, 'utf8').trim().split('\n')) {
    const [id, state, me, result, needs, moves] = l.split('|'), d = DARES.find((x) => x.id === id)!; if (!d) { err('a game for', id); continue; } N++;
    const s: Game = { start: d.start ?? modeById(d.mode ?? 'chess').start(d.me ?? 0), moves: moves.split(' '), me: +me as 0 | 1, result: result as 'win' }, f = factsOf(s), w = track(d, s), said = w.needs.map((n) => (n.state > 0 ? 'y' : 'n')).join('');
    if (w.state !== (+state > 0 ? 1 : -1)) err(id, 'is', w.state, 'and was', state); if (said !== needs) err(id, 'needs', said, 'and were', needs); (seen.get(id) ?? seen.set(id, new Set()).get(id)!).add(String(w.state));
    // A pawn race has no kings, and mixed-up chess castles in its own way: the other program does not know them.
    if (!['pawnrace', 'mixed'].includes(d.mode ?? '')) for (const [k, v] of Object.entries(again(s))) if (JSON.stringify(v) !== JSON.stringify(f[k as keyof Facts])) err(id, k, 'is', f[k as keyof Facts], 'and should be', v);
    // Told while the game goes on, it never takes back what is done, and never says too early that it cannot be done any more.
    let was = d.needs.map(() => 0); const keeps = /queen$|pawns$|at most|race|Win|lose/; for (let k = 0; k <= s.moves.length; k += 1 + (s.moves.length > 60 ? 3 : 0)) { const t = track(d, { ...s, moves: s.moves.slice(0, k), result: null }); t.needs.forEach((n, i) => { if (was[i] === -1 && n.state !== -1) err(id, n.say, 'comes back to life'); if (was[i] === 1 && n.state !== 1 && !keeps.test(n.say)) err(id, n.say, 'is taken back'); if (n.state === -1 && w.needs[i].state > 0) err(id, n.say, 'is given up too early'); was[i] = n.state; }); }
  }
  for (const d of DARES) if (!seen.get(d.id)?.has('1')) err(d.id, 'was never done in a real game'); console.log(`  ${N} games`);
  // Short games by hand, for the things that are easy to get wrong.
  const at = (id: string, moves: string, result: Game['result'], me: 0 | 1 = 0) => { const d = DARES.find((x) => x.id === id)!; return track(d, { start: d.start ?? START, moves: moves.split(' '), me, result }).state; }, mate = 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7';
  for (const [id, m, r, want, side] of [
    ['dot1', 'g1f3 e7e5', null, 0], ['dot1', 'e2e4 e7e5', null, -1], ['dot3', mate, 'win', 1], ['dot3', 'e2e4 e7e5 d1h5 b8c6 h5f7 e8f7', null, -1], ['dot2', mate, 'win', -1], ['marzipan2', mate, 'win', 1], ['marzipan2', mate, 'loss', -1], ['waffles3', mate, 'win', 1],
    ['tumble1', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1', null, 0], ['tumble1', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1f1', null, 0], ['juniper1', 'e2e4 e7e5 a2a3 a7a6 b2b3 b7b6 c2c3 c7c6 d2d3 d7d6 h2h3 h7h6 g2g3 g7g6 f2f3 f7f6', null, -1],
    ['ember1', mate, 'win', 1], ['ember1', mate, 'loss', -1], ['quill1', mate, 'draw', 1], ['maple1', 'f2f3 e7e5 g2g4 d8h4', 'win', 1, 1], ['fizz2', 'e2e4 e7e5 d1h5 b8c6 h5f7', null, 0],
  ] as [string, string, Game['result'], number, (0 | 1)?][]) if (at(id, m, r, side ?? 0) !== want) err(id, 'after', m, r, 'is', at(id, m, r, side ?? 0), 'and should be', want);
  const ep = factsOf({ start: START, moves: 'e2e4 a7a6 e4e5 d7d5 e5d6'.split(' '), me: 0, result: null }); if (ep.got[1] !== 1) err('en passant is not counted as a pawn');
}

part('friends'); {
  for (const b of BOTS) {
    const F = FRIENDS[b.id]; if (!F) { err(b.name, 'has no home'); continue; } if (!WRAP[b.id]) err(b.name, 'has no paper for the present'); if (!WORLDS[F.home[0]].spots[F.home[1] - 1]) err(b.name, 'lives nowhere'); if (F.tales.length !== 5) err(b.name, 'has', F.tales.length, 'tales');
    plain(b.name, F.lives, 60); plain(b.name, F.loves, 60); plain(b.name, F.fears, 60); if (new Set(F.tales.map((t) => t.name)).size !== 5) err(b.name, 'tells a tale twice');
    for (const t of F.tales) { const w = `${b.name}, ${t.name}`; plain(w, t.name, 26); if (!WORLDS[t.w].spots[t.scene.at - 1]) err(w, 'is told nowhere'); if (t.scene.lines.length < 3) err(w, 'is very short'); if (t.scene.lines[0].who !== b.id) err(w, 'is begun by somebody else'); for (const l of t.scene.lines) { plain(w, l.say, 125); if (!BOTS.some((x) => x.id === l.who)) err(w, 'unknown friend', l.who); } }
  }
  const p = fresh(); if (hearts(p, 'dot') !== 1 || news(p, 'dot') !== 0) err('a stranger does not start with one heart'); p.bots.dot = [0, 1, 0]; if (hearts(p, 'dot') !== 2) err('a game does not count'); p.bots.dot = [1, 1, 0]; if (hearts(p, 'dot') !== 3) err('a win does not count');
  p.tokens = { dot1: 1, dot2: 1 }; if (hearts(p, 'dot') !== 4) err('two tokens do not count'); p.tokens = { dot1: 1, dot2: 1, dot3: 1, dot4: 1, tumble1: 1 }; if (hearts(p, 'dot') !== 5 || hearts(p, 'tumble') !== 3) err('tokens are counted wrong'); p.friends.dot = 31; if (news(p, 'dot') !== -1) err('a tale that was heard is still new');
}

part('presents'); {
  const L: Record<string, { id: string; cost: number; gift?: boolean }[]> = { hat: HATS, eyes: GLASSES, neck: NECKS, body: BODIES, bg: SCENES, nest: NESTS };
  for (const [slot, l] of Object.entries(L)) for (const x of l) if (!!x.gift !== !!giftByKey(`${slot}:${x.id}`)) err(slot, x.id, x.gift ? 'comes from nowhere' : 'can be bought and is a present');
  if (GIFTS.length !== 26 || WORLDS.some((_, i) => GIFTS.filter((g) => g.world === i).length !== 1) || BOTS.some((b) => GIFTS.filter((g) => g.friend === b.id).length !== 1)) err('not every world and friend has one present');
  for (const g of GIFTS) { plain(g.key, giftName(g.key), 22); plain(g.key, g.text, 90); if (Object.values(withGift(fresh().outfit, g.key)).indexOf(g.key.split(':')[1]) < 0) err(g.key, 'cannot be worn'); }
  const p = fresh(); p.worlds[0] = 29; if (waiting(p).length) err('a treasure comes too early'); p.worlds[0] = 30; p.worlds[11] = 30; if (waiting(p).map((g) => g.world).join() !== '0,11') err('finished worlds do not give their treasures'); p.owned.push(waiting(p)[0].key); if (waiting(p).length !== 1) err('a treasure comes twice');
  p.outfit = withGift(p.outfit, 'nest:moss'); const q = reload(p); if (q.outfit.nest !== 'moss') err('the nest is bare after a reload');
}

part('report'); {
  for (const c in THEMES) if (!THEMES[c].hidden && !PLAIN[c]) err(THEMES[c].name, 'has no plain words'); for (const c of Object.values(TAG_PLAIN)) if (!PLAIN[c]) err('no plain words for', c); for (const [c, x] of Object.entries(PLAIN)) { plain(c, x.is, 100); plain(c, x.ask, 80); if (!x.ask.includes('?')) err(c, 'does not ask'); }
  for (const id in LESSON_PLAIN) { if (!LESSONS.some((l) => l.id === id)) err('plain words for a lesson that is gone:', id); plain(id, LESSON_PLAIN[id], 100); } const bare = LESSONS.filter((l) => !LESSON_PLAIN[l.id]); if (bare.length) console.log('  no plain words yet, their own text is used:', bare.map((l) => l.id).join(', '));
  const now = new Date(2026, 5, 15, 18).getTime(), day = (n: number) => today(new Date(now - n * 864e5)), D = (min: number, puzzles = 0, lessons = 0, games = 0, at?: [number, number, number]) => ({ sec: min * 60, puzzles, lessons, games, training: 0, at });
  const read = (w: string, p: Profile, x = ownExample(p, now)) => { const r = reportOf(p, x, now); for (const t of [r.now, r.stands, r.learned.t, r.trend || 'x', ...[...r.learned.list, ...r.well, ...r.hard].flatMap((f) => [f.b, f.t]), ...r.tips.flatMap((t) => [t.b, t.t, t.ask, t.go]), ...r.weeks.flatMap((k) => [k.name, k.what]), ...(x ? [x.head, x.text] : [])]) plain(w, t, 330); if (!r.tips.length || r.tips.length > 2) err(w, 'has', r.tips.length, 'things to do'); for (const t of r.tips) if (!/^\/(again|practice\/[a-y]|setup\/[a-z]+(\/pawnrace)?|lesson\/[a-z0-9]+|daily)$/.test(t.to)) err(w, 'leads to', t.to); return r; };
  const a = read('nothing yet', fresh()); if (!a.early || a.well.length || a.hard.length || a.weeks.length || !/not started/.test(a.now)) err('says too much about a new child');
  const p = fresh(2); Object.assign(p, { days: { [day(40)]: D(20, 10, 1, 0, [600, 10, 20]), [day(9)]: D(30, 12, 1, 1), [day(1)]: D(25, 8, 1, 2) }, rating: 660, tried: 60, solved: 40, lessons: { fork: 3, pin: 2, safe: 1 }, learned: { fork: day(60), pin: day(9), safe: day(1) }, themes: { e: [9, 10], j: [1, 6], d: [2, 3] }, bots: { dot: [2, 0, 0], ziggy: [1, 4, 0] }, tokens: { dot3: now - 3 * 864e5 } });
  p.mine = [{ id: 'g', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', ok: ['d1d8'], ask: 'Look!', tell: 'Checkmate!', bot: 'ziggy', date: now - 864e5 }];
  const r = read('a busy child', p); if (r.early || !/2 of the last 7 days|1 of the last 7 days/.test(r.now) || r.learned.list.map((f) => f.b).join() !== 'Is it safe?,Pins') err('learned lately:', r.now, r.learned); if (r.well[0]?.b !== 'Forks' || r.hard[0]?.b !== 'Back-row mates') err('what is good and hard:', r.well, r.hard); if (r.example?.code !== 'a' || r.tips[0].to !== '/again') err('the own game is not used', r.example, r.tips); if (r.weeks.length !== 6 || r.weeks[2].what !== 'A break' || !/from 600 to 660, and 30 of 40/.test(r.trend)) err('the weeks:', r.weeks, r.trend);
  p.mine = []; const z = puzzleExample(p, [parse('r5k1/5ppp/8/8/8/8/5PPP/3RR1K1 b - -|a8b8 e1e8 b8e8 d1d8|600|e'), parse('1r4k1/5ppp/8/8/8/8/5PPP/3RR1K1 b - -|b8a8 e1e8 a8e8|600|jb')]); if (z?.code !== 'j') err('the example is not about what is hard', z); const s = read('with a puzzle', p, z); if (s.tips[0].to !== '/practice/j') err('the thing to do is not about what is hard', s.tips);
  p.games = Array.from({ length: 6 }, (_, i) => ({ id: 'x' + i, date: now - i * 864e5, bot: 'ziggy', variant: 'chess', start: START, moves: [], me: 0 as const, result: 'loss' as const })); const t = read('many lost games', p, null); if (!t.hard.some((f) => /6 of 6/.test(f.t)) || !t.tips.some((x) => /^\/setup/.test(x.to))) err('many lost games are not seen', t.hard, t.tips);
  for (const [min, say] of [[99, '99 minutes'], [100, '1 hour and 40 minutes'], [121, '2 hours'], [185, '3 hours and 5 minutes']] as const) { p.days = { [day(1)]: D(min) }; const x = read(`${min} minutes`, p).now; if (!x.includes(`, ${say} in all`)) err(min, 'minutes are told as', x); }
  p.days = { [day(100)]: D(10) }; if (!/A break is fine/.test(read('a long break', p).now)) err('a break is not fine');
  const old = JSON.parse(readFileSync(new URL('./old-saves.json', import.meta.url), 'utf8')); for (const k in old) { const q = reload(old[k].profiles[0]), x = read(`old save, ${k}`, q); if (k !== 'first' && !/so far, among them/.test(x.learned.t)) err('an old save says when things were learned', x.learned.t); }
}
console.log(bad ? `${bad} problems` : 'PASS friends'); process.exit(bad ? 1 : 0);
