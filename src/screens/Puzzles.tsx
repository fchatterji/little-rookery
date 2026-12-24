import { useEffect, useRef, useState } from 'preact/hooks';
import { WORLDS, Spot, Backdrop } from '../content/worlds';
import { THEMES } from '../content/themes';
import { BOTS, botById } from '../content/bots';
import { Btn, Pip, Bar, Top, Confetti, Loading, Trouble, Say, useLoad, go } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, Critter } from '../ui/critters';
import { Solver } from '../ui/Solver';
import { worldPuzzles, pickPuzzle, dailyPuzzle, byId, kindOf, type Puzzle } from '../core/library';
import { worldOpen, currentWorld, nextUp, eggReady, meet, practiceAim, newRating, heartsAim, raceAim, raceSecs, raceRival, RACE } from '../core/pace';
import { Say as Show } from './Learn';
import { sfx } from '../core/sound';
import { useMe, me, update, reward, log, today, streak } from '../state/store';

/** Shared bookkeeping for one finished library puzzle. Returns the rating change. */
function score(z: Puzzle, clean: boolean): number {
  let d = 0;
  update((p) => {
    p.tried++; if (clean) p.solved++; log(p, 'puzzles');
    for (const c of z.themes) if (c !== 'z') { const t = (p.themes[c] ??= [0, 0]); t[1]++; if (clean) t[0]++; }
    p.seen = [...p.seen.filter((x) => x !== z.id), z.id].slice(-400);
    p.missed = clean ? p.missed.filter((x) => x !== z.id) : [z.id, ...p.missed.filter((x) => x !== z.id)].slice(0, 60);
    const n = newRating(p, z.rating, clean); d = n - p.rating; p.rating = n;
    reward(p, clean ? 1 : 0, clean ? 1 : 0);
  });
  return d;
}

export function Puzzles() {
  const p = useMe(), w = currentWorld(p), day = today();
  return (
    <main class="page"><Top title="Puzzles" read />
      <a class="hero world" href="#/worlds"><Backdrop w={w} class="hero-bg" lit={p.worlds[w] / 30} /><div><small>Lantern Journey</small><h2>{WORLDS[w].name}</h2><p>{p.worlds[w] % 5 || !p.worlds[w] ? 'Solve puzzles to light the lanterns.' : 'A new lantern is waiting.'}</p><span class="btn gold"><span>{p.worlds.some((x) => x) ? 'Keep going' : 'Start the journey'}</span></span></div><Spot w={w} i={Math.min(5, Math.floor(p.worlds[w] / 5))} lit size={150} /></a>
      <div class="cards">
        <Card to="#/daily" icon="star" c="#f5a524" t="Puzzle of the day" d={p.daily[day] === undefined ? 'A fresh one every day' : p.daily[day] ? 'Solved! Come back tomorrow' : 'Done for today'} done={p.daily[day] !== undefined} />
        <Card to="#/practice" icon="target" c="#2f9488" t="Puzzle practice" d={`Just right for you. Your score: ${p.rating}`} />
        <Card to="#/race" icon="bolt" c="#ef6351" t="Puzzle race" d={p.bestRace ? `Two minutes against a friend. Best: ${p.bestRace}` : 'Two minutes against a friend'} />
        <Card to="#/survival" icon="heart" c="#d6478a" t="Three hearts" d={p.bestSurvival ? `How far can you go? Best: ${p.bestSurvival}` : 'How far can you go?'} />
        <Card to="#/themes" icon="search" c="#3a86c8" t="Pick a trick" d="Forks, pins, mates and more" />
        <Card to="#/missed" icon="again" c="#7d4fb0" t="Try again box" d={p.missed.length ? `${p.missed.length} puzzle${p.missed.length > 1 ? 's' : ''} waiting` : 'Empty. Well done!'} />
      </div>
    </main>
  );
}
export function Card({ to, icon, c, t, d, done, art }: { to: string; icon?: string; c: string; t: string; d: string; done?: boolean; art?: preact.ComponentChildren }) {
  return <a class="card" href={to} style={{ '--c': c }} onClick={() => sfx('tap')}><span class="card-ic">{art ?? <Icon n={icon!} size={32} />}</span><span><b>{t}</b><small>{d}</small></span>{done && <Icon n="check" class="done" />}</a>;
}

export function Worlds() {
  const p = useMe();
  return <main class="page"><Top title="Lantern Journey" back="#/puzzles" read />
    <div class="worlds">{WORLDS.map((w, i) => { const ok = worldOpen(p, i), n = Math.floor(p.worlds[i] / 5); return (
      <a key={w.id} class={`world-card ${ok ? '' : 'locked'} ${w.dark ? 'dark' : ''}`} href={ok ? `#/world/${i}` : undefined} aria-disabled={!ok}><Backdrop w={i} class="hero-bg" lit={ok ? p.worlds[i] / 30 : 0} /><Spot w={i} i={5} lit={n >= 6} size={104} /><div><b>{w.name}</b><small>{ok ? w.theme : `Light 4 lanterns in ${WORLDS[i - 1].name} first`}</small><span class="lights">{w.spots.map((_, k) => <i key={k} class={k < n ? 'on' : ''} />)}{!ok && <Icon n="lock" size={20} />}</span></div></a>); })}</div></main>;
}
const TALL = [[24, 86], [72, 74], [28, 60], [73, 46], [27, 32], [66, 17]], WIDE = [[9, 72], [25, 38], [42, 70], [58, 34], [75, 66], [91, 32]];
export function World({ w }: { w: number }) {
  const p = useMe(), W = WORLDS[w]; const [intro, setIntro] = useState(() => p.worlds[w] === 0 || p.worlds[w] >= 30);
  const mq = useRef(matchMedia('(min-width: 760px)')); const [wide, setWide] = useState(mq.current.matches); useEffect(() => { const f = () => setWide(mq.current.matches); mq.current.addEventListener('change', f); return () => mq.current.removeEventListener('change', f); }, []);
  if (!W || !worldOpen(p, w)) return <main class="page"><Top title="Lantern Journey" back="#/worlds" /><p>This world is still asleep.</p></main>;
  const n = p.worlds[w], cur = Math.floor(n / 5), P = wide ? WIDE : TALL;
  const path = P.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = P[i - 1]; return `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`; }).join('');
  return (
    <main class={`page scene-page ${W.dark ? 'dark' : ''}`}><Top title={W.name} back="#/worlds"><span class="count">{Math.min(6, cur)} / 6</span></Top>
      <div class="scene"><Backdrop w={w} class="scene-bg" lit={n / 30} />
        <svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={path} /></svg>
        {W.spots.map((s, i) => { const lit = i < cur, now = i === cur, k = now ? n % 5 : lit ? 5 : 0; return (
          <button type="button" key={i} class={`spot ${lit ? 'lit' : now ? 'now' : 'dim'}`} style={{ left: P[i][0] + '%', top: P[i][1] + '%' }} disabled={!lit && !now} onClick={() => { sfx('tap'); go(`/world/${w}/${i}`); }} aria-label={`${s.name}. ${lit ? 'Lantern lit' : now ? `${k} of 5 puzzles solved` : 'Not open yet'}`}>
            <Spot w={w} i={i} lit={lit} size="100%" /><span class="spot-name">{s.name}</span><span class="lights">{[0, 1, 2, 3, 4].map((j) => <i key={j} class={j < k ? 'on' : ''} />)}</span>{now && <span class="here"><Bird outfit={p.outfit} round={false} size={52} /></span>}</button>); })}
      </div>
      {intro && <div class="scene-talk"><Pip text={n >= 30 ? W.done : W.intro} who={<Critter kind={botById(W.guide).animal} size="100%" />}><Btn onClick={() => setIntro(false)}>{n >= 30 ? 'Hooray!' : "Let's go"}</Btn></Pip></div>}
    </main>
  );
}
export function WorldStop({ w, i }: { w: number; i: number }) {
  const p = useMe(); const W = WORLDS[w]; const [all, bad, again] = useLoad(worldPuzzles, []);
  const replay = useRef(p.worlds[w] >= (i + 1) * 5); const [k, setK] = useState(() => (replay.current ? 0 : p.worlds[w] % 5)); const [ok, setOk] = useState(false), [fin, setFin] = useState(false), [met, setMet] = useState(-1), hard = useRef(0);
  if (!W || !W.spots[i] || !worldOpen(p, w) || i > Math.floor(p.worlds[w] / 5)) return <main class="page"><Top title="Lantern Journey" back="#/worlds" /><p>This lantern is not ready yet.</p></main>;
  if (bad) return <Trouble again={again} />; if (!all) return <Loading />;
  const z = all[w * 30 + i * 5 + k], up = hard.current > 3 && !eggReady(p) ? { text: 'Some easier puzzles', to: '/practice' } : nextUp(p), trick = replay.current || met === k || ok ? null : meet(p, w, i * 5 + k), first = trick?.steps[0];
  if (fin) return <main class={`page finish lantern ${W.dark ? 'dark' : ''}`}><Backdrop w={w} class="scene-bg" lit={1} /><Say text={`${W.spots[i].name} is glowing! ${i === 5 && !replay.current ? W.done : ''}`} />{!replay.current && <Confetti />}<div class="big-spot"><Spot w={w} i={i} lit size={230} /></div><h1>{W.spots[i].name} is glowing!</h1><p>{i === 5 && !replay.current ? W.done : 'One more lantern shines in the dark.'}</p><div class="row center">{up && <Btn big kind="gold" href={`#${up.to}`}>{up.text}</Btn>}<Btn big kind={up ? 'soft' : 'gold'} href={i === 5 ? '#/worlds' : `#/world/${w}`}>{i === 5 ? 'See all worlds' : 'Back to the path'}</Btn></div></main>;
  if (trick && first?.t === 'say') return <main class="page game"><Top title={`New trick: ${trick.name}`} back={`#/world/${w}`} /><Show s={first} next={() => setMet(k)} /></main>;
  return <main class="page game"><Top title={W.spots[i].name} back={`#/world/${w}`} /><div class="lights big">{[0, 1, 2, 3, 4].map((j) => <i key={j} class={j < k + (ok ? 1 : 0) ? 'on' : ''} />)}</div>
    <Solver p={z} onDone={(r) => {
      const clean = r.mistakes + r.hints === 0; setOk(true); if (!clean) hard.current++;
      update((q) => { log(q, 'puzzles'); q.tried++; if (clean) q.solved++; for (const c of z.themes) if (c !== 'z') { const t = (q.themes[c] ??= [0, 0]); t[1]++; if (clean) t[0]++; } if (!clean) q.missed = [z.id, ...q.missed.filter((x) => x !== z.id)].slice(0, 60);
        if (!replay.current) { q.rating = newRating(q, z.rating, clean); q.worlds[w] = Math.max(q.worlds[w], i * 5 + k + 1); reward(q, clean ? 2 : 1, 1); if (k === 4) reward(q, 3, i === 5 ? 20 : 8, 'Lantern lit!'); } });
    }} side={ok ? <Btn big onClick={() => { setOk(false); if (k < 4) setK(k + 1); else { sfx('lantern'); setFin(true); } }}>{k < 4 ? 'Next puzzle' : 'Light the lantern!'}</Btn> : null} /></main>;
}

export function Practice({ theme: asked }: { theme?: string }) {
  const theme = asked && THEMES[asked] ? asked : undefined;
  const p = useMe(); const T = theme ? THEMES[theme] : null; const [n, setN] = useState(0), [ok, setOk] = useState<{ clean: boolean; d: number } | null>(null), [run, setRun] = useState(0); const past = useRef<string[]>([]);
  const [z, bad, again] = useLoad(() => pickPuzzle(practiceAim(me().rating), me().seen, { theme, past: past.current }).then((x) => { past.current.push(kindOf(x)); return x; }), [n, theme]);
  if (bad) return <Trouble again={again} />;
  return <main class="page game"><Top title={T ? T.name : 'Puzzle practice'} back={T ? '#/themes' : '#/puzzles'}><span class="count" title="Your puzzle score"><Icon n="target" size={18} /> {p.rating}</span></Top>
    <div class="lights big">{[0, 1, 2, 3, 4].map((j) => <i key={j} class={j < (n % 5) + (ok ? 1 : 0) ? 'on' : ''} />)}</div>
    {!z ? <Loading text="Looking for a good one..." /> : <Solver p={z} onDone={(r) => { const clean = r.mistakes + r.hints === 0; setRun(clean ? run + 1 : 0); setOk({ clean, d: score(z, clean) }); }}
      side={<>{run > 1 && <p class="found">{run} in a row!</p>}{ok && <><p class="delta">{ok.d > 0 ? <b class="up">+{ok.d}</b> : <span class="muted">It is in your Try again box.</span>} <span class="muted">Trick: {z.themes.split('').filter((c) => c !== 'z').map((c) => THEMES[c].name).slice(0, 2).join(', ') || 'Win material'}</span></p>{n % 5 === 4 && <p class="found">Five done! Stop here, or play five more.</p>}<div class="row"><Btn big onClick={() => { setOk(null); setN(n + 1); }}>{n % 5 === 4 ? 'Five more' : 'Next puzzle'}</Btn>{n % 5 === 4 && <Btn big kind="soft" href="#/puzzles">Done</Btn>}</div></>}</>} />}</main>;
}
export function Themes() {
  const p = useMe();
  return <main class="page"><Top title="Pick a trick" back="#/puzzles" read /><div class="cards small">{Object.entries(THEMES).filter(([, t]) => !t.hidden).map(([c, t]) => { const [s, n] = p.themes[c] ?? [0, 0]; return <a key={c} class="card" href={`#/practice/${c}`} style={{ '--c': ['#ef6351', '#f5a524', '#71a84d', '#2f9488', '#3a86c8', '#7d4fb0'][c.charCodeAt(0) % 6] }}><span><b>{t.name}</b><small>{t.tip}</small>{n > 0 && <span class="mini"><Bar v={s} max={n} label={`${t.name} score`} /> {s}/{n}</span>}</span></a>; })}</div></main>;
}
export function Daily() {
  const p = useMe(), [day] = useState(today); const was = useRef(p.daily[day]); const [z, bad, again] = useLoad(() => dailyPuzzle(day, me().rating), []); const [ok, setOk] = useState(false);
  if (bad) return <Trouble again={again} />; if (!z) return <Loading />;
  return <main class="page game"><Top title="Puzzle of the day" back="#/puzzles"><span class="count"><Icon n="fire" size={18} /> {streak(p)}</span></Top><Solver p={z} onDone={(r) => { setOk(true); const clean = r.mistakes + r.hints === 0; if (was.current === undefined && p.daily[day] === undefined) update((q) => { q.daily[day] = clean; const keys = Object.keys(q.daily).sort(); for (const k of keys.slice(0, -60)) delete q.daily[k]; log(q, 'puzzles'); q.tried++; if (clean) q.solved++; q.rating = newRating(q, z.rating, clean); reward(q, clean ? 5 : 2, clean ? 5 : 2, 'Puzzle of the day!'); }); }}
    side={<>{was.current !== undefined && !ok && <p class="note">You already played today. Play it again for fun!</p>}{ok && <Btn big href="#/puzzles">Done</Btn>}</>} /></main>;
}
export function Missed() {
  const [ids] = useState(() => me().missed.slice(0, 10)); const [zs, bad, again] = useLoad(() => byId(ids), []); const [k, setK] = useState(0), [ok, setOk] = useState(false);
  if (bad) return <Trouble again={again} />; if (!zs) return <Loading />;
  if (k >= zs.length) return <main class="page finish"><Bird outfit={me().outfit} round={false} size={150} mood="cheer" /><h1>{!zs.length ? 'Your box is empty!' : me().missed.length ? 'Good work!' : 'Box finished!'}</h1><p>{zs.length && me().missed.length ? `${me().missed.length} more can wait for another day.` : 'When a puzzle is tricky, it lands here so you can beat it later.'}</p><Btn big href="#/puzzles">Back to puzzles</Btn></main>;
  return <main class="page game"><Top title="Try again box" back="#/puzzles"><span class="count">{k + 1} / {zs.length}</span></Top><Solver p={zs[k]} onDone={(r) => { setOk(true); if (r.mistakes + r.hints === 0) update((q) => { q.missed = q.missed.filter((x) => x !== zs[k].id); log(q, 'puzzles'); reward(q, 1, 2, 'Beaten!'); }); }} side={ok ? <Btn big onClick={() => { setOk(false); setK(k + 1); }}>Next</Btn> : null} /></main>;
}

// ---- race against a character ----
export function Race() {
  const p = useMe(); const [rival, setRival] = useState(() => raceRival(p)), [on, setOn] = useState(false), [round, setRound] = useState(0); const b = BOTS[rival - 1];
  if (!on) return <main class="page"><Top title="Puzzle race" back="#/puzzles" /><Pip text="Solve more puzzles than your rival in two minutes! Wrong moves cost you time, so look carefully." /><h2 class="sub">Choose a rival</h2><div class="bot-row">{BOTS.map((x) => <button type="button" key={x.id} class={x.level === rival ? 'on' : ''} aria-pressed={x.level === rival} onClick={() => { setRival(x.level); sfx('tap'); }}><Critter kind={x.animal} size={72} /><b>{x.name}</b></button>)}</div><div class="row center"><Btn big kind="gold" icon="bolt" onClick={() => { setRound(round + 1); setOn(true); }}>Race {b.name}!</Btn></div></main>;
  return <RaceRun key={round} b={rival} quit={() => setOn(false)} again={() => setRound(round + 1)} />;
}
function RaceRun({ b, quit, again }: { b: number; quit: () => void; again: () => void }) {
  const bot = BOTS[b - 1], p = useMe(); const [left, setLeft] = useState(RACE), [mine, setMine] = useState(0), [theirs, setTheirs] = useState(0), [z, setZ] = useState<Puzzle | null>(null), [cd, setCd] = useState(3), [bad, setBad] = useState(false); const t0 = useRef(0), used = useRef<string[]>([]), past = useRef<string[]>([]); const over = left <= 0; const saved = useRef(false);
  const pace = useRef(Array.from({ length: 60 }, () => raceSecs(b) * (0.65 + Math.random() * 0.7)));
  const load = async (n: number) => { try { const x = await pickPuzzle(raceAim(me().rating, n), [...used.current, ...me().seen.slice(-60)], { spread: 70, past: past.current }); used.current.push(x.id); past.current.push(kindOf(x)); setZ(x); } catch { setBad(true); } };
  useEffect(() => { if (cd === 0) return; const t = setTimeout(() => { setCd(cd - 1); sfx('tap'); if (cd === 1) { t0.current = Date.now(); void load(0); } }, 800); return () => clearTimeout(t); }, [cd]);
  useEffect(() => { if (cd > 0 || over) return; const t = setInterval(() => { const s = (Date.now() - t0.current) / 1000; setLeft(Math.max(0, RACE - s)); let a = 0, k = 0; while (a + pace.current[k] <= Math.min(s, RACE)) { a += pace.current[k++]; } setTheirs(k); }, 200); return () => clearInterval(t); }, [cd, over]);
  useEffect(() => { if (!over || saved.current) return; saved.current = true; const won = mine > theirs; sfx(won ? 'win' : 'lose'); update((q) => { q.bestRace = Math.max(q.bestRace, mine); if (won) q.raceWins++; log(q, 'training'); reward(q, Math.min(5, Math.ceil(mine / 3)) + (won ? 2 : 0), won ? 4 : 1, won ? 'You won the race!' : ''); }); }, [over]);
  if (bad) return <Trouble again={quit} />;
  if (over) return <main class="page finish"><Say text={mine > theirs ? 'You won the race!' : mine === theirs ? 'A tie!' : `${bot.name} was faster this time. Try again!`} />{mine > theirs && <Confetti />}<div class="versus"><Bird outfit={p.outfit} size={120} mood={mine >= theirs ? 'cheer' : 'happy'} /><b>{mine} : {theirs}</b><Critter kind={bot.animal} size={120} /></div><h1>{mine > theirs ? 'You won the race!' : mine === theirs ? 'A tie!' : `${bot.name} was faster this time`}</h1><p>{mine > theirs ? `"${bot.say.lose}"` : `"${bot.say.win}"`}</p><div class="row center"><Btn big kind="gold" onClick={again}>Race again</Btn><Btn big kind="soft" onClick={quit}>Change rival</Btn></div></main>;
  return <main class="page game"><Top title="Puzzle race" onBack={quit}><span class={`count ${left < 15 ? 'hurry' : ''}`} role="timer"><Icon n="clock" size={18} /> {Math.floor(left / 60)}:{String(Math.floor(left % 60)).padStart(2, '0')}</span></Top>
    <div class="race"><span><Bird outfit={p.outfit} size={40} /><Bar v={mine} max={Math.max(16, mine, theirs)} color="#2f9488" label="Your score" /><b>{mine}</b></span><span><Critter kind={bot.animal} size={40} /><Bar v={theirs} max={Math.max(16, mine, theirs)} color="#ef6351" label="Rival score" /><b>{theirs}</b></span></div>
    {cd > 0 ? <div class="countdown" aria-live="assertive">{cd}</div> : z ? <Solver key={z.id} p={z} fast onDone={(r) => { const good = r.mistakes === 0; if (good) setMine((m) => m + 1); void load(mine + (good ? 1 : 0)); }} /> : <Loading />}</main>;
}
export function Survival() {
  const p = useMe(); const [z, setZ] = useState<Puzzle | null>(null), [n, setN] = useState(0), [hearts, setHearts] = useState(3), [bad, setBad] = useState(false), [start, setStart] = useState(false), [lost, setLost] = useState(false); const used = useRef<string[]>([]), past = useRef<string[]>([]); const best = useRef(p.bestSurvival); const saved = useRef(false);
  const load = async (k: number) => { try { const x = await pickPuzzle(heartsAim(k), used.current, { spread: 40, past: past.current }); used.current.push(x.id); past.current.push(kindOf(x)); setZ(x); } catch { setBad(true); } };
  const reset = () => { used.current = []; past.current = []; setLost(false); saved.current = false; best.current = me().bestSurvival; setN(0); setHearts(3); setZ(null); void load(0); };
  if (bad) return <Trouble again={() => { setBad(false); void load(n); }} />;
  if (!start) return <main class="page"><Top title="Three hearts" back="#/puzzles" /><Pip text="Every puzzle is a little harder than the last. A wrong move costs a heart. How far can you go?" /><p class="found">Best so far: {p.bestSurvival}</p><Btn big kind="gold" icon="heart" onClick={() => { setStart(true); void load(0); }}>Start</Btn></main>;
  if (!hearts && !lost) return <main class="page finish"><Say text={`${n > best.current ? 'A new record!' : 'Good run!'} You solved ${n}.`} />{n > best.current && <Confetti />}<Bird outfit={p.outfit} round={false} size={150} mood="cheer" /><h1>{n > best.current ? 'A new record!' : 'Good run!'}</h1><p>You solved {n} puzzle{n === 1 ? '' : 's'}. {n <= best.current && `Your best is ${best.current}.`}</p><div class="row center"><Btn big kind="gold" onClick={reset}>Go again</Btn><Btn big kind="soft" href="#/puzzles">Finish</Btn></div></main>;
  return <main class="page game"><Top title="Three hearts" back="#/puzzles"><span class="hearts" role="img" aria-label={`${hearts} hearts left`}>{[1, 2, 3].map((h) => <Icon key={h} n="heart" size={26} class={h <= hearts ? 'full' : 'empty'} />)}</span><span class="count">{n}</span></Top>
    {z ? <Solver key={z.id} p={z} fast once side={lost ? <Btn big onClick={() => { setLost(false); if (hearts) void load(n); }}>{hearts ? 'Next puzzle' : 'See how far I got'}</Btn> : null} onDone={(r) => {
      if (r.mistakes) { const h = hearts - 1; setHearts(h); setLost(true); if (!h && !saved.current) { saved.current = true; sfx('lose'); update((q) => { q.bestSurvival = Math.max(q.bestSurvival, n); log(q, 'training'); reward(q, Math.min(8, Math.ceil(n / 4)), Math.min(8, Math.ceil(n / 5)), n > best.current ? 'New record!' : ''); }); } }
      else { setN(n + 1); void load(n + 1); }
    }} /> : <Loading />}</main>;
}
