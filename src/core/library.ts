import { THEMES } from '../content/themes';
export interface Puzzle { id: string; fen: string; moves: string[]; rating: number; themes: string }
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
const parse = (l: string): Puzzle => { const [f, m, r, t] = l.split('|'); return { id: hash(f), fen: f + ' 0 1', moves: m.split(' '), rating: +r, themes: t }; };
const cache: Record<string, Promise<Puzzle[]>> = {};
const load = (n: string) => (cache[n] ??= fetch(`${import.meta.env.BASE_URL}data/${n}.txt`).then((r) => { if (!r.ok) throw new Error('missing'); return r.text(); }).then((t) => t.split('\n').map(parse)).catch((e) => { delete cache[n]; throw e; }));
export const library = () => load('puzzles');
export const worldPuzzles = () => load('worlds');
export const codeOf = (tag: string) => Object.keys(THEMES).find((c) => THEMES[c].tag === tag)!;

/** A puzzle near a rating that has not been seen lately. */
export async function pickPuzzle(rating: number, seen: string[], theme?: string, spread = 60): Promise<Puzzle> {
  const all = await library(); const S = new Set(seen);
  const pool = theme ? all.filter((p) => p.themes.includes(theme)) : all;
  for (let w = spread; w < 4000; w *= 1.6) {
    const c = pool.filter((p) => Math.abs(p.rating - rating) <= w && !S.has(p.id)); if (c.length >= (theme ? 6 : 15)) return c[Math.floor(Math.random() * c.length)];
  }
  const c = pool.filter((p) => !S.has(p.id)); return (c.length ? c : pool)[Math.floor(Math.random() * (c.length || pool.length))];
}
export async function byId(ids: string[]): Promise<Puzzle[]> { const m = new Map([...(await library()), ...(await worldPuzzles())].map((p) => [p.id, p])); return ids.map((i) => m.get(i)!).filter(Boolean); }
/** Same set every time, so a lesson is the same on each visit. `skip` gives a fresh set for retakes. */
export async function setFor(tag: string, lo: number, hi: number, n: number, salt = ''): Promise<Puzzle[]> {
  const c = codeOf(tag); const pool = (await library()).filter((p) => p.themes.includes(c) && p.rating >= lo && p.rating <= hi);
  return pool.map((p) => ({ p, k: hash(p.id + tag + salt) })).sort((a, b) => (a.k < b.k ? -1 : 1)).slice(0, n).map((x) => x.p).sort((a, b) => a.rating - b.rating);
}
export async function dailyPuzzle(day: string, rating: number): Promise<Puzzle> {
  const band = Math.max(400, Math.min(1600, Math.round(rating / 200) * 200)); const pool = (await library()).filter((p) => Math.abs(p.rating - band) < 100 && !p.themes.includes('z'));
  return pool[parseInt(hash('day' + day + band), 36) % pool.length];
}
