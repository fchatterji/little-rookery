// The programme of the treetop theatre, for the youngest first. How a screenplay is written is told in core/stageplay.ts.
// What a show says about history was checked against two sources. What nobody knows for sure is told as a legend.
import { FIRST } from './shows-first';
import { TALES } from './shows-tales';
import { THINK } from './shows-think';

/** Where the show leads. The first one that is open for this child and not done yet is offered. */
export interface Door { to: string; text: string }
export interface Show {
  id: string; title: string; /** 0 for the youngest, 1 for the middle, 2 for big thinkers. */ age: 0 | 1 | 2;
  /** The one true thing to take home. */ fact: string; doors: Door[];
  /** The poster: a colour, who is on it, and what lies in front of them. */ poster: { bg: [string, string]; cast: string[]; thing?: string };
  script: string;
}
export const AGES = ['First shows', 'Stories of long ago and just now', 'For big thinkers'];
export const SHOWS: Show[] = [...FIRST, ...TALES, ...THINK];
export const showById = (id: string) => SHOWS.find((s) => s.id === id);
