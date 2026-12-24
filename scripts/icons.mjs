// Renders the PNG app icons from the SVG. Needs Chrome.
import { chromium } from 'playwright-core'; import { readFileSync } from 'node:fs';
const svg = readFileSync('public/icons/icon.svg', 'utf8'), b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [n, s, m] of [['icon-192', 192, 'round'], ['icon-512', 512, 'round'], ['mask-512', 512, 'mask'], ['apple', 180, 'full']]) {
  const p = await b.newPage({ viewport: { width: s, height: s } }); const inner = m === 'round' ? svg : svg.replace('rx="14"', '');
  await p.setContent(`<style>*{margin:0}body{background:${m === 'round' ? 'transparent' : '#1f6f66'};display:grid;place-items:center;height:100vh}svg{width:${m === 'mask' ? 78 : 100}%}</style>${inner}`); await p.screenshot({ path: `public/icons/${n}.png`, omitBackground: true }); await p.close();
}
await b.close();
