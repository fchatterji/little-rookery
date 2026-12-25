/** Plays the gym and the board games, one full game in every mode, its story, puzzles, a race and an offline visit in a real browser. */
import './browser';
import { chromium, type Page, type BrowserContext } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { GYM, WORDS } from '../src/content/training';
import { MODES } from '../src/content/variants';
import { lessonById } from '../src/content/lessons';
import { Chess, START, gameEnd, positionProblem, sqName, sqOf } from '../src/core/chess';
import { Engine } from '../src/core/engine';
import { parseItem, isRiddle } from '../src/core/library';
import { build, RIDDLES, KINDS, type Riddle } from '../src/core/riddles';
import { tapAnswer, placeAnswer } from '../src/core/steps';
import { LEVELS, goes, feasts, seen } from '../src/core/vision';
const URL_ = process.env.URL ?? 'http://localhost:4180/little-rookery/', only = process.argv.slice(2), bad: string[] = [], good: string[] = [];
const short = (f: string) => f.split(' ').slice(0, 2).join(' '), key = new Map<string, string>();
for (const file of ['puzzles', 'worlds']) for (const l of readFileSync(`public/data/${file}.txt`, 'utf8').trim().split('\n')) { if (l[0] === '!') continue; const [f, m] = l.split('|'); const g = new Chess(f + ' 0 1'); m.split(' ').forEach((u, i) => { if (i % 2) key.set(short(g.fen()), u); g.play(u); }); }
for (const w of WORDS) { if (!w.fen) continue; try { new Chess(w.fen); } catch { bad.push('word fen ' + w.w); } }
for (const x of GYM) { const e = positionProblem(x.fen); if (e) bad.push(`gym ${x.id}: ${e}`); }
const e = new Engine(), fenOf = (p: Page) => p.getAttribute('.board', 'data-fen') as Promise<string>;
async function drive(p: Page, u: string) { for (const q of [u.slice(0, 2), u.slice(2, 4)]) await p.locator(`[data-sq=${q}]`).first().click({ force: true }); if (u[4]) await p.click(`.promo-box button[aria-label=${{ q: 'queen', n: 'knight', r: 'rook', b: 'bishop' }[u[4]]} i]`); }
const save = JSON.stringify({ v: 1, profiles: [{ id: 'test', name: 'Robin', stars: 0, outfit: { body: 'indigo' }, set: { sound: false, voice: false } }], active: 'test', limit: 0, extra: {}, installHint: true });
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
/** Most jobs run without movement, because that is quicker. MOTION=1 shows everything as a child sees it. */
const still = process.env.MOTION ? 'no-preference' as const : 'reduce' as const, turning = process.env.MOTION ? 900 : 0; // a page takes a moment to come in
/** What goes wrong on a page: errors that nobody caught, and those that the game caught and wrote down. */
const listen = (p: Page) => { p.on('pageerror', (x) => bad.push('page error: ' + x.message)); p.on('console', (m) => { if (m.type() === 'error' && /^\w*Error\b/.test(m.text())) bad.push('caught error: ' + m.text().split('\n').slice(0, 2).join(' ')); }); };
const open = async (sw: 'block' | 'allow' = 'block', motion: 'reduce' | 'no-preference' = still): Promise<[Page, BrowserContext]> => { const c = await b.newContext({ viewport: { width: 1100, height: 800 }, serviceWorkers: sw, reducedMotion: motion }); await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), save); const p = await c.newPage(); p.setDefaultTimeout(9000); listen(p); await p.goto(URL_); return [p, c]; };
const at = async (p: Page, h: string) => { await p.evaluate((x) => { location.hash = '#/' + x; }, h); if (turning) await p.waitForTimeout(turning); };
const RID = ['riddles', 'worlds'].flatMap((f) => readFileSync(`public/data/${f}.txt`, 'utf8').trim().split('\n')).map(parseItem).filter(isRiddle) as Riddle[];
/** The riddle on the screen, if there is one: known by its position and its question. */
async function riddleOn(p: Page) { const [fens, text] = await p.evaluate(() => [[...document.querySelectorAll('.board')].map((x) => (x as HTMLElement).dataset.fen!), document.querySelector('main')!.textContent!] as const); return RID.find((r) => fens.includes(r.fen) && text.includes(build(r).text)); }
async function answer(p: Page, r: Riddle) {
  const q = build(r), sq = (x: string) => p.locator(`[data-sq=${x}]`).first().click({ force: true });
  if (q.t === 'ask') await p.click('[data-ask="0"]'); else if (q.t === 'tap') for (const x of tapAnswer(q)) await sq(x); else if (q.t === 'place') await sq(placeAnswer(q)[0]); else if (q.t === 'boards') await p.click('[data-pick="0"]'); else if (q.t === 'move') await drive(p, q.ok[0]);
  else for (let i = 0; i < 9 && !(await p.locator('.side .btn.big').count()); i++) { await p.locator('.board.live, .side .btn.big').first().waitFor(); if (await p.locator('.side .btn.big').count()) break; await drive(p, e.think(await fenOf(p), { ms: 400 })[0].move); await p.waitForTimeout(500); }
  await p.locator('.side .btn.big').waitFor();
}
/** One puzzle or riddle, and on to the next. */
async function one(p: Page) { await p.locator('.board').first().waitFor(); await p.waitForTimeout(150 + turning); const r = await riddleOn(p); if (r) await answer(p, r); else await solveUntil(p, '.side .btn.big', 12); await p.locator('.side .btn.big').click(); await p.waitForTimeout(300); return !!r; }
const saved = (p: Page) => p.evaluate(() => new Promise<any>((r) => setTimeout(() => r(JSON.parse(localStorage.getItem('little-rookery')!).profiles[0]), 500)));
async function solveUntil(p: Page, stop: string, max: number) { for (let i = 0; i < max; i++) { await p.locator(`.board.live, ${stop}`).first().waitFor(); if (await p.locator(stop).count()) return; const u = key.get(short(await fenOf(p))); if (u) await drive(p, u); await p.waitForTimeout(450); } }

const jobs: Record<string, () => Promise<void>> = {};
for (const x of GYM) jobs['gym-' + x.id] = async () => {
  const [p, c] = await open(); await at(p, 'gym/' + x.id); const h: string[] = [];
  for (let i = 0; i < x.max + 1; i++) { await p.locator('.board.live, .finish, .side .btn.big').first().waitFor(); if (!(await p.locator('.board.live').count())) break; const f = await fenOf(p), g = new Chess(x.fen); h.forEach((u) => g.play(u)); if (h.length) { const r = g.legal().map((m) => g.uci(m)).find((u) => { const t = new Chess(g.fen()); t.play(u); return short(t.fen()) === short(f); }); if (!r) throw Error('lost track of the game'); h.push(r); }
    // Plays what the Hint button would show.
    const u = e.think(x.fen, { history: h, ms: 500 })[0].move; await drive(p, u); h.push(u); await p.waitForTimeout(500); }
  const t = await p.locator('main').innerText(); if (!/Next exercise|Done/.test(t) || !(await p.locator('.side .stars .on').count())) throw Error(`after ${(h.length + 1) >> 1} moves: ` + t.replace(/\s+/g, ' ').slice(0, 160)); await c.close();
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
  await at(p, 'review/' + s.games[0].id); await p.locator('.chapters, .score, .tally').first().waitFor({ timeout: 90000 }); if (await p.locator('.chapters').count()) { await p.getByRole('button', { name: 'All moves' }).click(); await p.locator('.score, .tally').first().waitFor(); } await c.close();
};
jobs.practice = async () => { const [p, c] = await open(); await at(p, 'practice'); let rid = 0; for (let i = 0; i < 5; i++) if (await one(p)) rid++; await p.locator('.finish .five').waitFor(); const s = await saved(p); if (rid !== 1 || s.solved !== 5 || s.rating <= 380) throw Error(`riddles ${rid} solved ${s.solved} rating ${s.rating}`); await p.getByRole('button', { name: 'Five more' }).click(); await p.locator('.board').first().waitFor(); await c.close(); };
jobs.trick = async () => { const [p, c] = await open(); await at(p, 'themes'); await p.locator('.card', { hasText: 'Forks' }).click(); await p.getByRole('button', { name: 'Got it' }).click(); await one(p); await p.getByRole('button', { name: 'Show me the trick again' }).click(); await p.getByRole('button', { name: 'Got it' }).click(); await one(p); await c.close(); };
for (const k of RIDDLES) jobs['riddle-' + k] = async () => { const [p, c] = await open(); await at(p, 'riddles'); await p.locator('.card.friend', { hasText: KINDS[k].name }).click(); for (let i = 0; i < 5; i++) if (!(await one(p))) throw Error('no riddle on the screen'); await p.locator('.finish .five').waitFor(); const s = await saved(p); if (String(s.riddles[k]) !== '5,5' || s.missed.length || s.rating !== 380) throw Error(JSON.stringify([s.riddles, s.missed, s.rating])); await c.close(); };
jobs.box = async () => {
  // A wrong answer is shown on the board, the riddle goes into the box, and out again.
  const [p, c] = await open(); await at(p, 'riddle/trap'); await p.locator('.option').first().waitFor(); const r = (await riddleOn(p))!; await p.click('[data-ask="1"]'); await p.waitForTimeout(900); if ((await fenOf(p)) === r.fen) throw Error('the answer is not shown on the board'); await answer(p, r); await p.locator('.side .btn.big').click(); let s = await saved(p); if (s.missed.length !== 1 || String(s.riddles.trap) !== '0,1') throw Error('not in the box ' + JSON.stringify([s.missed, s.riddles]));
  await at(p, 'missed'); await p.locator('main .btn.gold').click(); await one(p); await p.locator('h1', { hasText: 'Your box is empty' }).waitFor(); s = await saved(p); if (s.missed.length) throw Error('still in the box'); await c.close();
};
jobs.daily = async () => { const [p, c] = await open(); await at(p, 'daily'); await p.getByRole('button', { name: 'Show me' }).click(); await solveUntil(p, '.btn.big', 12); await p.locator('.seven .now.on').waitFor(); await p.locator('.side .btn.soft', { hasText: 'Riddles with' }).click(); await one(p); await c.close(); };
jobs.lantern = async () => { const [p, c] = await open(); await at(p, 'world/0'); for (const b of ['Go on', 'Go on', "Let's go"]) await p.getByRole('button', { name: b }).click(); await p.locator('.spot.now').click(); await p.getByRole('button', { name: 'Just try' }).click(); await p.locator('h1', { hasText: 'New trick' }).waitFor(); await p.getByRole('button', { name: 'Got it' }).click(); let rid = 0; for (let i = 0; i < 5; i++) if (await one(p)) rid++; await p.locator('.lantern').first().waitFor(); const s = await saved(p); if (rid !== 1 || s.worlds[0] !== 5 || s.tale !== 1) throw Error(JSON.stringify([rid, s.worlds, s.tale])); await c.close(); };
// The challenge at the end of every world, and the end of its chapter.
for (let w = 0; w < 12; w++) jobs['challenge-' + w] = async () => {
  const [p, c] = await open(); await start(p, seed({ startRank: 3, rating: 900, worlds: Array.from({ length: 12 }, (_, i) => (i === w ? 25 : 30)) }), `world/${w}/5`); await p.getByRole('button', { name: 'I am ready' }).click(); for (let i = 0; i < 5; i++) await one(p); await p.getByRole('button', { name: w === 11 ? 'Look up!' : 'The story goes on' }).click();
  for (let i = 0, on = p.locator('.stage').getByRole('button', { name: 'Go on' }); i < 9 && (await on.count()); i++) await on.click(); if (w === 11) await p.locator('.the-end', { hasText: 'all 72 lanterns' }).waitFor(); await p.getByRole('link', { name: 'See all worlds' }).click(); await p.locator('.world-card').first().waitFor(); const s = await saved(p); if (s.worlds[w] !== 30) throw Error('lanterns ' + s.worlds); await at(p, `story/${w}`); await p.locator('.stage').waitFor(); await c.close();
};
jobs.test = async () => { const [p, c] = await open(); await at(p, 'test/egg'); await p.getByRole('button', { name: 'I am ready' }).click(); for (let i = 0; i < 8; i++) { await solveUntil(p, '.side .btn.big', 12); await p.locator('.side .btn.big').click(); await p.waitForTimeout(250); } await p.locator('h1', { hasText: 'You passed' }).waitFor(); const big = await p.locator('.guest').evaluateAll((L) => L.map((x) => x.getBoundingClientRect().width).filter((w) => w > 120)); if (big.length) throw Error('a guest fills the stage'); await at(p, 'certificate/egg'); await p.locator('.cert').waitFor(); await c.close(); };
/** A child who answers before the pieces have finished falling in, with all movement on. */
jobs.quick = async () => {
  const [p, c] = await open('block', 'no-preference'); await at(p, 'race'); await p.locator('.btn.gold').click(); await p.locator('.board.live').waitFor({ timeout: 12000 }); let n = 0;
  for (const end = Date.now() + 45000; Date.now() < end; ) { if (await p.getByText('fell over').count()) throw Error(`the race fell over after ${n} moves`); const f = await p.locator('.board.live').getAttribute('data-fen', { timeout: 2000 }).catch(() => null), u = f && key.get(short(f)); if (u) { await drive(p, u).catch(() => {}); n++; } await p.waitForTimeout(40); }
  if (n < 15) throw Error(`only ${n} moves`); await c.close();
};
jobs.race = async () => { const [p, c] = await open(); await at(p, 'race'); await p.locator('.btn.gold').click(); await p.waitForTimeout(4200); for (let i = 0; i < 25; i++) { await p.locator('.board.live').waitFor(); const u = key.get(short(await fenOf(p))); if (u) await drive(p, u); await p.waitForTimeout(500); } const t = await p.locator('.race').innerText(); if (!(parseInt(t) >= 3)) throw Error('race score ' + t); await c.close(); };
jobs.hearts = async () => { const [p, c] = await open(); await at(p, 'survival'); await p.locator('.btn.gold').click(); for (let i = 0; i < 60 && !(await p.locator('.finish').count()); i++) { await p.locator('.board.live, .finish, .side .btn.big').first().waitFor(); if (await p.locator('.finish').count()) break; const next = p.locator('.side .btn.big'); if (await next.count()) { if (!(await p.locator('.board .arrows').count())) throw Error('the right move is not shown'); await next.click(); await p.waitForTimeout(400); continue; } const f = await fenOf(p), g = new Chess(f), want = key.get(short(f)); const m = g.legal().map((x) => g.uci(x)).find((u) => { if (u === want) return false; const h = new Chess(f); h.play(u); return !gameEnd(h); }); if (m) await drive(p, m); await p.waitForTimeout(700); } await p.locator('.finish').waitFor(); await p.getByRole('button', { name: 'Look at the tricky ones' }).click(); await one(p); await c.close(); };
jobs.offline = async () => {
  const [p, c] = await open('allow'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await p.reload(); await c.setOffline(true); await p.reload();
  await p.locator('h1', { hasText: 'Robin' }).waitFor(); await at(p, 'practice'); await solveUntil(p, '.side .btn.big', 12); await at(p, 'setup/waffles'); await p.getByRole('button', { name: 'Play!' }).click(); await p.locator('.board.live').waitFor(); await drive(p, 'e2e4'); await p.waitForTimeout(3500); if ((await fenOf(p)).split(' ')[1] !== 'w') throw Error('bot did not answer offline'); await c.close();
};
jobs.safety = async () => {
  const [p, c] = await open(); const read = () => p.evaluate(() => new Promise<any>((r) => setTimeout(() => r(JSON.parse(localStorage.getItem('little-rookery')!)), 500)));
  // A lesson carries on where it was left.
  await at(p, 'lesson/rook'); await p.getByRole('button', { name: 'Got it' }).click(); await read(); await p.reload(); await p.locator('.count', { hasText: `2 / ${lessonById('rook')!.steps.length}` }).waitFor();
  // A damaged save falls back to the spare copy, and a field of the wrong kind does not break the app.
  await p.evaluate(() => { document.addEventListener('visibilitychange', () => localStorage.setItem('little-rookery', '{"v":1,"prof')); location.hash = '#/'; }); await p.reload(); await p.locator('h1', { hasText: 'Robin' }).waitFor();
  await p.evaluate(() => { document.addEventListener('visibilitychange', () => { const s = JSON.parse(localStorage.getItem('little-rookery-copy')!); Object.assign(s.profiles[0], { games: 5, days: null, badges: 'x', stars: 33 }); localStorage.setItem('little-rookery', JSON.stringify(s)); }); }); await p.reload(); await p.locator('h1', { hasText: 'Robin' }).waitFor(); await at(p, 'me'); await p.locator('.purse', { hasText: '33' }).first().waitFor();
  // The daily limit stops play, and new players then need a grown-up.
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('little-rookery')!), d = new Date(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; s.profiles[0].limit = 15; s.profiles[0].days = { [k]: { sec: 901, puzzles: 0, lessons: 0, games: 0, training: 0 } }; dispatchEvent(new StorageEvent('storage', { key: 'little-rookery', newValue: JSON.stringify(s) })); });
  await p.locator('.sheet', { hasText: 'Time for a break' }).waitFor(); await p.getByRole('button', { name: 'Bye for now' }).click(); await p.locator('.who').waitFor(); await p.getByRole('button', { name: 'Add a child' }).click(); await p.locator('.gate', { hasText: 'Please ask a grown-up' }).waitFor(); if (await p.locator('input.name').count()) throw Error('the limit can be dodged'); await c.close();
};
const seed = (o: object, active: string | null = 'test') => { const s = JSON.parse(save); Object.assign(s.profiles[0], o); s.active = active; return JSON.stringify(s); };
const start = async (p: Page, s: string, h: string) => { await p.evaluate(([x, y]) => { dispatchEvent(new StorageEvent('storage', { key: 'little-rookery', newValue: x })); location.hash = '#/' + y; }, [s, h]); await p.waitForTimeout(150 + turning); };
const active = (p: Page) => p.evaluate(() => { const a = document.activeElement as HTMLElement; return `${a.tagName} ${a.className} ${a.getAttribute('aria-label') ?? a.innerText}`.replace(/\s+/g, ' '); });
const game = (fen: string, coach = false) => ({ id: 'g', date: 1, bot: 'dot', variant: 'chess', start: fen, moves: [], me: 0, result: null, coach });
/** Children tap twice, put a second finger on the board and hold a piece while something else happens. Here with all animations, which the other jobs switch off. */
jobs.careless = async () => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' }); await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), seed({ startRank: 6, place: { id: 'values', i: 0, slips: 0, v: 3 } }));
  const p = await c.newPage(), broke: string[] = []; p.on('pageerror', (x) => broke.push(x.message)); await p.goto(URL_ + '#/lesson/values');
  const twice = async (x: number, y: number) => { await p.touchscreen.tap(x, y); await p.waitForTimeout(120); await p.touchscreen.tap(x, y); await p.waitForTimeout(700); };
  for (const n of [2, 3]) { await p.waitForTimeout(500); const r = (await btn(p, 'Got it').boundingBox())!; await twice(r.x + r.width / 2, r.y + r.height / 2); await p.locator('.count', { hasText: `${n} / ` }).waitFor(); } if (await p.locator('.option.no').count()) throw Error('the second tap answered the question');
  await at(p, 'board'); await p.locator('.board.live').waitFor(); await p.waitForTimeout(1500); const mid = (q: string) => p.evaluate((x) => { const r = document.querySelector(`[data-sq=${x}]`)!.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q);
  const [x, y] = await mid('g1'); await twice(x, y); if ((await p.locator('.board .dot').count()) !== 2) throw Error('two quick taps put the piece down again');
  // One finger drags the e-pawn while another touches the a-pawn.
  const cdp = await c.newCDPSession(p), [e2, e4, a2] = [await mid('e2'), await mid('e4'), await mid('a2')], touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...at: number[][]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
  await touch('touchStart', e2); await touch('touchMove', [e2[0], e2[1] - 30]); await touch('touchStart', [e2[0], e2[1] - 30], a2); await touch('touchMove', e4, [a2[0] + 20, a2[1] - 40]); await touch('touchEnd', e4); await touch('touchEnd'); await p.waitForTimeout(900);
  if (!(await fenOf(p)).startsWith('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP')) throw Error('the drag with two fingers ended as ' + (await fenOf(p))); const lost = await p.evaluate(() => { const b = document.querySelector('.board')!.getBoundingClientRect(), w = b.width / 8; return [...document.querySelectorAll('.board .pc')].filter((e) => { const r = e.getBoundingClientRect(), x = (r.x - b.x) / w, y = (r.y - b.y) / w; return Math.abs(x - Math.round(x)) > 0.05 || Math.abs(y - Math.round(y)) > 0.05; }).length; }); if (lost) throw Error(lost + ' pieces are not on a square');
  await at(p, 'practice/%'); await p.locator('.board.live').waitFor(); if (broke.length) throw Error(broke[0]); await c.close();
};
/** Runs through the pages while their parts are still on the way. The last one must always come. */
jobs.hurry = async () => {
  for (const gap of [0, 15, 40, 90]) for (const [to, name] of [['train', 'Training'], ['me', 'My nest'], ['play', 'Play'], ['lesson/board', 'The board']]) {
    const [p, c] = await open(); for (const h of ['learn', to, 'puzzles', to, '', to]) { await at(p, h); await p.waitForTimeout(gap); } await p.locator('h1', { hasText: name }).waitFor(); if (!(await p.title()).includes(name)) { await p.waitForTimeout(1500); if (!(await p.title()).includes(name)) throw Error('the title is ' + (await p.title())); } await c.close();
  }
};
/** One damaged player comes back from the spare copy, and a tab that slept does not show or save what is old. */
jobs.twotabs = async () => {
  const [p, c] = await open(), two = JSON.parse(save); two.profiles[0].stars = 7; two.profiles.push({ ...two.profiles[0], id: 'two', name: 'Kim', stars: 21 }); const all = JSON.stringify(two); two.profiles[1].stars = null; const damaged = JSON.stringify(two);
  await p.evaluate(([x, y]) => { addEventListener('pagehide', () => { localStorage.setItem('little-rookery', y); localStorage.setItem('little-rookery-copy', x); }); }, [all, damaged]); await p.reload(); await at(p, 'me'); await p.locator('.purse', { hasText: '7' }).first().waitFor();
  await p.evaluate(() => { location.hash = '#/'; }); const names = await p.evaluate(() => new Promise<string[]>((r) => { document.querySelector<HTMLElement>('.nav-me')?.click(); setTimeout(() => r(JSON.parse(localStorage.getItem('little-rookery-copy')!).profiles.map((x: any) => x.name + (x.stars ?? '?'))), 300); })); if (names.join() !== 'Robin7,Kim21') throw Error('the spare copy lost a player: ' + names);
  await p.evaluate((x) => { const s = JSON.parse(x); s.profiles[0].stars = 99; localStorage.setItem('little-rookery', JSON.stringify(s)); document.dispatchEvent(new Event('visibilitychange')); }, all); await p.locator('.purse', { hasText: '99' }).first().waitFor(); await c.close();
};
jobs.keyboard = async () => {
  const [p, c] = await open(); const want = async (re: RegExp, w: string) => { await p.waitForTimeout(560); const a = await active(p); if (!re.test(a)) throw Error(`${w}: focus is on ${a.slice(0, 80)}`); }; const press = async (...k: string[]) => { for (const x of k) await p.keyboard.press(x); };
  await start(p, seed({ startRank: 1 }), 'learn'); await p.locator('.knot', { hasText: 'Pawns become' }).focus(); await press('Enter'); await want(/Got it/, 'lesson'); await press('Enter'); await want(/board live/, 'next step');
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
  await start(p, seed({ games: [{ ...game('6k1/5ppp/8/8/8/8/5PPP/Q2R2K1 w - - 0 1'), moves: ['g1f1', 'h7h6'], result: 'win' }] }), 'review/g'); await p.locator('.chapters').waitFor({ timeout: 20000 }); await p.getByRole('button', { name: 'All moves' }).click(); await p.locator('.score').waitFor(); await p.getByLabel('Next move').click(); await p.getByText('You missed checkmate').first().waitFor();
  // The gym has a take-back too.
  await at(p, 'gym/q'); await p.locator('.board.live').waitFor(); const f = short(await fenOf(p)); await drive(p, 'd1d3'); await p.waitForTimeout(300); await p.locator('.board.live').waitFor(); await p.getByRole('button', { name: 'Take back' }).click(); await p.waitForTimeout(100); if (short(await fenOf(p)) !== f) throw Error('take back went wrong'); await c.close();
};
const btn = (p: Page, t: string | RegExp) => p.locator('.btn', { hasText: t }).first();
const lost = { ...game(START), bot: 'waffles', moves: 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5h4 f8e7 d2d3 d7d6 g1f3 c8g4'.split(' '), result: 'loss', reason: 'resign' };
// The story of a game: every moment is told, a missed checkmate can be found after all, and it comes back as an own puzzle.
jobs.story = async () => {
  const [p, c] = await open(); await start(p, seed({ games: [lost] }), 'review/g'); await p.locator('.chapters').waitFor({ timeout: 40000 }); await p.locator('.meanwhile', { hasText: 'Early Queen' }).waitFor(); await btn(p, 'Tell me').click(); let found = false;
  for (let i = 0; i < 4 && !(await p.locator('.takeaway').count()); i++) { const f = btn(p, 'Find something better'); if (await f.count()) { await f.click(); await p.locator('.board.live').waitFor(); if ((await fenOf(p)).startsWith('r1bqkb1r/pppp1ppp/2n2n2/4p2Q')) { await drive(p, 'h5h4'); await p.waitForTimeout(1500); await p.locator('.board.live').waitFor(); await drive(p, 'h5f7'); await p.locator('.side', { hasText: /Yes/ }).waitFor(); found = true; } } await btn(p, /Go on|And the end/).click(); await p.waitForTimeout(500); /* sooner it is a double tap */ }
  if (!found) throw Error('the missed checkmate is not in the story'); if ((await p.locator('.takeaway').count()) < 2) throw Error('no ending'); await p.waitForTimeout(3000); const s = await saved(p); if (!s.mine.some((x: any) => x.ok[0] === 'h5f7')) throw Error('no puzzle was kept: ' + JSON.stringify(s.mine));
  await at(p, 'again'); for (let i = 0; i < s.mine.length; i++) { await p.locator('.board.live').waitFor(); const f = await fenOf(p), m = s.mine.find((x: any) => x.fen.split(' ')[0] === f.split(' ')[0]); await drive(p, m.ok[0]); await btn(p, /Next|Done/).click(); await p.waitForTimeout(200); } if ((await saved(p)).mine.some((x: any) => !x.done)) throw Error('own puzzles are not ticked off'); await c.close();
};
// Hints come in steps, the opening has its name on the table, and the friend talks.
jobs.helper = async () => {
  const [p, c] = await open(); await start(p, seed({ current: { ...game(START, true), moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5'.split(' ') } }), 'game'); await p.locator('.board.live').waitFor(); await p.locator('.optag', { hasText: 'Italian' }).click(); await p.locator('.sheet .board').waitFor(); await p.keyboard.press('Escape'); if (!(await p.locator('.says').innerText()).trim()) throw Error('the friend is silent');
  const T = new Set<string>(); for (let i = 0; i < 3; i++) { await p.locator('.playing .btn', { hasText: /Hint|More help|The move/ }).first().click(); await p.waitForTimeout(1200); T.add((await p.locator('.coach .bubble p').first().innerText()).trim()); } if (T.size < 3) throw Error('hints repeat: ' + [...T].join(' | ')); if (!(await p.locator('.board .arrows').count())) throw Error('the last hint shows no arrow'); await c.close();
};
jobs.openings = async () => { const [p, c] = await open(); await start(p, seed({ opens: { italian: 2 } }), 'openings'); await p.locator('.open-card.met').click(); await btn(p, 'Show me how').click(); await btn(p, 'Got it').click(); await at(p, 'openings'); await p.locator('.open-card.met').click(); await btn(p, 'Play it against').click(); await p.locator('.board.live').waitFor(); if ((await p.locator('.moves > span').count()) < 1 && short(await fenOf(p)) === short(START)) throw Error('the opening is not on the board'); await c.close(); };
// Every level of the board games is played with the right answers.
for (const kind of Object.keys(LEVELS)) if (kind !== 'tour') jobs['rounds-' + kind] = async () => {
  const [p, c] = await open(); await at(p, 'vision/' + kind); for (let lv = 1; lv <= LEVELS[kind]; lv++) {
    await at(p, 'train'); await at(p, 'vision/' + kind); await p.locator('.levels button').nth(lv - 1).click(); await btn(p, 'Start').click(); await p.waitForTimeout(turning); for (let k = 0; k < 6; k++) {
      await p.locator('.side .bubble p').first().waitFor(); const f = await fenOf(p), g = new Chess(f), text = await p.locator('.side .bubble p').first().innerText();
      if (await p.locator('.answers').count()) { const O = p.locator('.answers button'); for (let i = 0; i < 4 && !(await p.locator('.option.yes').count()); i++) await O.nth(i).click(); }
      else if (kind === 'memory') { await p.waitForTimeout(470); /* right where Next was: a second tap at once would count as a double tap, see oneTap in ui/common.tsx */ await btn(p, 'I know it').click(); for (let i = 0; i <= lv; i++) { const [, col, n] = /the (white|black) (\w+)/.exec(await p.locator('.side .bubble p').first().innerText())!, want = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'].indexOf(n) + (col === 'black' ? 8 : 0); await p.locator(`[data-sq=${sqName([...g.b].indexOf(want))}]`).first().click({ force: true }); } }
      else if (kind === 'blind') { let q = /stands on (\w\d)/.exec(text)?.[1] ?? sqName([...g.b].findIndex((x) => x)); let s = sqOf(q); for (const [, n, d] of text.matchAll(/(\d) (up|down|left|right)/g)) s += +n * { up: 8, down: -8, left: -1, right: 1 }[d]!; await p.locator(`[data-sq=${sqName(s)}]`).first().click({ force: true }); }
      else { const a = [...g.b].findIndex((x) => x && x < 8), me = g.b[a], foes = [...g.b.keys()].filter((s) => g.b[s] > 8); let P: number[];
        if (kind === 'snack') P = [a, ...feasts(me, a, foes)[0]]; else { P = []; const to = sqOf((await p.locator('[data-sq]:has(.star)').first().getAttribute('data-sq'))!), from = new Map([[a, -1]]); let Q = [a]; const safe = (s: number) => { const h = new Chess(f); h.b[a] = 0; h.b[s] = me; return !seen(h.fen(), s).length; }; while (Q.length) { const N: number[] = []; for (const s of Q) for (const t of goes(me, s, new Set(foes))) if (!from.has(t) && safe(t)) { from.set(t, s); N.push(t); } Q = N; } for (let s = to; s >= 0; s = from.get(s)!) P.unshift(s); }
        for (let i = 1; i < P.length; i++) { await drive(p, sqName(P[i - 1]) + sqName(P[i])); await p.waitForTimeout(60); } }
      await btn(p, 'Next').click();
    } await p.locator('.finish').waitFor();
  } await c.close();
};
jobs.tour = async () => { const [p, c] = await open(); await at(p, 'vision/tour'); await btn(p, 'Start').click(); await p.locator('.hopto').first().click(); await btn(p, 'Take back').click(); for (let i = 0; i < 40 && !(await btn(p, 'Bigger board').count()); i++) { await btn(p, 'Hint').click(); await p.locator('.tour .hint-sq').click(); } await btn(p, 'Bigger board').waitFor(); if ((await saved(p)).vision.tour !== 1) throw Error('the tour is not saved'); await c.close(); };
jobs.quiet = async () => { const [p, c] = await open(); await at(p, 'vision/colour'); await btn(p, 'Start').click(); for (let i = 0; i < 10; i++) { const s = sqOf(await p.locator('.bigsq').innerText()); await p.locator((s >> 3) + (s & 7) & 1 ? '.lightdark.l' : '.lightdark.d').click(); } await p.locator('h1', { hasText: 'Ten found' }).waitFor(); await c.close(); };
jobs.words = async () => { const [p, c] = await open(); await start(p, seed({ lessons: { fork: 3 } }), 'words'); await btn2(p, 'From my lessons').click(); await p.locator('.words button', { hasText: 'Fork' }).click(); await p.locator('.sheet .board').waitFor(); await p.keyboard.press('Escape'); await p.fill('input[type=search]', 'zug'); await p.locator('.words button').first().click(); await p.locator('.sheet h2', { hasText: 'Zugzwang' }).waitFor(); await p.getByText('You will learn more').waitFor(); if ((await saved(p)).words.length !== 2) throw Error('words are not counted'); await c.close(); };
const btn2 = (p: Page, t: string) => p.locator('.chips button', { hasText: t }).first();
jobs.board = async () => { const [p, c] = await open(); await at(p, 'board'); await p.locator('.toggle').click(); await p.getByText('My idea for White').first().waitFor(); await drive(p, 'd2d4'); await p.getByText('My idea for Black').first().waitFor(); await btn(p, 'Open').click(); await p.locator('.saved button', { hasText: 'Rook ending' }).click(); await btn(p, 'Play from here').click(); await p.locator('.pals button').first().click(); await p.locator('.playing .board.live').waitFor(); if (!(await fenOf(p)).startsWith('4k3/pp3ppp')) throw Error('another position came up'); await c.close(); };
jobs.demo = async () => { const [p, c] = await open(); await at(p, 'gym/qclose'); await btn(p, 'Show me how').click(); await p.getByText('Your turn!').waitFor({ timeout: 20000 }); for (let i = 0; i < 3; i++) { await btn(p, i ? 'More help' : 'Hint').click(); await p.waitForTimeout(900); } if (!(await p.locator('.board .arrows').count())) throw Error('the last hint shows no arrow'); await c.close(); };
// Nothing may stick out on the smallest phone.
jobs.small = async () => {
  const c = await b.newContext({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block', reducedMotion: 'reduce', isMobile: true, hasTouch: true }); await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), seed({ games: [lost], opens: { italian: 1 }, current: { ...game(START, true), bot: 'quill', moves: ['e2e4', 'e7e5'] } })); const p = await c.newPage(); p.setDefaultTimeout(30000); await p.goto(URL_); const wide: string[] = [];
  const look = async (n: string) => { const o = await p.evaluate(() => { const w = innerWidth, L = [...document.querySelectorAll<HTMLElement>('main *, .sheet *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && !e.closest('.moves, .board, .chapters, .bar, svg, .confetti, .view, .t-fly'); }); return L.slice(0, 2).map((e) => `${e.tagName}.${e.className}`.slice(0, 60)); }); if (o.length) wide.push(`${n}: ${o.join(', ')}`); };
  for (const r of ['play', 'friend/quill', 'friend/dot', 'shop', 'setup/quill', 'games', 'openings', 'train', 'train/gym', 'words', 'board', 'game', 'gym/q', 'again', ...[...Object.keys(LEVELS), 'find', 'danger'].map((k) => 'vision/' + k)]) { await at(p, r); await p.waitForTimeout(350); await look(r); const s = btn(p, 'Start'); if (r.startsWith('vision') && (await s.count())) { await s.click(); await p.waitForTimeout(250); await look(r + ' playing'); } }
  await at(p, 'review/g'); await p.locator('.chapters').waitFor({ timeout: 60000 }); await look('story'); if (wide.length) throw Error(wide.join('; ')); await c.close();
};
/** On a tablet and a laptop the whole board can be seen, and it is as big as there is room for. */
jobs.fit = async () => {
  const wrong: string[] = []; for (const [width, height] of [[1366, 768], [1180, 820], [820, 1180], [844, 390]]) {
    const [p, c] = await open(); await p.setViewportSize({ width, height }); await start(p, seed({ current: game(START, true), startRank: 1 }), 'learn');
    for (const r of ['race', 'survival', 'game', 'practice', 'gym/q', 'openings/italian', 'lesson/board', 'world/0/0']) {
      await at(p, r); if (r === 'race' || r === 'survival') await p.locator('.btn.gold').click(); await p.locator('main .board').first().waitFor(); await p.waitForTimeout(250);
      const [w, b] = await p.evaluate(() => { const x = document.querySelector('main .board')!.getBoundingClientRect(); return [x.width, x.bottom]; }); if (b > height + 1 || w < Math.min(width, height) * 0.62) wrong.push(`${r} at ${width}x${height}: ${Math.round(w)} wide, ends at ${Math.round(b)}`);
    } await c.close();
  } if (wrong.length) throw Error(wrong.join('; '));
};
/** The helper stands big beside the board, covers nothing and is covered by nothing, and is the same one from step to step. A friend sits behind the board with both hands on it. */
jobs.stage = async () => {
  const wrong: string[] = []; for (const [width, height, helper, friend] of [[412, 880, 130, 140], [390, 844, 130, 140], [360, 640, 64, 120], [320, 568, 60, 120], [820, 1180, 180, 190], [1280, 800, 150, 155]]) {
    const [p, c] = await open(); await p.setViewportSize({ width, height }); await start(p, seed({ current: { ...game(START, true), moves: ['e2e4', 'e7e5'] }, startRank: 1, place: { id: 'rook', i: 1, slips: 0, v: 3 } }), 'learn'); await p.evaluate('window.__name = (f) => f'); // tsx gives names to the functions below
    for (const r of ['game', 'practice', 'world/0/0', 'gym/q', 'lesson/rook']) {
      await at(p, r); await p.locator('main .side .rig').first().waitFor(); await p.waitForTimeout(500);
      const bad = await p.evaluate(([big, far]) => {
        const R = (e: Element) => e.getBoundingClientRect(), hit = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2, out: string[] = [], one = (s: string) => document.querySelector('main ' + s);
        const board = R(one('.board')!), rig = one('.troupe .rig'), words = one('.side .bubble'), parts = [...document.querySelectorAll('main .side :is(.btn, .bubble)')].filter((e) => R(e).width);
        if (!rig || R(rig).width < big) out.push(`the helper is ${rig ? Math.round(R(rig).width) : 'not there'}`); if (rig && hit(R(rig), board)) out.push('the helper stands on the board');
        for (const e of parts) { if (hit(R(e), board)) out.push('something covers the board: ' + e.className); if (words && e !== words && !words.contains(e) && hit(R(e), R(words))) out.push('a button covers the words'); if (R(e).right > innerWidth + 1) out.push('off the screen: ' + e.className); }
        if (location.hash === '#/game') { const f = one('.seat .rig'); if (!f || R(f).width < far) out.push(`the friend is ${f ? Math.round(R(f).width) : 'not there'}`); if (document.querySelectorAll('main .seat .paw').length !== 2) out.push('no hands on the board'); } return out;
      }, [helper, friend]); if (bad.length) wrong.push(`${r} at ${width}x${height}: ${[...new Set(bad)].join(', ')}`);
    }
    // One step on: it is still the same drawing.
    if (width === 412) { await p.evaluate(() => { (document.querySelector('.troupe .rig') as any).mine = true; }); await btn(p, 'Hint').click(); await p.locator('main .side .q').waitFor(); await at(p, 'practice'); await p.locator('main .solver .troupe .rig').waitFor(); if (!(await p.evaluate(() => (document.querySelector('.troupe .rig') as any).mine))) wrong.push('the helper was exchanged'); }
    await c.close();
  } if (wrong.length) throw Error(wrong.join('; '));
};
/** A won game: the nests, the crown of a first win, and the stars and gems that were really earned. */
jobs.won = async () => {
  const [p, c] = await open(); await start(p, seed({ stars: 0, gems: 0, current: { ...game('7k/p7/5KQ1/8/8/8/8/R7 w - - 0 1'), moves: ['a1b1', 'a7a6', 'b1a1', 'a6a5'] } }), 'game'); await drive(p, 'g6g7'); await p.locator('.perch.high .crowned').waitFor(); await p.waitForTimeout(turning * 6); /* they are counted out one by one */ const [stars, gems] = (await p.locator('.loot > :not(.sr)').allInnerTexts()).map(Number), s = await saved(p);
  if (stars !== s.stars || gems + 5 * Object.keys(s.badges).length !== s.gems) throw Error(`shown ${stars} and ${gems}, saved ${s.stars} and ${s.gems}`); await c.close();
};
/** With movement the figures are painted on canvases, see anim/ink.ts. On every page somebody has to be on them, also after a change of clothes. And the styles of a page come after the general ones. */
jobs.painted = async () => {
  const c = await b.newContext({ viewport: { width: 412, height: 880 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }); await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), seed({ stars: 400, gems: 90 })); const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (x) => bad.push('painted: ' + x));
  const look = (where: string, least = 1) => p.waitForFunction(({ least }) => { const all = [...document.querySelectorAll('.rig[data-ink] canvas')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 40 && r.top < innerHeight && r.bottom > 0; }) as HTMLCanvasElement[]; if (all.length < least) return false;
    return all.every((e) => { const t = document.createElement('canvas'); t.width = t.height = 40; const g = t.getContext('2d')!; g.drawImage(e, 0, 0, 40, 40); let n = 0; for (const [i, v] of g.getImageData(0, 0, 40, 40).data.entries()) if (i % 4 === 3 && v > 100) n++; return n > 120; }); }, { least }, { timeout: 7000 }).catch(() => { throw Error('nobody is painted: ' + where); });
  await p.goto(URL_); for (const r of ['', 'learn', 'puzzles', 'worlds', 'play', 'friend/ziggy', 'setup/ziggy', 'train', 'me', 'who', 'lesson/fork']) { await at(p, r); await p.waitForTimeout(600); await look('/' + r); }
  await at(p, 'shop'); await look('/shop', 2); for (const n of ['Cap', 'Party hat']) { await p.getByText(n, { exact: true }).first().click(); await p.waitForTimeout(2600); await look('a new hat: ' + n, 2); }
  await at(p, 'puzzles'); await p.locator('.puzzle-place').waitFor(); if ((await p.locator('.puzzle-place').evaluate((e) => getComputedStyle(e).paddingLeft)) !== '0px') throw Error('the general styles win over those of the page'); await c.close();
};
/** Things move while they are pressed: what the finger came down on is what counts, once, and a double tap does nothing to what has just appeared. */
jobs.taps = async () => {
  const [p, c] = await open(); await at(p, 'setup/dot'); const card = p.locator('.modepick'), sheets = () => p.locator('.sheet').count(), r = (await (await card.elementHandle())!.boundingBox())!, x = r.x + r.width / 2, y = r.y + r.height / 2;
  await p.evaluate(() => { const e = document.querySelector<HTMLElement>('.modepick')!; e.addEventListener('pointerdown', () => { e.style.transform = 'translateY(260px)'; }); e.addEventListener('click', () => { e.dataset.n = String(+(e.dataset.n ?? 0) + 1); }); });
  await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); await p.locator('.sheet').waitFor(); if ((await card.getAttribute('data-n')) !== '1') throw Error('a thing that moved away was not pressed once');
  await btn(p, 'This one').click(); await p.waitForTimeout(500); await p.evaluate(() => { document.querySelector<HTMLElement>('.modepick')!.style.transform = ''; }); if (await sheets()) throw Error('the sheet stays');
  await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(40); await p.mouse.move(x, y + 200, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(300); if (await sheets()) throw Error('a finger that slid off pressed something');
  await c.close();
  const [q, d] = await open(); await at(q, 'setup/dot'); await q.locator('.modepick').waitFor(); await q.waitForTimeout(500); const b2 = (await q.locator('.modepick').boundingBox())!; for (let i = 0; i < 2; i++) { await q.mouse.click(b2.x + 9, b2.y + 9); await q.waitForTimeout(70); } await q.waitForTimeout(400); if ((await q.locator('.sheet').count()) !== 1) throw Error('the second half of a double tap closed the sheet'); await d.close();
};
/** A challenge, from the page of the friend to the token. A finished world leaves its treasure, once. The last tale ends with a present. */
jobs.friend = async () => {
  const mate = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6']; const [p, c] = await open(); await start(p, seed({ lessons: { setup: 3 }, worlds: [30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], current: { ...game(START), moves: mate, bot: 'dot', dare: 'dot3' }, tokens: { dot1: 1, dot2: 1, dot4: 1 }, friends: { dot: 15 } }), 'friend/dot');
  await p.locator('.dare', { hasText: 'Seven spots' }).click(); await btn(p, 'Play it again').click(); await p.getByText('is not finished').waitFor(); await p.getByRole('link', { name: 'Finish the old one' }).click(); await p.locator('.dare-tag', { hasText: 'Queen in a bubble' }).click(); await p.locator('.needs li').nth(1).waitFor(); await btn(p, 'Keep playing').click();
  await drive(p, 'h5f7'); await p.locator('.dare-end.yes', { hasText: 'a drop of dew' }).waitFor(); await p.locator('.tells-link').click(); await p.locator('.tales .untold').click(); await btn(p, 'Skip').click(); await btn(p, 'Put it on').click(); await btn(p, 'Lovely!').click(); await p.locator('.keepsake.got').waitFor(); let s = await saved(p); if (!s.tokens.dot3 || s.outfit.hat !== 'feelers' || !s.owned.includes('hat:feelers')) throw Error('the token or the present is not there');
  await at(p, 'play'); await p.locator('.sheet', { hasText: 'Acorn cap' }).waitFor({ timeout: 15000 }); /* it lets two notes about badges finish first */ await btn(p, 'Later').click(); await p.waitForTimeout(400); s = await saved(p); if (!s.owned.includes('hat:acorn')) throw Error('the treasure is not kept'); await at(p, ''); await p.waitForTimeout(1500); if (await p.locator('.sheet').count()) throw Error('the treasure comes twice');
  await at(p, 'friend/dot'); await p.locator('.dare', { hasText: 'Pip takes a nap' }).click(); await btn(p, 'Play it again').click(); await p.waitForTimeout(turning); await drive(p, 'e2e4'); await p.locator('.moves span').nth(1).waitFor(); if (await p.locator('.tools', { hasText: 'Hint' }).count()) throw Error('Pip does not sleep'); await c.close();
};
/** The report for the parents opens what it talks about, for the right child. */
jobs.parents = async () => {
  const [p, c] = await open(); const x = JSON.parse(seed({ tried: 30, solved: 20, themes: { j: [1, 8], e: [9, 10] }, mine: [{ id: 'g', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', ok: ['d1d8'], ask: 'Look!', tell: 'Checkmate!', bot: 'ziggy', date: Date.now() }] })); x.profiles.push({ ...x.profiles[0], id: 'b', name: 'Wren', mine: [], themes: {} }); await start(p, JSON.stringify(x), 'grownups');
  const gate = async () => { const [, a, d] = /(\d+) × (\d+)/.exec(await p.locator('.gate').innerText())!; await p.fill('.gate input', String(+a * +d)); await p.locator('.gate .btn').click(); }; await gate(); await p.locator('.report', { hasText: 'Back-row mates' }).waitFor(); await p.locator('.report .diagram').waitFor(); await p.locator('.child', { hasText: 'Wren' }).click(); await p.locator('.report', { hasText: 'How Wren is doing' }).locator('.tips a').last().click(); await p.waitForTimeout(500);
  if (JSON.parse((await p.evaluate(() => localStorage.getItem('little-rookery')))!).active !== 'b') throw Error('opened for the wrong child'); await at(p, 'grownups'); await gate(); await p.locator('.child', { hasText: 'Robin' }).click(); await p.locator('.tips a').first().click(); await p.locator('.board').waitFor(); await c.close();
};
/** Two children on one device: the app asks who is there, and what one of them does or sets stays with that child. */
jobs.players = async () => {
  const c = await b.newContext({ viewport: { width: 412, height: 880 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (x) => bad.push('page error: ' + x.message));
  const x = JSON.parse(save); x.limit = 30; x.profiles[0].stars = 40; x.profiles.push({ ...x.profiles[0], id: 'b', name: 'Wren', stars: 5 }); await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), JSON.stringify(x)); const all = async () => { await p.waitForTimeout(500); return p.evaluate(() => JSON.parse(localStorage.getItem('little-rookery')!)); }, hello = (n: string) => p.locator('h1', { hasText: n }).waitFor(), who = (n: string) => p.locator('.who button', { hasText: n }).click();
  // Opened with a link: the one who was playing goes on there, the other one starts at home. Loading the page again does not ask.
  await p.goto(URL_ + '#/play'); await who('Robin'); await p.locator('.tabs .on', { hasText: 'Play' }).waitFor(); await p.reload(); await p.locator('.tabs .on', { hasText: 'Play' }).waitFor(); await at(p, ''); await hello('Robin');
  await p.locator('.player-chip').click(); await p.locator('.who .now', { hasText: 'Robin' }).waitFor(); await who('Wren'); await hello('Wren'); await p.reload(); await hello('Wren');
  // The limit that all shared is now one for each. A grown-up changes one of them, and adds a child.
  const gate = async () => { const [, a, d] = /(\d+) × (\d+)/.exec(await p.locator('.gate').innerText())!; await p.fill('.gate input', String(+a * +d)); await p.locator('.gate .btn').click(); };
  await at(p, 'grownups'); await gate(); await p.locator('.child', { hasText: 'Robin' }).click(); await p.locator('h2', { hasText: 'Settings for Robin' }).waitFor(); await p.locator('.field', { hasText: 'Play time' }).locator('select').selectOption('60'); await p.locator('.toggle', { hasText: 'Letters and numbers' }).click(); let s = await all(); if (s.profiles[0].limit !== 60 || s.profiles[1].limit !== 30 || s.profiles[0].set.coords !== false || s.profiles[1].set.coords !== true || s.active !== 'b') throw Error('settings are shared: ' + JSON.stringify(s.profiles.map((q: any) => [q.limit, q.set])));
  await at(p, ''); await p.locator('.player-chip').click(); await p.getByRole('button', { name: 'Add a child' }).click(); await gate(); await p.fill('input.name', 'Lark'); await p.getByRole('button', { name: 'Next' }).click(); if (await p.getByText('No, I can read').count()) await p.getByText('No, I can read').click(); await p.getByText('I know how the pieces move').click(); await hello('Lark'); s = await all(); if (s.profiles.length !== 3 || s.profiles[2].limit !== 30 || s.profiles[2].startRank !== 1 || s.profiles[0].stars !== 40 || s.profiles[1].stars !== 5) throw Error('the new child is not right');
  // The next time the app is opened, or after a long pause, it asks again.
  await p.evaluate(`{ let away = true; const now = Date.now(), tell = () => document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { configurable: true, get: () => away }); tell(); Date.now = () => now + 31 * 60000; away = false; tell(); }`); await p.locator('h1', { hasText: 'Who is playing?' }).waitFor();
  const q = await c.newPage(); await q.goto(URL_); await q.locator('h1', { hasText: 'Who is playing?' }).waitFor(); if (await q.locator('.who button').count() !== 4) throw Error('not everybody is there'); await c.close();
};
jobs.days = async () => {
  // A day has five million pictures. This is about dates, so nobody moves here.
  const c = await b.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' }); const p = await c.newPage(); p.setDefaultTimeout(9000); await p.clock.install({ time: new Date(2026, 2, 28, 23, 50) }); const day = { sec: 9, puzzles: 5, lessons: 1, games: 0, training: 0 };
  await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), seed({ days: { '2026-03-27': day, '2026-03-28': day } })); await p.goto(URL_);
  await p.locator('.facts', { hasText: '2 days' }).waitFor(); await p.getByRole('button', { name: 'Hatch it' }).click(); await p.getByRole('button', { name: 'Save them' }).click(); await p.getByText('Hatched!').waitFor();
  await p.clock.runFor(15 * 60000); await p.getByText('Do 2 more').waitFor(); await p.locator('.facts', { hasText: '2 days' }).waitFor(); await p.clock.runFor(24 * 3600000); if (await p.locator('.facts', { hasText: 'day' }).count()) throw Error('streak should have ended'); await c.close();
};
jobs.backup = async () => {
  const [p, c] = await open(); await at(p, 'grownups'); const [, x, y] = /(\d+) × (\d+)/.exec(await p.locator('.gate').innerText())!; await p.fill('.gate input', String(+x * +y)); await p.locator('.gate .btn').click();
  const evil = { v: 1, limit: 'x', extra: null, profiles: [{ id: 'q', name: 'Wren', stars: 12, outfit: { body: 5 }, set: {}, bots: { dot: 7 }, themes: { e: 1 }, days: { x: 1 }, startRank: 99, current: { id: 'c', start: 'zz', moves: [] }, positions: [{ name: 'p', fen: 'bad' }], games: [{ id: 'a', start: 'junk', moves: [], me: 0 }] }] };
  for (const [t, ok] of [['hello', 0], ['null', 0], ['{"v":1,"profiles":[{}]}', 0], [JSON.stringify(evil), 1]] as const) { await p.setInputFiles('input[type=file]', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(t) }); await p.waitForTimeout(150); const r = p.locator('.sheet .danger'); if (await r.count()) await r.click(); await p.locator('.note', { hasText: ok ? 'Backup opened' : /not a Little Rookery|could not be opened/ }).waitFor(); }
  await at(p, ''); await p.locator('.who button').first().click(); for (const r of ['', 'learn', 'play', 'games', 'game', 'train', 'board', 'me', 'themes', 'riddles', 'worlds', 'story', 'missed', 'survival']) { await at(p, r); await p.waitForTimeout(120); if (await p.getByText('fell over').count()) throw Error('broken screen: ' + r); } await c.close();
};
const list = Object.entries(jobs).filter(([n]) => !only.length || only.some((o) => n.startsWith(o)));
await Promise.all(Array.from({ length: +(process.env.AT_ONCE ?? 6) }, async () => { for (let j = list.shift(); j; j = list.shift()) try { await j[1](); good.push(j[0]); } catch (x) { bad.push(`${j[0]}: ${String((x as Error).message).split('\n')[0]}`); if (process.env.AT_ONCE === '1') for (const c of b.contexts()) { for (const p of c.pages()) bad.push('   on the screen: ' + (await p.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300)); await c.close(); } } }));
await b.close(); console.log(`${good.length} passed`); console.log(bad.join('\n') || 'PASS'); process.exit(bad.length ? 1 : 0);
