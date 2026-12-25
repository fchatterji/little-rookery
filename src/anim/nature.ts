// What makes one body different from another: how quick, how soft, how heavy. The dragon and the badger take their time, the rabbit cannot wait.
export interface Nature {
  /** How quick. 1 is a puppy that has slept well. */ q: number; /** How much everything swings: 1 as usual, below that more. */ z: number; /** How soft the body is when it lands. */ soft: number;
  /** Breaths a second. */ breath: number; /** How much the weight goes from foot to foot. */ sway: number; /** How high the jumps are. */ jump: number;
  /** How loose the ears are. Above 0 they stand up, below 0 they hang down. */ ear: number; /** How far the face moves when the head turns, and the pupils. */ face: [number, number]; eye: [number, number];
  /** How the arms hang. */ arms: number; brows?: boolean; /** How much the tail is curled up. */ tail: number;
}
const n = (q: number, z: number, soft: number, breath: number, sway: number, jump: number, ear: number, face: [number, number], eye: [number, number], arms = 4, brows = false, tail = 40): Nature => ({ q, z, soft, breath, sway, jump, ear, face, eye, arms, brows, tail });
export const NATURE: Record<string, Nature> = {
  bird: n(1.15, 0.92, 1.1, 0.42, 1, 1, 0.9, [5.6, 3.6], [2.6, 2.4], 6),
  ladybird: n(1.28, 0.9, 1, 0.5, 0.9, 0.9, 1.25, [5, 3.6], [4.2, 3.8], 6), hedgehog: n(1.05, 1, 1, 0.42, 1, 0.8, 0.35, [4.6, 3.2], [2.2, 2]), puppy: n(1.16, 0.88, 1.15, 0.5, 1.2, 1.1, -1.1, [5, 3.6], [2.6, 2.4]),
  turtle: n(0.62, 1.2, 0.5, 0.22, 0.5, 0.35, 0, [5, 3.4], [2.4, 2.2], 2, true), frog: n(1.2, 0.85, 1.35, 0.46, 0.8, 1.7, 0, [5.4, 3.6], [4.4, 4]), cat: n(0.98, 1.02, 0.9, 0.34, 1.1, 0.8, 0.55, [4.8, 3.4], [4, 1.8], 3, false, 70),
  badger: n(0.72, 1.12, 0.7, 0.27, 0.9, 0.5, 0.3, [4.6, 3.2], [1.9, 1.8], 5, true), fox: n(1.12, 0.94, 0.95, 0.4, 1.2, 1, 0.6, [4.8, 3.2], [2.6, 2.2], 5), rabbit: n(1.36, 0.88, 1.1, 0.6, 1, 1.35, 1.15, [4.8, 3.4], [2.6, 2.4]),
  otter: n(1.02, 0.92, 1.2, 0.38, 1.4, 0.8, 0.35, [5, 3.6], [2.4, 2.2]), deer: n(0.92, 1.05, 0.75, 0.33, 0.8, 1, 0.75, [4.6, 3.4], [2.4, 2.2], 3), wolf: n(0.92, 1, 0.85, 0.3, 1, 0.8, 0.5, [4.6, 3.4], [3, 1.4]),
  owl: n(0.84, 1.02, 0.95, 0.3, 0.7, 0.5, 0.6, [5.6, 4], [3.6, 3.4], 2), dragon: n(0.68, 1.1, 0.7, 0.23, 0.9, 0.45, 0.5, [5, 3.6], [3.6, 1.8], 5, true), chick: n(1.4, 0.85, 1.3, 0.7, 0.8, 1, 0, [0, 0], [2, 2], 4), man: n(1.1, 0.9, 1, 0.4, 0.6, 0.8, 0, [2, 1.6], [1.8, 1.6], 4),
};
