// A character that can act. Every drawn character on the screen (`svg.rig`, see ui/critters.tsx) can be asked to do something by name.
// Screens and the board only use this file. How a movement looks is the business of anim/puppet.ts.
import type { Pt } from './particles';

/** What a character can do once. Small answers first, big moments last. */
export type Clip =
  | 'blink' | 'nod' | 'shake' | 'tilt' | 'look' | 'habit' | 'poke'
  | 'wave' | 'point' | 'reach' | 'lean' | 'peek' | 'scratch' | 'tap'
  | 'hop' | 'clap' | 'giggle' | 'gasp' | 'flinch' | 'shrug' | 'sigh' | 'yawn' | 'proud'
  | 'cheer' | 'dance' | 'spin' | 'fly' | 'land' | 'enter' | 'leave' | 'bow' | 'slump';
export interface Play { /** Where it points, reaches or leans to: a place on the screen. */ at?: Pt | Element | null; /** 1 is normal, 1.5 is faster. */ speed?: number; /** 0.5 is half as big. */ size?: number }
export interface Actor {
  readonly el: SVGSVGElement;
  /** Does something, and goes back to what its mood is. A new one takes over smoothly. Resolves when it is over. */
  play(clip: Clip, o?: Play): Promise<void>;
  /** Eyes and head follow a place, an element that may move, or nothing. For `ms`, or until told otherwise. */
  look(at: Pt | Element | null, ms?: number): void;
  /** The same with a direction, -1 to 1 each way, for a stage that has its own places. */
  gaze(v: Pt | null): void;
  /** Stands still like a photo, and goes on from there. */
  hold(on: boolean): void;
}
/** The actor that belongs to a drawing. The puppet registers it when the drawing appears. */
const troupe = new WeakMap<Element, Actor>();
export const enroll = (a: Actor) => { troupe.set(a.el, a); return () => { troupe.delete(a.el); }; };
/** The actor of a drawing, or of the first drawing inside an element. */
export function actorOf(e: Element | null | undefined): Actor | undefined { const el = e?.matches?.('svg.rig') ? e : e?.querySelector?.('svg.rig'); return el ? troupe.get(el) : undefined; }
/** Short form for the screens: nothing happens when there is nobody. */
export const perform = (e: Element | null | undefined, clip: Clip, o?: Play) => actorOf(e)?.play(clip, o) ?? Promise.resolve();
export const lookAt = (e: Element | null | undefined, at: Pt | Element | null, ms?: number) => actorOf(e)?.look(at, ms);
