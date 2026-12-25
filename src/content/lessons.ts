// The steps of all lessons are the largest part of the game, and the first screen does not need them. So the build
// (see `apart` in vite.config.ts) puts an outline here: every lesson with its name and the number of its steps, but
// without what is in them. `loadSteps` fills the steps in. The screens that show them wait for it, see main.tsx.
import { RANKS } from './lessons/all';
import type { Lesson } from './lesson-types';
export { RANKS };
export const LESSONS = RANKS.flatMap((r, ri) => r.lessons.map((l) => ({ ...l, rank: ri })));
export const lessonById = (id: string): (Lesson & { rank: number }) | undefined => LESSONS.find((l) => l.id === id);
export const loadSteps = async (): Promise<void> => {};
