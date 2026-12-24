// Checks every riddle of the riddle tree and the journey against another rules library, and that each can be asked, answered and explained. Trick pictures and the story are read here too.
import './browser';
import { readFileSync } from 'node:fs';
import { Chess as Other, type Square } from 'chess.js';
import { Chess, gameEnd } from '../src/core/chess';
import { parseItem, isRiddle } from '../src/core/library';
import { build, KINDS, RIDDLES, armies, checksIn, mateIn, type Riddle, type Ask } from '../src/core/riddles';
import { tapAnswer, placeAnswer, placed } from '../src/core/steps';
import { TRICK, GROUPS } from '../src/content/tricks';
import { STORY, recap } from '../src/content/story';
import { THEMES } from '../src/content/themes';
import { BOTS } from '../src/content/bots';
let bad = 0, n = 0; const ok = (c: unknown, ...a: unknown[]) => { n++; if (!c) { bad++; if (bad < 60) console.log('✗', ...a); } };
const lines = (f: string) => readFileSync(`public/data/${f}.txt`, 'utf8').trim().split('\n'), own = lines('riddles').map(parseItem), road = lines('worlds').map(parseItem).filter(isRiddle), all = [...own, ...road] as Riddle[];
const V: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 }, uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? ''), same = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const words = (t: string) => t.split(/\s+/).filter(Boolean).length, clean = (t: string, max: number, ...at: unknown[]) => { ok(t && !/[—–]|undefined|NaN|\bnull\b/.test(t), ...at, 'text:', t); ok(words(t) <= max, ...at, words(t), 'words:', t); };
/** The same position with the other side to move. */
const turned = (fen: string) => { const f = fen.split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; return new Other(f.join(' ')); };
const loss = (c: Other, m: { from: string; to: string; piece: string; captured?: string; promotion?: string }) => { c.move(m); const back = c.moves({ verbose: true }).some((x) => x.to === m.to); c.undo(); return V[m.captured!] - (back ? V[m.piece] : 0); };
/** Is there a mate in n or fewer? Our own search names the move, and the other library plays every answer to it. */
const key = (fen: string, u: string, n: number) => { const g = new Chess(fen); g.play(u); const R = g.legal(); return R.length > 0 && R.every((r) => { g.make(r); const y = mateIn(g, n - 1); g.undo(); return y; }); };
const forced = (c: Other, n: number): boolean => { const M = c.moves({ verbose: true }), m = M.find((x) => x.san.endsWith('#')) ?? (n > 1 ? M.find((x) => key(c.fen(), uci(x), n)) : undefined); if (!m) return false; c.move(m); const good = c.isCheckmate() || c.moves({ verbose: true }).every((x) => { c.move(x); const y = forced(c, n - 1); c.undo(); return y; }); c.undo(); return good; };

ok(all.every(isRiddle), 'only riddles in riddles.txt'); ok(new Set(all.map((r) => r.id)).size === all.length, 'every riddle once');
for (const r of all) {
  const at = `${r.kind} ${r.fen}`, d = r.data.split(';'), c = new Other(r.fen), me = c.turn(), them = me === 'w' ? 'b' : 'w', L = c.moves({ verbose: true }); let q: ReturnType<typeof build>; try { q = build(r); } catch (e) { ok(false, at, String(e)); continue; }
  ok(r.kind in KINDS && r.rating > 300 && r.rating < 2400, at, 'rating', r.rating); clean(q.text, 34, at); if (q.hint) clean(q.hint, 30, at);
  switch (r.kind) {
    case 'run': { const K = c.board().flat().find((x) => x?.type === 'k' && x.color === me)!.square; ok(c.inCheck() && q.t === 'tap' && same(tapAnswer(q), [...new Set(L.filter((m) => m.from === K).map((m) => m.to))]), at, 'king moves'); break; }
    case 'loose': { const free = [...new Set(L.filter((m) => m.captured && !m.flags.includes('e') && !m.promotion && (c.move(m), !c.moves({ verbose: true }).some((x) => x.to === m.to) ? (c.undo(), true) : (c.undo(), false))).map((m) => m.to as string))]; ok(same(d, free), at, d, free); break; }
    case 'guard': { const pc = c.get(d[0] as Square)!, g = c.attackers(d[0] as Square, pc.color); ok(same(d.slice(1), g), at, d, g); break; }
    case 'army': { const sum = { w: 0, b: 0 }; for (const x of c.board().flat()) if (x && x.type !== 'k') sum[x.color] += V[x.type]; const a = armies(r.fen); ok(a.sum[0] === sum.w && a.sum[1] === sum.b, at, a.sum, sum); ok((q as Ask).options[0] === (sum.w === sum.b ? 'Both the same' : sum.w > sum.b ? 'White' : 'Black'), at, (q as Ask).options, sum); break; }
    case 'pic': { ok(c.isCheckmate(), at, 'the first picture is no mate'); for (const f of d) { const o = new Other(f + ' 0 1'); ok(o.inCheck() && !o.isCheckmate(), at, 'second mate', f); } ok(d.length > 1 && q.t === 'boards' && q.no!.length === d.length, at); if (q.t === 'boards') q.no!.forEach((x) => { clean(x, 22, at); const m = /king can still go to (\w\d)/.exec(x); if (m) ok(d.some((f) => new Other(f + ' 0 1').moves({ verbose: true }).some((y) => y.piece === 'k' && y.to === m[1])), at, x); }); break; }
    case 'last': { if (q.t !== 'place') { ok(false, at); break; } const a = placeAnswer(q); ok(a.length && a.length < 4, at, a); for (let i = 0; i < 64; i++) { const s = 'abcdefgh'[i % 8] + (1 + (i >> 3)); if (c.get(s as Square)) continue; const h = placed(q, s); if (!h) continue; let mate = false; try { mate = new Other(h.fen()).isCheckmate(); } catch { continue; } ok(mate === a.includes(s), at, s, mate); } break; }
    case 'checks': { const x = L.filter((m) => /[+#]/.test(m.san)).map(uci); ok(same(x, checksIn(r.fen)), at, x); ok(+(q as Ask).options[0] === x.length && new Set((q as Ask).options).size === (q as Ask).options.length, at, (q as Ask).options, x.length); break; }
    case 'trap': { const m = L.find((y) => uci(y) === d[1]); ok(m?.captured, at, 'no capture'); if (!m) break; const x = (c.move(m), c.moves({ verbose: true })); c.undo(); if (d[0] === 'y') ok(!x.some((y) => y.to === m.to), at, 'can be taken back'); else { const s = (q as Ask).show!; ok(s.length === 2 && x.some((y) => uci(y) === s[1] && y.captured), at, 'the answer takes nothing', s); ok(!/fair swap|better/.test((q as Ask).why), at, (q as Ask).why); } break; }
    case 'two': { const line = d[0].split(' '); ok(line[0] !== d[1] && L.some((m) => uci(m) === d[1]), at, 'same move'); const o = new Other(r.fen); for (const u of line) try { o.move(u); } catch { ok(false, at, 'cannot play', u); break; } break; }
    case 'want': { const o = turned(r.fen), M = o.moves({ verbose: true }); if (d[0] === 'mate') { const t = [...new Set(M.filter((m) => m.san.endsWith('#')).map((m) => m.to as string))]; ok(same(t, [d[1]]), at, t); } else { const t = [...new Set(M.filter((m) => m.captured && !m.flags.includes('e') && loss(o, m) > 0).map((m) => m.to as string))]; ok(same(t, [d[1]]), at, t, d[1]); ok(c.get(d[1] as Square)?.color === me, at, 'not a piece of the child'); } break; }
    case 'save': { const o = turned(r.fen), hit = o.moves({ verbose: true }).some((m) => m.to === d[0] && m.captured && loss(o, m) >= 2); ok(hit, at, 'nothing is in danger'); ok(d.slice(1).every((u) => L.some((m) => uci(m) === u)) && L.length - d.length + 1 >= 4, at, 'answers', d); break; }
    case 'few': ok(+r.data >= 1 && +r.data <= 3 && q.t === 'play' && q.max > +r.data && !c.isGameOver(), at); ok(+r.data === 1 || !L.some((m) => m.san.endsWith('#')), at, 'has a mate in one'); ok(forced(c, +r.data), at, 'no mate in', r.data); break;
  }
  if (q.t === 'ask') {
    clean(q.why, 34, at); ok(q.options.length > 1 && q.options.length < 5 && new Set(q.options).size === q.options.length, at, q.options); ok(q.no && q.no.length === q.options.length - 1, at, 'an answer without words'); if (q.order) ok(same(q.order.map(String), q.options.map((_, i) => String(i))), at, q.order);
    for (const [moves, say] of [[q.show, q.why], ...q.no!.map((x) => [x.moves, x.say])] as [string[] | undefined, string][]) { clean(say, 34, at); if (!moves) continue; const o = new Other(r.fen); for (const u of moves) try { o.move(u); } catch { ok(false, at, 'cannot show', moves); break; } if (/checkmate/i.test(say)) ok(o.isCheckmate() || /gave checkmate|not checkmate|to checkmate/.test(say), at, 'says checkmate:', say); }
  } else if (q.t === 'tap') { const a = tapAnswer(q); ok(a.length > 0 && a.length < 8, at, a); }
}
for (const k of RIDDLES) { const o = own.filter((r) => isRiddle(r) && r.kind === k); ok(o.length >= 25, k, 'has only', o.length, 'riddles'); ok(BOTS.some((b) => b.id === KINDS[k].who), k, 'has no friend'); clean(KINDS[k].about, 9, k); } ok(new Set(RIDDLES.map((k) => KINDS[k].who)).size === RIDDLES.length, 'every friend asks one kind');

// ---- the picture of every trick ----
ok(GROUPS.map((g) => g.codes).join('').length === Object.keys(THEMES).filter((c) => !THEMES[c].hidden).length && Object.keys(THEMES).every((c) => THEMES[c].hidden || (TRICK[c] && GROUPS.some((g) => g.codes.includes(c)))), 'a trick has no picture or no group');
for (const [k, t] of Object.entries(TRICK)) { const o = new Other(t.fen), g = new Chess(t.fen); clean(t.text.replace(/\*/g, ''), 34, 'trick', k); for (const u of t.demo) { try { o.move(u); } catch { ok(false, 'trick', k, 'cannot play', u); } ok(g.play(u), 'trick', k, u); } if (/[abcijkmwy]/.test(k)) ok(o.isCheckmate() && gameEnd(g)?.reason === 'checkmate', 'trick', k, 'does not end in mate'); }

// ---- the story ----
const cast = new Set(['pip', 'wisp', 'glim', ...BOTS.map((b) => b.id)]); ok(STORY.length === 12, 'chapters', STORY.length);
STORY.forEach((s, w) => { ok(s.scenes.map((x) => x.at).join() === '0,2,4,6', 'chapter', w, 'has scenes at', s.scenes.map((x) => x.at)); clean(s.dare, 24, 'chapter', w); for (const x of s.scenes) { ok(x.lines.length > 1 && x.lines.length < 5, 'chapter', w, x.at, x.lines.length, 'lines'); for (const l of x.lines) { ok(cast.has(l.who), 'who is', l.who); clean(l.say, 24, 'chapter', w, x.at); } } });
for (let i = 0; i < 12; i++) for (const l of recap(i)) clean(l.say, 24, 'recap', i);
console.log(`riddles: ${all.length} (${road.length} on the road), ${n} checks, problems ${bad}`); process.exit(bad ? 1 : 0);
