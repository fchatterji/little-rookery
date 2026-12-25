// All sounds are made on the fly with Web Audio, so there is nothing to download.
import { me } from '../state/store';
let ctx: AudioContext | null = null, out: AudioNode, hiss: AudioBuffer;
/** Everything goes through one soft filter, a little room and a limiter, so that sounds on top of each other never get loud or sharp. */
function ac() {
  try {
    if (!ctx) {
      const c = new AudioContext(), soft = c.createBiquadFilter(), lim = c.createDynamicsCompressor(), wall = c.createWaveShaper(), room = c.createConvolver(), wet = c.createGain(), n = Math.floor(c.sampleRate * 0.45), ir = c.createBuffer(1, n, c.sampleRate), d = ir.getChannelData(0);
      let z = 0; for (let i = 0; i < n; i++) d[i] = z += ((Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.5) - z) * 0.35;
      hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
      soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = 0.3; lim.threshold.value = -16; lim.ratio.value = 5; lim.attack.value = 0.002; lim.release.value = 0.12; wet.gain.value = 0.16; room.buffer = ir;
      // What still sticks out is rounded off, never cut.
      wall.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1, a = Math.abs(x); return Math.sign(x) * (a < 0.5 ? a : 0.5 + 0.3 * Math.tanh((a - 0.5) / 0.3)); });
      soft.connect(lim); soft.connect(room).connect(wet).connect(lim); lim.connect(wall).connect(c.destination); out = soft; ctx = c;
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
// The first touch wakes the sound up, so that already the first piece is heard. A finger that comes down is not enough for a phone, only one that goes up again.
for (const e of ['pointerup', 'touchend', 'keydown']) document.addEventListener(e, () => { if (ctx?.state !== 'running' && me() && me()!.set.sound !== false && !document.hidden) ac(); }, { capture: true, passive: true });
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
/** Somebody small says something without words: a tone that goes along `path`, through a mouth of so many Hz, and `rough` trembles a second. */
export function throat(at: number, len: number, path: number[], vol: number, mouth: number, rough = 0, type: OscillatorType = 'triangle') {
  const c = ac(); if (!c) return; const t = c.currentTime + at, k = vary(1, 0.025), o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(path[0] * k, t); path.slice(1).forEach((x, i) => o.frequency.linearRampToValueAtTime(x * k, t + (len * (i + 1)) / (path.length - 1)));
  f.type = 'lowpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(mouth * 0.6, t); f.frequency.linearRampToValueAtTime(mouth, t + len * 0.35); f.frequency.linearRampToValueAtTime(mouth * 0.55, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, len * 0.3)); g.gain.setValueAtTime(vol, t + len * 0.5); g.gain.linearRampToValueAtTime(0, t + len);
  if (rough) { const l = c.createOscillator(), d = c.createGain(); l.frequency.value = rough * k; d.gain.value = 0.45; v.gain.value = 0.55; l.connect(d).connect(v.gain); l.start(t); l.stop(t + len + 0.02); }
  o.connect(f).connect(v).connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
/** A piece set down on a wooden board. Low for the heavy ones. */
export function wood(at: number, hz: number, vol = 1) { const f = vary(hz, 0.05); air(at, 0.035, f * 5.5, f * 3.5, 0.5 * vol, 1.1, 0.05); tone(f * 1.5, at, 0.09, 0.28 * vol, 0.62, 'sine', 0.002); /* The knock itself, also for the small speaker of a phone, which leaves out everything low. */ tone(Math.max(640, f * 2.7), at, 0.085, 0.17 * vol, 0.86, 'sine', 0.002); }
const WEIGHT = [230, 300, 262, 248, 205, 186, 168];

/** What the board shows now, told by the board itself (see ui/boardfx.ts), so that the sound comes when the piece lands. */
export interface Landing {
  /** ms until the piece is down, or until it hits what it takes, */ ms: number; /** and until it stands on the square of the taken one. */ down?: number; kind: number; own?: boolean; slide?: boolean; hop?: boolean; castle?: boolean; /** Let go by a finger. */ drop?: boolean;
  taken?: number; how?: 'poke' | 'stamp' | 'slash' | 'ram' | 'whirl' | 'shove'; /** ms until the taken piece lies beside the board */ home?: number;
  check?: boolean; promo?: boolean; /** ms until the check shows */ say?: number; /** ms until the king has fallen over */ fall?: number;
}
let land: Landing & { from: number } | null = null;
export function landing(l: Landing) { land = { ...l, from: performance.now() }; }
/** A slide whistle: something flies away. Small things are high and quick. */
const whee = (at: number, f: number, up: number, len: number, vol: number) => { tone(f, at, len, vol, up, 'triangle', 0.015); tone(f * 2, at, len * 0.8, vol * 0.25, up, 'sine', 0.015); };
/** The low part of a heavy landing, which is felt more than heard. */
const thump = (at: number, f: number, vol: number) => tone(f, at, 0.16, vol, 0.5, 'sine', 0.003);
function boardSound(n: 'move' | 'capture' | 'check') {
  const now = performance.now(), told = land && now - land.from < 90 ? land : null, l: Landing = told ?? { ms: 0, kind: 0, taken: n === 'capture' ? 1 : 0, check: n === 'check' }, after = (ms: number) => (told ? Math.max(0, told.from + ms - now) / 1000 : 0), t = after(l.ms), k = l.kind, hz = WEIGHT[k], heavy = [0.3, 0, 0.55, 0.1, 0.6, 0.45, 0.35][k];
  // The way there: a rook rumbles, a bishop and a queen brush over the board, a pawn and a king take steps.
  if (l.slide && t > 0.1) { if (k === 4) { air(0, t, 150, 210, 0.5, 0.8, 0.75); for (let i = 0; i * 0.045 < t - 0.05; i++) tone(vary(74, 0.1), 0.02 + i * 0.045, 0.05, 0.05 + 0.06 * i / 5, 0.9, 'triangle'); } else air(0, t, k === 5 ? 700 : 480, k === 5 ? 2100 : 1150, k === 5 ? 0.075 : 0.05, 0.7, 0.7); }
  if (l.hop && t > 0.12) air(t * 0.15, t * 0.7, 500, 1500, 0.045, 1.1, 0.5);
  if (k === 6 && t > 0.2 && !l.drop && !l.taken) wood(t * 0.52, hz * 1.12, 0.4);
  if (l.taken) {
    const f = 1.05 + (l.taken - 1) * 0.07, big = WEIGHT[l.taken], fly = after(l.down ?? l.ms) + 0.01; thump(t, 128 - l.taken * 9, 0.34 * f);
    if (l.how === 'poke') { wood(t, hz * 1.35, 0.95 * f); wood(t + 0.022, big * 1.2, 0.6); }
    else if (l.how === 'stamp') { wood(t, hz * 0.7, 1.15 * f); air(t, 0.09, 420, 160, 0.4, 0.8, 0.05); }
    else if (l.how === 'slash') { air(Math.max(0, t - 0.05), 0.13, 1100, 4200, 0.3, 1.6, 0.35); wood(t + 0.015, hz * 1.1, 0.85 * f); }
    else if (l.how === 'ram') { wood(t, hz * 0.62, 1.3 * f); air(t, 0.14, 300, 120, 0.5, 0.7, 0.03); wood(t + 0.03, big, 0.7); }
    else if (l.how === 'whirl') { wood(t, hz * 0.9, 0.95 * f); for (let i = 0; i < 3; i++) air(t + i * 0.055, 0.075, 700 + i * 350, 1500 + i * 500, 0.17, 1.4, 0.5); }
    else { wood(t, hz * 0.8, 0.95 * f); air(t + 0.03, 0.1, 500, 260, 0.2, 0.8, 0.3); }
    whee(t + 0.05 + 0.008 * l.taken, big * 1.75, l.taken > 3 ? 1.6 : 1.95, 0.15 + 0.03 * l.taken, 0.085); if (l.down && l.down > l.ms + 20) wood(fly, hz, 0.55);
    if (l.home) { const h = after(l.home); wood(h, big * 1.55, 0.42); wood(h + 0.07, big * 1.7, 0.2); }
  } else { wood(t, hz, l.drop ? 1 : 0.85); if (heavy) thump(t, hz * 0.52, heavy * (l.drop ? 0.55 : 0.45)); if (l.hop) wood(t + 0.055, hz * 1.22, 0.3); }
  if (l.castle) { wood(t + 0.05, WEIGHT[4], 0.9); thump(t + 0.05, 88, 0.3); }
  const down = after(l.down ?? l.ms); if (l.promo) { air(down, 0.45, 500, 3000, 0.08, 1.2, 0.8); [523, 659, 784, 988, 1175].forEach((f, i) => bar(f, down + 0.04 + i * 0.062, 0.6, 0.09)); wood(down + 0.57, WEIGHT[5], 0.9); thump(down + 0.57, 90, 0.3); [784, 1047, 1319].forEach((f) => bar(f, down + 0.6, 0.9, 0.05)); }
  const s = after(l.say ?? l.down ?? l.ms);
  if (l.fall) { bar(294, s + 0.03, 0.5, 0.13); bar(349, s + 0.12, 0.6, 0.11); const f = after(l.fall); air(Math.max(0, f - 0.26), 0.26, 300, 900, 0.09, 0.9, 0.9); wood(f, 128, 1.2); thump(f, 82, 0.5); wood(f + 0.17, 160, 0.45); wood(f + 0.28, 182, 0.2); for (let i = 0; i < 6; i++) bar(1568 + (i % 2) * 180, f + 0.1 + i * 0.075 + i * i * 0.008, 0.12, 0.035 - i * 0.004); }
  else if (l.check) { bar(587, s + 0.05, 0.35, 0.12); bar(784, s + 0.15, 0.5, 0.11); }
}
const BOARD = new Set(['move', 'capture', 'check']), AFTER = new Set(['good', 'star', 'oops', 'win', 'lose']);
let run = 0, lastStar = 0;
const SCALE = [523, 587, 659, 784, 880, 1047, 1175];
const S = {
  move: (_: number) => boardSound('move'), capture: (_: number) => boardSound('capture'), check: (_: number) => boardSound('check'),
  good: (t: number) => any([[523, 784], [587, 880], [659, 784, 1047]]).forEach((f, i) => bar(f, t + i * 0.085, 0.6, 0.125)),
  // Stars that come quickly one after another climb a scale.
  star: (t: number) => { const now = performance.now(); run = now - lastStar < 4000 ? run + 1 : 0; lastStar = now; const f = SCALE[Math.min(run, SCALE.length - 1)]; bar(f, t, 0.45, 0.13); bar(f * 1.5, t + 0.06, 0.6, 0.09); air(t, 0.2, 1800, 3000, 0.025, 1.5); },
  /** Down by a small step, as if somebody said "oh". */
  oops: (t: number) => any([[330, 262], [349, 294], [392, 330]]).forEach((f, i) => { bar(f, t + i * 0.12, 0.3 + i * 0.12, 0.11); tone(f * 2, t + i * 0.12, 0.26, 0.045); }),
  win: (t: number) => { /* Always home to C, whatever was heard before. */ any([[523, 659, 784, 1047], [392, 523, 784, 1047], [523, 784, 659, 1047]]).forEach((f, i) => { bar(f, t + i * 0.12, 0.6, 0.125); bar(f, t + 0.62, 1.1, 0.06); }); bar(262, t + 0.62, 0.9, 0.13); bar(1319, t + 0.68, 0.9, 0.04); air(t + 0.6, 0.5, 1500, 3200, 0.03, 0.8, 0.2); },
  lose: (t: number) => [440, 392, 349, 392].forEach((f, i) => bar(f, t + i * 0.17, 0.6, 0.11)),
  tap: (t: number) => { const f = vary(523); tone(f, t, 0.1, 0.125, 0.86); tone(f * 2, t, 0.06, 0.04, 0.9); air(t, 0.025, 1700, 1200, 0.13, 1, 0.05); },
  /** A piece picked up, put back, pulled back like on a rubber band, or stuck to the board: it pulls twice and lets go with a plop. */
  lift: (t: number) => { air(t, 0.05, 900, 1700, 0.18, 1.2, 0.2); const f = vary(392); tone(f, t, 0.12, 0.16, 1.5); tone(f * 2, t + 0.01, 0.09, 0.045, 1.5); },
  put: (t: number) => { wood(t + 0.09, 225, 0.6); },
  nope: (t: number) => { tone(vary(440), t, 0.13, 0.11, 0.6, 'triangle', 0.01); [0, 1, 2].forEach((i) => { const f = vary(294 - i * 14); tone(f, t + 0.15 + i * 0.075, 0.1, 0.12 - i * 0.03, 0.88); tone(f * 2, t + 0.15 + i * 0.075, 0.08, 0.05 - i * 0.012, 0.88); }); },
  stuck: (t: number) => { tone(vary(150), t + 0.06, 0.12, 0.13, 1.5, 'triangle', 0.02); tone(vary(158), t + 0.25, 0.27, 0.14, 1.9, 'triangle', 0.02); tone(vary(420), t + 0.54, 0.09, 0.2, 0.42, 'sine', 0.002); wood(t + 0.545, 200, 0.55); },
  /** Two armies march onto the board, and stamp their feet together at the end. */
  setup: (t: number) => { for (let i = 0; i < 9; i++) wood(t + 0.14 + i * 0.066 + Math.random() * 0.008, (i % 2 ? 236 : 262) + Math.random() * 16, 0.13 + i * 0.012); wood(t + 0.83, 176, 0.5); thump(t + 0.83, 92, 0.25); },
  /** The pieces of a puzzle fall onto the board. */
  drops: (t: number) => { for (let i = 0; i < 7; i++) wood(t + 0.24 + i * 0.043 + Math.random() * 0.02, 200 + Math.random() * 90, 0.2 - i * 0.012); },
  lantern: (t: number) => { [392, 587, 784, 1175].forEach((f, i) => bar(f, t + i * 0.08, 1.1, 0.09)); air(t, 0.7, 500, 2400, 0.05, 0.8, 0.6); },
  crack: (t: number) => { [0, 0.16, 0.3].forEach((d, i) => { wood(t + d, 420 + i * 60, 0.7); air(t + d, 0.05, 2600, 1800, 0.25, 1.5, 0.05); }); [784, 1047, 1319].forEach((f, i) => bar(f, t + 0.42 + i * 0.09, 0.6, 0.1)); },
};
export type Sound = keyof typeof S; const lastly: Partial<Record<Sound, number>> = {};
/** Plays a sound. What belongs to a move waits until the board has drawn itself, and then for the piece to land. */
export function sfx(n: Sound) {
  // Many at once are heard as one: ten stars that arrive together are not ten times as loud.
  const at = performance.now(), many = at - (lastly[n] ?? -1e9) < 45; if (me()?.set.sound === false || document.hidden || many) return; lastly[n] = at; // awake() wakes the sound up here, inside the tap, or iOS stays silent
  awake(() => { if (BOARD.has(n)) setTimeout(() => S[n](0)); else if (AFTER.has(n)) setTimeout(() => { const now = performance.now(), end = land?.fall && (n === 'win' || n === 'lose') && now - land.from < 1500; S[n](land ? Math.min(end ? 1500 : 500, Math.max(0, land.from + (end ? land.fall! + 260 : land.ms + 70) - now)) / 1000 : 0); }); else S[n](0); });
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
