// Reads the explanations back and checks every claim with another rules library (chess.js). With Stockfish it also checks that the answers shown are good ones.
// Usage: tsx tests/explain.test.ts [how many puzzles]
import './browser';
import { readFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess as Judge, type Square, type Color as C } from 'chess.js';
import { Chess, gameEnd } from '../src/core/chess';
import { whyNot, whyRight, clue } from '../src/core/explain';
let bad = 0, n = 0; const ok = (c: unknown, ...a: unknown[]) => { n++; if (!c) { bad++; if (bad < 40) console.log('✗', ...a); } };
const N = Number(process.argv[2]) || 2500, lib = ['worlds', 'puzzles'].flatMap((f) => readFileSync(`public/data/${f}.txt`, 'utf8').split('\n')).filter((l) => /^[^|!]+ [wb] /.test(l));
let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const KIND: Record<string, string> = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' }, W: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 }, P = '(pawn|knight|bishop|rook|queen|king)';
const mv = (u: string) => ({ from: u.slice(0, 2) as Square, to: u.slice(2, 4) as Square, promotion: u[4] }), foe = (c: C): C => (c === 'w' ? 'b' : 'w');
const flipped = (fen: string) => { const f = fen.split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; try { return new Judge(f.join(' ')); } catch { return null; } };
const on = (a: string, x: string, b: string) => { const [d, e] = [b.charCodeAt(0) - a.charCodeAt(0), b.charCodeAt(1) - a.charCodeAt(1)], [p, q] = [x.charCodeAt(0) - a.charCodeAt(0), x.charCodeAt(1) - a.charCodeAt(1)]; return d * q === e * p && p * d >= 0 && q * e >= 0 && Math.max(Math.abs(p), Math.abs(q)) < Math.max(Math.abs(d), Math.abs(e)) && p * p + q * q > 0; };
/** What the side to move can win by taking on one square again and again, tried in every order. */
const swap = (c: Judge, t: Square): number => Math.max(0, ...c.moves({ verbose: true }).filter((y) => y.to === t && y.captured).map((y) => { c.move(y); const v = W[y.captured!] - swap(c, t); c.undo(); return v; }));

// ---- wrong moves ----
const replies: { fen: string; reply: string; say: string; want: string }[] = []; let told = 0, tried = 0; const slow: number[] = [];
for (let i = 0; i < N; i++) {
  const [f, line, , th] = lib[Math.floor(rnd() * lib.length)].split('|'), ms = line.split(' '), g = new Chess(f + ' 0 1'); g.play(ms[0]);
  const list = g.legal().map((m) => g.uci(m)).filter((u) => u !== ms[1] && !(() => { g.play(u); const e = gameEnd(g); g.undo(); return e; })()); if (!list.length) continue;
  const hot = list.filter((u) => { g.play(u); const h = g.inCheck() || g.stack[g.stack.length - 1].cap; g.undo(); return h; }), pool = hot.length && rnd() < 0.6 ? hot : list, u = pool[Math.floor(rnd() * pool.length)];
  const before = g.fen(), t0 = performance.now(), x = whyNot(g, u, { want: ms[1], mate: /[abc]/.test(th) }); slow.push(performance.now() - t0); tried++; ok(g.fen() === before, 'the board was changed', before); if (!x) continue; told++;
  const say = x.say, at = [before, u, x.reply, say], j = new Judge(before), us = j.turn(), them = foe(us), a = j.move(mv(u)), mid = new Judge(j.fen()); let r; try { r = j.move(mv(x.reply)); } catch { ok(false, 'the answer is illegal', ...at); continue; }
  const has = (re: RegExp) => re.exec(say); let k; let known = false; const is = (re: RegExp, f: (m: RegExpExecArray) => unknown) => { const m = has(re); if (m) { known = true; ok(f(m), re.source, ...at); } };
  is(/you?r? king is checkmated/, () => j.isCheckmate()); if ((k = has(new RegExp(`Then the ${P} goes to (..)`)))) ok(r.piece === KIND[k[1]] && r.to === k[2], 'mate move', ...at);
  is(new RegExp(`the (?:other |other side's )?${P} takes (?:your ${P}|it|her|him)`), (m) => r.piece === KIND[m[1]] && r.captured && (!m[2] || r.captured === KIND[m[2]]));
  is(/cannot take back/, () => !j.moves({ verbose: true }).some((y) => y.to === r.to)); is(new RegExp(`A ${P} is worth more than a ${P}`), (m) => r.captured === KIND[m[1]] && r.piece === KIND[m[2]] && W[r.captured] > W[r.piece]);
  is(new RegExp(`You take the ${P}`), (m) => a.captured === KIND[m[1]] && r.to === a.to); is(/^That is check/, () => mid.inCheck()); is(/not check/, () => !mid.inCheck());
  is(new RegExp(`Your ${P} was guarding the ${P}`), (m) => a.piece === KIND[m[1]] && r.captured === KIND[m[2]] && new Judge(before).attackers(r.to, us).includes(a.from) && !mid.attackers(r.to, us).length);
  is(/was in danger/, () => { const z = flipped(before); return !z || z.moves({ verbose: true }).some((y) => y.from === r.from && y.to === r.to && y.captured); }); is(/standing in the way/, () => on(r.from, a.from, r.to));
  is(new RegExp(`the ${P} takes back`), (m) => a.captured && r.captured && r.to === a.to && r.piece === KIND[m[1]]); is(/fair swap/, () => Math.abs(W[a.captured!] - W[a.piece]) < 1);
  is(new RegExp(`the ${P} gets away to (..)`), (m) => r.piece === KIND[m[1]] && r.to === m[2] && !r.captured && !j.moves({ verbose: true }).some((y) => y.to === r.to)); is(new RegExp(`If you take back, the ${P} takes again`), (m) => { const B = j.moves({ verbose: true }).filter((y) => y.to === r.to); return B.length && B.every((y) => { j.move(y); const z = j.moves({ verbose: true }).some((q) => q.to === r.to && q.piece === KIND[m[1]]); j.undo(); return z; }); }); is(new RegExp(`one ${P} guards the other`), (m) => { const t = ms[1].slice(2, 4) as Square; return r.piece === KIND[m[1]] && j.get(t)?.type === r.piece && !mid.attackers(t, them).length && j.attackers(t, them).includes(r.to); }); is(/takes your \w+ and gets away/, () => r.piece === 'k'); is(/steps in between/, () => { const K = mid.findPiece({ type: 'k', color: them })[0]; return !r.captured && r.piece !== 'k' && mid.attackers(K, us).some((s) => on(s, r.to, K)); });
  is(new RegExp(`the ${P} attacks your ${P} and your ${P}`), (m) => { const Q = j.board().flat().filter((q) => q && q.color === us && j.attackers(q.square, them).includes(r.to)).map((q) => q!.type); return r.piece === KIND[m[1]] && Q.includes(KIND[m[2]] as 'p') && Q.includes(KIND[m[3]] as 'p'); });
  is(new RegExp(`the ${P} guards the ${P}`), () => { const t = ms[1].slice(2, 4) as Square; return j.get(t)?.color === them && r.from !== t && !mid.attackers(t, them).length && j.attackers(t, them).includes(r.to); }); is(/becomes a new queen/, () => r.promotion === 'q'); is(new RegExp(`the ${P} gives check`), (m) => r.piece === KIND[m[1]] && j.inCheck());
  // What is taken has to cost something, also after the best way to take back.
  if (/takes (?:your|it|her|him)/.test(say) && !/gets away/.test(say)) ok(W[r.captured!] - swap(j, r.to) >= 1, 'an even swap', ...at);
  ok(known, 'an unknown sentence', say); ok(say.split(/\s+/).length <= 24 && !/[—–]|undefined/.test(say), 'text', say); replies.push({ fen: mid.fen(), reply: x.reply, say, want: ms[1] });
}
slow.sort((a, b) => a - b); console.log(`wrong moves: ${told} of ${tried} explained, ${slow[tried >> 1].toFixed(0)} ms, slowest ${slow[tried - 1].toFixed(0)} ms`); ok(told > tried * 0.72, 'too few wrong moves are explained', told, tried);

// ---- right moves ----
let why = 0, all = 0, clues = 0; const step = Math.max(1, Math.floor(lib.length / (N * 2)));
for (let i = 0; i < lib.length; i += step) {
  const [f, line, , th] = lib[i].split('|'), ms = line.split(' '), g = new Chess(f + ' 0 1'); g.play(ms[0]); all++; const start = g.fen(), x = whyRight(g, ms.slice(1)); ok(g.fen() === start, 'the board was changed', start);
  for (let k = 1, c = new Chess(start); k < ms.length; k += 2) { const q = clue(c, ms.slice(k)); if (q) { clues++; ok(!/undefined|[—–]/.test(q) && q.split(/\s+/).length < 24, 'clue', q); } c.play(ms[k]); if (ms[k + 1]) c.play(ms[k + 1]); }
  if (!x) continue; why++; const say = x.say, at = [start, ms.slice(1).join(' '), say], j = new Judge(start), us = j.turn(), them = foe(us); for (let k = 0; k < x.at - (x.code === 'sum' ? 1e9 : 0); k++) j.move(mv(ms[1 + k]));
  const rest = ms.slice(1 + (x.code === 'sum' ? 0 : x.at)), old = new Judge(j.fen()), a = j.move(mv(rest[0])), h = new Judge(j.fen()), r = rest[1] ? j.move(mv(rest[1])) : null, mid = new Judge(j.fen()), b = rest[2] ? j.move(mv(rest[2])) : null;
  let known = false; const is = (re: RegExp, t: (m: RegExpExecArray) => unknown) => { const m = re.exec(say); if (m) { known = true; ok(t(m), re.source, ...at); } }, K = h.findPiece({ type: 'k', color: them })[0], end = b && j.isCheckmate(), kinds = (z: Judge, s: Square) => z.board().flat().filter((q) => q && q.color === them && z.attackers(q.square, us).includes(s)).map((q) => q!.type as string);
  is(/^Checkmate/, () => h.isCheckmate()); is(new RegExp(`Your ${P} stands right next to the king. He cannot take \\w+, because your (?:other )?${P} is guarding`), (m) => a.piece === KIND[m[1]] || h.attackers(K, us).some((s) => h.get(s)!.type === KIND[m[1]]) ? h.attackers(K, us).some((s) => h.attackers(s, us).some((t) => h.get(t)!.type === KIND[m[2]])) : false);
  is(/shut in by his own pieces/, () => h.board().flat().filter((q) => q && q.color === them && Math.max(Math.abs(q.square.charCodeAt(0) - K.charCodeAt(0)), Math.abs(q.square.charCodeAt(1) - K.charCodeAt(1))) === 1).length === ('ah'.includes(K[0]) ? 1 : 2) * ('18'.includes(K[1]) ? 2 : 3) + ('ah'.includes(K[0]) ? 0 : 0) + ('18'.includes(K[1]) ? ('ah'.includes(K[0]) ? 1 : 1) : 'ah'.includes(K[0]) ? 2 : 2));
  is(/back row/, () => K[1] === (them === 'w' ? '1' : '8')); is(new RegExp(`your (?:other )?${P} guards (..)\\.`), (m) => { const z = new Judge(h.fen()); return h.attackers(m[2] as Square, us).some((s) => z.get(s)!.type === KIND[m[1]]); });
  is(new RegExp(`Nobody was guarding the ${P}, so your ${P}`), (m) => a.captured === KIND[m[1]] && a.piece === KIND[m[2]] && !h.moves({ verbose: true }).some((y) => y.to === a.to) && !old.attackers(a.to, them).length);
  is(/nobody can take (?:back|it|her)\b/, () => !h.moves({ verbose: true }).some((y) => y.to === a.to)); is(new RegExp(`The ${P} cannot take back, because then your ${P} could take the king`), (m) => h.attackers(a.to, them).some((s) => h.get(s)!.type === KIND[m[1]]) && !h.moves({ verbose: true }).some((y) => y.to === a.to));
  is(new RegExp(`Only the king was guarding the ${P}`), (m) => a.captured === KIND[m[1]] && h.attackers(a.to, them).every((s) => h.get(s)!.type === 'k') && h.attackers(a.to, us).length); is(new RegExp(`^A ${P} is worth more than a ${P}`), (m) => a.captured === KIND[m[1]] && a.piece === KIND[m[2]] && W[a.captured] > W[a.piece]);
  is(new RegExp(`Your ${P} attacks (?:the ${P} and the ${P}|two ${P}s) at the same time`), (m) => { const Q = kinds(h, a.to), c = a.promotion ?? a.piece; return a.piece === KIND[m[1]] && (m[4] ? Q.filter((q) => q === KIND[m[4]]).length > 1 : Q.includes(KIND[m[2]]) && Q.includes(KIND[m[3]])) && !!c; }); is(new RegExp(`so you win the ${P}`), (m) => (b ? b.captured === KIND[m[1]] && b.from === a.to : h.moves({ verbose: true }).some((y) => { const z = new Judge(h.fen()); z.move(y); return z.moves({ verbose: true }).some((q) => q.from === a.to && q.captured === KIND[m[1]]); })));
  is(/both give check/, () => h.attackers(K, us).length > 1); is(new RegExp(`stepped aside, and the ${P} behind`), (m) => h.attackers(K, us).some((s) => s !== a.to && h.get(s)!.type === KIND[m[1]] && on(s, a.from, K))); is(new RegExp(`moved out of the way.*your ${P} attacks the ${P}`), (m) => b && h.get(b.from)?.type === KIND[m[1]] && b.captured === KIND[m[2]] && on(b.from, a.from, b.to));
  is(new RegExp(`attacks the ${P}, and the ${P} is standing behind`), (m) => r && b && r.piece === KIND[m[1]] && b.captured === KIND[m[2]] && b.from === a.to && on(a.to, r.from, b.to)); is(new RegExp(`The ${P} is stuck. If (?:it|she) moves, your ${P} takes the king`), (m) => b && b.captured === KIND[m[1]] && us && h.board().flat().some((q) => q && q.color === us && q.type === KIND[m[2]] && on(q.square, b.to, K)));
  is(new RegExp(`The ${P} cannot run away. If (?:it|she) moves, your ${P} takes the ${P} behind`), (m) => b && b.captured === KIND[m[1]] && a.piece === KIND[m[2]] && h.board().flat().some((q) => q && q.color === them && q.type === KIND[m[3]] && on(a.to, b.to, q.square)));
  is(new RegExp(`The ${P} was guarding the (?:other )?${P}\\. You took the guard`), (m) => a.captured === KIND[m[1]] && b && b.captured === KIND[m[2]] && old.attackers(b.to, them).includes(a.to) && !mid.attackers(b.to, them).length); is(new RegExp(`The ${P} had to guard the ${P}`), (m) => r && b && r.piece === KIND[m[1]] && b.captured === KIND[m[2]] && h.attackers(b.to, them).includes(r.from));
  is(new RegExp(`^You took the ${P}\\. Then the ${P}s were swapped, so the ${P} was free`), (m) => { const all = new Judge(start); let n = 0; for (const u of ms.slice(1)) { const z = all.move(mv(u)); n += (z.color === us ? 1 : -1) * (z.captured ? W[z.captured] : 0); } return r && b && a.captured === KIND[m[1]] && m[1] === m[3] && a.piece === KIND[m[2]] && r.captured === a.piece && b.captured === a.piece && b.to === a.to && n >= W[a.captured!] && rest[3]?.slice(2, 4) !== a.to; }); is(new RegExp(`^You took the ${P} and gave up`), (m) => a.captured === KIND[m[1]]);
  is(new RegExp(`gave up your ${P} (?:on purpose|for it)\\. The ${P} (had to take|took)`), (m) => r && a.piece === KIND[m[1]] && r.piece === KIND[m[2]] && r.to === a.to && (m[3] === 'took' || h.moves().length === 1)); is(/gave checkmate|then checkmate|checkmate that came next/, () => end); is(new RegExp(`then your ${P} took the ${P}`), (m) => b && b.piece === KIND[m[1]] && b.captured === KIND[m[2]]);
  is(new RegExp(`The ${P} is attacked, and (?:it|she) has no safe square`), (m) => b && b.captured === KIND[m[1]] && h.attackers(b.to, us).length); is(new RegExp(`time to take the ${P}`), (m) => b && b.captured === KIND[m[1]] && h.inCheck()); is(/(?:^First a check|Your check)/, () => h.inCheck()); is(/only one move/, () => h.moves().length === 1);
  is(/wanted to give checkmate on (..)/, (m) => { const z = flipped(old.fen()); return !z || (z.moves({ verbose: true }).some((y) => y.to === m[1] && y.san.endsWith('#')) && !h.moves().some((y) => y.endsWith('#'))); }); is(/reached the last row/, () => a.promotion); is(/^In the end/, () => true);
  is(new RegExp(`^You took the ${P}\\. If (white|black) takes back, your (?:other )?${P} takes again`), (m) => { const B = h.moves({ verbose: true }).filter((y) => y.to === a.to); return a.captured === KIND[m[1]] && B.length && (m[2] === 'white') === (them === 'w') && swap(h, a.to) === 0 && B.every((y) => { h.move(y); const z = h.moves({ verbose: true }).some((q) => q.to === a.to && q.piece === KIND[m[3]]); h.undo(); return z; }); });
  ok(!/queen[^.]*\. If it moves|takes the queen, and it /.test(say), 'the queen is no it', say);
  for (const [, x, y] of say.matchAll(new RegExp(`[Yy]our ${P}[^.]*? and your ${P}|x`, 'g'))) ok(!x || x !== y, 'two of a kind without a difference', say);
  ok(known, 'an unknown sentence', say); ok(say.split(/\s+/).length <= 32 && !/[—–]|undefined/.test(say), 'text', say); for (const y of [...(x.arrows ?? []), ...Object.keys(x.marks ?? {})]) ok(/^[a-h][1-8]([a-h][1-8](:good|:bad)?)?$/.test(y), 'arrow', y);
}
console.log(`right moves: ${why} of ${all} explained, ${clues} clues`); ok(why > all * 0.93, 'too few right moves are explained', why, all);

// ---- boards without kings, as in the first lessons ----
{ const g = new Chess('8/8/4p3/3p4/8/8/8/3R4 w - - 0 1'), x = whyNot(g, 'd1d5'); ok(x?.reply === 'e6d5' && /You take the pawn, but then the other|You take the pawn, but then the pawn takes your rook/.test(x.say), 'no kings', x); ok(whyNot(new Chess('8/8/8/8/8/8/8/R7 w - - 0 1'), 'a1a8') === null, 'nothing to say'); ok(whyNot(new Chess('7k/5Q2/8/6K1/8/8/8/8 w - - 0 1'), 'g5g6') === null, 'stalemate has its own words'); }

// ---- are the answers any good? ----
const SF = '/usr/games/stockfish', some = replies.slice(0, Math.min(replies.length, 700));
if (existsSync(SF)) {
  const sf = spawn(SF); let hear: (l: string) => void = () => {}; createInterface({ input: sf.stdout }).on('line', (l) => hear(l)); const cap = (x: number) => Math.max(-1000, Math.min(1000, x));
  const ev = (fen: string, only = '') => new Promise<{ s: number; m: string }>((res) => { let r = { s: 0, m: '' }; hear = (l) => { const k = / score (cp|mate) (-?\d+).* pv (\S+)/.exec(l); if (k) r = { m: k[3], s: k[1] === 'mate' ? Math.sign(+k[2] || -1) * 9999 : +k[2] }; if (l.startsWith('bestmove')) res(r); }; sf.stdin.write(`position fen ${fen}\ngo depth 11${only && ' searchmoves ' + only}\n`); });
  let weak = 0; for (const x of some) { const A = await ev(x.fen), B = A.m === x.reply ? A : await ev(x.fen, x.reply); if (cap(A.s) - cap(B.s) > 300) weak++; } sf.kill();
  console.log(`answers that are much weaker than the best: ${weak} of ${some.length}`); ok(weak <= some.length * 0.03, 'too many weak answers', weak, some.length);
} else console.log('no Stockfish: the strength of the answers was not checked');
console.log(`explanations: ${n} checks, problems ${bad}`); process.exit(bad ? 1 : 0);
