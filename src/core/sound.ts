// All sounds are made on the fly with Web Audio, so there is nothing to download.
import { me } from '../state/store';
let ctx: AudioContext | null = null;
function ac() { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); return ctx; } catch { return null; } }
function tone(f: number, at: number, len: number, type: OscillatorType = 'sine', vol = 0.18, slide = 0) {
  const c = ac(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.02);
}
function knock(at: number, freq: number, vol: number) {
  const c = ac(); if (!c) return; const t = c.currentTime + at, n = Math.floor(c.sampleRate * 0.06), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.4; g.gain.value = vol;
  s.connect(f).connect(g).connect(c.destination); s.start(t); tone(freq / 4, at, 0.07, 'sine', vol * 0.35);
}
const S = {
  move: () => knock(0, 900, 0.7),
  capture: () => { knock(0, 700, 0.9); knock(0.05, 1300, 0.6); },
  check: () => { knock(0, 900, 0.6); tone(740, 0.04, 0.16, 'triangle', 0.14); tone(988, 0.13, 0.2, 'triangle', 0.12); },
  good: () => { tone(660, 0, 0.14, 'triangle'); tone(880, 0.09, 0.22, 'triangle'); },
  star: () => { tone(988, 0, 0.1, 'triangle', 0.14); tone(1319, 0.06, 0.22, 'triangle', 0.14); },
  oops: () => tone(300, 0, 0.2, 'triangle', 0.14, 0.72),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.16)),
  lose: () => [440, 392, 349].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle', 0.12)),
  tap: () => tone(520, 0, 0.05, 'triangle', 0.08),
  lantern: () => [392, 587, 784, 1175].forEach((f, i) => tone(f, i * 0.07, 0.6, 'sine', 0.13)),
  crack: () => { knock(0, 2200, 0.8); knock(0.16, 1800, 0.9); knock(0.3, 2500, 1); [784, 988, 1319].forEach((f, i) => tone(f, 0.4 + i * 0.08, 0.3, 'triangle', 0.14)); },
};
export type Sound = keyof typeof S;
export function sfx(n: Sound) { if (me()?.set.sound !== false) S[n](); }

// ---- read aloud ----
export const canSpeak = typeof speechSynthesis !== 'undefined';
function voice() {
  const v = speechSynthesis.getVoices().filter((x) => x.lang.toLowerCase().startsWith('en'));
  return v.find((x) => /natural|samantha|google (uk|us)|aria|jenny|karen/i.test(x.name)) ?? v.find((x) => x.localService) ?? v[0];
}
const SAY: [RegExp, string][] = [[/\bO-O-O\b/g, 'castles long'], [/\bO-O\b/g, 'castles'], [/\ben passant\b/gi, 'on passon'], [/\bzugzwang\b/gi, 'tsoog tsvahng'], [/#/g, ' checkmate'], [/\bvs\b/g, 'versus']];
const utter = (text: string) => {
  const u = new SpeechSynthesisUtterance(SAY.reduce((s, [a, b]) => s.replace(a, b), text.replace(/\*/g, '')));
  const v = voice(); if (v) u.voice = v; u.lang = v?.lang ?? 'en-US'; u.rate = 0.95; u.pitch = 1.08; return u;
};
let turn = 0;
export function say(text: string) { if (!canSpeak) return; turn++; speechSynthesis.cancel(); speechSynthesis.speak(utter(text)); }
/** Reads a question and then each answer. `at` hears which answer is being read, so it can light up. */
export function sayList(text: string, list: string[], at: (i: number) => void) {
  if (!canSpeak) return; const me = ++turn; speechSynthesis.cancel(); speechSynthesis.speak(utter(text));
  list.forEach((x, i) => { const u = utter(x); u.onstart = () => { if (me === turn) at(i); }; u.onend = u.onerror = () => { if (me === turn && i === list.length - 1) at(-1); }; speechSynthesis.speak(u); });
}
/** Says something after whatever is being read now, without cutting it off. */
export function sayNext(text: string) { if (canSpeak && me()?.set.voice) speechSynthesis.speak(utter(text)); }
/** Waits until the reading is over, but never longer than `max`. */
export function quiet(max = 3500): Promise<void> { if (!canSpeak || !me()?.set.voice) return Promise.resolve(); const end = Date.now() + max; return new Promise((done) => { const f = () => { if (!speechSynthesis.speaking || Date.now() > end) done(); else setTimeout(f, 120); }; f(); }); }
export function hush() { turn++; if (canSpeak) speechSynthesis.cancel(); }
export function autoSay(text: string) { if (me()?.set.voice) say(text); }
