import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Btn, Bar, Top, Toggle, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, BODIES, HATS, GLASSES, NECKS, SCENES } from '../ui/critters';
import { Piece, PIECE_SETS, BOARDS } from '../ui/pieces';
import { BADGES } from '../content/badges';
import { THEMES } from '../content/themes';
import { RANKS, LESSONS } from '../content/lessons';
import { BOTS } from '../content/bots';
import { Purse, NewPlayer } from './Home';
import { Twigs } from '../ui/nest';
import { Medal } from '../ui/notes';
import { act, burst, calm, fly, middle } from '../ui/motion';
import { Card } from '../ui/small';
import { useMe, useStore, update, updateSave, importSave, today, streak, level, type Outfit, type Profile } from '../state/store';
import { sfx, canSpeak } from '../core/sound';
import { useInstall, saveBackup, isIos, standalone } from '../pwa';

export function Me() {
  const p = useMe(), lv = level(p.stars);
  return <main class="page"><Top title="My nest" read><Purse p={p} /></Top>
    <section class="nest big"><div class={`nest-spot small ${lv.level > 15 ? 'starry' : ''}`}><Twigs /><span class="nest-bird"><Bird outfit={p.outfit} round={false} size="100%" /></span><Twigs front level={lv.level} /></div><div class="nest-info"><h2>{p.name}</h2><b>Nest level {lv.level}</b><Bar v={lv.have} max={lv.need} color="var(--gold)" label="Nest level progress" /><small>{lv.need - lv.have} stars to level {lv.level + 1}</small></div></section>
    <div class="cards"><Card to="#/shop" icon="gift" c="#ef6351" t="Dress up and shop" d="Hats, boards and pieces" /><Card to="#/badges" icon="crown" c="#7d4fb0" t="Badges" d={`${Object.keys(p.badges).length} of ${BADGES.length}`} /><Card to="#/games" icon="clock" c="#3a86c8" t="My games" d={`${p.games.length} saved`} /></div>
    <section class="panel"><h2>Settings</h2>
      <Toggle on={p.set.sound} set={(v) => update((q) => { q.set.sound = v; })}><b>Sounds</b></Toggle>
      {canSpeak && <Toggle on={p.set.voice} set={(v) => update((q) => { q.set.voice = v; })}><b>Read to me</b><small>Pip reads lessons and tips out loud</small></Toggle>}
      <Toggle on={p.set.dots} set={(v) => update((q) => { q.set.dots = v; })}><b>Show where pieces can go</b></Toggle>
      <Toggle on={p.set.coords} set={(v) => update((q) => { q.set.coords = v; })}><b>Letters and numbers on the board</b></Toggle>
      <Toggle on={p.set.calm} set={(v) => update((q) => { q.set.calm = v; })}><b>Calm mode</b><small>Less movement, no confetti</small></Toggle></section>
    <div class="row center"><Btn kind="soft" icon="team" onClick={() => updateSave((s) => { s.active = null; })}>Change player</Btn><Btn kind="plain" icon="gear" href="#/grownups">Grown-ups</Btn></div></main>;
}

type Tab = 'hat' | 'eyes' | 'neck' | 'body' | 'bg' | 'board' | 'pieces';
const TABS: [Tab, string][] = [['hat', 'Hats'], ['eyes', 'Glasses'], ['neck', 'Scarves'], ['body', 'Colours'], ['bg', 'Places'], ['board', 'Boards'], ['pieces', 'Pieces']];
export function Shop() {
  const p = useMe(); const [tab, setTab] = useState<Tab>('hat'), [trying, setTry] = useState<{ id: string; cost: number; name: string } | null>(null), [joy, setJoy] = useState(false); const glass = useRef<HTMLDivElement>(null), off = useRef(0); useEffect(() => () => clearTimeout(off.current), []);
  /** The bird likes what it sees in the mirror. */
  const wow = (n: number, kind: 'spark' | 'heart' = 'spark') => { const m = middle(glass.current); burst(m, { n, r: 110, size: kind === 'heart' ? 24 : 18, kind }); act(glass.current?.querySelector('svg.rig'), 'poke', 700); };
  const items: { id: string; name: string; cost: number }[] = tab === 'hat' ? HATS : tab === 'eyes' ? GLASSES : tab === 'neck' ? NECKS : tab === 'body' ? BODIES : tab === 'bg' ? SCENES : tab === 'board' ? BOARDS : PIECE_SETS;
  const key = (id: string) => `${tab}:${id}`, own = (x: { id: string; cost: number }) => !x.cost || p.owned.includes(key(x.id)); const wearing = tab === 'board' ? p.board : tab === 'pieces' ? p.pieces : p.outfit[tab as keyof Outfit];
  const wear = (id: string) => update((q) => { if (tab === 'board') q.board = id; else if (tab === 'pieces') q.pieces = id; else q.outfit = { ...q.outfit, [tab]: id }; });
  const choose = (x: { id: string; cost: number; name: string }) => { sfx('tap'); if (own(x)) { wear(x.id); setTry(null); } else setTry(x); if (wearing !== x.id) wow(8); };
  const buy = () => { if (!trying || p.gems < trying.cost) return; const id = trying.id; update((q) => { q.gems -= trying.cost; q.owned.push(key(id)); }); wear(id); setTry(null); sfx('win'); setJoy(true); clearTimeout(off.current); off.current = window.setTimeout(() => setJoy(false), 2600);
    const purse = middle(document.querySelector('.shop .purse a')); if (purse) void fly('gem', Math.min(6, Math.ceil(trying.cost / 8)), purse, () => middle(glass.current)); setTimeout(() => wow(12, 'heart'), calm() ? 0 : 900); };
  const show: Outfit = trying && !['board', 'pieces'].includes(tab) ? { ...p.outfit, [tab]: trying.id } : p.outfit; const bd = BOARDS.find((b) => b.id === (tab === 'board' && trying ? trying.id : p.board))!, ps = tab === 'pieces' && trying ? trying.id : p.pieces;
  return <main class="page shop"><Top title="Dress up" back="#/me" read><Purse p={p} /></Top>
    <div class="shop-top">{tab === 'board' || tab === 'pieces' ? <div class="mini-board" style={{ '--sq-l': bd.l, '--sq-d': bd.d, '--edge': bd.edge }}>{[12, 11, 10, 14, 6, 5, 2, 4].map((k, i) => <span key={`${bd.id}${ps}${i}`} class={(i + (i >> 2)) % 2 ? 'd' : 'l'} style={{ animationDelay: `${i * 0.035}s` }}><Piece p={k} set={ps} /></span>)}</div> : <div class="mirror" ref={glass}><Bird key={show.bg} outfit={show} size={186} mood={trying || joy ? 'cheer' : 'happy'} /></div>}
      {trying && <div class="buy"><b>{trying.name}</b>{p.gems >= trying.cost ? <Btn kind="gold" icon="gem" onClick={buy}>Buy for {trying.cost}</Btn> : <p>You need {trying.cost - p.gems} more gems. Solve puzzles to earn some!</p>}<Btn kind="plain" onClick={() => setTry(null)}>Not now</Btn></div>}</div>
    <div class="chips">{TABS.map(([t, n]) => <button type="button" aria-pressed={tab === t} key={t} class={tab === t ? 'on' : ''} onClick={() => { setTab(t); setTry(null); sfx('tap'); }}>{n}</button>)}</div>
    <div class="items">{items.map((x) => <button type="button" key={x.id} class={`${wearing === x.id ? 'on' : ''} ${trying?.id === x.id ? 'try' : ''}`} aria-pressed={wearing === x.id} onClick={() => choose(x)}>
      {tab === 'board' ? <span class="sw" style={{ background: `conic-gradient(${(x as (typeof BOARDS)[0]).d} 25%, ${(x as (typeof BOARDS)[0]).l} 0 50%, ${(x as (typeof BOARDS)[0]).d} 0 75%, ${(x as (typeof BOARDS)[0]).l} 0)` }} /> : tab === 'pieces' ? <span class="sw2"><Piece p={6} set={x.id} /><Piece p={10} set={x.id} /></span> : <Bird outfit={{ ...p.outfit, [tab]: x.id }} size={84} />}
      <b>{x.name}</b><small>{wearing === x.id ? 'On' : own(x) ? 'Yours' : <><Icon n="gem" size={15} class="blue" /> {x.cost}</>}</small></button>)}</div></main>;
}
export function Badges() {
  const p = useMe();
  return <main class="page"><Top title="My badges" back="#/me"><span class="count">{Object.keys(p.badges).length} / {BADGES.length}</span></Top><ul class="badges">{BADGES.map((b) => { const got = p.badges[b.id], v = Math.min(b.have(p), b.need); return <li key={b.id} class={`${got ? 'got' : ''} ${got && Date.now() - got < 6e5 ? 'fresh-one' : ''}`} style={{ '--c': b.color }}><Medal icon={b.icon} color={got ? b.color : '#b9c2d0'} plain={!got} /><b>{b.name}</b><small>{b.how}</small>{!got && b.need > 1 && <Bar v={v} max={b.need} color={b.color} label={b.name} />}</li>; })}</ul></main>;
}

// ---- grown-ups ----
export function Grownups() {
  const [ok, setOk] = useState(false), [v, setV] = useState(''), [bad, setBad] = useState(false); const q = useMemo(() => [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)], [bad]);
  const s = useStore(); const back = s.active ? '#/me' : '#/';
  if (!ok) return <main class="page"><Top title="Grown-ups" back={back} /><form class="gate" onSubmit={(e) => { e.preventDefault(); if (+v === q[0] * q[1]) { setOk(true); sfx('good'); } else { setBad(!bad); setV(''); sfx('oops'); } }}><Icon n="lock" size={44} /><h2>For grown-ups only</h2><label class="field">What is {q[0]} × {q[1]}?<input inputMode="numeric" autocomplete="off" value={v} onInput={(e) => setV((e.target as HTMLInputElement).value.replace(/\D/g, ''))} /></label><button class="btn main big"><span>Open</span></button></form></main>;
  return <Corner back={back} />;
}
function Corner({ back }: { back: string }) {
  const s = useStore(); const [id, setId] = useState(s.active ?? s.profiles[0]?.id), p = s.profiles.find((x) => x.id === id) ?? s.profiles[0]; const [del, setDel] = useState(false), [msg, setMsg] = useState(''), [imp, setImp] = useState<string | null>(null), [add, setAdd] = useState(false); const { offline } = useInstall(); const file = useRef<HTMLInputElement>(null);
  const save = async () => { const how = await saveBackup(); setMsg(how === 'saved' ? 'Backup saved to your downloads.' : how === 'shared' ? 'Backup saved.' : ''); };
  const load = async (e: Event) => { const f = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = ''; if (!f) return; const t = await f.text(); try { const r = JSON.parse(t); if (r.v !== 1 || !r.profiles?.length) throw 0; setImp(t); } catch { setMsg('That file is not a Little Rookery backup.'); } };
  if (add) return <NewPlayer onDone={() => setAdd(false)} />;
  return <main class="page"><Top title="Grown-ups" back={back} />
    <div class="chips">{s.profiles.length > 1 && s.profiles.map((x) => <button type="button" key={x.id} class={x.id === p?.id ? 'on' : ''} onClick={() => setId(x.id)}>{x.name}</button>)}{s.profiles.length < 8 && <button type="button" onClick={() => setAdd(true)}>+ Add a player</button>}</div>
    {p ? <><Report p={p} />
      <section class="panel"><h2>Settings for {p.name}</h2>
        <label class="field">Name<input value={p.name} maxLength={14} onChange={(e) => { const v = (e.target as HTMLInputElement).value.trim(); if (v) updateSave(() => { p.name = v; }); }} /></label>
        <label class="field">Lessons open from the start<select value={p.startRank} onChange={(e) => updateSave(() => { p.startRank = +(e.target as HTMLSelectElement).value; })}>{RANKS.map((r, i) => <option key={r.id} value={i}>{i ? `Up to ${r.name}: ${r.about.toLowerCase()}` : `${r.name}: ${r.about.toLowerCase()}`}</option>)}</select></label>
        <Btn kind="danger" icon="trash" onClick={() => setDel(true)}>Delete this player</Btn></section></> : <p>No players yet.</p>}
    <section class="panel"><h2>Everyone</h2>
      <label class="field">Play time each day<select value={s.limit} onChange={(e) => updateSave((q) => { q.limit = +(e.target as HTMLSelectElement).value; q.extra = {}; })}>{[0, 15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m ? `${m} minutes` : 'No limit'}</option>)}</select></label>
      <h3>Backup</h3><p>Progress is stored only on this device. Clearing the browser's data removes it, so save a copy now and then. You can also use the copy to move to another device.</p>{isIos() && !standalone() && <p><b>On an iPhone or iPad:</b> Safari clears a page that nobody has opened for a week, and the progress with it. Add Little Rookery to the Home Screen, where it is safe. That app starts empty, so save a backup here first and open it there.</p>}
      <div class="row"><Btn kind="soft" icon="down" onClick={save}>Save a backup</Btn><Btn kind="soft" onClick={() => file.current?.click()}>Open a backup</Btn><input ref={file} type="file" accept="application/json,.json" hidden onChange={load} /></div>{msg && <p class="note" role="status">{msg}</p>}</section>
    <section class="panel"><h2>About</h2><p>Little Rookery has no ads, no accounts, no chat and no tracking. {offline ? 'This device has the whole app, so it works without internet.' : 'After the first visit it works without internet.'}</p><p>Puzzles come from the Lichess puzzle database, which is in the public domain. Fonts: Andika and Grandstander, under the SIL Open Font License. Everything else was made for this app.</p></section>
    {del && p && <Sheet label="Delete player" onClose={() => setDel(false)}><h2>Delete {p.name}?</h2><p>All of {p.name}'s progress will be gone. This cannot be undone.</p><div class="row center"><Btn onClick={() => setDel(false)}>Keep</Btn><Btn kind="danger" onClick={() => { updateSave((q) => { q.profiles = q.profiles.filter((x) => x.id !== p.id); if (q.active === p.id) q.active = null; }); setDel(false); setId(undefined as unknown as string); }}>Delete</Btn></div></Sheet>}
    {imp && <Sheet label="Open a backup" onClose={() => setImp(null)}><h2>Open this backup?</h2><p>It replaces every player on this device with the players in the file.</p><div class="row center"><Btn onClick={() => setImp(null)}>Cancel</Btn><Btn kind="danger" onClick={() => { try { importSave(imp); setMsg('Backup opened.'); } catch { setMsg('That file could not be opened.'); } setImp(null); }}>Replace</Btn></div></Sheet>}
  </main>;
}
const mins = (s: number) => Math.round(s / 60);
function Report({ p }: { p: Profile }) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { d, v: p.days[today(d)] }; }); const max = Math.max(10, ...days.map((x) => mins(x.v?.sec ?? 0))); const sum = (k: 'puzzles' | 'lessons' | 'games' | 'sec') => days.reduce((n, x) => n + (x.v?.[k] ?? 0), 0);
  const th = Object.entries(p.themes).filter(([, v]) => v[1] >= 4).map(([c, v]) => ({ n: THEMES[c]?.name, r: v[0] / v[1], v })).filter((x) => x.n).sort((a, b) => b.r - a.r); const good = th.filter((x) => x.r >= 0.6).slice(0, 3), weak = th.filter((x) => x.r < 0.6).slice(-3).reverse(); const top = [...BOTS].reverse().find((b) => p.bots[b.id]?.[0]); const acc = p.games.filter((g) => g.accuracy !== undefined).slice(0, 5); const done = LESSONS.filter((l) => p.lessons[l.id]).length; const rank = [...RANKS].reverse().find((r) => p.tests[r.id]);
  return <section class="panel report"><h2>{p.name}'s report</h2>
    <h3>Minutes played, last 7 days</h3><div class="week" role="img" aria-label={days.map((x) => `${x.d.toLocaleDateString(undefined, { weekday: 'long' })} ${mins(x.v?.sec ?? 0)} minutes`).join(', ')}>{days.map((x, i) => { const m = mins(x.v?.sec ?? 0); return <div key={i}><b>{m || ''}</b><i style={{ height: `${(m / max) * 100}%` }} /><span>{x.d.toLocaleDateString(undefined, { weekday: 'short' })}</span></div>; })}</div>
    <dl><div><dt>This week</dt><dd>{sum('puzzles')} puzzles, {sum('lessons')} lessons, {sum('games')} games</dd></div><div><dt>Lessons finished</dt><dd>{done} of {LESSONS.length}</dd></div><div><dt>Highest test passed</dt><dd>{rank?.name ?? 'None yet'}</dd></div><div><dt>Puzzle score</dt><dd>{p.rating}</dd></div><div><dt>Solved on the first try</dt><dd>{p.tried ? `${p.solved} of ${p.tried} puzzles` : 'No puzzles yet'}</dd></div><div><dt>Strongest character beaten</dt><dd>{top ? `${top.name}, level ${top.level}` : 'None yet'}</dd></div>{acc.length > 0 && <div><dt>Careful moves in recent games</dt><dd>{Math.round(acc.reduce((n, g) => n + g.accuracy!, 0) / acc.length)}%</dd></div>}<div><dt>Days in a row</dt><dd>{streak(p)} now, best {p.bestStreak}</dd></div></dl>
    {good.length > 0 && <p><b>Going well:</b> {good.map((x) => x.n).join(', ')}.</p>}{weak.length > 0 && <p><b>Worth practising:</b> {weak.map((x) => x.n).join(', ')}.</p>}</section>;
}
