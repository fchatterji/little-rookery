import { EGG, HATCHLING, FLEDGLING } from './lessons1';
import { GLIDER, SOARER, SKY } from './lessons2';
import type { Lesson, Rank } from './lesson-types';
export const RANKS: Rank[] = [EGG, HATCHLING, FLEDGLING, GLIDER, SOARER, SKY];
export const LESSONS = RANKS.flatMap((r, ri) => r.lessons.map((l) => ({ ...l, rank: ri })));
export const lessonById = (id: string): (Lesson & { rank: number }) | undefined => LESSONS.find((l) => l.id === id);
