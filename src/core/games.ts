// Starting a game, and playing a saved one through.
import { Chess } from './chess';
import { modeById } from '../content/variants';
import { update, type SavedGame } from '../state/store';
export interface Wish { bot: string; mode: string; me: 0 | 1; coach: boolean; /** Another position to start from. */ start?: string; /** Moves that are on the board already. */ moves?: string[]; /** A challenge of the friend. */ dare?: string }
/** Puts a new game on the table. A game that was still open is replaced, so ask first. */
export function begin(w: Wish) { const M = modeById(w.mode); update((q) => { q.current = { id: Date.now().toString(36), date: Date.now(), bot: w.bot, variant: M.id, start: w.start ?? M.start(w.me), moves: w.moves ?? [], me: w.me, result: null, coach: w.coach, ...(w.dare ? { dare: w.dare } : {}) }; }); location.hash = '/game'; }
export function replay(s: Pick<SavedGame, 'start' | 'moves'>) { const g = new Chess(s.start), checks: [number, number] = [0, 0]; for (const u of s.moves) { if (!g.play(u)) break; if (g.inCheck()) checks[1 - g.turn]++; } return { g, checks }; }
