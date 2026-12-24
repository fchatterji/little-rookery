// Talks to the engine worker, and turns engine lines into bot moves of different strengths.
import type { Line, SearchOpts } from './engine';
import { Chess, mFrom, mTo, mFlags, mPromo, F_CAP, type Variant } from './chess';
import type { Bot } from '../content/bots';

let w: Worker | null = null, n = 0;
const wait = new Map<number, (l: Line[]) => void>();
function worker() {
  if (!w) {
    w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e) => { wait.get(e.data.id)?.(e.data.lines); wait.delete(e.data.id); };
    w.onerror = () => { wait.forEach((f) => f([])); wait.clear(); w = null; };
  }
  return w;
}
export function think(fen: string, opts: SearchOpts = {}): Promise<Line[]> {
  return new Promise((res) => { const id = ++n; wait.set(id, res); worker().postMessage({ id, fen, opts }); });
}

const V = [0, 100, 300, 320, 500, 900, 0];

/** Pick a move for a bot from scored candidate moves. Exported for the strength test. */
export function pickMove(g: Chess, lines: Line[], bot: Bot, rnd = Math.random): string {
  if (!lines.length) return '';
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
  const wide = bot.noise > 0;
  const lines = await think(start, { history: moves, depth: bot.depth, ms: bot.ms, multipv: wide ? 60 : 1, variant, checks });
  return pickMove(g, lines, bot);
}
