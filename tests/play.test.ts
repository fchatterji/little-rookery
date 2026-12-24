// Holds the playing and training part: openings, voices, stories, board games, words and the endgame gym.
// The gym lines in gymshow.ts were won against Stockfish's best defence, and are replayed here. `npx tsx tests/play.test.ts slow` plays every
// exercise out again, with Stockfish and the app's own engine on both sides (about 15 minutes, needs Stockfish).
import './browser';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess, START, gameEnd, positionProblem, sqOf, sqName, type Color } from '../src/core/chess';
import { Engine } from '../src/core/engine';
import { OPENINGS, GROUPS, openingOf, openingById, toUci } from '../src/content/openings';
import { EVENTS } from '../src/content/voices';
import { BOTS } from '../src/content/bots';
import { slip, plan as planFor, plain as plain2 } from '../src/core/coach';
import { lookOf } from '../src/core/talk';
import { MODES } from '../src/content/variants';
import { GYM, PARTS, WORDS, TOPICS } from '../src/content/training';
import { SHOW } from '../src/content/gymshow';
import { lessonById } from '../src/content/lessons';
import { review } from '../src/core/review';
import { tell } from '../src/core/story';
import { judge, gymStars } from '../src/core/gym';
import { MAKE, LEVELS, TOURS, finish, hopsOn } from '../src/core/vision';
import type { SavedGame } from '../src/state/store';

let bad = 0; const err = (...a: unknown[]) => { bad++; console.log('✗', ...a); }, slow = process.argv.includes('slow'), part = (t: string) => console.log(t);
const plain = (w: string, t: string, max: number) => { if (!t.trim()) err(w, 'is empty'); if (/[—–]/.test(t)) err(w, 'has a dash:', t); if (t.length > max) err(w, `is ${t.length} characters long:`, t); if (/undefined|null|NaN/.test(t)) err(w, 'has a hole:', t); };
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

part('openings'); {
  const ids = new Set<string>(); if (OPENINGS.length < 60) err('only', OPENINGS.length, 'openings');
  for (const o of OPENINGS) {
    if (ids.has(o.id)) err('opening twice', o.id); ids.add(o.id); plain(o.name, o.text, 150); if (o.plan !== undefined) plain(o.name, o.plan, 130); if (!GROUPS[o.group]) err(o.name, 'has no group');
    for (const l of o.lines) { const g = new Chess(START), u = toUci(l); for (const m of u) if (!g.play(m)) err(o.name, 'illegal move', m); if (openingOf(u, START)?.o.id !== o.id) err(o.name, 'is found as', openingOf(u, START)?.o.name); }
  }
  for (const b of BOTS) for (const l of [...b.opens.w, ...b.opens.b]) { const g = new Chess(START); for (const m of toUci(l)) if (!g.play(m)) err(b.name, 'plays an illegal opening', l); }
  // Another order of moves gives the same name.
  for (const [l, id] of [['d4 e6 e4 d5', 'french'], ['d4 c6 e4', 'caro'], ['Nc3 e6 d4 d5 e4', 'french'], ['Nf3 c5 e4', 'sicilian'], ['Nf3 d5 d4', 'closed'], ['e4 d6 Nf3 e5', 'philidor']]) { const f = openingOf(toUci(l), START)?.o.id; if (f !== id) err(l, 'is found as', f); }
}
part('coach'); {
  const L = (move: string, score: number, mate?: number, ...pv: string[]) => ({ move, score, mate, pv: [move, ...pv] });
  // The queen stands there for free, and a pawn is loose as well: the queen is what counts.
  const a = new Chess('4k3/8/8/3q4/8/2N3p1/7P/4K3 w - - 0 1'), b = new Chess(a.fen()); b.play('c3b1'); const S = slip(a, 'c3b1', b, L('c3d5', 900), L('g3h2', 900, undefined), 'Dot'); if (!S.missed || S.gain < 8) err('a free queen is not what was missed', S);
  const c = new Chess('3rk3/8/8/8/3Q3p/8/8/K7 w - - 0 1'), d = new Chess(c.fen()); d.play('a1b1'); if (slip(c, 'a1b1', d, L('d4h4', 400), L('d8d4', 500), 'Dot').missed) err('losing the queen is told as a missed pawn');
  if (plain2(L('a1a8', 29999, 1)).mate) err('a mate stays in a game with other rules');
  for (const [f, w] of [['6k1/5ppp/8/8/8/8/8/R2QK3 w - - 0 1', /ladder/], ['6k1/8/8/P7/8/8/8/4K3 w - - 0 1', /free road/], ['6k1/8/8/8/8/8/8/3QK3 w - - 0 1', /king comes to help/], ['r1bqk3/8/8/8/8/8/8/RNBQK2R w - - 0 1', /trade/], ['8/8/8/8/3k4/8/p7/R3K2b b - - 0 1', /free road/]] as const) { const p = planFor(new Chess(f)); plain('plan', p.text, 190); if (!w.test(p.text)) err('plan', f, p.text); }
  for (const x of BOTS) for (const e of Object.keys(EVENTS) as (keyof typeof EVENTS)[]) if (!lookOf(x, e)) err(x.name, 'has no face for', e);
}
part('voices'); for (const b of BOTS) { const all = new Set<string>(); for (const e of Object.keys(EVENTS) as (keyof typeof EVENTS)[]) { const L = b.voice[e]; if (!L?.length) err(b.name, 'is silent at', e); for (const t of L ?? []) { plain(`${b.name}, ${e}`, t, 60); if (all.has(t)) err(b.name, 'says it twice:', t); all.add(t); } } if (all.size < 45) err(b.name, 'has only', all.size, 'lines'); }
part('variants'); for (const m of MODES) { for (const me of [0, 1] as const) { const f = m.start(me), p = /k/i.test(f.split(' ')[0]) ? positionProblem(f) : null; if (p) err(m.id, p); } plain(m.name, m.rule, 120); plain(m.name, m.tip, 120); }

part('words'); {
  const ids = new Set<string>(); if (WORDS.length < 70) err('only', WORDS.length, 'words'); if (WORDS.some((w, i) => i && w.w.toLowerCase() < WORDS[i - 1].w.toLowerCase())) err('words are not in the order of the alphabet');
  for (const w of WORDS) {
    const g = new Chess(w.fen); if (ids.has(w.w)) err('word twice', w.w); ids.add(w.w); plain(w.w, w.t, 135); if (!TOPICS.some((t) => t.id === w.topic)) err(w.w, 'has no topic'); if (w.lesson && !lessonById(w.lesson)) err(w.w, 'points at no lesson', w.lesson); if (!w.arrows && !w.marks && g.b.every((x) => !x)) err(w.w, 'shows nothing');
    if (g.king[0] >= 0 && g.king[1] >= 0 && g.inCheck((1 - g.turn) as Color)) err(w.w, 'shows a position that cannot be');
  }
  for (const w of ['Checkmate', 'Promotion', 'Fork', 'Hanging piece', 'Trade', 'Skewer', 'Pin', 'Discovered attack', 'Castling', 'Development', 'Centre', 'Attack', 'Check', 'Passed pawn', 'Open file', 'Endgame']) if (!ids.has(w)) err('the coach links to a missing word', w);
}

part('board games'); {
  const go = (fen: string, u: string) => { const g = new Chess(fen); if (!g.play(u)) return null; const f = g.fen().split(' '); f[1] = 'w'; f[3] = '-'; return f.join(' '); };
  /** Counts moves with the rules of chess, not with the code that made the round. */
  const far = (fen: string, from: string, to: string) => { let Q = [fen], n = 0; const been = new Set([from]); while (Q.length && n < 9) { const N: string[] = []; n++; for (const f of Q) { const g = new Chess(f); for (const m of g.legal()) { const u = g.uci(m), t = u.slice(2, 4); if (g.b[sqOf(u.slice(0, 2))] === 1 || been.has(t)) continue; if (t === to) return n; been.add(t); N.push(go(f, u)!); } } Q = N; } return 0; };
  for (const k of Object.keys(MAKE)) for (let lv = 1; lv <= LEVELS[k]; lv++) for (let i = 0; i < 60; i++) {
    const r = MAKE[k](lv, rnd), w = `${k} level ${lv}`, g = new Chess(r.fen);
    if (r.t === 'choice') {
      plain(w, r.ask, 90); plain(w, r.why, 110); if (!(r.answer >= 0 && r.answer < r.options.length) || new Set(r.options).size < r.options.length) err(w, 'answer', r);
      if (k === 'steps') { const a = sqName([...g.b].findIndex((x) => x > 1)), n = far(r.fen, a, r.stars![0]); if ((n ? String(n) : 'Never') !== r.options[r.answer]) err(w, r.fen, r.stars, 'says', r.options[r.answer], 'but it is', n); }
      if (k === 'guards') { const s = Object.keys(r.marks!)[0], hits = new Set(g.legal().filter((m) => g.uci(m).slice(2, 4) === s).map((m) => g.uci(m).slice(0, 2))).size; if (lv === 2 && String(hits) !== r.options[r.answer]) err(w, r.fen, s, 'says', r.options[r.answer], 'but it is', hits); if (lv === 1) { const h = new Chess(r.fen); h.b[sqOf(s)] = 9; h.turn = 0; const n = new Set(h.legal().filter((m) => h.uci(m).slice(2, 4) === s).map((m) => h.uci(m).slice(0, 2))).size; if (String(n) !== r.options[r.answer]) err(w, r.fen, s, 'says', r.options[r.answer], 'but it is', n); } }
      if (k === 'verdict') { const e = gameEnd(g), is = e?.reason === 'checkmate' ? 'Checkmate' : e?.reason === 'stalemate' ? 'Stalemate' : g.inCheck() ? 'Check' : 'None of these'; if (is !== r.options[r.answer]) err(w, r.fen, 'says', r.options[r.answer], 'but it is', is); if (g.inCheck(0)) err(w, 'cannot be', r.fen); }
    } else if (r.t === 'tap') {
      for (const a of r.asks) { plain(w, a.text, 150); if (r.show && new Chess(r.show).b[sqOf(a.answer)] !== a.piece) err(w, 'asks for a piece that is not there', r); }
      if (r.path) { const kn = lv > 2; let at = r.path[0].slice(0, 2); for (const u of r.path) { const e = new Chess('8/8/8/8/8/8/8/8 w - - 0 1'); e.b[sqOf(at)] = kn ? 2 : 4; if (u.slice(0, 2) !== at || !e.legal().some((m) => e.uci(m) === u)) err(w, 'walks a wrong way', r); at = u.slice(2, 4); } if (at !== r.asks[0].answer) err(w, 'stops somewhere else', r); }
    } else {
      plain(w, r.ask, 100); let f: string | null = r.fen; const food = [...g.b].filter((x) => x > 8).length; if (r.best.length !== r.min || (r.kind === 'snack' && food !== r.min)) err(w, 'counts wrong', r);
      for (const u of r.best) { const before = f ? new Chess(f) : null, ate = before?.b[sqOf(u.slice(2, 4))]; f = f && go(f, u); if (!f || (r.kind === 'snack' ? !ate : !!ate || new Chess(f).attackers(sqOf(u.slice(2, 4)), 1).length)) { err(w, 'the shown way does not work', r); break; } } if (r.kind === 'sneak' && r.best[r.min - 1].slice(2, 4) !== r.to) err(w, 'does not reach the star', r);
    }
  }
  for (const { w, h, from } of TOURS) { const rest = finish(w, h, [from]); if (!rest) { err('no tour on', w, h); continue; } const P = [from, ...rest]; if (new Set(P).size !== w * h || P.some((s, i) => i && !hopsOn(w, h, P[i - 1]).includes(s))) err('broken tour on', w, h); }
}

part('gym, shown lines'); {
  let last = 0; const ids = new Set<string>(); if (GYM.length < 30) err('only', GYM.length, 'exercises');
  for (const x of GYM) {
    const p = positionProblem(x.fen), g = new Chess(x.fen); if (p) err(x.id, p); if (ids.has(x.id)) err('twice', x.id); ids.add(x.id); if (x.part < last || !PARTS[x.part - 1]) err(x.id, 'is out of order'); last = x.part; if (x.par > x.max) err(x.id, 'par is above the limit'); plain(x.id, x.text, 150); plain(x.id, x.hint, 150); if (x.lesson && !lessonById(x.lesson)) err(x.id, 'points at no lesson'); if (x.goal === 'take' && !g.b[sqOf(x.target ?? 'a1')]) err(x.id, 'has nothing to take');
    let v: ReturnType<typeof judge> = null, n = 0; for (const [i, u] of (SHOW[x.id] ?? '').split(' ').entries()) { if (v) err(x.id, 'the shown line goes on after the end'); if (!g.play(u)) { err(x.id, 'the shown line has an illegal move', u); break; } n = (i >> 1) + 1; v = judge(x, g, n, i % 2 === 0); }
    if (v ? !v.won : x.goal !== 'draw') err(x.id, 'the shown line does not win', v?.text); if (v && gymStars(x, n) < 3) err(x.id, 'the shown line gets only', gymStars(x, n), 'stars');
  }
  for (const id of ['qq', 'rr', 'qr', 'q', 'race', 'r', 'kp', 'opp', 'pp', 'qp', 'bb', 'rp']) if (!ids.has(id)) err('an exercise that children have finished is gone:', id);
}

const eng = new Engine(), SF = '/usr/games/stockfish';
async function gym() {
  if (!existsSync(SF)) { console.log('  no Stockfish here, so the gym was not played out'); return; } part('gym, played out in all four pairings');
  const sf = spawn(SF); let on: (l: string) => void = () => {}; createInterface({ input: sf.stdout }).on('line', (l) => on(l)); const ask = (fen: string, h: string[], ms: number) => new Promise<string>((r) => { on = (l) => { if (l.startsWith('bestmove')) r(l.split(' ')[1]); }; sf.stdin.write(`position fen ${fen}${h.length ? ' moves ' + h.join(' ') : ''}\ngo nodes ${ms * 1000}\n`); }); const app = (fen: string, h: string[], ms: number) => eng.think(fen, { history: h, ms })[0].move;
  for (const x of GYM) for (const [a, d] of ['sa', 'aa', 'ss', 'as']) {
    const g = new Chess(x.fen), h: string[] = []; let v: ReturnType<typeof judge> = null, k = 0; while (!v && k++ < x.max) for (const mine of [true, false]) { const u = (mine ? a : d) === 's' ? await ask(x.fen, h, mine ? 400 : 120) : app(x.fen, h, 250); g.play(u); h.push(u); v = judge(x, g, k, mine); if (v) break; }
    // Against Stockfish the app may need a second try, so only a warning.
    if (!v?.won) (a === 'a' && d === 's' ? console.log.bind(null, '  look at') : err)(x.id, `${a === 's' ? 'Stockfish' : 'the app'} against ${d === 's' ? 'Stockfish' : 'the app'}:`, v?.text ?? 'no result', 'after', k);
  } sf.kill();
}
async function stories() {
  part('stories'); type Want = { name: string; moves: string; me: 0 | 1; result: 'win' | 'loss' | 'draw'; reason: string; opening?: string; kinds: RegExp; says: RegExp; next?: string };
  const L: Want[] = [
    { name: 'quick mate', moves: 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7', me: 0, result: 'win', reason: 'checkmate', kinds: /great/, says: /Checkmate|checkmate/ },
    { name: 'missed mate', moves: 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5h4 f8e7 d2d3 d7d6 g1f3 c8g4', me: 0, result: 'loss', reason: 'resign', kinds: /missed/, says: /caught at once/, next: 'mate' },
    { name: 'lost queen', moves: 'e2e4 e7e5 d1g4 d7d6 g4g3 g8f6 g3f3 c8g4 f3b3 d8c8 b3b7 c8b7 b1c3 b8c6 g1f3 g4f3 g2f3 c6d4', me: 0, result: 'loss', reason: 'resign', kinds: /slip/, says: /queen/, next: 'safe' },
    { name: 'black fork', moves: 'e2e4 e7e5 g1f3 b8c6 b1c3 c6d4 f3e5 d8g5 e5f3 d4c2 d1c2 g5g2 h1g1 g2f3', me: 1, result: 'win', reason: 'resign', kinds: /great|slip|missed/, says: /./ },
  ];
  for (const w of L) {
    const moves = w.moves.split(' '), g = new Chess(START); for (const m of moves) if (!g.play(m)) { err(w.name, 'illegal', m); return; }
    const s = { id: 't', date: 1, bot: 'waffles', variant: 'chess', start: START, moves, me: w.me, result: w.result, reason: w.reason } as SavedGame, ps = await review(START, moves, 'chess', () => {}, () => true, 80); if (!ps) { err(w.name, 'no review'); continue; }
    const t = tell(s, ps, 'Waffles'), all = t.moments.map((m) => `${m.kind}: ${m.title}. ${m.text} ${m.ask} ${m.tell}`).join('\n'); if (!t.moments.length || t.moments.length > 3) err(w.name, t.moments.length, 'moments'); if (!t.moments.some((m) => w.kinds.test(m.kind))) err(w.name, 'has the wrong moments:\n' + all); if (!w.says.test(all)) err(w.name, 'never says', w.says, '\n' + all); if (w.next && t.next.lesson !== w.next) err(w.name, 'sends the child to', t.next.lesson); if (t.next.lesson && !lessonById(t.next.lesson)) err(w.name, 'sends the child to no lesson');
    if (t.moments.some((m, i) => i && m.i <= t.moments[i - 1].i)) err(w.name, 'tells it in the wrong order'); plain(w.name, t.well, 120); plain(w.name, t.next.text, 120); for (const m of t.moments) { const h = new Chess(m.fen); plain(w.name, m.text, 220); plain(w.name, m.ask, 160); plain(w.name, m.tell, 160); if (h.turn !== w.me) err(w.name, 'shows a move of the friend'); if (!h.play(m.best)) err(w.name, 'has an illegal best move', m.best); }
    if (w.name === 'missed mate' && !t.chances.some((m) => m.best === 'h5f7')) err('the missed mate does not become a puzzle');
  }
}
await stories(); if (slow) await gym(); console.log(bad ? `${bad} problems` : 'PASS play'); process.exit(bad ? 1 : 0);
