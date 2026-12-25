// All sounds are made on the fly with Web Audio, so there is nothing to download.
import { me } from '../state/store';
let ctx: AudioContext | null = null, out: AudioNode, hiss: AudioBuffer;
/** Everything goes through one soft filter, a little room and a limiter, so that sounds on top of each other never get loud or sharp. */
function ac() {
  try {
    if (!ctx) {
      const c = new AudioContext(), soft = c.createBiquadFilter(), lim = c.createDynamicsCompressor(), room = c.createConvolver(), wet = c.createGain(), n = Math.floor(c.sampleRate * 0.45), ir = c.createBuffer(1, n, c.sampleRate), d = ir.getChannelData(0);
      let z = 0; for (let i = 0; i < n; i++) d[i] = z += ((Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.5) - z) * 0.35;
      hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
      soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = 0.3; lim.threshold.value = -16; lim.ratio.value = 5; lim.attack.value = 0.002; lim.release.value = 0.12; wet.gain.value = 0.16; room.buffer = ir;
      soft.connect(lim); soft.connect(room).connect(wet).connect(lim); lim.connect(c.destination); out = soft; ctx = c;
    }
    // iPads also say 'interrupted', after a call or when the screen was locked.
    if (ctx.state !== 'running') void ctx.resume().catch(() => {}); return ctx;
  } catch { return null; }
}
/** Before the first touch a browser keeps still, and would play everything it was given later, all at once. So wait a moment for it to wake up, or let the sound go. */
export function awake(f: () => void) {
  const c = ac(); if (!c) return; if (c.state === 'running') { f(); return; }
  const from = performance.now(), on = () => { if (c.state !== 'running') return; c.removeEventListener('statechange', on); if (performance.now() - from < 300) f(); };
  c.addEventListener('statechange', on); setTimeout(() => c.removeEventListener('statechange', on), 400);
}
// Nothing plays while the app is out of sight, which saves the battery.
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend().catch(() => {}); else void ctx.resume().catch(() => {}); });
/** No two sounds are quite the same. */
const vary = (x: number, by = 0.03) => x * (1 + (Math.random() * 2 - 1) * by), any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export function tone(f: number, at: number, len: number, vol: number, slide = 1, type: OscillatorType = 'sine', rise = 0.004) {
  const c = ac(); if (!c) return; const t = c.currentTime + Math.max(0, at), o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
/** A wooden bar struck with a soft stick. */
export function bar(f: number, at: number, len = 0.5, vol = 0.16) { tone(f, at, len, vol); tone(f * 3.98, at, len * 0.22, vol * 0.2); tone(f * 0.5, at, len * 0.5, vol * 0.18); }
/** Air: a brush, a slide, a puff. The pitch of the noise goes from f to g. */
export function air(at: number, len: number, f: number, g: number, vol: number, q = 0.9, rise = 0.4) {
  const c = ac(); if (!c) return; const t = c.currentTime + Math.max(0, at), s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = hiss;
  b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(g, t + len);
  v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vol, t + len * rise); v.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(v).connect(out); s.start(t, Math.random() * 0.5, len + 0.02);
}
/** A piece set down on a wooden board. Low for the heavy ones. */
export function wood(at: number, hz: number, vol = 1) { const f = vary(hz, 0.05); air(at, 0.035, f * 5.5, f * 3.5, 0.5 * vol, 1.1, 0.05); tone(f * 1.5, at, 0.09, 0.3 * vol, 0.62, 'sine', 0.002); tone(f * 2.7, at, 0.04, 0.07 * vol, 0.9, 'triangle', 0.002); }
const WEIGHT = [230, 300, 262, 248, 205, 186, 168];

/** What the board shows now, told by the board itself (see ui/boardfx.ts), so that the sound comes when the piece lands. */
export interface Landing { /** ms until the piece is down */ ms: number; kind: number; slide?: boolean; hop?: boolean; castle?: boolean; taken?: number; check?: boolean; promo?: boolean; /** ms until the check shows */ say?: number; /** ms until the king has fallen over */ fall?: number }
let land: Landing & { from: number } | null = null;
export function landing(l: Landing) { land = { ...l, from: performance.now() }; }
function boardSound(n: 'move' | 'capture' | 'check') {
  const now = performance.now(), l: Landing = land && now - land.from < 90 ? land : { ms: 0, kind: 0, taken: n === 'capture' ? 1 : 0, check: n === 'check' }, t = land && now - land.from < 90 ? Math.max(0, land.from + land.ms - now) / 1000 : 0, hz = WEIGHT[l.kind];
  if (l.slide && t > 0.1) air(0, t, 500, 1100, 0.05, 0.7, 0.7);
  if (l.taken) { wood(t, hz * 0.86, 1.15); air(t + 0.01, 0.16, 900, 260, 0.22, 0.6, 0.08); tone(vary(WEIGHT[l.taken] * 1.9), t + 0.035, 0.13, 0.11, 1.75, 'sine', 0.01); }
  else { wood(t, hz, 0.85); if (l.hop) wood(t + 0.055, hz * 1.22, 0.3); }
  if (l.castle) wood(t + 0.12, WEIGHT[4], 0.8);
  if (l.promo) { air(t, 0.5, 700, 2600, 0.07, 1.2, 0.6); [523, 659, 784, 988, 1175].forEach((f, i) => bar(f, t + 0.05 + i * 0.06, 0.6, 0.09)); }
  const s = t + Math.max(0, (l.say ?? l.ms) - l.ms) / 1000;
  if (l.fall) { bar(294, s + 0.03, 0.5, 0.13); bar(415, s + 0.12, 0.6, 0.1); const f = t + (l.fall - l.ms) / 1000; wood(f, 150, 0.9); wood(f + 0.13, 172, 0.4); wood(f + 0.21, 182, 0.2); }
  else if (l.check) { bar(587, s + 0.05, 0.35, 0.12); bar(784, s + 0.15, 0.5, 0.11); }
}
const BOARD = new Set(['move', 'capture', 'check']), AFTER = new Set(['good', 'star', 'oops', 'win', 'lose']);
let run = 0, lastStar = 0;
const SCALE = [523, 587, 659, 784, 880, 1047, 1175];
const S = {
  move: (_: number) => boardSound('move'), capture: (_: number) => boardSound('capture'), check: (_: number) => boardSound('check'),
  good: (t: number) => any([[523, 784], [587, 880], [659, 784, 1047]]).forEach((f, i) => bar(f, t + i * 0.085, 0.6, 0.15)),
  // Stars that come quickly one after another climb a scale.
  star: (t: number) => { const now = performance.now(); run = now - lastStar < 4000 ? run + 1 : 0; lastStar = now; const f = SCALE[Math.min(run, SCALE.length - 1)]; bar(f, t, 0.45, 0.13); bar(f * 1.5, t + 0.06, 0.6, 0.09); air(t, 0.2, 1800, 3000, 0.025, 1.5); },
  oops: (t: number) => { bar(any([247, 262]), t, 0.3, 0.13); bar(any([208, 220]), t + 0.12, 0.42, 0.12); },
  win: (t: number) => { any([[523, 659, 784, 1047], [523, 698, 880, 1047], [587, 740, 880, 1175]]).forEach((f, i, a) => { bar(f, t + i * 0.12, 0.6, 0.15); bar(f, t + 0.62, 1.1, 0.07); if (i === a.length - 1) bar(f / 4, t + 0.62, 0.9, 0.16); }); air(t + 0.6, 0.5, 1500, 3200, 0.03, 0.8, 0.2); },
  lose: (t: number) => [440, 392, 349, 392].forEach((f, i) => bar(f, t + i * 0.17, 0.6, 0.11)),
  tap: (t: number) => { tone(vary(430), t, 0.07, 0.22, 0.8); air(t, 0.025, 1700, 1200, 0.16, 1, 0.05); },
  /** A piece picked up, put back, or not willing. */
  lift: (t: number) => { air(t, 0.05, 900, 1700, 0.18, 1.2, 0.2); tone(vary(300), t, 0.08, 0.2, 1.35); },
  put: (t: number) => wood(t, 225, 0.6),
  nope: (t: number) => { tone(vary(190), t, 0.1, 0.13, 0.9); tone(vary(168), t + 0.1, 0.13, 0.12, 0.9); },
  /** The pieces come onto the board. */
  setup: (t: number) => { for (let i = 0; i < 6; i++) wood(t + 0.1 + i * 0.055 + Math.random() * 0.02, 210 + Math.random() * 80, 0.16); },
  lantern: (t: number) => { [392, 587, 784, 1175].forEach((f, i) => bar(f, t + i * 0.08, 1.1, 0.12)); air(t, 0.7, 500, 2400, 0.05, 0.8, 0.6); },
  crack: (t: number) => { [0, 0.16, 0.3].forEach((d, i) => { wood(t + d, 420 + i * 60, 0.7); air(t + d, 0.05, 2600, 1800, 0.25, 1.5, 0.05); }); [784, 988, 1319].forEach((f, i) => bar(f, t + 0.42 + i * 0.09, 0.6, 0.12)); },
};
export type Sound = keyof typeof S;
/** Plays a sound. What belongs to a move waits until the board has drawn itself, and then for the piece to land. */
export function sfx(n: Sound) {
  if (me()?.set.sound === false || document.hidden) return; // awake() wakes the sound up here, inside the tap, or iOS stays silent
  awake(() => { if (BOARD.has(n)) setTimeout(() => S[n](0)); else if (AFTER.has(n)) setTimeout(() => { const now = performance.now(); S[n](land ? Math.min(500, Math.max(0, land.from + land.ms + 70 - now)) / 1000 : 0); }); else S[n](0); });
}

// ---- read aloud ----
export const canSpeak = typeof speechSynthesis !== 'undefined';
if (canSpeak) speechSynthesis.getVoices(); // the list of voices comes a little later
// Safari only talks after it was first asked to inside a tap, so the first tap asks for a silent word.
if (canSpeak && /apple/i.test(navigator.vendor)) {
  const first = () => { if (me()?.set.voice === false) return; document.removeEventListener('click', first, true); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); };
  document.addEventListener('click', first, true);
}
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
/** What is still to be read. Some browsers forget to say that a sentence is over when nobody holds on to it. */
let held: SpeechSynthesisUtterance[] = [];
const speak = (u: SpeechSynthesisUtterance) => { held = [...held.slice(-40), u]; speechSynthesis.speak(u); };
const stop = () => { turn++; held = []; speechSynthesis.cancel(); };
/** For the theatre: every actor has an own voice. `at` hears how many letters were read, where the browser tells it. */
export function tell(text: string, pitch: number, rate: number, on: { start: () => void; at: (letters: number) => void; done: () => void }) {
  if (!canSpeak) return; stop(); const me = turn, u = utter(text); u.pitch = pitch; u.rate = rate; const mine = (f: () => void) => () => { if (me === turn) f(); };
  u.onstart = mine(on.start); u.onend = u.onerror = mine(on.done); u.onboundary = (e) => { if (me === turn) on.at(e.charIndex); }; speak(u);
}
export function say(text: string) { if (!canSpeak) return; stop(); speak(utter(text)); }
/** Reads a question and then each answer. `at` hears which answer is being read, so it can light up. */
export function sayList(text: string, list: string[], at: (i: number) => void) {
  if (!canSpeak) return; stop(); const me = turn; speak(utter(text));
  list.forEach((x, i) => { const u = utter(x); u.onstart = () => { if (me === turn) at(i); }; u.onend = u.onerror = () => { if (me === turn && i === list.length - 1) at(-1); }; speak(u); });
}
/** Says something after whatever is being read now, without cutting it off. */
export function sayNext(text: string) { if (canSpeak && me()?.set.voice) speak(utter(text)); }
/** Waits until the reading is over, but never longer than `max`. */
export function quiet(max = 3500): Promise<void> { if (!canSpeak || !me()?.set.voice) return Promise.resolve(); const end = Date.now() + max; return new Promise((done) => { const f = () => { if (!speechSynthesis.speaking || Date.now() > end) done(); else setTimeout(f, 120); }; f(); }); }
export function hush() { if (canSpeak) stop(); }
export function autoSay(text: string) { if (me()?.set.voice) say(text); }
