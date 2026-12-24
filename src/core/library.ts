import { THEMES } from '../content/themes';
import type { Drill } from '../content/lesson-types';
import { quickShare, dailyBand } from './pace';
export interface Puzzle { id: string; fen: string; moves: string[]; rating: number; themes: string }
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
export const parse = (l: string): Puzzle => { const [f, m, r, t] = l.split('|'); return { id: hash(f), fen: f + ' 0 1', moves: m.split(' '), rating: +r, themes: t }; };
const cache: Record<string, Promise<Puzzle[]>> = {};
const load = (n: string) => (cache[n] ??= fetch(`${import.meta.env.BASE_URL}data/${n}.txt`).then((r) => { if (!r.ok) throw new Error('missing'); return r.text(); }).then((t) => t.split('\n').map(parse)).catch((e) => { delete cache[n]; throw e; }));
export const library = () => load('puzzles');
export const worldPuzzles = () => load('worlds');
export const codeOf = (tag: string) => Object.keys(THEMES).find((c) => THEMES[c].tag === tag)!;

const mates = /[abc]/;
/** What a puzzle feels like to a child: a checkmate, a free piece, a fork and so on. */
export const kindOf = (p: Puzzle) => (mates.test(p.themes) ? 'mate' : p.themes.replace('z', '')[0] ?? 'z');
/** Picks a puzzle near a rating that has not been seen lately. `past` are the kinds of the last puzzles: never the same kind three times in a row, if there is a choice. */
export function pick(all: Puzzle[], rating: number, seen: string[], o: { theme?: string; spread?: number; past?: string[] } = {}, rnd = Math.random): Puzzle {
  const S = new Set(seen), { theme, spread = 60, past = [] } = o, n = past.length, stale = n > 1 && past[n - 1] === past[n - 2] ? past[n - 1] : '', quick = rating < 1000 && rnd() < quickShare(rating);
  const pool = theme ? all.filter((p) => p.themes.includes(theme)) : all, near = (w: number, f: (p: Puzzle) => boolean) => pool.filter((p) => Math.abs(p.rating - rating) <= w && !S.has(p.id) && f(p));
  if (!theme) for (const w of [spread, spread * 2, spread * 3]) { const c = near(w, (p) => (p.moves.length === 2 || !quick) && (!stale || (kindOf(p) !== stale && p.rating < rating + spread))); if (c.length >= 8) return c[Math.floor(rnd() * c.length)]; }
  for (let w = spread; w < 4000; w *= 1.6) { const c = near(w, () => true); if (c.length >= (theme ? 6 : 15)) return c[Math.floor(rnd() * c.length)]; }
  const c = pool.filter((p) => !S.has(p.id)); return (c.length ? c : pool)[Math.floor(rnd() * (c.length || pool.length))];
}
export const pickPuzzle = async (rating: number, seen: string[], o: { theme?: string; spread?: number; past?: string[] } = {}) => pick(await library(), rating, seen, o);
export async function byId(ids: string[]): Promise<Puzzle[]> { const m = new Map([...(await library()), ...(await worldPuzzles())].map((p) => [p.id, p])); return ids.map((i) => m.get(i)!).filter(Boolean); }
/** Same set every time, so a lesson is the same on each visit. `salt` gives a fresh set for retakes. Several kinds are mixed evenly, easiest first. */
export function choose(all: Puzzle[], sets: Drill[], n: number, salt = ''): Puzzle[] {
  const out: Puzzle[] = [], kind = new Map<Puzzle, number>();
  sets.forEach(({ tag, lo, hi, quick }, i) => {
    const c = codeOf(tag), left = Math.ceil((n - out.length) / (sets.length - i)); const pool = all.filter((p) => p.themes.includes(c) && p.rating >= lo && p.rating <= hi && (!quick || p.moves.length === 2) && !out.includes(p));
    // One from each step between easy and hard, so a set never jumps.
    const sorted = pool.sort((a, b) => a.rating - b.rating), size = sorted.length / left;
    for (let k = 0; k < left && sorted.length; k++) { const part = sorted.slice(Math.floor(k * size), Math.max(Math.floor(k * size) + 1, Math.floor((k + 1) * size))); const best = part.map((p) => ({ p, k: hash(salt + tag + p.id) })).sort((a, b) => (a.k < b.k ? -1 : 1))[0]?.p; if (best && !out.includes(best)) { out.push(best); kind.set(best, i); } }
  });
  return out.sort((a, b) => a.rating - b.rating || kind.get(a)! - kind.get(b)!);
}
export const setFor = async (sets: Drill[], n: number, salt = '') => choose(await library(), sets, n, salt);
export function dailyFrom(all: Puzzle[], day: string, rating: number): Puzzle { const band = dailyBand(rating), pool = all.filter((p) => Math.abs(p.rating - band) <= 100 && !p.themes.includes('z')); return pool[parseInt(hash('day' + day + band), 36) % pool.length]; }
export const dailyPuzzle = async (day: string, rating: number) => dailyFrom(await library(), day, rating);
