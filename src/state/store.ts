import { useEffect, useState } from 'preact/hooks';
import { Chess } from '../core/chess';

export interface Outfit { body: string; hat: string; eyes: string; neck: string; bg: string }
export interface SavedGame {
  id: string; date: number; bot: string; variant: string; start: string; moves: string[]; me: 0 | 1;
  result: 'win' | 'loss' | 'draw' | null; reason?: string; helped?: boolean; coach?: boolean; accuracy?: number;
}
export interface Day { sec: number; puzzles: number; lessons: number; games: number; training: number }
export interface Profile {
  id: string; name: string; created: number;
  outfit: Outfit; owned: string[]; board: string; pieces: string;
  startRank: number; stars: number; gems: number;
  lessons: Record<string, number>; // best stars per lesson
  tests: Record<string, number>; // rank id -> date passed
  worlds: number[]; // puzzles solved in each world (0-30)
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
  positions: { name: string; fen: string }[];
  words: string[]; reviews: number; bestStreak: number;
  place: { id: string; i: number; slips: number } | null; // where a lesson was left
  set: { sound: boolean; voice: boolean; coords: boolean; dots: boolean; calm: boolean };
}
export interface Save { v: 1; profiles: Profile[]; active: string | null; limit: number; extra: Record<string, number>; installHint: boolean }

const KEY = 'little-rookery', COPY = KEY + '-copy';
const blank: Save = { v: 1, profiles: [], active: null, limit: 0, extra: {}, installHint: false };

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const emptyDay = (): Day => ({ sec: 0, puzzles: 0, lessons: 0, games: 0, training: 0 });

export function newProfile(name: string, body: string, startRank: number, voice: boolean): Profile {
  return {
    id: Math.random().toString(36).slice(2, 9), name, created: Date.now(),
    outfit: { body, hat: 'none', eyes: 'none', neck: 'scarf-red', bg: 'sky' }, owned: [], board: 'meadow', pieces: 'storybook',
    startRank, stars: 0, gems: 20, lessons: {}, tests: {}, worlds: [0, 0, 0, 0, 0, 0, 0, 0],
    rating: [380, 480, 620, 800, 1000, 1200][startRank] ?? 380, solved: 0, tried: 0, themes: {}, seen: [], missed: [], daily: {},
    bestRace: 0, raceWins: 0, bestSurvival: 0, bots: {}, games: [], current: null, gym: {}, vision: {}, days: {}, badges: {}, egg: '',
    positions: [], words: [], reviews: 0, bestStreak: 0, place: null,
    set: { sound: true, voice, coords: true, dots: true, calm: false },
  };
}

function isProfile(p: any): p is Profile { return p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.stars === 'number' && p.outfit && p.set; }
const opens = (fen: unknown) => { try { return typeof fen === 'string' && !!new Chess(fen); } catch { return false; } };
const isGame = (g: any) => g && typeof g.id === 'string' && opens(g.start) && Array.isArray(g.moves) && g.moves.every((m: unknown) => typeof m === 'string') && (g.me === 0 || g.me === 1);
/** Fill in anything missing, so old saves and hand-edited backups still open. */
function repair(raw: any): Save {
  const s: Save = { ...blank, ...(raw ?? {}) }; s.limit = Math.max(0, Number(s.limit) || 0); if (!s.extra || typeof s.extra !== 'object') s.extra = {};
  s.profiles = (Array.isArray(s.profiles) ? s.profiles : []).filter(isProfile).map((p) => {
    const d = newProfile(p.name, p.outfit.body, 0, false);
    // A field of the wrong kind gets its starting value; the rest of the profile is kept.
    const kind = (x: unknown) => (Array.isArray(x) ? 'list' : typeof x); const q: any = { ...p };
    for (const k of Object.keys(d) as (keyof Profile)[]) if (k === 'current' || k === 'place' ? q[k] !== null && kind(q[k]) !== 'object' : q[k] === null || kind(q[k]) !== kind(d[k])) q[k] = d[k];
    q.games = q.games.filter(isGame); if (q.current && !isGame(q.current)) q.current = null;
    for (const [k, len] of [['bots', 3], ['themes', 2]] as const) for (const [x, v] of Object.entries(q[k])) if (!(Array.isArray(v) && v.length === len && v.every((n) => typeof n === 'number'))) delete q[k][x];
    for (const [x, v] of Object.entries(q.days)) if (/^\d{4}-\d\d-\d\d$/.test(x) && v && typeof v === 'object') q.days[x] = { ...emptyDay(), ...v }; else delete q.days[x];
    q.positions = q.positions.filter((x: any) => x && typeof x.name === 'string' && opens(x.fen)); for (const k of ['seen', 'missed', 'words', 'owned']) q[k] = q[k].filter((x: unknown) => typeof x === 'string');
    q.startRank = Math.max(0, Math.min(5, Math.floor(q.startRank) || 0));
    return { ...q, outfit: { ...d.outfit, ...p.outfit }, set: { ...d.set, ...p.set }, worlds: d.worlds.map((_, i) => Math.max(0, Math.min(30, Number(p.worlds?.[i]) || 0))) };
  });
  if (!s.profiles.some((p) => p.id === s.active)) s.active = null;
  return s;
}
let save: Save;
/** The last save that opened fine is kept as a spare. If the main one is damaged, the spare is used. */
function open(): Save {
  let raw: string | null = null; try { raw = localStorage.getItem(KEY); } catch { return repair(null); }
  if (raw) try { const s = repair(JSON.parse(raw)); if (s.profiles.length) try { localStorage.setItem(COPY, raw); } catch { /* no room for a spare */ } return s; } catch { /* damaged: try the spare */ }
  try { return repair(JSON.parse(localStorage.getItem(COPY) || 'null')); } catch { return repair(null); }
}
save = open();

const subs = new Set<() => void>();
let timer = 0;
export let storageOk = true;
function flush() {
  clearTimeout(timer); timer = 0; const was = storageOk, text = JSON.stringify(save);
  try { localStorage.setItem(KEY, text); storageOk = true; } catch { try { localStorage.removeItem(COPY); localStorage.setItem(KEY, text); storageOk = true; } catch { storageOk = false; } }
  if (was !== storageOk) subs.forEach((f) => f());
}
function changed() { subs.forEach((f) => f()); if (!timer) timer = window.setTimeout(flush, 250); }
// Only write when something changed here, so a sleeping tab cannot put back an old save.
const flushIfNew = () => { if (timer) flush(); };
window.addEventListener('pagehide', flushIfNew);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushIfNew(); });
// Another tab saved: take its version so two tabs don't overwrite each other. Each tab keeps its own player.
window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { try { const mine = save.active; save = repair(JSON.parse(e.newValue)); if (mine && save.profiles.some((p) => p.id === mine)) save.active = mine; subs.forEach((f) => f()); } catch { /* ignore */ } } });

export const getSave = () => save;
export function updateSave(f: (s: Save) => void) { f(save); changed(); }
export const me = (): Profile => save.profiles.find((p) => p.id === save.active)!;
export function update(f: (p: Profile) => void) { const p = me(); if (!p) return; const l = level(p.stars).level; f(p); const n = level(p.stars).level; if (n > l) toast({ kind: 'level', text: `Level ${n}` }); checkBadges(p); changed(); }
export function useStore(): Save { const [, set] = useState(0); useEffect(() => { const f = () => set((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return save; }
export function useMe(): Profile { useStore(); return me(); }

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
const active = (d?: Day) => !!d && (d.lessons > 0 || d.games > 0 || d.puzzles >= 3 || d.training > 0);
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

export function log(p: Profile, k: 'puzzles' | 'lessons' | 'games' | 'training', n = 1) {
  const d = (p.days[today()] ??= emptyDay()); d[k] += n;
  p.bestStreak = Math.max(p.bestStreak, streak(p));
}

// ---- rewards ----
export interface Toast { id: number; kind: 'reward' | 'badge' | 'level'; text: string; stars?: number; gems?: number; badge?: string }
let toasts: Toast[] = []; let tid = 0;
const tsubs = new Set<() => void>();
export function useToasts() { const [, s] = useState(0); useEffect(() => { const f = () => s((n) => n + 1); tsubs.add(f); return () => { tsubs.delete(f); }; }, []); return toasts.slice(0, 2); }
export function toast(t: Omit<Toast, 'id'>) {
  toasts = [...toasts, { ...t, id: ++tid }]; tsubs.forEach((f) => f()); show();
}
/** At most two notes at a time, so they never cover the board. The rest wait their turn. */
const shown = new Set<number>();
function show() {
  for (const x of toasts.slice(0, 2)) if (!shown.has(x.id)) { shown.add(x.id); setTimeout(() => { toasts = toasts.filter((q) => q.id !== x.id); shown.delete(x.id); tsubs.forEach((f) => f()); show(); }, x.kind === 'reward' ? 2200 : 3200); }
}
export function reward(p: Profile, stars: number, gems: number, text = '') {
  p.stars += stars; p.gems += gems;
  if (stars || gems) toast({ kind: 'reward', text, stars, gems });
}
/** Nest level: grows more slowly over time. */
export function level(stars: number) { let l = 1, need = 10, left = stars; while (left >= need) { left -= need; l++; need = Math.min(120, need + 6); } return { level: l, have: left, need }; }

let badgeCheck: (p: Profile) => { id: string; name: string }[] = () => [];
export function setBadgeCheck(f: typeof badgeCheck) { badgeCheck = f; }
function checkBadges(p: Profile) { for (const b of badgeCheck(p)) { p.badges[b.id] = Date.now(); p.gems += 5; toast({ kind: 'badge', text: b.name, badge: b.id, gems: 5 }); } }
