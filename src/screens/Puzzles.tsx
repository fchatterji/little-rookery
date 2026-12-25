import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { WORLDS, Spot, Backdrop } from '../content/worlds';
import '../content/worlds2';
import { THEMES } from '../content/themes';
import { TRICK, GROUPS } from '../content/tricks';
import { BOTS, botById } from '../content/bots';
import { Btn, Cheer, Pip, Bar, Top, Stars, Confetti, Loading, Trouble, Say, useLoad, go } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, Critter, PIP, type Mood } from '../ui/critters';
import { Perches } from '../ui/nest';
import { calm } from '../ui/motion';
import { lift } from '../anim/turn';
import { dayStar, tally } from '../anim/joy';
import { Side } from '../ui/stage';
import { Solver } from '../ui/Solver';
import { RiddleView, Friend } from '../ui/Riddle';
import { KINDS, RIDDLES, type RiddleKind } from '../core/riddles';
import { riddles, pickPuzzle, pickRiddle, dailyPuzzle, byId, kindOf, isRiddle, type Item, type Puzzle } from '../core/library';
import { currentWorld, practiceAim, newRating, heartsAim, raceAim, raceSecs, raceRival, RACE, REST, RIDDLE_AT, rankNow, hostOf } from '../core/pace';
import { Say as Show } from './Steps';
import { Card } from '../ui/small';
import { note } from './Journey';
import { sfx } from '../core/sound';
import { useMe, me, update, reward, log, today, streak } from '../state/store';
export { Worlds, World, WorldStop, Story, Chapter } from './Journey';

/** Bookkeeping for a puzzle or riddle outside the journey. Returns the rating change; riddles do not count for the rating. */
function score(x: Item, clean: boolean): number {
  let d = 0;
  update((p) => { note(p, x, clean); p.seen = [...p.seen.filter((y) => y !== x.id), x.id].slice(-400); if (!isRiddle(x)) { const n = newRating(p, x.rating, clean); d = n - p.rating; p.rating = n; } reward(p, clean ? 1 : 0, clean ? 1 : 0); });
  return d;
}
const nameOf = (x: Item) => (isRiddle(x) ? KINDS[x.kind].name : x.themes.split('').filter((c) => c !== 'z').map((c) => THEMES[c].name)[0] ?? 'Win material');

export function Puzzles() {
  const p = useMe(), w = currentWorld(p), day = today(), h = hostOf(day), all = p.worlds[w] >= 30, own = p.mine.filter((x) => !x.done).length;
  return (
    <main class="page"><Top title="Puzzles" read />
      <a class="hero world" href="#/worlds"><Backdrop w={w} class="hero-bg" lit={p.worlds[w] / 30} /><div><small>Lantern Journey</small><h2>{all ? 'All 72 lanterns shine!' : WORLDS[w].name}</h2><p>{all ? 'You did that. Every world is open, to play again.' : p.worlds[w] % 5 || !p.worlds[w] ? 'Solve puzzles to light the lanterns.' : 'A new lantern is waiting.'}</p><span class="btn gold"><span>{all ? 'Visit the worlds' : p.worlds.some((x) => x) ? 'Keep going' : 'Start the journey'}</span></span></div><Spot w={w} i={Math.min(5, Math.floor(p.worlds[w] / 5))} lit size={150} /></a>
      <div class="cards">
        <Card to="#/riddles" art={<Friend id="quill" size={58} />} c="#2f9488" t="The riddle tree" d="Twelve friends, and each asks something else" />
        <Card to="#/daily" icon="star" c="#f5a524" t="Puzzle of the day" d={p.daily[day] === undefined ? `Today: ${h.name}` : p.daily[day] ? 'Solved! Come back tomorrow' : 'Done for today'} done={p.daily[day] !== undefined} />
        <Card to="#/practice" icon="target" c="#2f9488" t="Puzzle practice" d={`Just right for you. Your score: ${p.rating}`} />
        <Card to="#/themes" icon="search" c="#3a86c8" t="Pick a trick" d="Forks, pins, mates and more" />
        <Card to="#/race" icon="bolt" c="#ef6351" t="Puzzle race" d={p.bestRace ? `Two minutes against a friend. Best: ${p.bestRace}` : 'Two minutes against a friend'} />
        <Card to="#/survival" icon="heart" c="#d6478a" t="Three hearts" d={p.bestSurvival ? `How far can you go? Best: ${p.bestSurvival}` : 'How far can you go?'} />
        <Card to="#/missed" icon="again" c="#7d4fb0" t="Try again box" d={p.missed.length ? `${p.missed.length} tricky one${p.missed.length > 1 ? 's' : ''} inside` : p.tried ? 'Empty. Well done!' : 'Puzzles that went wrong wait here'} />
        {own > 0 && <Card to="#/again" icon="eye" c="#275f97" t="From your own games" d={`${own} chance${own > 1 ? 's' : ''} you missed. Can you see ${own > 1 ? 'them' : 'it'} now?`} />}
      </div>
    </main>
  );
}
/** One of something, five at a time, with a list of the five at the end. */
interface Did { name: string; clean: boolean }
const Five = ({ did }: { did: Did[] }) => <ul class="five" ref={tally}>{did.map((x, i) => <li key={i} class={x.clean ? 'on' : ''}><Icon n={x.clean ? 'star' : 'again'} size={20} />{x.name}</li>)}</ul>;
function FiveDone({ did, more, to, text }: { did: Did[]; more: () => void; to: string; text?: string }) {
  const n = did.filter((x) => x.clean).length, line = n === 5 ? 'All five at the first try!' : n > 2 ? `${n} of 5 at the first try.` : 'Those were tricky. Your eyes get sharper each time.';
  return <main class="page finish"><Say text={line} /><Cheer outfit={me().outfit} rays={n > 3} at={n === 5 ? 2600 : 0} /><h1>{line}</h1><Five did={did} />{text && <p>{text}</p>}<div class="row center"><Btn big kind="gold" onClick={more}>Five more</Btn><Btn big kind="soft" href={to}>Done</Btn></div></main>;
}

export function Practice({ theme: asked }: { theme?: string }) {
  const theme = asked && THEMES[asked] ? asked : undefined;
  const p = useMe(); const T = theme ? THEMES[theme] : null; const [n, setN] = useState(0), [ok, setOk] = useState<{ clean: boolean; d: number } | null>(null), [run, setRun] = useState(0), [did, setDid] = useState<Did[]>([]); const past = useRef<string[]>([]), kinds = useRef<string[]>([]);
  // A trick starts with its picture, until the child knows it. A button brings it back.
  const [look, setLook] = useState(() => !!theme && !!TRICK[theme] && (me().themes[theme]?.[0] ?? 0) < 3), twist = !theme && n % 5 === RIDDLE_AT;
  const [z, bad, again] = useLoad<Item>(async () => {
    if (twist) { const x = pickRiddle(await riddles(), RIDDLES.filter((k) => KINDS[k].rank <= rankNow(me())), practiceAim(me().rating), me().seen, kinds.current); kinds.current.push(x.kind); return x; }
    const x = await pickPuzzle(practiceAim(me().rating), me().seen, { theme, past: past.current }); past.current.push(kindOf(x)); return x;
  }, [n, theme]);
  if (bad) return <Trouble again={again} />; const home = T ? '#/themes' : '#/puzzles';
  if (look && T) return <main class="page game"><Top title={T.name} back={home} /><Show s={{ t: 'say', ...TRICK[theme!], flip: TRICK[theme!].fen.split(' ')[1] === 'b' && theme !== 'x' }} next={() => setLook(false)} /></main>;
  if (did.length === 5) return <FiveDone did={did} to={home} more={() => { lift(); setDid([]); }} text={T ? `You have solved ${p.themes[theme!]?.[0] ?? 0} of these so far.` : undefined} />;
  const end = (clean: boolean) => { setRun(clean ? run + 1 : 0); setOk({ clean, d: score(z!, clean) }); }, on = (clean: boolean) => { if (did.length === 4) lift(); setDid([...did, { name: nameOf(z!), clean }]); setOk(null); setN(n + 1); };
  return <main class="page game"><Top title={T ? T.name : z && isRiddle(z) ? KINDS[z.kind].name : 'Puzzle practice'} back={home}>{T && TRICK[theme!] && <Btn kind="plain" icon="eye" label="Show me the trick again" onClick={() => setLook(true)} />}<span class="count" title="Your puzzle score"><Icon n="target" size={18} /> {p.rating}</span></Top>
    <div class="lights big">{[0, 1, 2, 3, 4].map((j) => <i key={j} class={j < did.length + (ok ? 1 : 0) ? 'on' : ''} />)}</div>
    {!z ? <Loading text="Looking for a good one..." /> : isRiddle(z) ? <RiddleView key={z.id} r={z} next={(clean) => { score(z, clean); on(clean); }} /> : <Solver p={z} onDone={(r) => end(r.mistakes + r.hints === 0)}
      side={<>{run > 1 && <p class="found">{run} in a row!</p>}{ok && <><div class="row"><Btn big onClick={() => on(ok.clean)}>{did.length < 4 ? 'Next puzzle' : 'See my five'}</Btn></div><p class="delta">{ok.d > 0 ? <b class="up">+{ok.d}</b> : <span class="muted">It is in your Try again box.</span>} <span class="muted">Trick: {nameOf(z)}</span></p></>}</>} />}</main>;
}
export function Themes() {
  const p = useMe(), col = ['#f5a524', '#ef6351', '#7d4fb0', '#2f9488'];
  return <main class="page"><Top title="Pick a trick" back="#/puzzles" read />{GROUPS.map((g, i) => <section class="group" key={g.name}><h2>{g.name} <small>{g.about}</small></h2><div class="cards small">{g.codes.split('').map((c) => { const t = THEMES[c], [s, n] = p.themes[c] ?? [0, 0]; return <a key={c} class="card" href={`#/practice/${c}`} style={{ '--c': col[i] }}><span><b>{t.name}</b><small>{t.tip}</small>{n > 0 && <span class="mini"><Bar v={s} max={n} label={`${t.name} score`} /> {s}/{n}</span>}</span></a>; })}</div></section>)}</main>;
}

// ---- the riddle tree ----
const leaves = (n: number) => (n >= 20 ? 3 : n >= 8 ? 2 : n >= 2 ? 1 : 0);
export function Riddles() {
  const p = useMe(), now = rankNow(p), kinds = [...RIDDLES].sort((a, b) => KINDS[a].rank - KINDS[b].rank), soon = kinds.filter((k) => KINDS[k].rank > now);
  const tile = (k: RiddleKind) => <a key={k} class="card friend" href={`#/riddle/${k}`} onClick={() => sfx('tap')}><Friend id={KINDS[k].who} size={64} /><span><b>{KINDS[k].name}</b><small>{KINDS[k].about}</small><Stars n={leaves(p.riddles[k]?.[0] ?? 0)} size={18} /></span></a>;
  return <main class="page"><Top title="The riddle tree" back="#/puzzles" read />
    <a class="hero riddles" href="#/riddle/mix" onClick={() => sfx('tap')}><div><small>Five riddles, five friends</small><h2>Surprise me!</h2><p>Every one asks something else.</p><span class="btn gold"><span>Shake the tree</span></span></div><span class="branch"><Friend id="quill" size={96} /><Friend id="dot" size={64} /></span></a>
    <div class="cards">{kinds.filter((k) => !soon.includes(k)).map(tile)}</div>
    {!!soon.length && <section class="group"><h2>For later <small>Your lessons will help you with these. You may try them now.</small></h2><div class="cards">{soon.map(tile)}</div></section>}</main>;
}
export function RiddleRun({ kind }: { kind: string }) {
  const own = RIDDLES.includes(kind as RiddleKind) ? (kind as RiddleKind) : null, past = useRef<string[]>([]), [n, setN] = useState(0), [did, setDid] = useState<Did[]>([]);
  const [z, bad, again] = useLoad(async () => { const kinds = own ? [own] : RIDDLES.filter((k) => KINDS[k].rank <= Math.max(1, rankNow(me()))), x = pickRiddle(await riddles(), kinds, practiceAim(me().rating), me().seen, past.current); past.current.push(x.kind); return x; }, [n, kind]);
  if (bad) return <Trouble again={again} />;
  if (did.length === 5) return <FiveDone did={did} to="#/riddles" more={() => { lift(); setDid([]); }} />;
  return <main class="page game"><Top title={z ? KINDS[z.kind].name : 'The riddle tree'} back="#/riddles"><span class="count">{did.length + 1} / 5</span></Top><div class="lights big">{[0, 1, 2, 3, 4].map((j) => <i key={j} class={j < did.length ? 'on' : ''} />)}</div>
    {!z ? <Loading text="Shaking the tree..." /> : <RiddleView key={z.id} r={z} next={(clean) => { score(z, clean); if (did.length === 4) lift(); setDid([...did, { name: KINDS[z.kind].name, clean }]); setN(n + 1); }} />}</main>;
}

// ---- once a day ----
/** The days of this week. A day without a puzzle is just a day. */
function Week({ day, land }: { day: string; land?: boolean }) {
  const p = useMe(), d = new Date(day + 'T12:00'), from = (d.getDay() + 6) % 7;
  return <ol ref={land ? dayStar : undefined} class="seven" aria-label="This week">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => { const k = today(new Date(d.getFullYear(), d.getMonth(), d.getDate() - from + i, 12)); return <li key={i} class={`${p.daily[k] !== undefined ? 'on' : ''} ${k === day ? 'now' : ''}`}><Icon n={p.daily[k] !== undefined ? 'star' : 'cloud'} size={20} />{x}</li>; })}</ol>;
}
export function Daily() {
  const p = useMe(), [day] = useState(today), h = hostOf(day); const was = useRef(p.daily[day]); const [z, bad, again] = useLoad(() => dailyPuzzle(day, me().rating), []); const [ok, setOk] = useState(false), [open, setOpen] = useState(false);
  if (bad) return <Trouble again={again} />; if (!z) return <Loading />; const r = RIDDLES.find((k) => KINDS[k].who === h.who)!;
  if (!open) return <main class="page game"><Top title={h.name} back="#/puzzles" /><div class="duo solo"><Side who={h.who} text={h.say}><Week day={day} />{was.current !== undefined && <p class="note">You already played today. Play it again for fun!</p>}<Btn big kind="gold" onClick={() => setOpen(true)}>Show me</Btn></Side></div></main>;
  return <main class="page game"><Top title={h.name} back="#/puzzles"><span class="count"><Icon n="fire" size={18} /> {streak(p)}</span></Top><Solver p={z} who={h.who} onDone={(x) => { setOk(true); const clean = x.mistakes + x.hints === 0; if (was.current === undefined && p.daily[day] === undefined) update((q) => { q.daily[day] = clean; const keys = Object.keys(q.daily).sort(); for (const k of keys.slice(0, -60)) delete q.daily[k]; note(q, z, clean); q.rating = newRating(q, z.rating, clean); reward(q, clean ? 5 : 2, clean ? 5 : 2, 'Puzzle of the day!'); }); }}
    side={ok && <><Week day={day} land={was.current === undefined} /><div class="row"><Btn big href="#/puzzles">Done</Btn><Btn kind="soft" href={`#/riddle/${r}`}>Riddles with {botById(h.who).name}</Btn></div></>} /></main>;
}

// ---- things to look at once more ----
export function Missed() {
  const [ids] = useState(() => me().missed.slice(-10).reverse()); const [zs, bad, again] = useLoad(() => byId(ids), []); const [k, setK] = useState(-1), [ok, setOk] = useState<boolean | null>(null), [out, setOut] = useState(0);
  if (bad) return <Trouble again={again} />; if (!zs) return <Loading />; const left = me().missed.length;
  if (!zs.length) return <main class="page finish"><Cheer outfit={me().outfit} rays={false} /><h1>Your box is empty!</h1><p>When a puzzle is tricky, it lands here, so you can beat it later.</p><Btn big href="#/puzzles">Back to puzzles</Btn></main>;
  if (k < 0) return <main class="page finish"><h1>Try again box</h1><Bird outfit={PIP} round={false} size={130} mood="think" /><div class="tale"><Pip text={`${left === 1 ? 'One tricky puzzle sits' : `${left} tricky puzzles sit`} in here. You know more now than the last time you met. Solve one without help, and it hops out.`} /></div><Btn big kind="gold" onClick={() => { lift(); setK(0); }}>{zs.length === 1 ? 'Open the box' : `Look at ${zs.length}`}</Btn></main>;
  if (k >= zs.length) return <main class="page finish">{!left && <Confetti />}<Cheer outfit={me().outfit} rays={!left || out > 0} /><h1>{!left ? 'Your box is empty!' : out ? `${out} hopped out!` : 'Good practice!'}</h1><p>{left ? `${left} can wait for another day.` : 'You beat them all.'}</p><Btn big href="#/puzzles">Back to puzzles</Btn></main>;
  const z = zs[k], end = (clean: boolean) => { if (clean) setOut(out + 1); update((q) => { log(q, 'puzzles'); if (clean) { q.missed = q.missed.filter((x) => x !== z.id); reward(q, 1, 2, 'Beaten!'); } else q.missed = [z.id, ...q.missed.filter((x) => x !== z.id)]; }); }, on = () => { if (k + 1 >= zs.length) lift(); setOk(null); setK(k + 1); };
  return <main class="page game"><Top title="Try again box" back="#/puzzles"><span class="count">{k + 1} / {zs.length}</span></Top>{isRiddle(z) ? <RiddleView key={z.id} r={z} next={(c) => { end(c); on(); }} /> : <Solver p={z} onDone={(r) => { const c = r.mistakes + r.hints === 0; setOk(c); end(c); }} side={ok !== null && <><p class="found">{ok ? 'It hops out of the box!' : 'It stays in the box for another day.'}</p><Btn big onClick={on}>Next</Btn></>} />}</main>;
}
/** After a race or a run: the puzzles that did not work out, now without a clock. */
function Slowly({ zs, done }: { zs: Puzzle[]; done: () => void }) {
  const [k, setK] = useState(0), [ok, setOk] = useState(false);
  return <main class="page game"><Top title="Now without hurry" onBack={done}><span class="count">{k + 1} / {zs.length}</span></Top><Solver p={zs[k]} onDone={() => setOk(true)} side={ok && <Btn big onClick={() => { setOk(false); if (k + 1 < zs.length) setK(k + 1); else done(); }}>{k + 1 < zs.length ? 'Next' : 'Done'}</Btn>} /></main>;
}

// ---- race against a character ----
export function Race() {
  const p = useMe(); const [rival, setRival] = useState(() => raceRival(p)), [on, setOn] = useState(false), [round, setRound] = useState(0); const b = BOTS[rival - 1];
  if (!on) return <main class="page"><Top title="Puzzle race" back="#/puzzles" /><Pip text="Solve more puzzles than your rival in two minutes! Wrong moves cost you time, so look carefully." /><h2 class="sub">Choose a rival</h2><div class="bot-row">{BOTS.map((x) => <button type="button" key={x.id} class={x.level === rival ? 'on' : ''} aria-pressed={x.level === rival} onClick={() => { setRival(x.level); sfx('tap'); }}><Critter kind={x.animal} size={72} /><b>{x.name}</b></button>)}</div><div class="row center"><Btn big kind="gold" icon="bolt" onClick={() => { setRound(round + 1); setOn(true); }}>Race {b.name}!</Btn></div></main>;
  return <RaceRun key={round} b={rival} quit={() => setOn(false)} again={() => setRound(round + 1)} />;
}
/** One lane of the race. Every puzzle that is solved is a hop towards the chequered line. */
function Lane({ v, max, label, who }: { v: number; max: number; label: string; who: (mood: Mood) => ComponentChildren }) {
  const run = useRef<HTMLSpanElement>(null), was = useRef(v), [glad, setGlad] = useState(false);
  useEffect(() => { if (v <= was.current) return; was.current = v; setGlad(true); if (!calm()) run.current?.firstElementChild?.animate([{ transform: 'none' }, { transform: 'translateY(-14px) rotate(9deg)', offset: 0.32 }, { transform: 'translateY(2px) scale(1.08, .9)', offset: 0.62 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' }); const t = setTimeout(() => setGlad(false), 1300); return () => clearTimeout(t); }, [v]);
  return <div class="lane" role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={max}><i class="line" /><span class="runner" ref={run} style={{ '--at': v / max }}><span>{who(glad ? 'cheer' : 'happy')}</span></span><b key={v}>{v}</b></div>;
}
function RaceRun({ b, quit, again }: { b: number; quit: () => void; again: () => void }) {
  const bot = BOTS[b - 1], p = useMe(); const [left, setLeft] = useState(RACE), [mine, setMine] = useState(0), [theirs, setTheirs] = useState(0), [z, setZ] = useState<Puzzle | null>(null), [cd, setCd] = useState(3), [bad, setBad] = useState(false); const t0 = useRef(0), used = useRef<string[]>([]), past = useRef<string[]>([]); const over = left <= 0, goal = Math.max(16, mine, theirs); const saved = useRef(false), lost = useRef<Puzzle[]>([]), [slow, setSlow] = useState(false);
  const pace = useRef(Array.from({ length: 60 }, () => raceSecs(b) * (0.65 + Math.random() * 0.7)));
  const load = async (n: number) => { try { const x = await pickPuzzle(raceAim(me().rating, n), [...used.current, ...me().seen.slice(-60)], { spread: 70, past: past.current }); used.current.push(x.id); past.current.push(kindOf(x)); setZ(x); } catch { setBad(true); } };
  useEffect(() => { if (cd === 0) return; const t = setTimeout(() => { setCd(cd - 1); sfx('tap'); if (cd === 1) { t0.current = Date.now(); void load(0); } }, 800); return () => clearTimeout(t); }, [cd]);
  useEffect(() => { if (cd > 0 || over) return; const t = setInterval(() => { const s = (Date.now() - t0.current) / 1000; if (s >= RACE) lift(); setLeft(Math.max(0, RACE - s)); let a = 0, k = 0; while (a + pace.current[k] <= Math.min(s, RACE)) { a += pace.current[k++]; } setTheirs(k); }, 200); return () => clearInterval(t); }, [cd, over]);
  useEffect(() => { if (!over || saved.current) return; saved.current = true; const won = mine > theirs; sfx(won ? 'win' : 'lose'); update((q) => { q.bestRace = Math.max(q.bestRace, mine); if (won) q.raceWins++; log(q, 'training'); reward(q, Math.min(5, Math.ceil(mine / 3)) + (won ? 2 : 0), won ? 4 : 1, won ? 'You won the race!' : ''); }); }, [over]);
  if (bad) return <Trouble again={quit} />;
  if (slow) return <Slowly zs={lost.current.slice(0, 5)} done={() => setSlow(false)} />;
  if (over) return <main class="page finish"><Say text={mine > theirs ? 'You won the race!' : mine === theirs ? 'A tie!' : `${bot.name} was faster this time. Try again!`} />{mine > theirs && <Confetti />}<Perches won={Math.sign(mine - theirs)} outfit={p.outfit} kind={bot.animal} me={mine >= theirs ? 'cheer' : 'happy'} them={mine > theirs ? 'happy' : 'cheer'} /><b class="tally-big">{mine} : {theirs}</b><h1>{mine > theirs ? 'You won the race!' : mine === theirs ? 'A tie!' : `${bot.name} was faster this time`}</h1><p>{mine > theirs ? `"${bot.say.lose}"` : `"${bot.say.win}"`}</p>{mine > 0 && mine >= p.bestRace && <p class="found">That is your best race so far!</p>}<div class="row center"><Btn big kind="gold" onClick={again}>Race again</Btn>{!!lost.current.length && <Btn big kind="soft" icon="eye" onClick={() => setSlow(true)}>{lost.current.length === 1 ? 'Look at the one that got away' : `Look at ${Math.min(5, lost.current.length)} that got away`}</Btn>}<Btn big kind="soft" onClick={quit}>Change rival</Btn></div></main>;
  return <main class="page game"><Top title="Puzzle race" onBack={quit}><span class={`count ${left < 15 ? 'hurry' : ''}`} role="timer"><Icon n="clock" size={18} /> {Math.floor(left / 60)}:{String(Math.floor(left % 60)).padStart(2, '0')}</span></Top>
    <div class="race"><Lane v={mine} max={goal} label="Your score" who={(m) => <Bird outfit={p.outfit} round={false} size={46} mood={m} />} /><Lane v={theirs} max={goal} label="Rival score" who={(m) => <Critter kind={bot.animal} size={44} bare mood={m} />} /></div>
    {cd > 0 ? <div class="countdown"><Bird outfit={p.outfit} size="100%" mood={cd > 1 ? 'happy' : 'cheer'} /><div key={cd} aria-live="assertive"><b>{cd}</b><small>{['', 'Go!', 'Steady', 'Ready'][cd]}</small></div><Critter kind={bot.animal} size="100%" mood={cd > 1 ? 'happy' : 'cheer'} /></div> : z ? <Solver key={z.id} p={z} fast onDone={(r) => { const good = r.mistakes === 0; if (good) setMine((m) => m + 1); else lost.current.push(z); void load(mine + (good ? 1 : 0)); }} /> : <Loading />}</main>;
}
/** The way to the next resting place, and where the best run ended. */
function Way({ n, best }: { n: number; best: number }) {
  const from = Math.floor(n / REST) * REST; return <div class="way" role="img" aria-label={`${n} solved. The next resting place is at ${from + REST}.`}>{Array.from({ length: REST + 1 }, (_, i) => from + i).map((k) => <i key={k} class={`${k <= n && n ? 'on' : ''} ${k % REST ? '' : 'stop'} ${k === best && best ? 'best' : ''}`}>{k % REST ? '' : <><Icon n={k ? 'heart' : 'flag'} size={18} /><small>{k}</small></>}</i>)}</div>;
}
export function Survival() {
  const p = useMe(); const [z, setZ] = useState<Puzzle | null>(null), [n, setN] = useState(0), [hearts, setHearts] = useState(3), [bad, setBad] = useState(false), [start, setStart] = useState(false), [lost, setLost] = useState(false); const used = useRef<string[]>([]), past = useRef<string[]>([]); const best = useRef(p.bestSurvival); const saved = useRef(false), away = useRef<Puzzle[]>([]), [slow, setSlow] = useState(false), [rest, setRest] = useState('');
  const load = async (k: number) => { try { const x = await pickPuzzle(heartsAim(k), used.current, { spread: 40, past: past.current }); used.current.push(x.id); past.current.push(kindOf(x)); setZ(x); } catch { setBad(true); } };
  const reset = () => { away.current = []; setRest(''); used.current = []; past.current = []; setLost(false); saved.current = false; best.current = me().bestSurvival; setN(0); setHearts(3); setZ(null); void load(0); };
  if (bad) return <Trouble again={() => { setBad(false); void load(n); }} />;
  if (!start) return <main class="page"><Top title="Three hearts" back="#/puzzles" /><Pip text={`Every puzzle is a little harder than the last. A wrong move costs a heart. After every ${REST} puzzles there is a resting place, and there one lost heart grows back.`} />{p.bestSurvival > 0 && <p class="found">You once came as far as {p.bestSurvival}.</p>}<Way n={0} best={p.bestSurvival} /><Btn big kind="gold" icon="heart" onClick={() => { setStart(true); void load(0); }}>Start</Btn></main>;
  if (slow) return <Slowly zs={away.current} done={() => setSlow(false)} />;
  if (!hearts && !lost) return <main class="page finish"><Say text={`${n > best.current ? 'A new record!' : 'Good run!'} ${n ? `You solved ${n}.` : 'Those were tricky ones!'}`} />{n > best.current && <Confetti />}<Cheer outfit={p.outfit} rays={n > best.current} /><h1>{n > best.current ? 'A new record!' : 'Good run!'}</h1><p>{n ? `You solved ${n} puzzle${n === 1 ? '' : 's'}.` : 'Those were tricky ones! Look at them once more without hurry.'} {n > 0 && n <= best.current && `Your best is ${best.current}.`}</p><Way n={n} best={best.current} /><div class="row center"><Btn big kind="gold" onClick={reset}>Go again</Btn>{!!away.current.length && <Btn big kind="soft" icon="eye" onClick={() => setSlow(true)}>Look at the tricky ones</Btn>}<Btn big kind="soft" href="#/puzzles">Finish</Btn></div></main>;
  return <main class="page game"><Top title="Three hearts" back="#/puzzles"><span class="hearts" role="img" aria-label={`${hearts} hearts left`}>{[1, 2, 3].map((h) => <Icon key={h} n="heart" size={26} class={h <= hearts ? 'full' : 'empty'} />)}</span><span class="count">{n}</span></Top><Way n={n} best={best.current} />{rest && <p class="found rest" aria-live="polite">{rest}</p>}
    {z ? <Solver key={z.id} p={z} fast once side={lost ? <Btn big onClick={() => { if (!hearts) lift(); setLost(false); if (hearts) void load(n); }}>{hearts ? 'Next puzzle' : 'See how far I got'}</Btn> : null} onDone={(r) => {
      if (r.mistakes) { const h = hearts - 1; away.current.push(z); setRest(''); setHearts(h); setLost(true); if (!h && !saved.current) { saved.current = true; sfx('lose'); update((q) => { q.bestSurvival = Math.max(q.bestSurvival, n); log(q, 'training'); reward(q, Math.min(8, Math.ceil(n / 4)), Math.min(8, Math.ceil(n / 5)), n > best.current ? 'New record!' : ''); }); } }
      else { const m = n + 1, stop = m % REST === 0; setN(m); if (stop) sfx('lantern'); setRest(!stop ? '' : hearts < 3 ? 'A resting place! One heart grows back.' : 'A resting place! All your hearts are well.'); if (stop && hearts < 3) setHearts(hearts + 1); void load(m); }
    }} /> : <Loading />}</main>;
}
