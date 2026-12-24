// Talks to the engine worker, and turns engine lines into bot moves of different strengths.
import type { Line, SearchOpts } from './engine';
import { Chess, START, mFrom, mTo, mFlags, mPromo, F_CAP, type Variant } from './chess';
import type { Bot } from '../content/bots';
import { toUci } from '../content/openings';

let w: Worker | null = null, n = 0, fails = 0, guard = 0, heard = false;
interface Job { fen: string; opts: SearchOpts; done: (l: Line[]) => void }
const wait = new Map<number, Job>();
/** The worker answers well within its time limit. If it stays silent this long, it has died. */
const PATIENCE = 7000;
const watch = () => { clearTimeout(guard); if (wait.size) guard = window.setTimeout(lost, PATIENCE); };
/** Try one fresh worker. If that is no help, or none ever answered, think here: a little jerky, but the game goes on. */
function lost() {
  w?.terminate(); w = null; fails = heard ? fails + 1 : 2; const jobs = [...wait]; wait.clear();
  for (const [id, j] of jobs) send(id, j);
}
let local: Promise<(fen: string, o: SearchOpts) => Line[]> | null = null;
function send(id: number, j: Job) {
  if (fails < 2) try {
    if (!w) {
      const me = (w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
      me.onmessage = (e) => { fails = 0; heard = true; wait.get(e.data.id)?.done(e.data.lines); wait.delete(e.data.id); watch(); };
      me.onerror = () => { if (w === me) lost(); };
    }
    wait.set(id, j); w.postMessage({ id, fen: j.fen, opts: j.opts }); if (wait.size === 1) watch(); return;
  } catch { w = null; wait.delete(id); fails = 2; }
  local ??= import('./engine').then(({ Engine }) => { const e = new Engine(); return (f, o) => e.think(f, o); });
  local.then((f) => j.done(f(j.fen, { ...j.opts, ms: Math.min(250, j.opts.ms ?? 250) }))).catch(() => { local = null; j.done([]); });
}
export function think(fen: string, opts: SearchOpts = {}): Promise<Line[]> { return new Promise((done) => send(++n, { fen, opts, done })); }

const V = [0, 100, 300, 320, 500, 900, 0];

const known = new Map<string, string[][]>();
const read = (l: string) => { let x = known.get(l); if (!x) { x = [toUci(l)]; known.set(l, x); } return x[0]; };
/** The way this character likes to start: a line it knows, or one of its habits while that is not much worse than the best move. */
export function openingMove(g: Chess, lines: Line[], bot: Bot, rnd = Math.random): string {
  if (g.full > 6) return ''; const past = g.stack.map((x) => g.uci(x.m)), mine = (g.turn ? bot.opens.b : bot.opens.w).map(read).filter((l) => l.length > past.length && past.every((u, i) => l[i] === u));
  if (mine.length) return mine[Math.floor(rnd() * mine.length)][past.length];
  const slack = 45 + bot.noise * 0.22; return lines.length < 2 ? '' : (g.turn ? bot.opens.hb : bot.opens.hw).split(' ').find((u) => lines.some((l) => l.move === u && lines[0].score - l.score <= slack)) ?? '';
}
/** Pick a move for a bot from scored candidate moves. Exported for the strength test. `opening` is false when a game does not start from the usual position. */
export function pickMove(g: Chess, lines: Line[], bot: Bot, rnd = Math.random, opening = true): string {
  if (!lines.length) return '';
  // The first moves show who is playing. Beginners forget their plan now and then.
  if (opening && rnd() > 0.1 + bot.oops * 0.55) { const u = openingMove(g, lines, bot, rnd); if (u) return u; }
  if (lines.length === 1) return lines[0].move;
  const best = lines[0].score;
  const scored = lines.map((l) => {
    const m = g.find(l.move)!;
    const p = g.b[mFrom(m)] & 7, cap = mFlags(m) & F_CAP ? g.b[mTo(m)] & 7 || 1 : 0;
    let s = Math.max(-1500, Math.min(1500, l.score));
    if (l.mate && l.mate > 0) s = rnd() < bot.seesMate ? 4000 - l.mate : s * 0.3;
    // Weak bots misjudge how good each move is.
    s += (rnd() + rnd() - 1) * bot.noise;
    // Personal taste
    const st = bot.style;
    if (st === 'capture' && cap) s += bot.taste + V[cap] * 0.15;
    if (st === 'pawns' && p === 1) s += bot.taste;
    if (st === 'knights' && p === 2) s += bot.taste;
    if (st === 'queen' && p === 5) s += bot.taste;
    if (st === 'check') { g.make(m); if (g.inCheck()) s += bot.taste; g.undo(); }
    if (st === 'shy' && !cap && (g.turn ? mTo(m) >> 3 >= 4 : mTo(m) >> 3 <= 3)) s += bot.taste;
    if (st === 'king' && (mTo(m) & 7) > 3 && p !== 6) s += bot.taste * 0.6;
    if (mPromo(m) && mPromo(m) !== 5) s -= 600;
    return { u: l.move, s, real: l.score };
  });
  // Sometimes the bot simply plays the first thing it sees.
  if (rnd() < bot.oops) {
    const pool = scored.filter((x) => x.real > best - bot.oopsMax && !(best > -20000 && x.real < -20000 && rnd() > bot.noise / 400));
    return pool[Math.floor(rnd() * pool.length)].u;
  }
  return scored.sort((a, b) => b.s - a.s)[0].u;
}

export async function botMove(start: string, moves: string[], bot: Bot, variant: Variant, checks: [number, number]): Promise<string> {
  const g = new Chess(start); moves.forEach((u) => g.play(u));
  const usual = start === START && variant === 'chess', wide = bot.noise > 0;
  const lines = await think(start, { history: moves, depth: bot.depth, ms: bot.ms, multipv: wide ? 60 : 1, variant, checks });
  return pickMove(g, lines, bot, Math.random, usual);
}
