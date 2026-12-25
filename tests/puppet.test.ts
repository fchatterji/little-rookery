// The puppet without a screen: every friend plays every clip, and nothing may jump, get lost or stay in the air.
const G = globalThis as any, bare = () => {};
G.document = { addEventListener: bare, querySelector: () => null, hidden: false, documentElement: { classList: { contains: () => false }, toggleAttribute: bare } }; G.window = G; G.addEventListener = bare; G.innerWidth = 400; G.innerHeight = 800; G.Element = class {}; let next: ((t: number) => void) | null = null; G.requestAnimationFrame = (f: (t: number) => void) => { next = f; return 1; };
const { Puppet, rhythm } = await import('../src/anim/puppet'), { CLIPS, OWN } = await import('../src/anim/clips'), { NATURE } = await import('../src/anim/nature'), { BOTS } = await import('../src/content/bots');
let bad = 0, n = 0; const ok = (c: unknown, ...a: unknown[]) => { n++; if (!c) { bad++; console.log('✗', ...a); } };
const part = () => ({ dataset: {}, style: {} as Record<string, string>, children: [], classList: { toggle: bare, contains: () => false, [Symbol.iterator]: function* () {} }, getAttribute: () => '' });
const drawing = () => ({ ...part(), isConnected: true, querySelectorAll: () => [], querySelector: () => null, matches: () => true, toggleAttribute: bare, getBoundingClientRect: () => ({ left: 100, top: 300, width: 120, height: 120 }) });
const kinds = ['bird', ...BOTS.map((b) => b.animal)], names = Object.keys(CLIPS) as (keyof typeof CLIPS)[];
for (const k of kinds) { ok(NATURE[k], k, 'has a nature'); ok(OWN[k]?.habit && OWN[k]?.poke, k, 'has an own habit and an own answer to a finger'); ok((OWN[k]?.poke?.d ?? 9) <= 3.2, k, 'answers in short'); }
ok(new Set(kinds.map((k) => OWN[k]?.poke?.f.toString())).size === kinds.length, 'nobody answers like somebody else');

const dt = 1 / 60; let widest = 0, at = '';
/** Goes on for some seconds, and looks at every picture. */
const go = (p: any, s: number, what: string, off = false) => {
  for (let t = 0; t < s; t += dt) {
    const y = p.airY, x = p.s.x.x + p.g.X; p.step(dt); const all = [...Object.values(p.s).map((q: any) => q.x), ...Object.values(p.g)] as number[];
    if (!all.every((v) => Number.isFinite(v))) { ok(false, what, 'has a number that is none'); return; } if (Math.abs(p.airY - y) > widest) { widest = Math.abs(p.airY - y); at = what; }
    if (off && !t) continue; // it comes from beyond the edge
    if (Math.abs(p.airY - y) > 11 || Math.abs(p.s.x.x + p.g.X - x) > 34) { ok(false, what, 'jumps', p.airY - y, p.s.x.x + p.g.X - x, 'at', t); return; }
  } n++;
};
// Two pictures at the same moment, as some browsers send them, must not break the arms.
{ const p: any = new Puppet(drawing() as any, 'bird'); p.be({ kind: 'bird' }); p.shown = true; go(p, 0.2, 'bird'); p.step(0); go(p, 0.2, 'bird after a picture without time'); }
for (const k of kinds) for (const c of names) {
  const p: any = new Puppet(drawing() as any, k); p.be({ kind: k }); p.shown = true; go(p, 0.4, k); let over = false; const d = (OWN[k]?.[c as 'habit'] ?? CLIPS[c]).d; void p.play(c, { at: { x: 300, y: 200 } }).then(() => (over = true));
  go(p, d * 0.5, `${k} ${c}`, c === 'enter'); if (c === 'hop' || c === 'cheer' || c === 'poke') { void p.play('nod'); go(p, 1.4, `${k} ${c} and then nod`); } else go(p, d * 0.5 + 0.9, `${k} ${c}`);
  await null; await null; ok(over, k, c, 'comes to an end'); if (c !== 'leave') ok(p.airY < 0.5 && Math.abs(p.s.sq.x) < 0.09 && Math.abs(p.s.r.x) < 6, k, c, 'stands again', p.airY, p.s.sq.x, p.s.r.x);
}
for (const k of kinds) for (const m of ['think', 'cheer', 'oops', 'sad', 'sleep', 'happy'] as const) { const p: any = new Puppet(drawing() as any, k); p.be({ kind: k }); p.be({ kind: k, mood: m, talk: 'Hello! You are here, wonderful.' }); go(p, 2.5, `${k} ${m}`); }
const say = rhythm('Look, the knight can jump! Where does it want to go?'); ok(say.list.length >= 12 && say.end > 1.8 && say.end < 5 && say.list.every((s, i) => !i || s.at >= say.list[i - 1].at), 'lips follow the words'); ok(rhythm('... !').list.length === 0, 'no words, no lips');
void next; console.log(`puppet: ${n} checks, problems ${bad} (fastest up or down ${widest.toFixed(1)}, ${at})`); if (bad) process.exit(1); process.exit(0);
