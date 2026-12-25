/** Plays every lesson from start to finish in a real browser, using only taps. Needs Chrome and a running preview (URL=...). */
import { chromium, type Page } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { LESSONS, RANKS } from '../src/content/lessons';
import { tapAnswer, placeAnswer, readGame } from '../src/core/steps';
import { Chess, gameEnd, mFrom, mTo, sqName, sqOf } from '../src/core/chess';
import { Engine } from '../src/core/engine';
const URL_ = process.env.URL ?? 'http://localhost:4180/little-rookery/', only = process.argv.slice(2), N = 6;
const short = (f: string) => f.split(' ').slice(0, 2).join(' ');
// Answers for the drill puzzles, by position.
const key = new Map<string, string>();
for (const l of readFileSync('public/data/puzzles.txt', 'utf8').trim().split('\n')) { const [f, m] = l.split('|'); const g = new Chess(f + ' 0 1'), ms = m.split(' '); ms.forEach((u, i) => { if (i % 2) key.set(short(g.fen()), u); g.play(u); }); }
/** Shortest way to visit all targets. */
function route(fen: string, stars: string[], rocks: string[]): string[] {
  let Q = [{ fen, left: stars, path: [] as string[] }]; const seen = new Set<string>();
  for (let d = 0; d < 14; d++) { const n: typeof Q = []; for (const q of Q) { if (!q.left.length) return q.path; const g = new Chess(q.fen); rocks.forEach((r) => (g.b[sqOf(r)] = 1));
    for (const m of g.legal()) { if (rocks.includes(sqName(mFrom(m)))) continue; const h = new Chess(q.fen); h.play(g.uci(m)); h.turn = 0; h.ep = -1; const f = h.fen(), left = q.left.filter((x) => x !== sqName(mTo(m))), k = short(f) + left; if (!seen.has(k)) { seen.add(k); n.push({ fen: f, left, path: [...q.path, g.uci(m)] }); } } } Q = n; }
  return [];
}
async function drive(p: Page, u: string) {
  for (const q of [u.slice(0, 2), u.slice(2, 4)]) await p.locator(`[data-sq=${q}]`).first().click({ force: true });
  if (u[4]) await p.click(`.promo-box button[aria-label=${{ q: 'queen', n: 'knight', r: 'rook', b: 'bishop' }[u[4]]} i]`);
}
const fenOf = (p: Page) => p.getAttribute('.board', 'data-fen') as Promise<string>;
const ready = (p: Page) => p.locator('.board.live, .side .btn.big').first().waitFor({ timeout: 9000 });
async function lesson(p: Page, L: (typeof LESSONS)[number]) {
  await p.evaluate((id) => { location.hash = '#/lesson/' + id; }, L.id);
  for (const [i, s] of L.steps.entries()) {
    const at = `${L.id} step ${i + 1} (${s.t})`;
    try {
      await p.locator('.count', { hasText: `${i + 1} / ${L.steps.length}` }).waitFor({ timeout: 6000 });
      const next = () => p.locator('.side .btn.big').first().click({ timeout: 6000 });
      if (s.t === 'say' || s.t === 'quiz') await p.waitForTimeout(470); // a second tap at the same place right away counts as a double tap, see oneTap in ui/common.tsx
      if (s.t === 'quiz') { await p.getByRole('button', { name: s.options[0], exact: true }).click(); await p.waitForTimeout(470); } // Next may appear right where the last answer was
      else if (s.t === 'tap') for (const q of tapAnswer(s)) await p.locator(`[data-sq=${q}]`).click({ force: true });
      else if (s.t === 'move') await drive(p, s.ok[0]);
      else if (s.t === 'line') for (let k = 0; k < s.moves.length; k += 2) { await p.locator('.board.live').waitFor(); await drive(p, s.moves[k]); if (k + 2 < s.moves.length) await p.waitForTimeout(800); }
      else if (s.t === 'mate') { const g = new Chess(s.fen), m = g.legal().find((x) => { g.make(x); const e = gameEnd(g)?.reason === 'checkmate'; g.undo(); return e; })!; await drive(p, g.uci(m)); }
      else if (s.t === 'collect' || s.t === 'take') {
        const g = new Chess(s.fen), T = s.t === 'collect' ? s.stars : [...g.b].map((x, q) => (x > 8 ? sqName(q) : '')).filter(Boolean);
        for (const u of route(s.fen, T, s.t === 'collect' ? s.rocks ?? [] : [])) await drive(p, u);
      } else if (s.t === 'drill') {
        await next();
        for (let k = 0; k < s.n; k++) { for (let z = 0; z < 8; z++) { await ready(p); if (await p.locator('.side .btn.big').count()) break; const u = key.get(short(await fenOf(p))); if (!u) throw Error('unknown puzzle ' + (await fenOf(p))); await drive(p, u); await p.waitForTimeout(950); } if (k < s.n - 1) await next(); }
      } else if (s.t === 'boards') await p.locator('[data-pick="0"]').click();
      else if (s.t === 'place') await p.locator(`[data-sq=${placeAnswer(s)[0]}]`).click({ force: true });
      else if (s.t === 'game') {
        const G = readGame(s.game, s.fen), g = new Chess(s.fen), at = new Map<string, string>(); for (const x of G) { if (x.ask) at.set(short(g.fen()), x.u); g.play(x.u); }
        for (let z = 0; z < G.length * 2 + 2; z++) { await p.locator('.board.live, .side .btn.big:not([disabled])').first().waitFor({ timeout: 30000 }); if (await p.locator('.board.live').count()) { await drive(p, at.get(short(await fenOf(p)))!); await p.waitForTimeout(250); } else if (/^Next/.test(await p.locator('.side .btn.big').innerText())) break; else { await p.locator('.side .btn.big').click(); await p.waitForTimeout(80); } }
      } else if (s.t === 'play') {
        const e = new Engine();
        for (let z = 0; z < s.max; z++) { await ready(p); if (await p.locator('.side .btn.big').count()) break; const f = await fenOf(p); await drive(p, e.think(f, { ms: 500, depth: 12 })[0].move); await p.waitForTimeout(500); }
      }
      await next();
    } catch (e) { return `${at}: ${String((e as Error).message).split('\n')[0]}`; }
  }
  return (await p.locator('.finish h1').innerText({ timeout: 4000 })) === 'Lesson done!' && (await p.locator('.finish .stars svg.on').count()) === 3 ? '' : `${L.id}: finished without 3 stars`;
}
const list = LESSONS.filter((l) => !only.length || only.includes(l.id)), bad: string[] = [];
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
// The app fills in everything a saved profile leaves out.
const P = { id: 'test', name: 'Robin', stars: 0, outfit: { body: 'indigo' }, set: { sound: false, voice: false }, tests: Object.fromEntries(RANKS.map((r) => [r.id, 1])) };
const save = JSON.stringify({ v: 1, profiles: [P], active: 'test', limit: 0, extra: {}, installHint: true });
await Promise.all(Array.from({ length: N }, async () => {
  const c = await b.newContext({ viewport: { width: 1100, height: 800 }, serviceWorkers: 'block', reducedMotion: 'reduce' }); await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), save);
  const p = await c.newPage(); p.on('pageerror', (e) => bad.push('page error: ' + e.message)); await p.goto(URL_);
  for (let L = list.shift(); L; L = list.shift()) { const r = await lesson(p, L); if (r) bad.push(r); }
}));
await b.close(); console.log(bad.length ? bad.join('\n') : 'PASS: every lesson can be finished with three stars'); process.exit(bad.length ? 1 : 0);
