/** Restless fingers on the free board: taps, drags, drops outside, a second finger, steps back and forward and a turned board, all of it while pieces are still on their way.
    Afterwards every piece stands on the square where the position has it, and nothing is left over from any movement. URL=... CHROME=... [CALM=1] [SEED=n] npx tsx tests/board.e2e.ts [rounds] */
import { chromium, type Page } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { Chess } from '../src/core/chess';
const URL_ = process.env.URL ?? 'http://localhost:4173/little-rookery/', ROUNDS = Number(process.argv[2] ?? 6); let seed = Number(process.env.SEED ?? 7);
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)], sq = () => 'abcdefgh'[Math.floor(rnd() * 8)] + (1 + Math.floor(rnd() * 8));
const b = await chromium.launch({ executablePath: process.env.CHROME }), c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' }); let failed = 0;
const save = JSON.parse(readFileSync('tests/old-saves.json', 'utf8')).older; save.active = save.profiles[0].id; await c.addInitScript((s) => localStorage.getItem('little-rookery') || localStorage.setItem('little-rookery', s), JSON.stringify(save));
const p = await c.newPage(), broke: string[] = []; p.on('pageerror', (x) => broke.push(x.message));
/** What is on the screen, read from where the pieces are drawn, and what should be there. */
async function wrong(p: Page) {
  const s = await p.evaluate(() => {
    const B = document.querySelector('.board')!, r = B.getBoundingClientRect(), w = r.width / 8, flip = B.querySelector('[data-sq]')!.getAttribute('data-sq') === 'h1', out: string[] = [], odd: string[] = [];
    for (const e of B.querySelectorAll<HTMLElement>('.pc[data-k]')) { const q = e.getBoundingClientRect(), x = (q.x - r.x) / w, y = (q.y - r.y) / w; if (Math.abs(x - Math.round(x)) > 0.03 || Math.abs(y - Math.round(y)) > 0.03) odd.push(`${e.style.transform} is between squares`); const f = flip ? 7 - Math.round(x) : Math.round(x), k = flip ? Math.round(y) : 7 - Math.round(y); out.push('abcdefgh'[f] + (k + 1)); const bd = e.querySelector<HTMLElement>('.bd')!; if (bd.style.transform || (e.children[0] as HTMLElement).style.transform) odd.push('a hand is still in it'); if (e.style.zIndex) odd.push('it still flies above the others'); if (e.classList.contains('held')) odd.push('it is still held'); }
    if (B.querySelector('.ghost')) odd.push('a taken piece is still there'); return { fen: (B as HTMLElement).dataset.fen!, out: out.sort(), odd };
  });
  const g = new Chess(s.fen), want = [...g.b].map((x, i) => (x ? 'abcdefgh'[i & 7] + ((i >> 3) + 1) : '')).filter(Boolean).sort(); if (want.join() !== s.out.join()) s.odd.push(`shown ${s.out.filter((x) => !want.includes(x))}, missing ${want.filter((x) => !s.out.includes(x))}, position ${s.fen}`); return s.odd;
}
const cdp = await c.newCDPSession(p), touch = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...at: number[][]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
const mid = (s: string) => p.evaluate((x) => { const r = document.querySelector(`[data-sq=${x}]`)!.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s), legal = async () => { const g = new Chess((await p.getAttribute('.board', 'data-fen'))!); return g.legal().map((m) => g.uci(m)); };
for (let k = 0; k < ROUNDS; k++) {
  await p.goto(URL_ + '#/board'); await p.reload(); await p.locator('.board.live').waitFor(); await p.waitForTimeout(pick([0, 80, 400])); const did: string[] = [];
  for (let i = 0; i < 34; i++) {
    const L = await legal(), u = L.length && rnd() < 0.75 ? pick(L) : sq() + sq(), [A, Z] = [await mid(u.slice(0, 2)), await mid(u.slice(2, 4))], how = pick(['tap', 'tap', 'drag', 'drag', 'drag', 'out', 'two', 'cancel', 'step', 'turn', 'stray', 'mid']); did.push(`${how} ${u}`);
    if (how === 'tap') { await p.touchscreen.tap(A[0], A[1]); if (rnd() < 0.5) await p.waitForTimeout(rnd() * 120); await p.touchscreen.tap(Z[0], Z[1]); }
    else if (how === 'step') await p.evaluate((s) => document.querySelector<HTMLElement>(`.steps [aria-label="${s}"]:not([disabled])`)?.click(), pick(['Back one move', 'Next move', 'Start']));
    else if (how === 'turn') { if (rnd() < 0.4) await p.locator('[aria-label="Turn the board"]').click(); }
    else if (how === 'stray') { const s = await mid(sq()); await p.touchscreen.tap(s[0], s[1]); }
    else {
      await touch('touchStart', A); const n = 2 + Math.floor(rnd() * 5); for (let j = 1; j <= n; j++) await touch('touchMove', [A[0] + ((Z[0] - A[0]) * j) / n, A[1] + ((Z[1] - A[1]) * j) / n]);
      // While the piece hangs in the hand, the board is set back or turned.
      if (how === 'mid') await p.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), pick(['.steps [aria-label="Back one move"]:not([disabled])', '[aria-label="Turn the board"]']));
      if (how === 'out') await touch('touchMove', [Z[0], 830]); if (how === 'two') { const s = await mid(sq()); await touch('touchStart', Z, s); await touch('touchMove', Z, [s[0] + 30, s[1] + 20]); await touch('touchEnd', Z); }
      await touch(how === 'cancel' ? 'touchCancel' : 'touchEnd');
    }
    const box = p.locator('.promo-box button'); if (await box.count()) { if (rnd() < 0.7) await box.nth(Math.floor(rnd() * 4)).click({ force: true, timeout: 2000 }).catch(() => {}); else await p.keyboard.press('Escape'); }
    if (rnd() < 0.3) await p.waitForTimeout(rnd() * 500);
  }
  await p.waitForTimeout(2600); const odd = await wrong(p); if (odd.length || broke.length) { failed++; console.log('✗ round', k, 'seed', seed, odd.slice(0, 3), broke.slice(0, 2), did.slice(-6)); }
}
await b.close(); console.log(`restless fingers: ${ROUNDS} rounds of 34, problems ${failed}`); process.exit(failed ? 1 : 0);
