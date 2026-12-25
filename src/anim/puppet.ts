// The puppet: gives every drawn character a body. For every picture it works out a pose (what the mood is, breath, where the weight is,
// where it looks, what it says, the clip that plays) and lets all parts follow on springs. So everything goes over into everything else, and
// what hangs on something (ears, tail, scarf, hat, hands) comes later than what carries it. The clips are in anim/clips.ts, the drawings in ui/critters.tsx.
import { alone, calm, quality, run } from './loop';
import { clamp, drift, Spring } from './spring';
import { enroll, type Actor, type Clip, type Play } from './actor';
import type { Pt } from './particles';
import { CLIPS, on, OWN, type Score } from './clips';
import { NATURE, type Nature } from './nature';
import { canInk, InkOf, inkOf, knows, looks, post, touched } from './ink';

export type Mood = 'happy' | 'think' | 'cheer' | 'oops' | 'sad' | 'sleep';
/** What a drawing tells its puppet. */
export interface Role { kind: string; mood?: Mood; /** True, or the words. */ talk?: boolean | string; move?: 'walk' | 'fly' }

// ---- the channels ----
/** Everything that can move, in the units of the drawing (120 wide) and in degrees. `l` and `r` are left and right on the screen.
 *  Arms: 0 hangs down, 90 is out to the side, 180 is up, below 0 is in front of the body. `x?` is how far a hand is from the shoulder. Ears: above 0 is outwards. */
const REST = {
  x: 0, y: 0, r: 0, sq: 0, lean: 0, hx: 0, hy: 0, hr: 0, hs: 1, tx: 0, ty: 0, el: 0, er: 0, kl: 0, kr: 0, al: 0, ar: 0, xl: 0.92, xr: 0.92, gl: 0, gr: 0, fin: 0, fan: 0, tail: 0, curl: 0, hat: 0, hup: 0, dang: 0, cape: 0,
  px: 0, py: 0, ll: 0, lr: 0, wide: 1, pup: 1, bl: 0, br: 0, tl: 0, tr: 0, bs: 0, mw: 1, mc: 1, mo: 0, mk: 0, ck: 0, fl: 0, fr: 0, sp: 0, sq2: 0,
};
export type Ch = keyof typeof REST;
/** The goal for one picture. The last ones do not go through springs: height in the air, sideways, roll, turn around the own axis, breath, turn of the head around its axis, a thing in the air. */
export type Pose = Record<Ch, number> & { Y: number; X: number; roll: number; spin: number; air: number; hspin: number; ux: number; uy: number; ur: number; joy: number };
const CH = Object.keys(REST) as Ch[];
/** How fast each part is (swings a second) and how much it swings (1 not at all). */
const FEEL: Partial<Record<Ch, [number, number]>> = {
  x: [3, 0.75], y: [4, 0.75], r: [3.4, 0.7], sq: [4.6, 0.34], lean: [2.1, 0.68], hx: [3, 0.66], hy: [3.6, 0.58], hr: [2.9, 0.58], hs: [4.5, 0.75], tx: [4, 0.78], ty: [4, 0.72],
  el: [4.2, 0.27], er: [4, 0.27], kl: [3.1, 0.24], kr: [2.95, 0.24], al: [3.6, 0.6], ar: [3.6, 0.6], xl: [4.4, 0.66], xr: [4.4, 0.66], gl: [3.4, 0.34], gr: [3.4, 0.34], fin: [8, 0.7], fan: [4.6, 0.42],
  tail: [2.7, 0.36], curl: [2, 0.3], hat: [4.4, 0.3], hup: [5.4, 0.42], dang: [2.1, 0.2], cape: [1.9, 0.34], px: [15, 1], py: [15, 1], ll: [13, 1], lr: [13, 1], wide: [8, 0.5], pup: [6, 0.7],
  bl: [7, 0.62], br: [7, 0.62], tl: [7, 0.7], tr: [7, 0.7], bs: [9, 0.9], mw: [10, 0.8], mc: [7, 0.75], mo: [16, 0.85], mk: [6, 0.8], ck: [6, 0.6], fl: [8, 0.8], fr: [8, 0.8], sp: [5.5, 0.55], sq2: [5, 0.45],
};
/** Eyes, lids and lips are as fast for a dragon as for a ladybird. */
const FACE = new Set<Ch>(['px', 'py', 'll', 'lr', 'wide', 'pup', 'bl', 'br', 'tl', 'tr', 'bs', 'mw', 'mc', 'mo', 'mk']);
const R = Math.PI / 180, G = 1050;
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

// ---- talking ----
interface Syl { at: number; d: number; open: number; wide: number; hit: boolean }
const SAY = ['la', 'na', 'to', 'mi', 'pe', 'so', 'da', 'ri', 'wo', 'ba', 'lu', 'ke'];
/** The words as a row of open and closed lips, with a pause at a comma and a longer one at the end of a sentence. */
export function rhythm(text: string): { list: Syl[]; end: number } {
  const list: Syl[] = []; let t = 0.05, since = 0;
  for (const word of text.split(/\s+/)) {
    const v = word.toLowerCase().match(/[aeiouy]+/g) ?? (/[a-z0-9]/i.test(word) ? ['a'] : []); since++; const hit = v.length > 0 && (since > 3 || (since > 1 && (word.length > 6 || /^[A-Z].*[a-z]/.test(word)))); if (hit) since = 0;
    v.forEach((x, i) => { const big = /[ao]/.test(x) ? 1 : /e/.test(x) ? 0.72 : 0.5, d = 0.115 + big * 0.035 + (i === v.length - 1 ? 0.02 : 0); list.push({ at: t, d, open: big * (0.8 + ((list.length * 7) % 5) * 0.06), wide: /[ou]/.test(x) ? 0.62 : /[iey]/.test(x) ? 1.06 : 0.86, hit: hit && i === 0 }); t += d; });
    t += /[.!?:]["')]*$/.test(word) ? 0.34 : /[,;]$/.test(word) ? 0.2 : 0.035;
  }
  return { list, end: t + 0.25 };
}
const babble = () => Array.from({ length: 24 }, (_, i) => SAY.slice((i * 5) % 7, ((i * 5) % 7) + 1 + ((Math.random() * 3) | 0)).join('') + (i % 7 === 6 ? '.' : i % 4 === 3 ? ',' : '')).join(' ');

/** A part of the drawing, how it stands, and its number on the canvas (-1 when it is not there). */
type Part = { el: SVGElement; was: string; no: number };
type Rope = { lines: Part[]; n: number[]; end: Part | null; was: string };
let seeds = 0;

export class Puppet implements Actor {
  readonly nature: Nature; mood: Mood = 'happy'; move: Role['move'];
  /** Own time, in seconds. It stands still when the puppet is held. */
  t = Math.random() * 20; seed = ++seeds * 1.7; shown = false; held = false; w = 0; rank = 9; owed = 0; busyTill = 0; turnAt = 0;
  private s = {} as Record<Ch, Spring>; g = { ...REST } as Pose; private list: Spring[] = [];
  private part = new Map<string, Part[]>(); private rope = new Map<string, Rope>(); private lips: { a: Part; b: Part; n: number[]; was: string } | null = null; private ink: InkOf | null = null; private inkAt = 0; private away = 0; private off: () => void;
  private at0: DOMRect | null = null; private atT = -9;
  /** Where it looks: eyes, head and body, each a little later. */
  eye = { x: 0, y: 0 }; private head = { x: 0, y: 0 }; private hips = { x: 0, y: 0 }; private eyeT = 0; private want: Pt | null = null; private wantEl: Element | null = null; private wantTill = 0; private dartAt = 0; private hip = 0; private hipAt = 0;
  private blinkAt = 1 + Math.random() * 3; private blinkT = -1; private twice = false; private joy = false; private joyWant = false;
  private clip: { name: Clip; score: Score; t: number; speed: number; size: number; done: () => void } | null = null;
  /** Which hand does it, 1 is right on the screen, and the direction of what it is about: -1 to 1. */
  side: 1 | -1 = 1; aim = { x: 0, y: 0 }; aimed = false;
  private airY = 0; private fallV = 0; private falling = 0; private roll = 0; private spin = 0; private last = { x: 0, y: 0, r: 0 }; private vel = { x: 0, y: 0, r: 0 }; private phase = 0;
  private words: { list: Syl[]; end: number } | null = null; private wordT = 0; private hitT = -9; private hits = 0; private hitSide: 1 | -1 = 1; private fresh = true; since = 0; whole: boolean;

  constructor(readonly el: SVGSVGElement, readonly kind: string) {
    this.nature = NATURE[kind] ?? NATURE.bird; const q = this.nature.q;
    for (const c of CH) { const [hz, z] = FEEL[c] ?? [5, 0.7]; this.list.push((this.s[c] = new Spring(REST[c], FACE.has(c) ? hz : hz * q, FACE.has(c) ? z : clamp(z * this.nature.z, 0.15, 1)))); }
    this.whole = el.matches('.whole, .bird.bare'); inkOf(el)?.end(); if (!been.has(el)) { been.add(el); if (canInk()) this.look0 = looks(el); } const one = (e: Element): Part => ({ el: e as SVGElement, was: '?', no: -1 });
    for (const e of el.querySelectorAll<SVGElement>('[class]')) {
      const key = e.getAttribute('class')!; if (!/^[cx]-/.test(key)) continue;
      if (e.dataset.rope) { const end = e.querySelector('.end, .c-hand'); this.rope.set(key, { lines: [...e.children].filter((x) => x.localName === 'path').map(one), n: e.dataset.rope.split(' ').map(Number), end: end && one(end), was: '' }); continue; }
      if (e.dataset.lips) { const [a, b] = [...e.children].map(one); this.lips = { a, b, n: e.dataset.lips.split(' ').map(Number), was: '' }; continue; }
      const l = this.part.get(key); if (l) l.push(one(e)); else this.part.set(key, [one(e)]);
    }
    this.off = enroll(this); watch.see(this); if (knows(this.look0)) { el.setAttribute('data-ink', ''); if (!births.length) queueMicrotask(birth); births.push(this); }
  }
  /** How the drawing looked when it was new. */ private look0 = '';
  free() { this.off(); watch.leave(this); this.clip?.done(); this.clip = null; clearTimeout(this.away); this.ink?.later(); this.ink = null; }

  // ---- what others can ask for ----
  /** The drawing says who it is now. The first time it simply is like that. */
  be({ mood = 'happy', talk, move }: Role) {
    const was = this.mood, first = this.fresh; this.move = move;
    if (talk) { const text = typeof talk === 'string' ? talk : (this.el.closest('.pip')?.querySelector('.bubble p')?.textContent ?? ''); if (!this.words || (text && text !== this.said)) { this.said = text; this.words = rhythm(text || babble()); this.wordT = 0; } } else this.words = null;
    if (mood !== was || first) { this.mood = mood; this.since = 0; if (!first && !calm()) { this.blink(); this.react(was); } }
    if (first) this.mood0 = mood; if (first || calm()) { this.fresh = false; this.settle(); } this.busy(1.2); if (this.ink && !this.ink.on) this.ink.stale = true; wake();
  }
  private said = ''; private mood0: Mood = 'happy';
  /** The body answers when the mood changes. */
  private react(was?: Mood) { const m = this.mood; if (m === 'cheer') this.play('cheer'); else if (m === 'oops') this.play('flinch'); else if (m === 'sad') this.play('slump'); else if (m === 'think' && was) { this.blink(); this.dartAt = 0; } else if (m === 'happy' && (was === 'sad' || was === 'oops')) this.play('nod'); }
  play(name: Clip, o: Play = {}): Promise<void> {
    if (calm() || !this.el.isConnected) return Promise.resolve(); const own = OWN[this.kind]?.[name], score = own ?? CLIPS[name]; if (!score) return Promise.resolve();
    if (name === 'blink') { this.blink(); return Promise.resolve(); }
    this.clip?.done(); if (this.airY > 0.5) { this.falling = this.airY; this.fallV = this.vel.y; } const at = o.at ? this.toward(o.at) : null;
    this.aimed = !!at; if (at) { this.aim = at; this.side = Math.abs(at.x) < 0.12 ? this.side : at.x < 0 ? -1 : 1; if (o.at) this.look(o.at, 1000 * score.d); } else { this.aim = { x: this.side * 0.7, y: 0.5 }; this.side = name === 'habit' || name === 'poke' ? 1 : Math.random() < 0.5 ? 1 : -1; }
    // They come and go over the nearest edge of the screen.
    if (name === 'enter' || name === 'leave') { const b = this.box(); this.side = (b.left + b.width / 2 < innerWidth / 2) === (name === 'enter') ? 1 : -1; }
    let done = () => {}; const end = new Promise<void>((r) => (done = r)); this.clip = { name, score, t: 0, speed: o.speed ?? 1, size: o.size ?? 1, done }; this.busy(score.d / (o.speed ?? 1) + 1.5); wake();
    if (!this.shown) setTimeout(() => { if (!this.shown && this.clip?.done === done) { this.clip = null; done(); } }, score.d * 1000 + 300); return end;
  }
  look(at: Pt | Element | null, ms?: number) {
    if (calm()) return; this.wantEl = at instanceof Element ? at : null; this.wantTill = at ? this.t + (ms ?? 1e7) / 1000 : 0; if (!at) { this.want = null; this.dartAt = 0; } else { const was = this.want; this.want = this.toward(at); if (!was) this.eyeT = 0; } this.busy((ms ? Math.min(ms, 4000) / 1000 : 1) + 1.2); wake();
  }
  /** The same with a direction, -1 to 1 each. For the theatre, that knows it anyway. */
  gaze(v: Pt | null) { this.wantEl = null; this.want = v; this.wantTill = v ? Infinity : 0; this.busy(1.2); wake(); }
  hold(on: boolean) { this.held = on; if (!on) wake(); }
  busy(s: number) { this.busyTill = Math.max(this.busyTill, this.t + s); }
  /** Something is going on, so it must not wait for its turn. */
  get active() { return !!this.clip || this.airY > 0 || this.t < this.busyTill || !!this.words || !!this.move || this.blinkT >= 0; }
  /** Somebody waits for what it does. */
  get asked() { return !!this.clip && this.clip.name !== 'habit' && this.clip.name !== 'look'; }
  get playing() { return this.clip?.name; }
  blink(twice = false) { if (this.blinkT < 0) { this.blinkT = 0; this.twice = twice; this.busy(0.5); } }
  /** The box is read at most twice a second, and never by the clock. */
  box(r?: DOMRect): DOMRect { const now = performance.now() / 1000; if (r || !this.at0 || now - this.atT > 0.5) { this.at0 = r ?? this.el.getBoundingClientRect(); this.atT = now; this.w = this.at0.width; } return this.at0; }
  private toward(at: Pt | Element): Pt { const r = this.box(); let p = at as Pt; if (at instanceof Element) { const b = at.getBoundingClientRect(); p = { x: b.left + b.width / 2, y: b.top + b.height / 2 }; } const dx = p.x - r.left - r.width / 2, dy = p.y - r.top - r.height * 0.45, k = Math.max(60, r.width * 0.9), d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / k) / d; return { x: dx * f, y: dy * f }; }

  // ---- one picture ----
  /** Everything at its end at once: the first picture, and calm mode. */
  settle() { if (calm()) this.dry(); this.goal(0, true); for (const c of CH) this.s[c].set(this.g[c]); this.joy = this.g.joy > 0.5; this.airY = 0; this.roll = this.spin = 0; this.vel = { x: 0, y: 0, r: 0 }; this.draw(true); }
  step(dt: number) {
    if (this.held || !(dt > 0)) return; this.t += dt; this.since += dt; this.goal(dt, false); const g = this.g, s = this.s, w = this.nature;
    // In the air: thrown up by a clip, or falling because another clip took over.
    if (this.falling > 0) { this.fallV -= G * dt; this.falling = Math.max(0, this.falling + this.fallV * dt); if (g.Y > this.falling) this.falling = 0; } const y = Math.max(g.Y, this.falling), before = this.airY; this.airY = y;
    if (before > 0.5 && y <= 0.01) { const v = Math.min(260, Math.max(60, -this.vel.y)); s.sq.kick(-v * 0.0125 * w.soft); s.hy.kick(v * 0.42); this.falling = 0; }
    this.roll = this.clip || Math.abs(this.roll) < 0.5 ? g.roll : wrap(this.roll) * Math.exp(-dt * 12); this.spin = this.clip || Math.abs(this.spin) < 0.5 ? g.spin : wrap(this.spin) * Math.exp(-dt * 14);
    this.follow(dt); for (let i = 0; i < CH.length; i++) { const c = CH[i], q = this.list[i]; q.to = g[c]; q.step(dt); }
    this.lids(dt); this.draw(false);
  }
  /** What hangs on something is late. */
  private follow(dt: number) {
    const g = this.g, s = this.s, w = this.nature, x = s.x.x + g.X + s.hx.x + s.lean.x * 1.3, y = this.airY - s.y.x - s.hy.x + s.sq.x * 70, r = s.hr.x + s.lean.x + s.r.x + this.roll * 0.3 + s.tx.x * 14, v = this.vel, k = Math.min(1, dt * 26);
    v.x += ((x - this.last.x) / dt - v.x) * k; v.y += ((y - this.last.y) / dt - v.y) * k; v.r += (wrap(r - this.last.r) / dt - v.r) * k; this.last = { x, y, r };
    const e = w.ear, u0 = clamp(v.y * 0.12 * Math.sign(e || 1), -44, 40), side = clamp(v.x * 0.15 + v.r * 0.16 * Math.sign(e || 1), -30, 30);
    // Going up presses the ears down a little; coming down makes them fly.
    const up = u0 < 0 ? u0 * 0.2 : u0; g.el += (up + side) * Math.abs(e); g.er += (up - side) * Math.abs(e); g.kl += (up * 1.1 + side * 1.3) * Math.abs(e); g.kr += (up * 1.1 - side * 1.3) * Math.abs(e);
    const arm = clamp(-v.y * 0.13, -14, 44), sway = clamp(v.x * 0.07 + v.r * 0.05, -12, 12); if (g.al > -30 && g.al < 90) g.al += arm + sway; if (g.ar > -30 && g.ar < 90) g.ar += arm - sway;
    const dl = s.al.v, dr = s.ar.v; g.gl += clamp(-dl * 0.075, -42, 42); g.gr += clamp(-dr * 0.075, -42, 42); g.fan += clamp((Math.abs(dl) + Math.abs(dr)) * 0.0011, 0, 0.7);
    g.tail += clamp(-v.x * 0.16 - v.r * 0.1 - v.y * 0.1, -34, 34); g.curl += clamp(-s.tail.v * 0.1 - v.y * 0.1, -50, 50); g.hat += clamp(-v.r * 0.045 - v.x * 0.04, -13, 13); g.hup += clamp(v.y * 0.035, -9, 1.5);
    g.dang += clamp(-(s.lean.x + s.r.x) - v.x * 0.4 - v.r * 0.12 - Math.max(0, -v.y) * 0.12, -65, 65); g.cape += clamp(-v.y * 0.0016 + Math.abs(v.x) * 0.0014, -0.16, 0.34);
  }
  private lids(dt: number) {
    if (this.blinkT >= 0) { this.blinkT += dt; if (this.blinkT > 0.24) { this.blinkT = this.twice ? 0 : -1; this.twice = false; } } else if (this.t > this.blinkAt) { if (this.mood !== 'sleep' && !this.joy) this.blink(Math.random() < 0.16); this.blinkAt = this.t + 1.4 + Math.random() * Math.random() * 7; }
    // The eyes change behind closed lids.
    this.joyWant = this.g.joy > 0.5; if (this.joyWant !== this.joy) { if (this.blinkT < 0) this.blinkT = 0; if (this.blinkT > 0.045) this.joy = this.joyWant; }
  }
  private shut() { const t = this.blinkT; return t < 0 ? 0 : t < 0.06 ? t / 0.06 : t < 0.1 ? 1 : Math.max(0, 1 - (t - 0.1) / 0.12); }

  /** Where everything wants to be now. */
  private goal(dt: number, still: boolean) {
    const g = this.g, w = this.nature, t = this.t, m = this.mood; Object.assign(g, REST); g.Y = g.X = g.roll = g.spin = g.air = g.hspin = g.ux = g.uy = g.ur = g.joy = 0;
    this.pose(g, m, t, still); if (!still) { this.live(g, dt, m); if (this.move) this.go(g, dt); if (this.words) this.speak(g, dt); }
    if (this.clip) { const c = this.clip; c.t += dt * c.speed * (0.55 + 0.45 * w.q); if (c.t >= c.score.d) { c.done(); this.busy(1.2); if (c.name === 'leave') { c.t = c.score.d - 0.01; c.score.f(c.t, g, this, c.size); /* and stays away */ } else this.clip = null; } else c.score.f(c.t, g, this, c.size); }
  }
  private pose(g: Pose, m: Mood, t: number, still: boolean) {
    const e = still ? 0 : 1; g.al = g.ar = this.nature.arms;
    if (m === 'think') { g.hr = 6; g.ty = -0.25; g.tx = 0.2; g.lean = 1.5; g.ar = -127 + e * Math.sin(t * 1.3) * 2 + (e && Math.sin(t * 0.7) > 0.55 ? Math.sin(t * 13) * 5 : 0); g.xr = 0.98; g.al = -58; g.xl = 0.86; g.gr = 30; g.bs = 1; g.bl = -0.5; g.br = -4.5; g.tl = 6; g.tr = -8; g.ll = 0.14; g.mw = 0.62; g.mc = 0.15; g.mk = 1; if (still) { g.px = 0.75; g.py = -0.9; } }
    else if (m === 'cheer') { const k = still ? 0.8 : 0.45 + 0.55 * Math.exp(-this.since / 5), b = t * 8.2; g.joy = still || Math.sin(t * 0.8 + this.seed) > -0.35 ? 1 : 0; g.mo = 0.72 + e * Math.sin(b * 0.5) * 0.08; g.mc = 1.15; g.ck = 1; const up = 148 * k + 14 * e * Math.sin(b * 0.5) * k; g.al = up; g.ar = 148 * k - 14 * e * Math.sin(b * 0.5) * k; g.xl = g.xr = 1.02; g.fan = 1; if (e) { g.sq = Math.sin(b) * 0.035 * k; g.lean = Math.sin(b * 0.5) * 3.4 * k; g.hr = -Math.sin(b * 0.5) * 5 * k; g.hy = Math.sin(b + 0.8) * 1.6 * k; g.tail = Math.sin(b * 1.5) * 20 * k; } }
    else if (m === 'oops') { const late = still ? 0.4 : clamp((this.since - 1.1) / 0.8, 0, 1); g.hy = -1.5 + late * 2; g.wide = 1.1 - late * 0.06; g.pup = 0.72 + late * 0.12; g.bs = 1; g.bl = g.br = -4; g.tl = -15; g.tr = 15; g.mw = 0.42 + late * 0.2; g.mc = -0.7; g.mo = 0.42 * (1 - late * 0.75); g.al = g.ar = 20 - late * 150; g.xl = g.xr = 0.7 + late * 0.02; g.el = g.er = 12 * Math.sign(this.nature.ear); g.lean = -1; if (e) g.x = Math.sin(t * 40) * 0.7 * (1 - late); }
    else if (m === 'sad') { g.hy = 4.5; g.ty = 0.55; g.hr = -5; g.sq = -0.025; g.lean = -1; g.al = g.ar = -4; g.xl = g.xr = 0.98; g.el = g.er = 24; g.kl = g.kr = 40; g.tail = -20; g.curl = -30; g.bs = 1; g.bl = g.br = -1; g.tl = -17; g.tr = 17; g.ll = g.lr = 0.2; g.pup = 1.08; g.mw = 0.72; g.mc = -0.75; g.py = 0.55; g.cape = -0.04; }
    else if (m === 'sleep') { const b = Math.sin(t * 1.25); g.ll = g.lr = 1; g.hy = 5 + e * b * 1.2; g.ty = 0.35; g.hr = 9 + e * b * 0.8; g.lean = 1.5; g.el = g.er = 12; g.kl = g.kr = 18; g.mw = 0.4; g.mc = -0.2; g.mo = 0.12 + (e ? Math.max(0, b) * 0.2 : 0.1); g.al = g.ar = -34; g.xl = g.xr = 0.8; }
    OWN[this.kind]?.pose?.(g, this);
  }
  /** Breath, weight, eyes. This never stops. */
  private live(g: Pose, dt: number, m: Mood) {
    const w = this.nature, t = this.t, asleep = m === 'sleep', calmly = asleep ? 0.55 : m === 'sad' ? 0.75 : m === 'cheer' ? 1.5 : 1; this.phase += dt * Math.PI * 2 * w.breath * calmly;
    const b = Math.sin(this.phase + 0.45 * Math.sin(this.phase)), deep = asleep || m === 'sad' ? 1.7 : 1; g.air = b * 0.017 * deep; g.hy -= b * 0.95 * deep; g.al += b * 1.6; g.ar += b * 1.6; g.el += b * 0.8; g.er += b * 0.8;
    if (t > this.hipAt) { this.hipAt = t + 2.6 + Math.random() * 5; this.hip = this.hip ? (Math.random() < 0.6 ? -this.hip : 0) : Math.random() < 0.5 ? 1 : -1; } const h = asleep || this.move ? 0 : this.hip * w.sway; g.x += h * 1.5; g.lean += h * 1.7; g.hr -= h * 2.1; g.tail += h * 6 + drift(t * 0.9, this.seed + 5) * 9; g.curl += drift(t * 1.1, this.seed + 6) * 14;
    if (asleep) { this.eye = this.head = this.hips = { x: 0, y: 0 }; return; } g.hr += drift(t * 0.55, this.seed) * 1.5; g.hx += drift(t * 0.4, this.seed + 2) * 0.8; g.tx += drift(t * 0.33, this.seed + 3) * 0.08;
    if (this.want && t > this.wantTill) { this.want = null; this.wantEl = null; this.dartAt = 0; }
    if (this.want) { const d = Math.hypot(this.want.x - this.eye.x, this.want.y - this.eye.y); if (d > 0.13 && t - this.eyeT > (d > 0.6 ? 0.05 : 0.14)) this.dart({ ...this.want }); }
    else if (t > this.dartAt) { const far = Math.random(), a = Math.random() * Math.PI * 2, r = far < 0.55 ? 0.12 : 0.45 + Math.random() * 0.4; this.dartAt = t + (far < 0.55 ? 1.3 + Math.random() * 2.6 : 0.5 + Math.random() * 1.3); this.dart(m === 'think' ? { x: (Math.random() < 0.6 ? 0.7 : -0.6) + Math.random() * 0.2, y: -0.75 - Math.random() * 0.2 } : m === 'sad' ? { x: Math.cos(a) * r * 0.6, y: 0.5 } : { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7 }); }
    const e = this.eye, late = (o: Pt, after: number) => { if (t - this.eyeT > after) { o.x = e.x; o.y = e.y; } return o; }, hd = late(this.head, 0.09 / w.q), bd = late(this.hips, 0.24 / w.q), k = this.want ? 1 : 0.62;
    g.px += e.x - hd.x * 0.2; g.py += e.y - hd.y * 0.15; g.tx += hd.x * 0.85 * k; g.ty += hd.y * 0.75 * k; g.hr += hd.x * (hd.y < 0 ? 3.2 : -1.6) * k; g.lean += bd.x * 2.2 * k; g.hx += bd.x * 1.6 * k; g.hy += bd.y * 1.4 * k; if (hd.y < -0.3) { g.bl += hd.y * 2; g.br += hd.y * 2; }
  }
  private dart(to: Pt) { const d = Math.hypot(to.x - this.eye.x, to.y - this.eye.y); this.eye = to; this.eyeT = this.t; if (d > 0.75 && Math.random() < 0.65) this.blink(); }
  private speak(g: Pose, dt: number) {
    const v = this.words!, was = this.wordT, t = (this.wordT += dt); if (t > v.end) { this.wordT = 0; return; }
    for (const y of v.list) { if (y.at > t) break; if (t < y.at + y.d) { g.mo = Math.max(0, Math.sin(((t - y.at) / y.d) * Math.PI)) ** 0.6 * y.open * 0.78; g.mw *= y.wide; } if (y.hit && was <= y.at && t > y.at) { this.hitT = this.t; this.hits++; this.hitSide = Math.random() < 0.7 ? (-this.hitSide as 1 | -1) : this.hitSide; } }
    const h = this.t - this.hitT, k = on(h, 0, 0.16), a = on(h, 0, 0.7); g.joy = this.mood === 'cheer' && Math.sin(this.t) > 0 ? 1 : 0; g.ty += k * 0.55 - on(h, -0.01, 0.05) * 0.4; g.hy += k * 2.6; g.bl -= a * 2.4; g.br -= a * 2.4; g.hr += a * this.hitSide * 3.4 + Math.sin(this.t * 2.2) * 1.2; g.tx += Math.sin(this.t * 1.1 + 1) * 0.12; g.wide += a * 0.05;
    if (this.hits % 2 && this.mood !== 'think' && this.mood !== 'cheer' && !this.clip) { const s = this.hitSide > 0 ? 'ar' : 'al', x = this.hitSide > 0 ? 'xr' : 'xl'; g[s] += a * (48 + Math.sin(h * 11) * 9); g[x] += a * -0.14; g.fan += a * 0.8; }
  }
  /** On the way: steps or wing beats that belong to the body and are not only drawn on it. */
  private go(g: Pose, dt: number) {
    const w = this.nature, fly = this.move === 'fly'; this.stride += dt * Math.PI * 2 * (fly ? 3.7 * Math.min(1.15, w.q) : 1.75 * w.q); const p = this.stride, s = Math.sin(p), c = Math.cos(p);
    if (fly) { g.al = g.ar = 88 + s * 52; g.xl = g.xr = 1; g.fan = 0.7; g.Y = 5 - Math.sin(p - 0.7) * 3.2; g.lean += 4; g.tx += 0.3; g.ty -= 0.1; g.fl = g.fr = 7; g.hr -= 2; g.tail -= 8 + s * 7; g.cape += 0.12 - s * 0.05; g.dang += 24; g.mc = 1.2; }
    else { g.Y = Math.abs(c) * 3.4; g.lean += s * 5.2 + 1.5; g.x += s * 1.6; g.hr -= s * 3.6; g.fl = Math.max(0, s) * 8; g.fr = Math.max(0, -s) * 8; g.al += c * 24 + 8; g.ar += -c * 24 + 8; g.tx += 0.28; g.tail += s * 14; g.sq += (Math.abs(c) - 0.6) * 0.05; }
  }
  private stride = 0;

  // ---- its turn ----
  catchUp() { this.step(Math.min(0.1, this.owed)); this.owed = 0; }
  /** Small ones only blink. */
  rest() { this.t += this.owed; this.since += this.owed; this.owed = 0; if (this.t > this.blinkAt && this.mood !== 'sleep') this.blink(); }
  /** What it follows with its eyes may have moved. */
  reread() { if (this.wantEl && this.t < this.wantTill) this.want = this.wantEl.isConnected ? this.toward(this.wantEl) : null; }
  show(on: boolean) {
    if (on === this.shown) return; this.shown = on; this.el.toggleAttribute('data-on', on); clearTimeout(this.away); if (!on) { cast.delete(this); if (this.ink) this.away = window.setTimeout(() => { this.dry(); post(); }, 4000); return; } cast.add(this); if (!order.includes(this)) order.push(this); this.el.toggleAttribute('data-big', this.w >= 104);
    if (this.greeted) return; this.greeted = true; if (!this.clip && this.mood !== 'happy' && this.mood !== 'think' && !calm()) setTimeout(() => { if (this.shown && !this.clip) this.react(); }, 120);
  }
  private greeted = false;

  // ---- drawing: writes only what can be seen to have changed ----
  /** With `o` it can fade. What cannot be seen is not painted at all: every part that is only transparent costs as much as one that shows. */
  put(key: string, v: string, o = 1) { const l = this.part.get(key); if (!l) return; const n = o ? v + '|' + o : ''; for (const p of l) if (p.was !== n) { const had = p.was; p.was = n; this.now1(p, n, had); } }
  /** Tells the painter, and as long as the canvas is not to be seen, the drawing too. */
  private now1(p: Part, n: string, had?: string) { const i = this.ink; if (i && p.no >= 0) i.put(p.no, n); if (!i?.on || p.no < 0) this.show1(p, had); }
  /** Writes it into the drawing. */
  private show1(p: Part, had = '?') { const n = p.was, st = p.el.style; if (n === '?') return; if (!n) { st.visibility = 'hidden'; return; } const cut = n.lastIndexOf('|'), o = n.slice(cut + 1); st.transform = n.slice(0, cut); if (had.slice(had.lastIndexOf('|') + 1) !== o) { st.opacity = o === '1' ? '' : o; st.visibility = ''; } }
  /** A line. With ! in front it is not filled. */
  private lineTo(p: Part, d: string) { if (p.was === d) return; p.was = d; const i = this.ink; if (i && p.no >= 0) i.put(p.no, d); if (!i?.on || p.no < 0) this.line1(p); }
  private line1(p: Part) { const d = p.was; if (!d || d === '?') return; const no = d[0] === '!'; p.el.setAttribute('d', no ? d.slice(1) : d); if (p === this.lips?.a) p.el.setAttribute('fill-opacity', no ? '0' : '1'); }
  private endAt(p: Part, v: string) { p.was = v + '|1'; this.now1(p, p.was, '|1'); }

  // ---- on a canvas: see anim/ink.ts ----
  /** The whole body, and how it stands without the height of a jump: the canvas itself is moved for that, so that it need not be bigger than the body. */
  private get body() { return this.part.get('c-all')?.[0]; } private bodyWas = '|1';
  private get lines() { return [...this.rope.values()].flatMap((r) => r.lines).concat(this.lips ? [this.lips.a, this.lips.b] : []); }
  private get knots() { return [...this.part.values()].flat().concat([...this.rope.values()].flatMap((r) => (r.end ? [r.end] : []))); }
  /** One after the other gets a canvas. Returns true when this one has just got it. */
  paint(now: number): boolean {
    const i = this.ink; if (i && !i.stale) return false; if (now < this.inkAt || !this.shown || this.w < 22 || !canInk()) return false; this.inkAt = now + 0.6; if (touched(this.el)) { this.dry(); return false; }
    const at = new Map<Element, string>(); for (const p of this.knots) if (p.was !== '?') at.set(p.el, p.was); for (const p of this.lines) this.line1(p); if (this.body) at.set(this.body.el, this.bodyWas);
    if (i) { if (!i.again((e) => at.get(e))) { this.dry(); this.inkAt = Infinity; return false; } } else if (!(this.ink = InkOf.make(this.el, (e) => at.get(e), this.mood === this.mood0 ? this.look0 : ''))) { this.inkAt = Infinity; return false; }
    this.wetted(this.ink!); this.draw(false); return true;
  }
  private wetted(ink: InkOf) { ink.gone = () => { this.ink = null; this.wet(null); this.inkAt = Infinity; }; this.wet(ink); }
  /** Starts on the canvas. Who is not seen in the next seconds gives it back, one after the other. */
  born(nr: number, size: [number, number]) {
    if (!this.el.isConnected || nr > 14 || !(this.ink = InkOf.born(this.el, this.look0, size))) { this.ink = null; this.el.removeAttribute('data-ink'); return; } const ink = this.ink; this.wetted(ink); this.inkAt = 0;
    for (const p of this.knots) if (p.no >= 0 && p !== this.body && p.was !== '?') ink.put(p.no, p.was); for (const p of this.lines) if (p.no >= 0 && p.was && p.was !== '?') ink.put(p.no, p.was); this.bodyWas = ''; this.draw(false);
    this.away = window.setTimeout(() => { if (!this.shown) { this.dry(); post(); } }, 4000 + nr * 130);
  }
  private wet(i: InkOf | null) { for (const p of this.knots) p.no = i ? i.no(p.el) : -1; for (const p of this.lines) p.no = i ? i.line(p.el) : -1; if (!i) { for (const p of this.knots) this.show1(p); for (const p of this.lines) this.line1(p); } }
  get light() { return this.w < 22 || (!!this.ink?.on && !this.ink.stale && !this.airY); }
  /** Back into the drawing. */
  dry() { const i = this.ink; if (!i) return; this.ink = null; this.wet(null); i.end(); }
  has(key: string) { return this.part.has(key); }
  /** For the clips and habits: where a spring is now. */
  now(c: Ch) { return this.s[c].x; }
  private draw(all: boolean) {
    const s = this.s, g = this.g, w = this.nature, u = all ? 0.02 : clamp(5 / (this.w || 100), 0.02, 0.12), du = u * 1.6, f = (v: number) => Math.round(Math.round(v / u) * u * 100) / 100, a = (v: number) => Math.round(Math.round(v / du) * du * 100) / 100, k = (v: number) => Math.round(Math.round(v * 400) * 25) / 1e4, put = this.put.bind(this);
    const X = s.x.x + g.X, Y = this.airY - s.y.x, q0 = s.sq.x, sq = q0 < -0.2 ? -0.2 + (q0 + 0.2) * 0.35 : q0 > 0.16 ? 0.16 + (q0 - 0.16) * 0.4 : q0, sy = 1 + sq, sx = 1 / Math.sqrt(Math.max(0.3, sy)) ** 1.25, spin = Math.cos(this.spin * R), roll = this.roll;
    // Rolls turn around the middle of the body and not around the feet.
    const mid = 62 * (1 - Math.cos(roll * R)), mx = 62 * Math.sin(roll * R);
    const turned = ` rotate(${a(s.r.x + roll)}deg)${spin < 0.999 ? ` scale(${k(Math.sign(spin || 1) * Math.max(0.3, Math.abs(spin)))},1)` : ''}`, all1 = `translate(${f(X - mx)}px,${f(-Y - mid)}px)${turned}`, ink = this.ink, body = this.body;
    if (ink && body && body.no >= 0) { const w = `translate(${f(s.x.x - mx)}px,${f(s.y.x - mid)}px)${turned}|1`; if (w !== this.bodyWas) ink.put(body.no, (this.bodyWas = w)); ink.lift(f(g.X), f(-this.airY)); const had = body.was; body.was = all1 + '|1'; if (!ink.on && had !== body.was) this.show1(body, had); } else put('c-all', all1);
    // While somebody only sways, the shadow need not follow in every picture.
    const high = clamp(this.airY / 60, 0, 0.7), idle = ink?.on && !this.airY && !g.X, sh = (1 - high) * (1 + (sx - 1) * 0.8); put('c-shade', `translate(${idle ? Math.round(X / 1.6) * 1.6 : f(X)}px,0) scale(${idle ? Math.round(sh * 16) / 16 : k(sh)})`, k(1 - high * 0.7));
    put('c-turn', `rotate(${a(s.lean.x)}deg) scale(${k(sx)},${k(sy)})`);
    const hang = clamp(this.airY * 0.5, 0, 7); put('c-foot l', `translate(0,${f(-s.fl.x + hang * 0.4)}px) rotate(${a(s.fl.x * 1.4 + hang * 2.4)}deg)`); put('c-foot r', `translate(0,${f(-s.fr.x + hang * 0.4)}px) rotate(${a(-s.fr.x * 1.4 - hang * 2.4)}deg)`);
    put('c-body', `scale(${k(1 + g.air * 0.55)},${k(1 + g.air)})`); const tx = clamp(s.tx.x, -1.25, 1.25), ty = clamp(s.ty.x, -1.2, 1.2); put('c-belly', `translate(${f(tx * 1.7 + s.lean.x * 0.12)}px,0)`);
    const hs = s.hs.x, hsp = g.hspin ? Math.cos(g.hspin * R) : 1; put('c-head', `translate(${f(s.hx.x + tx * 1.3)}px,${f(s.hy.x + ty * 1.5 - g.air * 26)}px) rotate(${a(s.hr.x)}deg) scale(${k(hs * Math.sign(hsp || 1) * Math.max(0.34, Math.abs(hsp)))},${k(hs)})`);
    put('c-face', `translate(${f(tx * w.face[0])}px,${f(ty * w.face[1])}px) scale(${k(1 - Math.abs(tx) * 0.05)},${k(1 - Math.abs(ty) * 0.035)})`); put('c-nose', `translate(${f(tx * 1.7)}px,${f(ty * 1.3)}px)`);
    for (const c of ['l', 'r'] as const) {
      const z = c === 'l' ? -1 : 1, ear = c === 'l' ? s.el.x : s.er.x, rope = this.rope.get('c-ear ' + c), ex = -tx * 1.9, ey = -ty * 1.6;
      if (rope) this.bend(rope, ear * z, (c === 'l' ? s.kl.x : s.kr.x) * z, ex, ey, f); else put('c-ear ' + c, `translate(${f(ex)}px,${f(ey)}px) rotate(${a(ear * (w.ear < 0 ? -z : z))}deg)`);
      const raise = c === 'l' ? s.al.x : s.ar.x, far = c === 'l' ? s.xl.x : s.xr.x, lag = c === 'l' ? s.gl.x : s.gr.x; const arm = this.rope.get('c-arm ' + c);
      if (arm) this.arm(arm, raise, far, lag, z, f, k); else if (this.part.has('c-wing ' + c)) { put('c-wing ' + c, `rotate(${a(raise > 86 ? 86 + (raise - 86) * 0.55 : raise)}deg) scale(${k(0.8 + far * 0.22)},${k(0.55 + far * 0.49)})`); put('c-fore ' + c, `rotate(${a(clamp(lag, -48, 48))}deg)`); const o = clamp(s.fan.x, 0, 1.3); for (let i = 0; i < 3; i++) put(`c-quill ${c}${i}`, `rotate(${a((i - 1) * (7 + o * 19) + 6)}deg) scale(1,${k(1 - Math.abs(i - 1) * 0.1 + (i === 1 ? s.fin.x * 0.35 : -s.fin.x * 0.3))})`); } else put('c-arm ' + c, `rotate(${a(-z * raise)}deg)`);
      const lid = clamp(Math.max(c === 'l' ? s.ll.x : s.lr.x, this.shut()), 0, 1), laugh = this.joy, wide = s.wide.x * (1 + 0.06 * (1 - lid)) / 1.06; const flat = this.part.has('c-lid ' + c) ? 1 - lid * 0.1 : 1 - lid * 0.93;
      put('c-eye ' + c, `scale(${k(wide)},${k(wide * flat)})`, laugh ? 0 : 1); put('c-lid ' + c, `scale(${k(wide)},${k(lid)})`, laugh || lid < 0.04 ? 0 : 1); put('c-joy ' + c, `translate(0,${f(this.shut() * 3)}px)`, laugh ? 1 : 0); put('c-pup ' + c, `translate(${f(clamp(s.px.x, -1.1, 1.1) * w.eye[0])}px,${f(clamp(s.py.x, -1.1, 1.1) * w.eye[1])}px) scale(${k(s.pup.x)})`);
      put('c-brow ' + c, `translate(0,${f((c === 'l' ? s.bl.x : s.br.x) + lid * 1.4)}px) rotate(${a(c === 'l' ? s.tl.x : s.tr.x)}deg)`, w.brows ? 1 : k(clamp(s.bs.x, 0, 1))); put('c-whisk ' + c, `rotate(${a(z * (s.el.x * 0.25 + s.mo.x * 9))}deg)`);
    }
    if (this.part.has('c-eye')) { const lid = this.shut(); put('c-eye', `scale(${k(s.wide.x)},${k(s.wide.x * (1 - 0.93 * Math.max(lid, s.ll.x)))})`); put('c-pup', `translate(${f(s.px.x * w.eye[0])}px,${f(s.py.x * w.eye[1])}px)`); }
    const mo = clamp(s.mo.x, 0, 1.3), ck = s.ck.x + mo * 0.3; put('c-cheek', `translate(0,${f(-ck * 1.6)}px) scale(${k(1 + ck * 0.07)})`); put('c-low', `translate(0,${f(mo * 13.5)}px) scale(${k(1 - mo * 0.14)},${k(1 - mo * 0.3)})`); put('c-gape', `scale(${k(1 - mo * 0.08)},${k(0.35 + mo * 0.95)})`, mo > 0.05 ? 1 : 0); put('c-beard', `translate(0,${f(mo * 5)}px)`); put('c-open', `scale(1,${k(mo)})`, mo > 0.08 ? 1 : 0); this.mouth(mo); put('x-tongue', `scale(1,${k(clamp(0.92 + s.sp.x, 0, 1.5))})`, mo < 0.12 && s.mc.x > 0.6 && !this.joy && !this.words ? 1 : 0); put('c-lash', '', this.joy || this.mood === 'sleep' ? 0 : 1);
    const tail = this.rope.get('c-tail'); if (tail) this.bend(tail, s.tail.x, s.curl.x - w.tail, 0, 0, f); else put('c-tail', `rotate(${a(s.tail.x * 0.7)}deg)`);
    put('c-crest', `rotate(${a((s.er.x - s.el.x) * 0.55)}deg) scale(1,${k(1 - clamp((s.el.x + s.er.x) * 0.006, -0.25, 0.3))})`); put('c-hat', `translate(${f(tx * 1.2)}px,${f(s.hup.x)}px) rotate(${a(s.hat.x)}deg)`); put('c-plume', `rotate(${a(s.hat.x * 2.6 + s.el.x * 0.5)}deg)`); put('c-dang', `rotate(${a(s.dang.x)}deg)`); const cape = s.cape.x; put('c-cape', `scale(${k(1 + cape * 0.5)},${k(1 - cape * 0.6)}) skewX(${a(clamp(s.dang.x * 0.35, -12, 12))}deg)`);
    OWN[this.kind]?.draw?.(this, f, a, k);
  }
  /** Ears, feelers and tails: two pieces that bend into each other. */
  private bend(r: Rope, turn: number, kink: number, dx: number, dy: number, f: (v: number) => number) {
    const [x, y, len, a0] = r.n, a = (a0 + turn) * R, b = a + clamp(kink, -120, 120) * R, cx = x + dx + Math.sin(a) * len * 1.08, cy = y + dy - Math.cos(a) * len * 1.08, ex = cx + Math.sin(b) * len, ey = cy - Math.cos(b) * len, d = `M${f(x + dx * 0.6)} ${f(y + dy * 0.6)}Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}`;
    if (d === r.was) return; r.was = d; for (const l of r.lines) this.lineTo(l, d); if (r.end) this.endAt(r.end, `translate(${f(ex)}px,${f(ey)}px) rotate(${Math.round((b / R) * 10) / 10}deg)`);
  }
  private arm(r: Rope, raise: number, far: number, lag: number, z: number, f: (v: number) => number, k: (v: number) => number) {
    // High up the arm goes beside the head, and a little further than it could.
    const [x, y, len] = r.n, high = clamp((raise - 80) / 60, 0, 1), t = (13 + (raise > 100 ? 100 + (raise - 100) * 0.6 : raise)) * R, L = len * 2, out = clamp(far * (1 + high * 0.2), 0.25, 1.6), sn = Math.sin(t), cs = Math.cos(t), hx = x + z * sn * L * out, hy = y + cs * L * out;
    // The elbow hangs down and outwards, and goes through the straight arm when it changes the side.
    const e = Math.sqrt(Math.max(0, 1 - Math.min(1, out) ** 2)) * len * 1.7 * (raise < 0 ? 1 : clamp(Math.cos(t + 0.3) * 2.4, -1, 1)), cx = (x + hx) / 2 + z * cs * e, cy = (y + hy) / 2 - sn * e, d = `M${f(x)} ${f(y)}Q${f(cx)} ${f(cy)} ${f(hx)} ${f(hy)}`, turn = Math.atan2(hy - cy, hx - cx) / R - 90 + clamp(lag, -45, 45) * -z * 0.8;
    if (d === r.was) return; r.was = d; for (const l of r.lines) this.lineTo(l, d); if (r.end) this.endAt(r.end, `translate(${f(hx)}px,${f(hy)}px) rotate(${Math.round(turn * 10) / 10}deg)`); this.put('c-finger', `scale(${k(clamp(this.s.fin.x, 0, 1))})`, this.s.fin.x > 0.02 ? 1 : 0);
  }
  private mouth(mo: number) {
    const q = this.lips; if (!q) return; const s = this.s, [x, y, w, d, H, omega] = q.n, W = w * clamp(s.mw.x, 0.25, 1.5), c = s.mc.x, n = (v: number) => Math.round(v * 10) / 10, open = mo > 0.06, skew = s.mk.x * 1.6; let p: string, tongue = '';
    if (omega) { const y1 = y + 3.5 - c * 0.7, y2 = y + 3 + c * 3; p = `M${n(x - W)} ${n(y1 + skew * 0.4)}Q${n(x - W * 0.5)} ${n(y2 + 0.5)} ${x} ${n(y)}Q${n(x + W * 0.5)} ${n(y2 + 0.5)} ${n(x + W)} ${n(y1 - skew * 0.4)}`; if (open) p += `C${n(x + W * 0.8)} ${n(y1 + H * mo * 1.4)} ${n(x - W * 0.8)} ${n(y1 + H * mo * 1.4)} ${n(x - W)} ${n(y1)}z`; else p += `Q${n(x + W * 0.5)} ${n(y2 + 0.5)} ${x} ${n(y)}Q${n(x - W * 0.5)} ${n(y2 + 0.5)} ${n(x - W)} ${n(y1 + skew * 0.4)}`; }
    else {
      const round = clamp(mo * 1.6, 0, 1) * clamp(1 - c * 0.8, 0.15, 1), h = W * (0.5 + 0.5 * round), top = y + d * c * 0.62 * (1 - mo * 0.45) - round * H * mo * 0.62, low = open ? top + H * mo * 1.33 + round * H * mo * 0.62 : y + d * c * 0.62;
      p = `M${n(x - W)} ${n(y + skew)}C${n(x - h)} ${n(top + skew)} ${n(x + h)} ${n(top - skew)} ${n(x + W)} ${n(y - skew)}C${n(x + h)} ${n(low - skew)} ${n(x - h)} ${n(low + skew)} ${n(x - W)} ${n(y + skew)}z`;
      if (mo > 0.3) { const by = y + (low - y) * 0.75 - 1.4, tw = W * 0.55, th = H * mo * 0.3; tongue = `M${n(x - tw)} ${n(by - th * 0.55)}Q${x} ${n(by - th * 1.9)} ${n(x + tw)} ${n(by - th * 0.55)}Q${x} ${n(by + th * 0.75)} ${n(x - tw)} ${n(by - th * 0.55)}z`; } this.put('c-teeth', `translate(0,${n((top - y - d * 0.62) * 0.7)}px)`);
    }
    if (p === q.was) return; q.was = p; this.lineTo(q.a, open ? p : '!' + p); this.lineTo(q.b, tongue || 'M0 0');
  }
}

/** Everybody on a new page who has been painted before gets the canvas in one go, before the page is seen. */
let births: Puppet[] = []; const been = new WeakSet<Element>(); function birth() { const all = births; births = []; const at = all.map((p): [number, number] => [p.el.clientWidth, p.el.clientHeight]); all.forEach((p, i) => p.born(i, at[i])); post(); }
// ---- who is on, and whose turn it is ----
const cast = new Set<Puppet>(); let going: (() => void) | null = null, beat = false, tick = 0, nextTurn = 0, turn = 0, order: Puppet[] = [];
/** While a child thinks about a position nobody does tricks. */
const quiet = () => !!document.querySelector('.focus main.game') && !document.querySelector('.sheet');
function direct(dt: number, now: number): boolean {
  if (!cast.size) { going = null; return false; } if (calm()) { cast.forEach((p) => p.settle()); post(); going = null; return false; }
  if (now > tick) {
    tick = now + 0.4; order = [...cast].sort((a, b) => b.w - a.w); order.forEach((p, i) => { p.rank = i; }); for (const p of order) p.reread();
    // One at a time does its little habit. In a crowd the turn goes round faster.
    if (now > nextTurn) { const free = order.filter((p) => !p.active && p.w >= 40 && (p.mood === 'happy' || p.mood === 'think') && !p.held).sort((a, b) => a.turnAt - b.turnAt + (Math.random() - 0.5) * 3)[0]; nextTurn = now + (cast.size > 5 ? 1.4 + Math.random() * 1.6 : 3.4 + Math.random() * 4); if (free && !quiet() && !alone()) { free.turnAt = now; if (free.mood === 'happy') void free.play(Math.random() < 0.72 ? 'habit' : 'look'); } }
  }
  // The biggest ones get every picture, the others take turns. Small ones only move when there is something to do, and in a crowd three breathe at a time while the rest hold still and blink,
  // and all of them together in every second picture: that leaves the other one free. Only who was asked to do something gets them all.
  const n0 = order.length, crowd = n0 > 6, big = crowd ? 1 : quality.level + 1, lit = Math.floor(now / 1.3); let left = quality.level === 2 ? 4 : quality.level + 1; beat = crowd && !beat;
  for (const p of order) { if (!cast.has(p)) continue; p.owed += dt; if (beat) { if (p.asked) p.catchUp(); continue; } if (!p.active && (p.w < 64 || (crowd && p.rank >= big && (((p.rank - lit) % n0) + n0) % n0 > quality.level))) p.rest(); else if (p.rank < big) p.catchUp(); }
  if (!beat) for (let n = n0, i = turn; n > 0 && left > 0; n--, i++) { const p = order[i % n0]; if (cast.has(p) && p.owed > (p.active || crowd ? 0.028 : 0.055)) { p.catchUp(); left--; turn = (i + 1) % n0; } }
  for (const p of order) if (cast.has(p) && p.paint(now)) break; post();
  return true;
}
function wake() { if (!going && cast.size && !calm()) { tick = 0; going = run(direct, light); } }
/** Nobody writes into the page at the moment. */
const light = () => { for (const p of cast) if (!p.light) return false; return true; };
const by = new WeakMap<Element, Puppet>(); let eye: IntersectionObserver | null = null;
const watch = {
  see(p: Puppet) { if (typeof IntersectionObserver === 'undefined') return; by.set(p.el, p); eye ??= new IntersectionObserver((es) => { for (const e of es) { const q = by.get(e.target); if (!q) continue; q.box(e.boundingClientRect as DOMRect); q.show(e.isIntersecting); } wake(); }, { threshold: 0.05 }); eye.observe(p.el); },
  leave(p: Puppet) { if (by.get(p.el) === p) { by.delete(p.el); eye?.unobserve(p.el); } cast.delete(p); order = order.filter((x) => x !== p); },
};
/** Everybody who can be seen and is not in a crowd looks at a place for a moment. */
export function glance(at: Pt, but?: Element | null, ms = 1300) { if (cast.size <= 6) for (const p of cast) if (p.el !== but) p.look(at, ms); }
export { cast as onStage };
