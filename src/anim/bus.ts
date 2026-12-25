// What happens on the board, told to whoever wants to react: the characters around it, the land behind it.
// The board tells it (ui/boardfx.ts, ui/Board.tsx); nobody has to listen.
import type { Pt } from './particles';
export interface Deeds {
  /** A piece is in the child's hand, moves with the finger, and is let go. `piece` is 1 pawn to 6 king, plus 8 for Black. */
  pick: { piece: number; at: Pt }; drag: { at: Pt }; drop: { at: Pt; ok: boolean };
  /** A move starts. `ms` is the time until the piece lands. `own`: the child made it. */
  move: { piece: number; from: Pt; to: Pt; ms: number; own: boolean; taken?: number };
  /** The piece is down. */
  land: { piece: number; at: Pt; own: boolean; taken?: number };
  check: { king: Pt; own: boolean }; mate: { king: Pt; own: boolean }; promo: { at: Pt; own: boolean };
  /** The answer in a lesson or a puzzle was right or wrong, or the whole puzzle is solved. */
  right: { at: Pt | null }; wrong: { at: Pt | null }; solved: { at: Pt | null; clean: boolean };
}
type Ear<K extends keyof Deeds> = (d: Deeds[K]) => void;
const ears = new Map<keyof Deeds, Set<Ear<never>>>();
export function on<K extends keyof Deeds>(k: K, f: Ear<K>): () => void { let s = ears.get(k); if (!s) ears.set(k, (s = new Set())); s.add(f as Ear<never>); return () => { s.delete(f as Ear<never>); }; }
export function tell<K extends keyof Deeds>(k: K, d: Deeds[K]) { ears.get(k)?.forEach((f) => { try { (f as Ear<K>)(d); } catch (e) { console.error(e); } }); }
