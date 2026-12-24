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
    await p.locator('.board.live, .sheet, .btn:has-text("Keep it"), .versus').first().waitFor({ timeout: 15000 }); if (await p.locator('.sheet, .versus').count()) break;
    if (!(await p.locator('.board.live').count())) { const k = p.locator('.side .btn, .table .btn').filter({ hasText: /keep|play it|anyway/i }); if (await k.count()) { await k.first().click(); await p.waitForTimeout(200); continue; } }
    const f = await fenOf(p); await drive(p, e.think(f, { ms: 60, variant: m.engine })[0].move); await p.waitForTimeout(700);
    if (n === 4) { await p.locator('.board.live, .sheet, .btn:has-text("Keep it")').first().waitFor({ timeout: 15000 }); if (await p.locator('.board.live').count()) { await p.reload(); await p.waitForTimeout(500); } }
  }
  const t = (await p.locator('body').innerText()).replace(/\s+/g, ' '); if (n >= 90) throw Error('never ended: ' + t.slice(-200)); const g = await p.evaluate(() => JSON.parse(localStorage.getItem('little-rookery')!).profiles[0].games[0]).catch(() => null); await p.waitForTimeout(400);
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('little-rookery')!).profiles[0]); if (!s.games.length || s.games[0].result !== 'win') throw Error('result ' + (s.games[0]?.result ?? 'missing') + ' ' + (g?.reason ?? ''));
  await at(p, 'review/' + s.games[0].id); await p.locator('.score, .tally').first().waitFor({ timeout: 60000 }); await c.close();
};
jobs.practice = async () => { const [p, c] = await open(); await at(p, 'practice'); for (let i = 0; i < 4; i++) { await solveUntil(p, '.side .btn.big', 12); await p.locator('.side .btn.big').click(); await p.waitForTimeout(300); } const s = await p.evaluate(() => new Promise<any>((r) => setTimeout(() => r(JSON.parse(localStorage.getItem('little-rookery')!).profiles[0]), 500))); if (s.solved !== 4 || s.rating <= 380) throw Error(`solved ${s.solved} rating ${s.rating}`); await c.close(); };
jobs.daily = async () => { const [p, c] = await open(); await at(p, 'daily'); await solveUntil(p, '.btn.big', 12); await c.close(); };
jobs.lantern = async () => { const [p, c] = await open(); await at(p, 'world/0/0'); await p.locator('h1', { hasText: 'New trick' }).waitFor(); await p.getByRole('button', { name: 'Got it' }).click(); for (let i = 0; i < 5; i++) { await solveUntil(p, '.side .btn.big', 12); await p.locator('.side .btn.big').click(); await p.waitForTimeout(250); } await p.locator('.lantern').first().waitFor(); await c.close(); };
jobs.test = async () => { const [p, c] = await open(); await at(p, 'test/egg'); await p.getByRole('button', { name: 'I am ready' }).click(); for (let i = 0; i < 8; i++) { await solveUntil(p, '.side .btn.big', 12); await p.locator('.side .btn.big').click(); await p.waitForTimeout(250); } await p.locator('h1', { hasText: 'You passed' }).waitFor(); await at(p, 'certificate/egg'); await p.locator('.cert').waitFor(); await c.close(); };
jobs.race = async () => { const [p, c] = await open(); await at(p, 'race'); await p.locator('.btn.gold').click(); await p.waitForTimeout(4200); for (let i = 0; i < 25; i++) { await p.locator('.board.live').waitFor(); const u = key.get(short(await fenOf(p))); if (u) await drive(p, u); await p.waitForTimeout(500); } const t = await p.locator('.race').innerText(); if (!(parseInt(t) >= 3)) throw Error('race score ' + t); await c.close(); };
jobs.hearts = async () => { const [p, c] = await open(); await at(p, 'survival'); await p.locator('.btn.gold').click(); for (let i = 0; i < 60 && !(await p.locator('.finish').count()); i++) { await p.locator('.board.live, .finish, .side .btn.big').first().waitFor(); if (await p.locator('.finish').count()) break; const next = p.locator('.side .btn.big'); if (await next.count()) { if (!(await p.locator('.board .arrows').count())) throw Error('the right move is not shown'); await next.click(); await p.waitForTimeout(400); continue; } const f = await fenOf(p), g = new Chess(f), want = key.get(short(f)); const m = g.legal().map((x) => g.uci(x)).find((u) => { if (u === want) return false; const h = new Chess(f); h.play(u); return !gameEnd(h); }); if (m) await drive(p, m); await p.waitForTimeout(700); } await p.locator('.finish').waitFor(); await c.close(); };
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
const seed = (o: object, active: string | null = 'test') => { const s = JSON.parse(save); Object.assign(s.profiles[0], o); s.active = active; return JSON.stringify(s); };
const start = async (p: Page, s: string, h: string) => { await p.evaluate(([x, y]) => { dispatchEvent(new StorageEvent('storage', { key: 'little-rookery', newValue: x })); location.hash = '#/' + y; }, [s, h]); await p.waitForTimeout(150); };
const active = (p: Page) => p.evaluate(() => { const a = document.activeElement as HTMLElement; return `${a.tagName} ${a.className} ${a.getAttribute('aria-label') ?? a.innerText}`.replace(/\s+/g, ' '); });
const game = (fen: string, coach = false) => ({ id: 'g', date: 1, bot: 'dot', variant: 'chess', start: fen, moves: [], me: 0, result: null, coach });
jobs.keyboard = async () => {
  const [p, c] = await open(); const want = async (re: RegExp, w: string) => { await p.waitForTimeout(450); const a = await active(p); if (!re.test(a)) throw Error(`${w}: focus is on ${a.slice(0, 80)}`); }; const press = async (...k: string[]) => { for (const x of k) await p.keyboard.press(x); };
  await start(p, seed({ startRank: 1 }), 'learn'); await p.locator('.tile', { hasText: 'Pawns become' }).focus(); await press('Enter'); await want(/Got it/, 'lesson'); await press('Enter'); await want(/board live/, 'next step');
  // From e1 to c7, choose the pawn, push it, and close and open the piece chooser.
  await press('ArrowLeft', 'ArrowLeft', ...Array(6).fill('ArrowUp'), 'Enter', 'ArrowUp', 'Enter'); await want(/queen/, 'piece chooser'); await press('Escape'); await want(/board live/, 'chooser closed'); await press('ArrowDown', 'Enter', 'ArrowUp', 'Enter', 'Enter'); await want(/Next/, 'solved');
  await start(p, seed({ current: game('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1') }), 'game'); await p.locator('.btn', { hasText: 'Stop' }).focus(); await press('Enter'); await want(/Keep playing/, 'dialog'); for (let i = 0; i < 7; i++) { await press('Tab'); if (!(await p.evaluate(() => !!document.activeElement!.closest('.sheet')))) throw Error('focus left the dialog'); } await press('Escape'); await want(/Stop/, 'dialog closed'); await c.close();
};
jobs.engine = async () => { for (const kind of ['silent', 'throws']) {
  const [p, c] = await open(); await p.evaluate((k) => { (window as any).Worker = k === 'silent' ? function (this: any) { this.postMessage = () => {}; this.terminate = () => {}; } : function () { throw Error('no'); }; }, kind);
  await start(p, seed({ current: game('4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1') }), 'game'); await drive(p, 'e2e4'); await p.waitForTimeout(500); await p.locator('.board.live').waitFor({ timeout: 15000 }); if ((await p.locator('.moves > span').count()) !== 2) throw Error(kind + ': no answer'); await c.close();
} };
jobs.coach = async () => {
  const [p, c] = await open(); await start(p, seed({ current: game('7k/8/6K1/8/8/8/5Q2/8 w - - 0 1', true) }), 'game'); await drive(p, 'f2f7'); await p.getByText('That is stalemate').first().waitFor(); await p.getByRole('button', { name: 'Take it back' }).click(); await drive(p, 'f2f8'); await p.getByText('You won!').waitFor();
  // Missing a mate in one is pointed out even when the game is easily won.
  await start(p, seed({ games: [{ ...game('6k1/5ppp/8/8/8/8/5PPP/Q2R2K1 w - - 0 1'), moves: ['g1f1', 'h7h6'], result: 'win' }] }), 'review/g'); await p.locator('.score').waitFor({ timeout: 20000 }); await p.getByLabel('Next move').click(); await p.getByText('You missed checkmate').first().waitFor();
  // The gym has a take-back too.
  await at(p, 'gym/q'); await p.locator('.board.live').waitFor(); const f = short(await fenOf(p)); await drive(p, 'd1d3'); await p.waitForTimeout(300); await p.locator('.board.live').waitFor(); await p.getByRole('button', { name: 'Take back' }).click(); await p.waitForTimeout(100); if (short(await fenOf(p)) !== f) throw Error('take back went wrong'); await c.close();
};
jobs.days = async () => {
  const c = await b.newContext({ serviceWorkers: 'block' }); const p = await c.newPage(); p.setDefaultTimeout(9000); await p.clock.install({ time: new Date(2026, 2, 28, 23, 50) }); const day = { sec: 9, puzzles: 5, lessons: 1, games: 0, training: 0 };
  await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), seed({ days: { '2026-03-27': day, '2026-03-28': day } })); await p.goto(URL_);
  await p.locator('.facts', { hasText: '2 days' }).waitFor(); await p.getByRole('button', { name: 'Hatch it' }).click(); await p.getByRole('button', { name: 'Save them' }).click(); await p.getByText('Hatched!').waitFor();
  await p.clock.runFor(15 * 60000); await p.getByText('Do 2 more').waitFor(); await p.locator('.facts', { hasText: '2 days' }).waitFor(); await p.clock.runFor(24 * 3600000); if (await p.locator('.facts', { hasText: 'day' }).count()) throw Error('streak should have ended'); await c.close();
};
jobs.backup = async () => {
  const [p, c] = await open(); await at(p, 'grownups'); const [, x, y] = /(\d+) × (\d+)/.exec(await p.locator('.gate').innerText())!; await p.fill('.gate input', String(+x * +y)); await p.locator('.gate .btn').click();
  const evil = { v: 1, limit: 'x', extra: null, profiles: [{ id: 'q', name: 'Wren', stars: 12, outfit: { body: 5 }, set: {}, bots: { dot: 7 }, themes: { e: 1 }, days: { x: 1 }, startRank: 99, current: { id: 'c', start: 'zz', moves: [] }, positions: [{ name: 'p', fen: 'bad' }], games: [{ id: 'a', start: 'junk', moves: [], me: 0 }] }] };
  for (const [t, ok] of [['hello', 0], ['null', 0], ['{"v":1,"profiles":[{}]}', 0], [JSON.stringify(evil), 1]] as const) { await p.setInputFiles('input[type=file]', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(t) }); await p.waitForTimeout(150); const r = p.locator('.sheet .danger'); if (await r.count()) await r.click(); await p.locator('.note', { hasText: ok ? 'Backup opened' : /not a Little Rookery|could not be opened/ }).waitFor(); }
  await at(p, ''); await p.locator('.who button').first().click(); for (const r of ['', 'learn', 'play', 'games', 'game', 'train', 'board', 'me', 'themes']) { await at(p, r); await p.waitForTimeout(120); if (await p.getByText('fell over').count()) throw Error('broken screen: ' + r); } await c.close();
};
const list = Object.entries(jobs).filter(([n]) => !only.length || only.some((o) => n.startsWith(o)));
await Promise.all(Array.from({ length: 6 }, async () => { for (let j = list.shift(); j; j = list.shift()) try { await j[1](); good.push(j[0]); } catch (x) { bad.push(`${j[0]}: ${String((x as Error).message).split('\n')[0]}`); } }));
await b.close(); console.log(`${good.length} passed`); console.log(bad.join('\n') || 'PASS'); process.exit(bad.length ? 1 : 0);
