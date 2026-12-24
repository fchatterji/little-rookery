// Says in a child's words why a move is good or bad.
import type { Chess } from './chess';
/** What goes wrong after a move, with the answer that shows it. Null when there is nothing clear to say. */
export function whyNot(_g: Chess, _u: string): { say: string; reply: string } | null { return null; }
