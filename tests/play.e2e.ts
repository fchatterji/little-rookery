/** Plays the gym, one full game in every mode, puzzles, a race and an offline visit in a real browser. */
import { chromium, type Page, type BrowserContext } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { GYM, WORDS } from '../src/content/training';
import { MODES } from '../src/content/variants';
import { Chess, gameEnd, positionProblem } from '../src/core/chess';
import { Engine } from '../src/core/engine';
const URL_ = process.env.URL ?? 'http://localhost:4180/little-rookery/', only = process.argv.slice(2), bad: string[] = [], good: string[] = [];
const short = (f: string) => f.split(' ').slice(0, 2).join(' '), key = new Map<string, string>();
for (const file of ['puzzles', 'worlds']) for (const l of readFileSync(`public/data/${file}.txt`, 'utf8').trim().split('\n')) { const [f, m] = l.split('|'); const g = new Chess(f + ' 0 1'); m.split(' ').forEach((u, i) => { if (i % 2) key.set(short(g.fen()), u); g.play(u); }); }
for (const w of WORDS) { if (!w.fen) continue; try { new Chess(w.fen); } catch { bad.push('word fen ' + w.w); } }
for (const x of GYM) { const e = positionProblem(x.fen); if (e) bad.push(`gym ${x.id}: ${e}`); }
const e = new Engine(), fenOf = (p: Page) => p.getAttribute('.board', 'data-fen') as Promise<string>;
async function drive(p: Page, u: string) { for (const q of [u.slice(0, 2), u.slice(2, 4)]) await p.locator(`[data-sq=${q}]`).first().click({ force: true }); if (u[4]) await p.click(`.promo-box button[aria-label=${{ q: 'queen', n: 'knight', r: 'rook', b: 'bishop' }[u[4]]} i]`); }
const save = JSON.stringify({ v: 1, profiles: [{ id: 'test', name: 'Robin', stars: 0, outfit: { body: 'indigo' }, set: { sound: false, voice: false } }], active: 'test', limit: 0, extra: {}, installHint: true });
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const open = async (sw: 'block' | 'allow' = 'block'): Promise<[Page, BrowserContext]> => { const c = await b.newContext({ viewport: { width: 1100, height: 800 }, serviceWorkers: sw, reducedMotion: 'reduce' }); await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), save); const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (x) => bad.push('page error: ' + x.message)); await p.goto(URL_); return [p, c]; };
const at = (p: Page, h: string) => p.evaluate((x) => { location.hash = '#/' + x; }, h);
async function solveUntil(p: Page, stop: string, max: number) { for (let i = 0; i < max; i++) { await p.locator(`.board.live, ${stop}`).first().waitFor(); if (await p.locator(stop).count()) return; const u = key.get(short(await fenOf(p))); if (u) await drive(p, u); await p.waitForTimeout(450); } }

const jobs: Record<string, () => Promise<void>> = {};
for (const x of GYM) jobs['gym-' + x.id] = async () => {
  const [p, c] = await open(); await at(p, 'gym/' + x.id); const h: string[] = [];
  for (let i = 0; i < x.max + 1; i++) { await p.locator('.board.live, .finish, .side .btn.big, .btn:has-text("Start again").main').first().waitFor(); if (!(await p.locator('.board.live').count())) break; const f = await fenOf(p); await drive(p, e.think(f, { ms: 400 })[0].move); h.push(f); await p.waitForTimeout(500); }
  const t = await p.locator('main').innerText(); if (!/Checkmate! Fantastic|new queen!|draw|Done|done|Next|Best/.test(t) || /Try again/.test(t)) throw Error(`after ${h.length} moves: ` + t.replace(/\s+/g, ' ').slice(0, 160)); await c.close();
};
for (const m of MODES) for (const side of ['White', 'Black']) jobs[`game-${m.id}-${side}`] = async () => {
  const [p, c] = await open(); await at(p, `setup/${side === 'White' ? 'dot' : 'tumble'}/${m.id}`); await p.locator('.sides button', { hasText: side }).click(); if (side === 'White') await p.locator('.toggle').first().click(); await p.getByRole('button', { name: 'Play!' }).click();
  let n = 0; for (; n < 90; n++) {
    await p.locator('.board.live, .sheet, .btn:has-text("Keep my move"), .versus').first().waitFor({ timeout: 15000 }); if (await p.locator('.sheet, .versus').count()) break;
    if (!(await p.locator('.board.live').count())) { const k = p.locator('.side .btn, .table .btn').filter({ hasText: /keep|play it|anyway/i }); if (await k.count()) { await k.first().click(); await p.waitForTimeout(200); continue; } }
    const f = await fenOf(p); await drive(p, e.think(f, { ms: 60, variant: m.engine })[0].move); await p.waitForTimeout(700);
    if (n === 4) { await p.reload(); await p.waitForTimeout(500); }
  }
  const t = (await p.locator('body').innerText()).replace(/\s+/g, ' '); if (n >= 90) throw Error('never ended: ' + t.slice(-200)); const g = await p.evaluate(() => JSON.parse(localStorage.getItem('little-rookery')!).profiles[0].games[0]).catch(() => null); await p.waitForTimeout(400);
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('little-rookery')!).profiles[0]); if (!s.games.length || s.games[0].result !== 'win') throw Error('result ' + (s.games[0]?.result ?? 'missing') + ' ' + (g?.reason ?? ''));
  await at(p, 'review/' + s.games[0].id); await p.locator('.score, .tally').first().waitFor({ timeout: 60000 }); await c.close();
};
jobs.practice = async () => { const [p, c] = await open(); await at(p, 'practice'); for (let i = 0; i < 4; i++) { await solveUntil(p, '.side .btn.big', 12); await p.locator('.side .btn.big').click(); await p.waitForTimeout(300); } const s = await p.evaluate(() => new Promise<any>((r) => setTimeout(() => r(JSON.parse(localStorage.getItem('little-rookery')!).profiles[0]), 500))); if (s.solved !== 4 || s.rating <= 380) throw Error(`solved ${s.solved} rating ${s.rating}`); await c.close(); };
jobs.daily = async () => { const [p, c] = await open(); await at(p, 'daily'); await solveUntil(p, '.btn.big', 12); await c.close(); };
jobs.lantern = async () => { const [p, c] = await open(); await at(p, 'world/0/0'); for (let i = 0; i < 5; i++) { await solveUntil(p, '.side .btn.big', 12); await p.locator('.side .btn.big').click(); await p.waitForTimeout(250); } await p.locator('.lantern').first().waitFor(); await c.close(); };
jobs.test = async () => { const [p, c] = await open(); await at(p, 'test/egg'); await p.getByRole('button', { name: 'I am ready' }).click(); for (let i = 0; i < 8; i++) { await solveUntil(p, '.side .btn.big', 12); await p.locator('.side .btn.big').click(); await p.waitForTimeout(250); } await p.locator('h1', { hasText: 'You passed' }).waitFor(); await at(p, 'certificate/egg'); await p.locator('.cert').waitFor(); await c.close(); };
jobs.race = async () => { const [p, c] = await open(); await at(p, 'race'); await p.locator('.btn.gold').click(); await p.waitForTimeout(4200); for (let i = 0; i < 25; i++) { await p.locator('.board.live').waitFor(); const u = key.get(short(await fenOf(p))); if (u) await drive(p, u); await p.waitForTimeout(500); } const t = await p.locator('.race').innerText(); if (!(parseInt(t) >= 3)) throw Error('race score ' + t); await c.close(); };
jobs.hearts = async () => { const [p, c] = await open(); await at(p, 'survival'); await p.locator('.btn.gold').click(); for (let i = 0; i < 60 && !(await p.locator('.finish').count()); i++) { await p.locator('.board.live, .finish').first().waitFor(); if (await p.locator('.finish').count()) break; const f = await fenOf(p), g = new Chess(f), want = key.get(short(f)); const m = g.legal().map((x) => g.uci(x)).find((u) => { if (u === want) return false; const h = new Chess(f); h.play(u); return !gameEnd(h); }); if (m) await drive(p, m); await p.waitForTimeout(700); } await p.locator('.finish').waitFor(); await c.close(); };
jobs.offline = async () => {
  const [p, c] = await open('allow'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await p.reload(); await c.setOffline(true); await p.reload();
  await p.locator('h1', { hasText: 'Robin' }).waitFor(); await at(p, 'practice'); await solveUntil(p, '.side .btn.big', 12); await at(p, 'setup/waffles'); await p.getByRole('button', { name: 'Play!' }).click(); await p.locator('.board.live').waitFor(); await drive(p, 'e2e4'); await p.waitForTimeout(3500); if ((await fenOf(p)).split(' ')[1] !== 'w') throw Error('bot did not answer offline'); await c.close();
};
jobs.safety = async () => {
  const [p, c] = await open(); const read = () => p.evaluate(() => new Promise<any>((r) => setTimeout(() => r(JSON.parse(localStorage.getItem('little-rookery')!)), 500)));
  // A lesson carries on where it was left.
  await at(p, 'lesson/rook'); await p.getByRole('button', { name: 'Got it' }).click(); await read(); await p.reload(); await p.locator('.count', { hasText: '2 / 7' }).waitFor();
  // A damaged save falls back to the spare copy, and a field of the wrong kind does not break the app.
  await p.evaluate(() => { document.addEventListener('visibilitychange', () => localStorage.setItem('little-rookery', '{"v":1,"prof')); location.hash = '#/'; }); await p.reload(); await p.locator('h1', { hasText: 'Robin' }).waitFor();
  await p.evaluate(() => { document.addEventListener('visibilitychange', () => { const s = JSON.parse(localStorage.getItem('little-rookery-copy')!); Object.assign(s.profiles[0], { games: 5, days: null, badges: 'x', stars: 33 }); localStorage.setItem('little-rookery', JSON.stringify(s)); }); }); await p.reload(); await p.locator('h1', { hasText: 'Robin' }).waitFor(); await at(p, 'me'); await p.locator('.purse', { hasText: '33' }).first().waitFor();
  // The daily limit stops play, and new players then need a grown-up.
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('little-rookery')!), d = new Date(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; s.limit = 15; s.profiles[0].days = { [k]: { sec: 901, puzzles: 0, lessons: 0, games: 0, training: 0 } }; dispatchEvent(new StorageEvent('storage', { key: 'little-rookery', newValue: JSON.stringify(s) })); });
  await p.locator('.sheet', { hasText: 'Time for a break' }).waitFor(); await p.getByRole('button', { name: 'Bye for now' }).click(); await p.locator('.who').waitFor(); if (await p.getByText('New player').count()) throw Error('the limit can be dodged'); await c.close();
};
const list = Object.entries(jobs).filter(([n]) => !only.length || only.some((o) => n.startsWith(o)));
await Promise.all(Array.from({ length: 6 }, async () => { for (let j = list.shift(); j; j = list.shift()) try { await j[1](); good.push(j[0]); } catch (x) { bad.push(`${j[0]}: ${String((x as Error).message).split('\n')[0]}`); } }));
await b.close(); console.log(`${good.length} passed`); console.log(bad.join('\n') || 'PASS'); process.exit(bad.length ? 1 : 0);
