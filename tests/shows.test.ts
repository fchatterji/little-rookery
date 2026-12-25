// The theatre: every screenplay can be played, every move in it is legal, and what it says is true.
import './browser';
import { compile, playFor, beatFor, cueAt } from '../src/core/stageplay';
import { SHOWS } from '../src/content/shows';
import { PLACES, PROPS, WEARS } from '../src/ui/props';
import { ACTS, LIGHTNAMES, SKIES, SPRAYS } from '../src/ui/theatre';
import { CROWDS, NOISES, TUNES } from '../src/core/stagesound';
import { readFileSync } from 'node:fs';
import { Chess, START, fromPgn, sqOf } from '../src/core/chess';
import { LESSONS } from '../src/content/lessons';
import { BOTS } from '../src/content/bots';
import { MODES } from '../src/content/variants';
import { OPENINGS } from '../src/content/openings';
import { RIDDLES } from '../src/core/riddles';

let bad = 0, n = 0; const ok = (c: unknown, ...a: unknown[]) => { n++; if (!c) { bad++; console.log('FAIL', ...a); } };
const has: Record<string, string[]> = { sound: NOISES, tune: TUNES, crowd: CROWDS, act: ACTS, fx: SPRAYS };
for (const s of SHOWS) {
  const p = compile(s.script, { props: Object.keys(PROPS), scenes: Object.keys(PLACES) }); ok(!p.trouble.length, s.id, p.trouble);
  const secs = playFor(p) / 1000; if (process.argv[2]) console.log(s.id.padEnd(10), String(Math.round(secs)).padStart(4), 's', p.beats.length, 'beats', p.beats.reduce((x, b) => x + b.words, 0), 'words', p.moves, 'moves');
  ok(secs >= 60 && secs <= 190, s.id, 'takes', secs, 's');
  for (const b of p.beats) {
    ok(!/[—–]/.test(b.text), s.id, b.line, 'a dash'); ok(b.text.length <= 118, s.id, b.line, 'too long', b.text.length, b.text); ok(beatFor(b) < 15000, s.id, b.line, 'takes', beatFor(b));
    let last = -1; for (const c of b.cues) { ok(cueAt(c) >= last, s.id, b.line, 'out of order'); last = cueAt(c); for (const f of c.fx) if (has[f.do]) ok(has[f.do].includes(f.what), s.id, b.line, f.do, f.what); ok(LIGHTNAMES.includes(c.snap.light), s.id, b.line, c.snap.light); ok(!c.snap.sky || SKIES.includes(c.snap.sky), s.id, b.line, c.snap.sky); for (const m of Object.values(c.snap.cast)) ok(!m.wear || WEARS.includes(m.wear), s.id, b.line, m.wear); }
  }
}

// ---- the doors at the end lead somewhere, and one of them is always open ----
const vision = readFileSync('src/screens/Vision.tsx', 'utf8'), main = readFileSync('src/main.tsx', 'utf8');
for (const s of SHOWS) {
  ok(s.doors.length > 0 && s.doors.some((d) => !d.to.startsWith('/lesson/') || LESSONS.find((l) => l.id === d.to.slice(8))?.rank === 0), s.id, 'no door that is open for everybody');
  for (const d of s.doors) {
    const [, a, b, c] = d.to.split('/'); ok(main.includes(`case '${a}'`), s.id, d.to); ok(!/[—–]/.test(d.text + s.fact + s.title), s.id, 'a dash');
    ok(a === 'lesson' ? LESSONS.some((l) => l.id === b) : a === 'riddle' ? RIDDLES.includes(b as never) : a === 'setup' ? BOTS.some((x) => x.id === b) && (!c || MODES.some((m) => m.id === c)) : a === 'openings' ? OPENINGS.some((o) => o.id === b) : a === 'vision' ? new RegExp(`\\b${b}:|'${b}'`).test(vision) : !b, s.id, 'this door leads nowhere', d.to);
  }
}
ok(new Set(SHOWS.map((s) => s.id)).size === SHOWS.length && SHOWS.every((s, i) => !i || s.age >= SHOWS[i - 1].age), 'ids and order');

// ---- what is said about chess is true ----
const plays = new Map(SHOWS.map((s) => [s.id, compile(s.script)]));
/** The position on the stage at the end of the line that says this. */
const at = (id: string, says: RegExp) => { const b = plays.get(id)!.beats.find((x) => says.test(x.text)); ok(b, id, 'nobody says', says); return new Chess(b!.cues[b!.cues.length - 1].snap.fen); };
const mate = (g: Chess) => g.inCheck() && !g.legal().length, cards = (id: string) => [...new Set(plays.get(id)!.beats.flatMap((b) => b.cues.map((c) => c.snap.card)))].filter(Boolean) as string[], count = (g: Chess, piece: number) => [...g.b].filter((p) => p === piece).length;
for (const [id, says] of [['quarrel', /^Checkmate/], ['short', /Checkmate!$/], ['missing', /^And now my brother/], ['jose', /^Papa\? Checkmate/]] as const) ok(mate(at(id, says)), id, 'is no mate', at(id, says).fen());
ok(at('missing', /Bishop, go/).legal().length === 0 || at('missing', /Bishop, go/).turn === 0, 'missing', 'the king had to step up'); { const g = at('missing', /What luck/); ok(g.play('c4f7') && g.legal().length === 1, 'missing', 'the king had a choice'); }
{ let n2 = 0; const g = new Chess(START), walk = (d: number): number => { if (!d) return 1; let s = 0; for (const m of g.legal()) { g.make(m); s += walk(d - 1); g.undo(); } return s; }; ok(walk(1) === 20 && walk(2) === 400, 'robot counts'); n2 = walk(4); ok(cards('robot').includes(n2.toLocaleString('en-US')) && n2 === 197281, 'robot', n2, cards('robot')); }
{ // Whoever puts two moves together: no mate can come earlier than the second move of Black.
  const g = new Chess(START); let early = 0; for (const a of g.legal()) { g.make(a); if (mate(g)) early++; for (const b of g.legal()) { g.make(b); if (mate(g)) early++; for (const c of g.legal()) { g.make(c); if (mate(g)) early++; g.undo(); } g.undo(); } g.undo(); } ok(!early, 'short', 'there is a shorter game'); }
{ // One grain, and always twice as many: the number on the sign belongs to the last square that was filled.
  const order = (x: string) => sqOf(x) + 1; for (const b of plays.get('wheat')!.beats) for (const c of b.cues) { const k = Object.keys(c.snap.things).map(order); if (!c.snap.card || !k.length) continue; ok((2n ** BigInt(Math.max(...k) - 1)).toLocaleString('en-US') === c.snap.card && k.length === Math.max(...k), 'wheat', c.snap.card, Math.max(...k), k.length); }
  const all = 2n ** 64n - 1n, tonnes = Number(all) * 0.000065 / 1000, year = 800e6; ok(all === 18446744073709551615n && tonnes / year > 1000, 'wheat', 'more than a thousand years', tonnes / year); }
{ // The shortest way for a king and for a knight.
  const far = (piece: string, from: string, to: string) => { const seen = new Set([from]); let edge = [from], d = 0; while (!seen.has(to)) { d++; edge = edge.flatMap((q) => { const g = new Chess(START); g.b.fill(0); g.b[sqOf(q)] = piece === 'k' ? 6 : 2; g.turn = 0; return g.legal().filter((m) => g.uci(m).startsWith(q)).map((m) => g.uci(m).slice(2, 4)); }).filter((q) => !seen.has(q) && seen.add(q)); } return d; };
  ok(far('k', 'e1', 'e8') === 7, 'late', 'seven steps'); ok(far('n', 'd4', 'e4') === 3 && far('n', 'd4', 'd5') === 3, 'hop', 'three jumps to the next square'); }
{ // The real game between space and Earth, 9 June 1970. The show plays its first and its last moves.
  const x = fromPgn('1.d4 d5 2.c4 dxc4 3.e3 e5 4.Bxc4 exd4 5.exd4 Nc6 6.Be3 Bd6 7.Nc3 Nf6 8.Nf3 O-O 9.O-O Bg4 10.h3 Bf5 11.Nh4 Qd7 12.Qf3 Ne7 13.g4 Bg6 14.Rae1 Kh8 15.Bg5 Neg8 16.Ng2 Rae8 17.Be3 Bb4 18.a3 Bxc3 19.bxc3 Be4 20.Qg3 c6 21.f3 Bd5 22.Bd3 b5 23.Qh4 g6 24.Nf4 Bc4 25.Bxc4 bxc4 26.Bd2 Rxe1 27.Rxe1 Nd5 28.g5 Qd6 29.Nxd5 cxd5 30.Bf4 Qd8 31.Be5+ f6 32.gxf6 Nxf6 33.Bxf6+ Rxf6 34.Re8+ Qxe8 35.Qxf6+ Kg8'), real = new Chess(x.fen), men = (g: Chess) => g.fen().split(' ')[0];
  const seen = plays.get('stars')!.beats.flatMap((b) => b.cues.map((c) => c.snap.fen.split(' ')[0])).filter((f, i, a) => f !== a[i - 1]), game = [men(real), ...x.moves.map((m) => { real.play(m); return men(real); })]; for (const f of seen) if (f !== '8/8/8/8/8/8/8/8') ok(game.includes(f), 'stars', 'this was never on the board', f);
  ok(count(real, 5) === 1 && count(real, 13) === 1 && count(real, 1) === 5 && count(real, 9) === 5 && men(real) === men(at('stars', /^A queen and five pawns/)), 'stars', 'a queen and five pawns each'); }
{ const g = at('short', /269 moves/); ok(!mate(g) && [...g.b].filter(Boolean).length === 5, 'short', 'the longest game ends with five pieces'); }
console.log(bad ? `${bad} of ${n} checks FAILED` : `shows: ${n} checks fine`); if (bad) process.exit(1);
