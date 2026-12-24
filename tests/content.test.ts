// Checks every lesson step: positions, right answers, demos, drills. Uses Stockfish when it is installed. Rank ids as arguments check only those ranks.
import { readFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { RANKS } from '../src/content/lessons';
import { WORDS } from '../src/content/training';
import { THEMES } from '../src/content/themes';
import { Chess, START, gameEnd, sqOf, type Color } from '../src/core/chess';
import { tapAnswer, fewest, placeAnswer, readGame } from '../src/core/steps';
import { BOTS } from '../src/content/bots';
import type { Drill, Slip } from '../src/content/lesson-types';
const only = process.argv.slice(2);
let bad = 0; const err = (...a: unknown[]) => { bad++; console.log('✗', ...a); }, soft = (...a: unknown[]) => console.log('  look at', ...a);
const SF = '/usr/games/stockfish', has = existsSync(SF);
const sf = has ? spawn(SF) : null; let on: (l: string) => void = () => {}; if (sf) createInterface({ input: sf.stdout }).on('line', (l) => on(l));
sf?.stdin.write('setoption name MultiPV value 60\n');
const evalAll = (fen: string, depth = 14) => new Promise<{ m: string; s: number }[]>((res) => { const L: { m: string; s: number }[] = []; on = (l) => { const k = / multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/.exec(l); if (k) L[+k[1] - 1] = { m: k[4], s: k[2] === 'mate' ? Math.sign(+k[3]) * (10000 - Math.abs(+k[3])) : +k[3] }; if (l.startsWith('bestmove')) res(L); }; sf!.stdin.write(`ucinewgame\nposition fen ${fen}\ngo depth ${depth}\n`); });
const lib = readFileSync('public/data/puzzles.txt', 'utf8').split('\n').map((l) => l.split('|'));
const count = ({ tag, lo, hi, quick }: Drill) => { const c = Object.entries(THEMES).find(([, t]) => t.tag === tag)?.[0]; return c ? lib.filter((p) => +p[2] >= lo && +p[2] <= hi && p[3].includes(c) && (!quick || p[1].split(' ').length === 2)).length : 0; };
async function main() {
  const ids = new Set<string>();
  for (const r of RANKS) {
    if (only.length && !only.includes(r.id)) { r.lessons.forEach((l) => ids.add(l.id)); continue; }
    for (const t of r.test) if (count(t) < 12) err('test', r.id, t);
    for (const l of r.lessons) {
      if (ids.has(l.id)) err('dup id', l.id); ids.add(l.id);
      if (l.page) { const g = new Chess(l.page.fen); if (g.king[0] >= 0 && g.king[1] >= 0 && g.inCheck((1 - g.turn) as Color)) err(l.id, 'page: side not to move is in check'); if (/[—–]/.test(l.page.text) || l.page.text.split(/\s+/).length > 22) err(l.id, 'page text'); for (const a of l.page.arrows ?? []) if (!/^[a-h][1-8][a-h][1-8]$/.test(a)) err(l.id, 'page arrow', a); }
      for (let i = 0; i < l.steps.length; i++) {
        const s = l.steps[i], w = `${l.id}#${i + 1} (${s.t})`;
        if (/[—–]/.test(JSON.stringify(s))) err(w, 'dash in text');
        if (s.who && !BOTS.some((b) => b.id === s.who)) err(w, 'unknown friend', s.who);
        if (s.t === 'quiz' || s.t === 'boards') { const o = s.t === 'quiz' ? s.options : s.boards; if (new Set(o).size !== o.length || o.length < 2 || o.length > 4) err(w, 'choices', o.length); if (s.no && s.no.length !== o.length - 1) err(w, 'needs one word for each wrong choice', s.no.length, o.length - 1); }
        if (s.t === 'boards') for (const f of s.boards) { const g = new Chess(f); if (g.king[0] >= 0 && g.king[1] >= 0 && g.inCheck((1 - g.turn) as Color)) err(w, 'side not to move is in check', f); }
        if (s.t === 'game') { try { const G = readGame(s.game, s.fen); if (!G.some((x) => x.note || x.ask)) err(w, 'nothing is told'); for (const x of G) for (const t of [x.note, x.ask, x.hint, ...Object.values(x.bad ?? {}).map((y) => (typeof y === 'string' ? y : y.say))]) if (t && t.split(/\s+/).length > 34) err(w, 'long note', t); const g = new Chess(s.fen ?? START); for (const x of G) { if (x.ask && has) { const L = await evalAll(g.fen(), 13), v = L.find((y) => y.m === x.u)?.s ?? -9999, cap = (n: number) => Math.max(-900, Math.min(900, n)); if (cap(L[0].s) - cap(v) > 90) err(w, 'asks for', x.san, v, 'but better is', L[0]); else { const same = L.filter((y) => y.m !== x.u && cap(y.s) >= cap(v) - 25 && cap(v) < 900); if (same.length) soft(w, x.san, v, 'has rivals', same.slice(0, 3).map((y) => `${y.m} ${y.s}`).join(', ')); } } g.play(x.u); } } catch (e) { err(w, String((e as Error).message)); } }
        if (s.t === 'place') { const a = placeAnswer(s), kings = new Chess(s.fen).king.every((k) => k >= 0); if (!s.aim && !s.squares) err(w, 'no aim'); if (!a.length) err(w, 'no square is right'); if (a.length > 12) err(w, 'too many right squares', a.length); if (kings && s.fen.split(' ')[1] === (s.piece === s.piece.toUpperCase() ? 'w' : 'b') && new Chess(s.fen).inCheck((s.piece === s.piece.toUpperCase() ? 1 : 0) as Color)) err(w, 'other king is in check already'); console.log('  place', w, a.join(' ')); }
        if ('bad' in s && s.bad) for (const [u, x] of Object.entries(s.bad) as [string, Slip][]) { const g = new Chess(s.fen); if (!g.play(u) && s.t !== 'line') err(w, 'bad move is illegal', u); if (s.t === 'move' && s.ok.includes(u)) err(w, 'is right and wrong', u); if (typeof x !== 'string' && s.t !== 'line' && !g.play(x.reply)) err(w, 'reply is illegal', x.reply); }
        if ('fen' in s && s.fen) {
          const g = new Chess(s.fen);
          const kings = g.king[0] >= 0 && g.king[1] >= 0;
          if (kings && g.inCheck((1 - g.turn) as Color)) err(w, 'side not to move is in check', s.fen);
          if (['move', 'line', 'mate', 'play'].includes(s.t) && gameEnd(g)) err(w, 'already over');
          if (s.t === 'say' && s.demo) { for (const m of s.demo) { g.turn = (g.b[sqOf(m.slice(0, 2))] >> 3) as Color; if (!g.play(m)) err(w, 'bad demo move', m); } }
          if (s.t === 'say' || s.t === 'quiz') for (const a of s.arrows ?? []) if (!/^[a-h][1-8][a-h][1-8]$/.test(a)) err(w, 'arrow', a);
          // A picture of a finished game is only right where the text is about mate or stalemate.
          if ((s.t === 'say' || s.t === 'quiz') && kings) { const z = new Chess(s.fen); if (s.t === 'say') for (const m of s.demo ?? []) { z.turn = (z.b[sqOf(m.slice(0, 2))] >> 3) as Color; z.play(m); } if (gameEnd(z)?.reason === 'stalemate' && l.id !== 'stalemate') err(w, 'shows stalemate'); }
          // Even an easy "free" step may not praise a blunder or turn down a mate in one.
          if (s.t === 'move' && s.free && has && kings) { const L = await evalAll(s.fen, 9), cap = (n: number) => Math.min(900, n); for (const m of s.ok) if (cap(L[0].s) - cap(L.find((x) => x.m === m)!.s) > 250) err(w, 'praises a weak move', m, L[0]); if (L[0].s === 9999 && !s.ok.some((m) => L.find((x) => x.m === m)?.s === 9999)) err(w, 'turns down mate', L[0].m); }
          if (s.t === 'line' && s.free && has && kings) { const z = new Chess(s.fen); for (const [k, m] of s.moves.entries()) { if (k % 2 === 0) { const L = await evalAll(z.fen(), 9), v = L.find((x) => x.m === m)?.s ?? -9999; if (Math.min(900, L[0].s) - v > 250) err(w, 'line has a weak move', m, L[0]); } z.play(m); } }
          if (s.t === 'move') {
            for (const m of s.ok) if (!g.find(m)) err(w, 'illegal answer', m);
            if (!s.free && has) { let L = await evalAll(s.fen); if (L.filter((x) => x.s > L[0].s - 80).some((x) => !s.ok.includes(x.m))) L = await evalAll(s.fen, 21); const best = L[0].s; /* look deeper before calling a move wrong */ const good = L.filter((x) => x.s > best - 80).map((x) => x.m); if (!s.ok.some((m) => good.includes(m))) err(w, 'answer not best', s.ok, L.slice(0, 3)); const extra = good.filter((m) => !s.ok.includes(m)); if (extra.length && best < 9000) err(w, 'other good moves', extra, 'vs', s.ok, best); }
          }
          if (s.t === 'line') for (let k = 0; k < s.moves.length; k++) {
            if (!s.free && has && k % 2 === 0) { const L = await evalAll(g.fen()); const good = L.filter((x) => x.s > L[0].s - 80).map((x) => x.m); if (!good.includes(s.moves[k])) err(w, 'line move not best', s.moves[k], L.slice(0, 2)); else if (good.length > 1 && L[0].s < 9000) err(w, 'line has other good moves', good); }
            if (!g.play(s.moves[k])) { err(w, 'illegal', s.moves[k]); break; }
          }
          if (s.t === 'mate') { const n = g.legal().filter((m) => { g.make(m); const e = gameEnd(g)?.reason === 'checkmate'; g.undo(); return e; }); if (!n.length) err(w, 'no mate in one', s.fen); }
          if (s.t === 'tap') { const a = tapAnswer(s); if (!a.length) err(w, 'no answer'); if (s.ask.hanging) console.log('  hanging', w, a); if (s.ask.attackers) console.log('  attackers', w, a); }
          if (s.t === 'collect' || s.t === 'take') { const f = fewest(s.fen, s.t === 'collect' ? s.stars : null, s.t === 'collect' ? s.rocks : []); if (f !== s.par) err(w, `par ${s.par} but fewest is ${f}`); }
          if (s.t === 'play' && has) { const L = await evalAll(s.fen); if (s.goal !== 'draw' && L[0].s < 500) err(w, 'not winning', L[0]); }
        }
        if (s.t === 'drill') for (const d of [s, ...(s.mix ?? [])]) if (count(d) < Math.max(10, s.n * 2)) err(w, 'few puzzles', d.tag, count(d));
      }
    }
  }
  for (const x of WORDS) if (x.fen) { const g = new Chess(x.fen); if (g.king[0] >= 0 && g.king[1] >= 0 && gameEnd(g)?.reason === 'stalemate' && x.w !== 'Stalemate') err('word', x.w, 'shows stalemate'); }
  console.log('lessons', ids.size, 'steps', RANKS.flatMap((r) => r.lessons).reduce((n, l) => n + l.steps.length, 0), 'problems', bad); sf?.kill(); process.exit(bad ? 1 : 0);
}
void main();
