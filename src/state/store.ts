import { useEffect, useState } from 'preact/hooks';
import { Chess } from '../core/chess';
import { lessonById } from '../content/lessons';
import { MOVED } from '../content/moved';
import { noteMs } from '../core/pace';
import { sayNext } from '../core/sound';

export interface Outfit { body: string; hat: string; eyes: string; neck: string; bg: string; /** What lies in the nest. */ nest?: string }
export interface SavedGame {
  id: string; date: number; bot: string; variant: string; start: string; moves: string[]; me: 0 | 1;
  result: 'win' | 'loss' | 'draw' | null; reason?: string; helped?: boolean; coach?: boolean; accuracy?: number; opening?: string; /** The challenge it is played for, see content/dares.ts. */ dare?: string;
}
/** A moment from the child's own game, to try again as a puzzle. `ok` are the good moves, the best one first. */
export interface Own { id: string; fen: string; ok: string[]; ask: string; tell: string; bot: string; date: number; done?: number }
export interface Day { sec: number; puzzles: number; lessons: number; games: number; training: number; /** Rating, solved and tried puzzles at the end of this day. */ at?: [number, number, number]; /** Shows watched to the end. */ shows?: number }
/** `v` is the shape the lessons had, see SHAPE. It is missing in the oldest saves. */
export interface Place { id: string; i: number; slips: number; v?: number }
export interface Profile {
  id: string; name: string; created: number;
  outfit: Outfit; owned: string[]; board: string; pieces: string;
  startRank: number; stars: number; gems: number;
  lessons: Record<string, number>; // best stars per lesson
  tests: Record<string, number>; // rank id -> date passed
  worlds: number[]; // puzzles solved in each world (0-30)
  riddles: Record<string, [number, number]>; // kind -> solved without help, tried
  tale: number; // 1 when the story of the journey has begun for this child
  rating: number; solved: number; tried: number;
  themes: Record<string, [number, number]>; // code -> solved, tried
  seen: string[]; missed: string[];
  daily: Record<string, boolean>;
  bestRace: number; raceWins: number; bestSurvival: number;
  bots: Record<string, [number, number, number]>; // wins, losses, draws
  games: SavedGame[]; current: SavedGame | null;
  gym: Record<string, number>; vision: Record<string, number>;
  days: Record<string, Day>;
  badges: Record<string, number>;
  egg: string; // last day an egg was hatched
  shows: Record<string, number>; // how often each show in the theatre was watched to the end
  positions: { name: string; fen: string }[];
  words: string[]; reviews: number; bestStreak: number;
  opens: Record<string, number>; mine: Own[]; // openings met and how often they were played, own missed chances
  place: Place | null; // where a lesson was left
  friends: Record<string, number>; tokens: Record<string, number>; // tales heard from each friend, one bit each; challenge -> date it was done
  learned: Record<string, string>; // the day each lesson was finished for the first time
  warm: Record<string, string>; warmDay: string; // when each lesson last came up in a warm-up, and the day of the last one
  set: { sound: boolean; voice: boolean; coords: boolean; dots: boolean; calm: boolean; /** The phone may shake a little. */ buzz: boolean };
  limit: number; // minutes to play each day, 0 for no limit
}
/** `limit` is from the time when all children shared one. It is only read when a child has none of their own yet. */
export interface Save { v: 1; profiles: Profile[]; active: string | null; limit: number; extra: Record<string, number>; installHint: boolean; /** The question whether more children play here was answered. */ moreHint: boolean }

const KEY = 'little-rookery', COPY = KEY + '-copy';
const blank: Save = { v: 1, profiles: [], active: null, limit: 0, extra: {}, installHint: false, moreHint: false };

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const emptyDay = (): Day => ({ sec: 0, puzzles: 0, lessons: 0, games: 0, training: 0 });

export function newProfile(name: string, body: string, startRank: number, voice: boolean): Profile {
  return {
    id: Math.random().toString(36).slice(2, 9), name, created: Date.now(),
    outfit: { body, hat: 'none', eyes: 'none', neck: 'scarf-red', bg: 'sky' }, owned: [], board: 'meadow', pieces: 'storybook',
    startRank, stars: 0, gems: 20, lessons: {}, tests: {}, worlds: Array(12).fill(0), riddles: {}, tale: 0,
    rating: [380, 480, 620, 800, 1000, 1200, 1400][startRank] ?? 380, solved: 0, tried: 0, themes: {}, seen: [], missed: [], daily: {},
    bestRace: 0, raceWins: 0, bestSurvival: 0, bots: {}, games: [], current: null, gym: {}, vision: {}, days: {}, badges: {}, egg: '',
    positions: [], words: [], reviews: 0, bestStreak: 0, opens: {}, mine: [], place: null, warm: {}, warmDay: '', friends: {}, tokens: {}, learned: {}, shows: {},
    set: { sound: true, voice, coords: true, dots: true, calm: false, buzz: true }, limit: 0,
  };
}

function isProfile(p: any): p is Profile { return p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.stars === 'number' && p.outfit && p.set; }
/** The present shape of the lessons. `MOVED` says where each step of an older shape went. */
export const SHAPE = 3;
/** Lessons can grow. An older save then points at the wrong step, so find the one the child had reached. */
export function movePlace(x: Place): Place | null {
  const l = lessonById(x.id); if (!l || typeof x.i !== 'number') return null; const from = Number(x.v) || 1;
  return { id: x.id, i: Math.max(0, Math.min(l.steps.length - 1, from >= SHAPE ? x.i : MOVED[from - 1]?.[x.id]?.[x.i] ?? x.i)), slips: Number(x.slips) || 0, v: SHAPE };
}
const opens = (fen: unknown) => { try { return typeof fen === 'string' && !!new Chess(fen); } catch { return false; } };
const isGame = (g: any) => g && typeof g.id === 'string' && opens(g.start) && Array.isArray(g.moves) && g.moves.every((m: unknown) => typeof m === 'string') && (g.me === 0 || g.me === 1);
/** Fill in anything missing, so old saves and hand-edited backups still open. */
function repair(raw: any): Save {
  const s: Save = { ...blank, ...(raw ?? {}) }; s.limit = Math.max(0, Number(s.limit) || 0); s.extra = Object.fromEntries(Object.entries(s.extra ?? {}).filter(([k, v]) => k.endsWith(today()) && typeof v === 'number')); // minutes added today
  s.profiles = (Array.isArray(s.profiles) ? s.profiles : []).filter(isProfile).map((p) => {
    const d = newProfile(p.name, p.outfit.body, 0, false); d.limit = s.limit;
    // A field of the wrong kind gets its starting value; the rest of the profile is kept.
    const kind = (x: unknown) => (Array.isArray(x) ? 'list' : typeof x); const q: any = { ...p };
    for (const k of Object.keys(d) as (keyof Profile)[]) if (k === 'current' || k === 'place' ? q[k] !== null && kind(q[k]) !== 'object' : q[k] === null || kind(q[k]) !== kind(d[k])) q[k] = d[k];
    q.place = q.place && movePlace(q.place); q.games = q.games.filter(isGame); if (q.current && !isGame(q.current)) q.current = null;
    for (const [k, len] of [['bots', 3], ['themes', 2], ['riddles', 2]] as const) for (const [x, v] of Object.entries(q[k])) if (!(Array.isArray(v) && v.length === len && v.every((n) => typeof n === 'number'))) delete q[k][x];
    for (const [x, v] of Object.entries(q.days)) if (/^\d{4}-\d\d-\d\d$/.test(x) && v && typeof v === 'object') q.days[x] = { ...emptyDay(), ...v }; else delete q.days[x];
    q.positions = q.positions.filter((x: any) => x && typeof x.name === 'string' && opens(x.fen)); q.mine = q.mine.filter((x: any) => x && opens(x.fen) && Array.isArray(x.ok) && x.ok.length); for (const k of ['seen', 'missed', 'words', 'owned']) q[k] = q[k].filter((x: unknown) => typeof x === 'string');
    q.limit = Math.max(0, Number(q.limit) || 0); q.startRank = Math.max(0, Math.min(6, Math.floor(q.startRank) || 0));
    return { ...q, outfit: { ...d.outfit, ...p.outfit }, set: { ...d.set, ...p.set }, worlds: d.worlds.map((_, i) => Math.max(0, Math.min(30, Number(p.worlds?.[i]) || 0))) };
  });
  if (!s.profiles.some((p) => p.id === s.active)) s.active = null;
  return s;
}
let save: Save, seen: string | null = null; // `seen` is the text that was last read or written here
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const parse = (t: string | null) => { try { const x = JSON.parse(t || 'null'); return x && typeof x === 'object' ? x : null; } catch { return null; } };
/** The last save that opened fine is kept as a spare. Whatever is damaged in the main one, all of it or one player, comes from the spare. */
function open(): Save {
  seen = read(KEY); const raw = parse(seen), s = repair(raw), bad: any[] | null = Array.isArray(raw?.profiles) ? raw.profiles.filter((p: any) => !isProfile(p)) : null;
  if (bad && !bad.length) { if (s.profiles.length) try { localStorage.setItem(COPY, seen!); } catch { /* no room for a spare */ } return s; }
  const spare = repair(parse(read(COPY))); if (!bad) return spare;
  s.profiles.push(...spare.profiles.filter((p) => !s.profiles.some((q) => q.id === p.id) && bad.some((b) => typeof b?.id !== 'string' || b.id === p.id))); return s;
}
save = open();

const subs = new Set<() => void>();
let timer = 0;
export let storageOk = true;
function flush() {
  clearTimeout(timer); timer = 0; const was = storageOk, text = JSON.stringify(save); seen = text;
  try { localStorage.setItem(KEY, text); storageOk = true; } catch { try { localStorage.removeItem(COPY); localStorage.setItem(KEY, text); storageOk = true; } catch { storageOk = false; } }
  if (was !== storageOk) subs.forEach((f) => f());
}
function changed() { subs.forEach((f) => f()); if (!timer) timer = window.setTimeout(flush, 250); }
// Only write when something changed here, so a sleeping tab cannot put back an old save.
const flushIfNew = () => { if (timer) flush(); };
window.addEventListener('pagehide', flushIfNew);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushIfNew(); });
/** Another tab saved: take its version so two tabs don't overwrite each other. Each tab keeps its own player. */
function take(text: string | null) { const raw = parse(text); if (!raw || text === seen) return; seen = text; const mine = save.active; save = repair(raw); if (mine && save.profiles.some((p) => p.id === mine)) save.active = mine; subs.forEach((f) => f()); }
window.addEventListener('storage', (e) => { if (e.key === KEY) take(e.newValue); });
// A tab that slept, or a page the back button brought back, has missed what the others saved.
const wake = () => { if (!document.hidden && !timer) take(read(KEY)); };
document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', (e) => { if (e.persisted) wake(); });

export const getSave = () => save;
export function updateSave(f: (s: Save) => void) { f(save); changed(); }
export const me = (): Profile => save.profiles.find((p) => p.id === save.active)!;
export function update(f: (p: Profile) => void) { const p = me(); if (!p) return; const l = level(p.stars).level, had = new Set(Object.keys(p.lessons)); f(p); const n = level(p.stars).level;
  for (const k in p.lessons) if (!had.has(k)) p.learned[k] = today(); if (p.days[today()]) p.days[today()].at = [p.rating, p.solved, p.tried];
  if (n > l) toast({ kind: 'level', text: `Level ${n}` }); checkBadges(p); changed(); }
/** True while a page is on its way out. It stays as it is then: the new page shows what is new. Set by useRoute. */
export const leaving = { now: () => false };
export function useStore(): Save { const [, set] = useState(0); useEffect(() => { const f = () => { if (!leaving.now()) set((n) => n + 1); }; subs.add(f); return () => { subs.delete(f); }; }, []); return save; }
export function useMe(): Profile { useStore(); return me(); }


// ---- who is playing ----
const HERE = 'little-rookery-here', LONG = 30 * 60000;
const here = () => { try { return sessionStorage.getItem(HERE); } catch { return null; } };
/** When the app is opened, or taken up again after half an hour, it asks who is there. A page that is only loaded again does not ask. */
let known = save.profiles.length < 2 || (!!save.active && here() === save.active), hidden = 0;
export const asking = () => !known && save.profiles.length > 1;
const stay = (id: string) => { known = true; try { sessionStorage.setItem(HERE, id); } catch { /* then it asks again next time */ } };
export function choose(id: string) { stay(id); updateSave((s) => { s.active = id; }); }
if (known && save.active) stay(save.active);
document.addEventListener('visibilitychange', () => { if (document.hidden) hidden = Date.now(); else if (hidden && Date.now() - hidden > LONG && save.profiles.length > 1) { known = false; subs.forEach((f) => f()); } });
/** Seconds that are left to play today. */
export const secondsLeft = (p: Profile) => (p.limit ? (p.limit + (save.extra[p.id + today()] ?? 0)) * 60 - dayOf(p).sec : Infinity);
export const MOST = 8;

export function exportSave(): string { return JSON.stringify(save); }
export function importSave(text: string) {
  const raw = JSON.parse(text);
  if (raw?.v !== 1 || !Array.isArray(raw.profiles)) throw new Error('not a backup');
  const next = repair(raw);
  if (!next.profiles.length) throw new Error('empty');
  flush(); try { localStorage.setItem(COPY, JSON.stringify(save)); } catch { /* no room for a spare */ }
  save = { ...next, active: null }; changed(); flush();
}
export async function keepStorage() { try { await navigator.storage?.persist?.(); } catch { /* optional */ } }

// ---- days, streaks, goals ----
export function dayOf(p: Profile, d = today()): Day { return p.days[d] ?? emptyDay(); }
const active = (d?: Day) => !!d && (d.lessons > 0 || d.games > 0 || d.puzzles >= 3 || d.training > 0 || !!d.shows);
export function streak(p: Profile): number {
  const d = new Date(); let n = 0;
  if (!active(p.days[today(d)])) d.setDate(d.getDate() - 1);
  while (active(p.days[today(d)])) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export const GOALS = [
  { key: 'puzzles', need: 5, text: 'Solve 5 puzzles', to: '#/puzzles' },
  { key: 'lessons', need: 1, text: 'Finish a lesson or a training game', to: '#/learn' },
  { key: 'games', need: 1, text: 'Play a game to the end', to: '#/play' },
] as const;
export function goalCount(p: Profile, key: (typeof GOALS)[number]['key']) { const d = dayOf(p); return key === 'lessons' ? d.lessons + d.training : d[key]; }
export function goalsDone(p: Profile) { return GOALS.filter((g) => goalCount(p, g.key) >= g.need).length; }

export function log(p: Profile, k: 'puzzles' | 'lessons' | 'games' | 'training' | 'shows', n = 1) {
  const d = (p.days[today()] ??= emptyDay()), was = active(d); d[k] = (d[k] ?? 0) + n; const row = streak(p);
  p.bestStreak = Math.max(p.bestStreak, row); if (!was && active(d) && row > 1) toast({ kind: 'days', text: `${row} days in a row` });
}

// ---- rewards ----
export interface Toast { id: number; kind: 'reward' | 'badge' | 'level' | 'days'; text: string; stars?: number; gems?: number; badges?: string[] }
type Note = Omit<Toast, 'id'>;
let toasts: Toast[] = [], fresh: Note[] = []; let tid = 0;
const tsubs = new Set<() => void>(), ring = () => tsubs.forEach((f) => f());
/** One big note at a time, with a small one beside it at most, so they never cover the board. The rest wait their turn. */
const upNow = () => { const big = toasts.find((t) => t.kind !== 'reward'), small = toasts.find((t) => t.kind === 'reward'); return toasts.filter((t) => t === big || t === small); };
export function useToasts() { const [, s] = useState(0); useEffect(() => { const f = () => s((n) => n + 1); tsubs.add(f); return () => { tsubs.delete(f); }; }, []); return upNow(); }
/** Things earned in the same moment share one note: all stars and gems together, then the badges together, then the new level. */
export function mergeNotes(list: Note[]): Note[] {
  const of = (k: Toast['kind']) => list.filter((t) => t.kind === k), sum = (L: Note[], k: 'stars' | 'gems') => L.reduce((n, t) => n + (t[k] ?? 0), 0), R = of('reward'), B = of('badge');
  const small = R.length ? [{ kind: 'reward' as const, text: R.map((t) => t.text).filter(Boolean).pop() ?? '', stars: sum(R, 'stars'), gems: sum(R, 'gems') }] : [];
  const big = B.length ? [{ kind: 'badge' as const, text: B.length > 3 ? `${B[0].text}, ${B[1].text} and ${B.length - 2} more` : B.map((t) => t.text).join(', '), gems: sum(B, 'gems'), badges: B.flatMap((t) => t.badges ?? []) }] : [];
  return [...small, ...big, ...of('level').slice(-1), ...of('days').slice(-1)];
}
let calmTill = 0, due = 0;
/** The end of a game is a big moment of its own. What was earned with it is told a little later. Notes that wait already can be put off, or called with 0. */
export const holdNotes = (ms: number) => { calmTill = Date.now() + ms; if (fresh.length) plan(); };
const plan = () => { clearTimeout(due); due = window.setTimeout(() => { toasts = [...toasts, ...mergeNotes(fresh).map((x) => ({ ...x, id: ++tid }))]; fresh = []; ring(); show(); }, Math.max(0, calmTill - Date.now())); };
export function toast(t: Note) { fresh.push(t); if (fresh.length === 1) plan(); }
const shown = new Set<number>();
function show() {
  for (const x of upNow()) if (!shown.has(x.id)) {
    shown.add(x.id); const big = x.kind !== 'reward'; if (big) sayNext(x.kind === 'badge' ? `New badge${x.badges!.length > 1 ? 's' : ''}: ${x.text}!` : x.kind === 'days' ? `${x.text}. Lovely to see you!` : `Your nest grew! ${x.text}.`);
    setTimeout(() => { toasts = toasts.filter((q) => q.id !== x.id); shown.delete(x.id); ring(); show(); }, noteMs(big, x.text));
  }
}
export function reward(p: Profile, stars: number, gems: number, text = '') {
  p.stars += stars; p.gems += gems;
  if (stars || gems) toast({ kind: 'reward', text, stars, gems });
}
/** Nest level: grows more slowly over time. */
export function level(stars: number) { let l = 1, need = 10, left = stars; while (left >= need) { left -= need; l++; need = Math.min(120, need + 6); } return { level: l, have: left, need }; }

let badgeCheck: (p: Profile) => { id: string; name: string }[] = () => [];
export function setBadgeCheck(f: typeof badgeCheck) { badgeCheck = f; }
function checkBadges(p: Profile) { for (const b of badgeCheck(p)) { p.badges[b.id] = Date.now(); p.gems += 5; toast({ kind: 'badge', text: b.name, badges: [b.id], gems: 5 }); } }
