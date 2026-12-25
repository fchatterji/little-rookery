// The orchestra and the noises of the theatre, played on the instruments of core/sound.ts.
import { me } from '../state/store';
import { air, awake, bar, canSpeak, throat, tone, wood } from './sound';

const HZ: Record<string, number> = { c: 261.6, d: 293.7, e: 329.6, f: 349.2, g: 392, a: 440, b: 493.9 };
/** "c5 e5 g5:2 .": a note with its octave and its length in beats, or a rest. # is a half step up. */
function tune(text: string, beat: number, vol = 0.12, long = 1.6) {
  let t = 0; for (const n of text.split(' ')) { const m = /^([a-g])(#?)(\d)?(?::([\d.]+))?$/.exec(n); const len = m?.[4] ? Number(m[4]) : 1; if (m) bar(HZ[m[1]] * (m[2] ? 1.0595 : 1) * 2 ** (Number(m[3] ?? 4) - 4), t, beat * len * long + 0.15, vol); t += beat * len; }
}
/** Two hands clap once. */
const clap = (at: number, vol: number) => air(at, 0.045, 1500 + Math.random() * 900, 900, vol, 1.3, 0.06);
const hands = (n: number, len: number, vol: number) => { for (let i = 0; i < n; i++) clap(Math.random() * len, vol * (0.5 + Math.random() * 0.7) * (1 - (i / n) * 0.3)); };
/** The friends in the front rows: small and quick giggles, each in an own voice. */
const giggle = (at: number, f: number, n: number, vol: number) => { for (let i = 0; i < n; i++) tone(f * (1.12 - i * 0.035), at + i * 0.13, 0.09, vol, 1.22, 'triangle', 0.015); };
const N: Record<string, () => void> = {
  curtain: () => { air(0, 1.3, 260, 700, 0.12, 0.6, 0.4); air(0.15, 1.2, 1500, 2600, 0.03, 0.8, 0.5); wood(1.25, 150, 0.35); },
  setup: () => { for (let i = 0; i < 7; i++) wood(0.25 + i * 0.07, 200 + Math.random() * 90, 0.2); },
  knock: () => [0, 0.2, 0.4].forEach((t) => wood(t, 210, 0.8)), tick: () => [0, 0.5, 1, 1.5].forEach((t, i) => wood(t, i % 2 ? 520 : 640, 0.22)), clock: () => [0, 0.09].forEach((t) => wood(t, 560, 0.4)),
  boing: () => { tone(180, 0, 0.42, 0.16, 2.4, 'triangle'); tone(240, 0.12, 0.36, 0.08, 1.9); }, pop: () => { tone(420, 0, 0.08, 0.2, 2.2); air(0, 0.04, 1800, 900, 0.12, 1, 0.05); }, plop: () => { tone(700, 0, 0.11, 0.16, 0.45); tone(480, 0.1, 0.1, 0.1, 1.7); },
  whoosh: () => air(0, 0.42, 400, 1900, 0.16, 0.7, 0.6), fall: () => { tone(880, 0, 0.75, 0.09, 0.28, 'triangle', 0.03); wood(0.78, 150, 1); wood(0.9, 185, 0.35); }, thud: () => { wood(0, 140, 1.1); air(0.01, 0.16, 500, 200, 0.16, 0.6, 0.08); }, crash: () => { [0, 0.07, 0.15, 0.26, 0.33, 0.5].forEach((t, i) => wood(t, 170 + (i * 67) % 210, 0.9 - i * 0.1)); air(0, 0.5, 1600, 400, 0.16, 0.6, 0.05); },
  snore: () => { air(0, 0.9, 160, 300, 0.16, 2.5, 0.7); tone(330, 1.1, 0.7, 0.05, 0.55, 'sine', 0.1); }, yawn: () => tone(300, 0, 1.1, 0.09, 0.5, 'triangle', 0.35),
  bell: () => { [1, 2.76, 5.4].forEach((k, i) => tone(440 * k, 0, 1.9 - i * 0.5, 0.1 / (i + 1))); }, midnight: () => { for (let j = 0; j < 4; j++) { tone(196, j * 0.8, 1.5, 0.15); tone(196 * 2.76, j * 0.8, 0.7, 0.04); } }, ding: () => { bar(1175, 0, 0.8, 0.12); bar(1568, 0.09, 0.9, 0.08); },
  sparkle: () => [1319, 1568, 1976, 2349].forEach((f, i) => bar(f, i * 0.07, 0.5, 0.06)), magic: () => { [523, 659, 784, 988, 1175, 1319, 1568].forEach((f, i) => bar(f, i * 0.07, 0.9, 0.08)); air(0, 0.8, 700, 3000, 0.05, 1, 0.6); },
  wind: () => { air(0, 2.2, 240, 520, 0.13, 1.6, 0.5); air(0.7, 1.9, 420, 260, 0.08, 2.2, 0.4); }, waves: () => { air(0, 2.4, 300, 900, 0.12, 0.5, 0.6); air(1.7, 2, 700, 260, 0.09, 0.5, 0.3); }, creak: () => { tone(150, 0, 0.5, 0.06, 1.7, 'sawtooth', 0.1); tone(230, 0.4, 0.3, 0.04, 0.7, 'sawtooth', 0.05); },
  page: () => air(0, 0.24, 1600, 3000, 0.09, 0.8, 0.5), grain: () => { for (let i = 0; i < 14; i++) tone(1500 + Math.random() * 1500, i * 0.035 + Math.random() * 0.02, 0.03, 0.05, 0.8); }, pour: () => { air(0, 1.4, 2400, 3300, 0.09, 0.9, 0.4); for (let i = 0; i < 26; i++) tone(1300 + Math.random() * 1700, i * 0.05, 0.03, 0.035, 0.8); },
  gears: () => { for (let i = 0; i < 10; i++) wood(i * 0.13, i % 2 ? 480 : 380, 0.3); }, steps: () => [0, 0.27, 0.54, 0.81].forEach((t, i) => wood(t, i % 2 ? 165 : 185, 0.32)), rush: () => { for (let i = 0; i < 9; i++) wood(i * 0.095, i % 2 ? 260 : 300, 0.26); },
  beep: () => [880, 660, 990].forEach((f, i) => tone(f, i * 0.13, 0.09, 0.07, 1, 'triangle')), radio: () => { air(0, 0.5, 1800, 1500, 0.07, 3, 0.2); tone(1000, 0.4, 0.16, 0.06); }, rocket: () => { air(0, 2.4, 120, 420, 0.26, 0.6, 0.7); air(0.2, 2.2, 900, 2200, 0.05, 0.7, 0.8); },
  munch: () => [0, 0.17, 0.34].forEach((t) => air(t, 0.07, 1100, 700, 0.18, 1.4, 0.2)), growl: () => tone(88, 0, 0.8, 0.12, 0.8, 'sawtooth', 0.12), elephant: () => { tone(320, 0, 0.7, 0.07, 1.9, 'sawtooth', 0.12); tone(480, 0.08, 0.6, 0.05, 1.7, 'triangle', 0.1); }, neigh: () => { for (let i = 0; i < 6; i++) tone(900 - i * 70, i * 0.075, 0.09, 0.06, 0.85, 'triangle', 0.01); }, bark: () => [0, 0.2].forEach((t) => tone(330, t, 0.1, 0.16, 0.6, 'triangle')), croak: () => [0, 0.09, 0.18].forEach((t) => tone(150, t, 0.07, 0.12, 1.4, 'sawtooth')), purr: () => { for (let i = 0; i < 12; i++) tone(75, i * 0.07, 0.05, 0.1, 1, 'triangle'); }, hoot: () => { tone(330, 0, 0.3, 0.12, 0.94, 'sine', 0.06); tone(300, 0.42, 0.55, 0.12, 0.9, 'sine', 0.08); },
  thunder: () => { air(0, 1.8, 180, 70, 0.4, 0.5, 0.06); air(0.35, 1.3, 120, 60, 0.3, 0.5, 0.2); }, sneeze: () => { air(0, 0.35, 700, 1500, 0.07, 1, 0.9); air(0.42, 0.22, 2600, 900, 0.32, 0.7, 0.05); }, photo: () => { air(0, 0.03, 3000, 2500, 0.2, 1, 0.1); air(0.09, 0.04, 2200, 1800, 0.16, 1, 0.1); },
};
const T: Record<string, () => void> = {
  open: () => { tune('c4 e4 g4 c5:2 a4 g4 c5:3', 0.17); tune('c3:3 . f3:2 c3:3', 0.17, 0.09); }, happy: () => tune('g4 c5 e5 d5 c5 e5 g5:2', 0.15), end: () => { tune('c5 g4 a4 b4 c5:2 . c5:3', 0.18); tune('c3:2 f3 g3 c3:4', 0.18, 0.1); },
  sad: () => tune('e4:2 d4 c4:2 a3:3', 0.3, 0.1), sneaky: () => tune('c3 . d#3 . f#3 . d#3 . c3:2', 0.19, 0.17, 0.5), mystery: () => tune('a3 c4 d#4 a4:3 g#4:4', 0.24, 0.1, 2.2), royal: () => { tune('g4 g4 c5:2 g4 c5 e5:3', 0.16, 0.13); tune('c4 c4 e4:2 c4 e4 g4:3', 0.16, 0.08); }, march: () => tune('c4 c4 g4 g4 a4 b4 c5:2', 0.2, 0.12, 0.9),
  lullaby: () => tune('e4 g4:2 e4 g4:2 e4 g4 c5:2 b4 a4:2 g4:3', 0.24, 0.09, 2), east: () => tune('d4 d#4 f#4 g4:2 f#4 d#4 d4:3', 0.19, 0.11), wonder: () => tune('c4 g4 d5 e5:2 b5:4', 0.22, 0.09, 3), waltz: () => tune('c4 e5 e5 g3 d5 d5 c4 c5:2', 0.21, 0.1), tada: () => { tune('g4 c5:4', 0.13, 0.15, 2); tune('e4 g4:4', 0.13, 0.1, 2); tune('c4 e4:4', 0.13, 0.1, 2); }, uhoh: () => tune('f4 e4 d#4:3', 0.26, 0.12), hurry: () => tune('c5 b4 c5 d5 c5 b4 c5 e5 d5 c5 b4 c5:2', 0.1, 0.09, 0.8), night: () => tune('a4 e5 d5 c5:2 e4:4', 0.3, 0.07, 2.5), chase: () => tune('c4 d#4 g4 c5 g4 d#4 c4 d4 f4 a4 d5:2', 0.12, 0.1, 0.8),
};
const C: Record<string, () => void> = {
  clap: () => hands(46, 1.5, 0.09), cheer: () => { hands(70, 2.1, 0.1); [620, 760, 540].forEach((f, i) => tone(f, 0.1 + i * 0.16, 0.45, 0.035, 1.35, 'triangle', 0.08)); },
  laugh: () => [[0, 640, 5], [0.12, 470, 6], [0.28, 820, 4], [0.42, 560, 5]].forEach(([t, f, n]) => giggle(t, f, n, 0.035)), gasp: () => { air(0, 0.34, 700, 1900, 0.12, 1.2, 0.7); tone(420, 0.05, 0.3, 0.04, 1.45, 'triangle', 0.08); }, aww: () => [392, 494, 330].forEach((f, i) => tone(f, i * 0.05, 0.8, 0.035, 0.86, 'triangle', 0.16)), shush: () => air(0, 0.7, 3200, 2800, 0.07, 1, 0.3),
};
export const NOISES = Object.keys(N), TUNES = Object.keys(T), CROWDS = Object.keys(C);
export function stageSound(kind: 'sound' | 'tune' | 'crowd', name: string) { if (me()?.set.sound === false || document.hidden) return; const f = (kind === 'sound' ? N : kind === 'tune' ? T : C)[name]; if (f) awake(f); }
/** How everybody sounds when the game reads aloud: how high, and how fast. */
const VOICES: Record<string, [number, number]> = { pip: [1.25, 1], dot: [1.7, 1.02], tumble: [1.3, 0.92], waffles: [1.4, 1.1], pebble: [0.75, 0.78], ziggy: [1.05, 1.08], marzipan: [1.2, 0.92], bramble: [0.65, 0.92], fizz: [1.05, 1.02], juniper: [1.5, 1.1], otis: [1, 0.95], maple: [1.25, 0.9], sable: [0.7, 0.9], quill: [0.85, 0.92], ember: [0.5, 0.85] };
/** Pawns speak high, the king low. The other side is a little deeper. */
const MEN = [0, 1.75, 1.1, 1, 0.7, 1.4, 0.8];
export const voiceOf = (who: string, p = 0): [number, number] => VOICES[who] ?? (p ? [MEN[p & 7] * (p > 8 ? 0.86 : 1), 0.97] : [1.08, 0.95]);

// ---- the friends beside the board have a voice of their own: very short, soft and seldom ----
/** Glad, or not so glad. All of them stay in the key of the other sounds. */
let size = 1; const hum = (at: number, len: number, path: number[], vol: number, mouth: number, rough?: number, type?: OscillatorType) => throat(at, len, path, vol * size, mouth, rough, type);
const CALLS: Record<string, [loud: number, glad: () => void, oh: () => void]> = {
  bird: [0.53, () => { hum(0, 0.085, [1047, 1319, 1245], 0.1, 1500); hum(0.12, 0.1, [1175, 1568, 1397], 0.1, 1700); }, () => hum(0, 0.2, [1047, 988, 784], 0.1, 1100)],
  ladybird: [0.7, () => { hum(0, 0.1, [523, 784], 0.13, 1300, 42); hum(0.13, 0.11, [784, 1047], 0.12, 1500, 42); }, () => hum(0, 0.24, [659, 494, 440], 0.13, 1000, 36)],
  hedgehog: [0.6, () => { air(0, 0.06, 1500, 1100, 0.07, 1.6); air(0.1, 0.06, 1600, 1200, 0.07, 1.6); hum(0.2, 0.1, [659, 880], 0.11, 1300); }, () => { hum(0, 0.13, [784, 587], 0.11, 1100); air(0.17, 0.07, 1500, 1000, 0.06, 1.6); }],
  puppy: [0.39, () => { hum(0, 0.12, [294, 440, 220], 0.3, 1000, 0, 'sawtooth'); hum(0.19, 0.12, [330, 494, 247], 0.28, 1100, 0, 'sawtooth'); }, () => hum(0, 0.36, [587, 698, 494], 0.1, 1000)],
  turtle: [0.51, () => hum(0, 0.5, [262, 294, 330], 0.2, 760, 9), () => hum(0, 0.6, [294, 262, 220], 0.2, 640, 7)],
  frog: [0.55, () => { hum(0, 0.15, [165, 196], 0.3, 800, 34, 'sawtooth'); hum(0.18, 0.13, [220, 330], 0.3, 1300, 34, 'sawtooth'); }, () => hum(0, 0.3, [196, 147], 0.3, 760, 26, 'sawtooth')],
  cat: [0.41, () => hum(0, 0.24, [330, 392, 587], 0.16, 1200, 24), () => hum(0, 0.36, [523, 587, 392], 0.12, 1100)],
  badger: [0.51, () => { hum(0, 0.13, [165, 196], 0.3, 640, 28, 'sawtooth'); hum(0.18, 0.16, [196, 220], 0.3, 720, 28, 'sawtooth'); }, () => hum(0, 0.36, [196, 147], 0.3, 600, 22, 'sawtooth')],
  fox: [0.41, () => { hum(0, 0.1, [523, 880, 659], 0.13, 1500); hum(0.15, 0.12, [587, 1047, 784], 0.12, 1600); }, () => hum(0, 0.26, [784, 587, 440], 0.12, 1100)],
  rabbit: [0.58, () => [0, 0.09, 0.18].forEach((t, i) => hum(t, 0.06, [784 + i * 131, 988 + i * 131], 0.1, 1500)), () => { wood(0, 240, 0.3); wood(0.13, 220, 0.24); }],
  otter: [0.62, () => [0, 0.1, 0.2, 0.31].forEach((t, i) => hum(t, 0.075, [494 + (i % 2) * 93, 659], 0.13, 1300, 30)), () => hum(0, 0.3, [587, 523, 392], 0.13, 900, 20)],
  deer: [0.62, () => hum(0, 0.36, [392, 494, 440], 0.15, 950, 12), () => hum(0, 0.42, [440, 392, 330], 0.15, 800, 10)],
  wolf: [0.45, () => hum(0, 0.62, [262, 392, 440, 349], 0.16, 900), () => hum(0, 0.42, [165, 131], 0.3, 640, 30, 'sawtooth')],
  owl: [0.42, () => { hum(0, 0.17, [392, 440, 392], 0.16, 900); hum(0.26, 0.36, [392, 440, 370], 0.16, 900); }, () => hum(0, 0.46, [440, 392, 330], 0.16, 800)],
  dragon: [0.43, () => { hum(0, 0.45, [98, 147, 131], 0.36, 700, 19, 'sawtooth'); air(0.12, 0.34, 420, 800, 0.05, 0.8, 0.6); }, () => { hum(0, 0.55, [131, 98], 0.36, 600, 15, 'sawtooth'); air(0.2, 0.35, 700, 300, 0.05, 0.8, 0.3); }],
};
export const ANIMALS = Object.keys(CALLS); let spoke = -1e9;
/** A friend is heard. Seldom, so that it stays nice, and never while something is read out loud. `gap`: how many seconds it has to have been quiet. */
export function voiceSound(animal: string, glad: number, gap = 0) {
  const now = performance.now(), c = CALLS[animal]; if (!c || me()?.set.sound === false || document.hidden || now - spoke < gap * 1000 || (canSpeak && speechSynthesis.speaking)) return; spoke = now; awake(() => { size = c[0]; c[glad > 0 ? 1 : 2](); });
}
