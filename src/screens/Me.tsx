import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { part } from '../ui/parts';
import { Btn, Bar, Top, Toggle, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, BODIES, HATS, GLASSES, NECKS, SCENES } from '../ui/critters';
import { Piece, PIECE_SETS, BOARDS } from '../ui/pieces';
import { BADGES } from '../content/badges';
import { RANKS } from '../content/lessons';
import { botById } from '../content/bots';
import { Purse } from './Home';
import { GrownUpGate, NewPlayer, PlayerChip } from './Players';
import { NESTS, Twigs } from '../ui/nest';
import { Fitting, Thing } from '../ui/treasure';
import { Parcel } from '../ui/tokens';
import { GIFTS, giftByKey, worldOf, type Gift } from '../content/gifts';
import { WRAP } from '../content/friends';
import { WORLDS } from '../content/worlds';
import '../content/worlds2';
import { Medal } from '../ui/notes';
import { act, calm, fly, middle } from '../ui/motion';
import { burst } from '../anim/particles';
import { glide } from '../anim/keys';
import { perform } from '../anim/actor';
import { feel, jump, mark, plop } from '../anim/joy';
import { Card } from '../ui/small';
import { useMe, useStore, update, updateSave, importSave, level, streak, today, dayOf, secondsLeft, MOST, type Outfit, type Profile } from '../state/store';
import { sfx, canSpeak } from '../core/sound';
import { useInstall, saveBackup, isIos, standalone } from '../pwa';

/** The switches that a child and a grown-up can both set. Every child has its own. */
function Switches({ p }: { p: Profile }) {
  const set = (k: keyof Profile['set']) => (v: boolean) => updateSave(() => { p.set[k] = v; });
  return <><Toggle on={p.set.sound} set={set('sound')}><b>Sounds</b></Toggle>
    {canSpeak && <Toggle on={p.set.voice} set={set('voice')}><b>Read to me</b><small>Pip reads lessons and tips out loud</small></Toggle>}
    {typeof navigator !== 'undefined' && !!navigator.vibrate && matchMedia('(pointer: coarse)').matches && <Toggle on={p.set.buzz} set={set('buzz')}><b>Feel it</b><small>The phone shakes a little when something happens</small></Toggle>}
    <Toggle on={p.set.dots} set={set('dots')}><b>Show where pieces can go</b></Toggle>
    <Toggle on={p.set.coords} set={set('coords')}><b>Letters and numbers on the board</b></Toggle>
    <Toggle on={p.set.calm} set={set('calm')}><b>Calm mode</b><small>Less movement, no confetti</small></Toggle></>;
}

export function Me() {
  const p = useMe(), lv = level(p.stars);
  return <main class="page"><Top title="My nest" read><Purse p={p} /></Top>
    <section class="nest big"><div class={`nest-spot small ${lv.level > 15 ? 'starry' : ''}`}><Twigs lining={p.outfit.nest} /><span class="nest-bird"><Bird outfit={p.outfit} round={false} size="100%" /></span><Twigs front level={lv.level} lining={p.outfit.nest} /></div><div class="nest-info"><h2>{p.name}</h2><b>Nest level {lv.level}</b><Bar v={lv.have} max={lv.need} color="var(--gold)" label="Nest level progress" /><small>{lv.need - lv.have} stars to level {lv.level + 1}</small></div><PlayerChip p={p} /></section>
    <div class="cards"><Card to="#/shop" icon="gift" c="#ef6351" t="Dress up and shop" d="Hats, a softer nest, boards and pieces" /><Card to="#/badges" icon="crown" c="#7d4fb0" t="Badges" d={`${Object.keys(p.badges).length} of ${BADGES.length}`} /><Card to="#/games" icon="clock" c="#3a86c8" t="My games" d={`${p.games.length} saved`} /></div>
    <section class="panel"><h2>Settings</h2>
      <Switches p={p} /></section>
    <div class="row center"><Btn kind="plain" icon="gear" href="#/grownups">Grown-ups</Btn></div></main>;
}

const Report = part(() => import('./Report'))('Report');

type Tab = 'hat' | 'eyes' | 'neck' | 'body' | 'bg' | 'nest' | 'board' | 'pieces';
const TABS: [Tab, string][] = [['hat', 'Hats'], ['eyes', 'Glasses'], ['neck', 'Scarves'], ['body', 'Colours'], ['bg', 'Places'], ['nest', 'Nest'], ['board', 'Boards'], ['pieces', 'Pieces']];
export function Shop() {
  const p = useMe(); const [tab, setTab] = useState<Tab>('hat'), [trying, setTry] = useState<{ id: string; cost: number; name: string } | null>(null), [joy, setJoy] = useState(false); const glass = useRef<HTMLDivElement>(null), off = useRef(0); useEffect(() => () => clearTimeout(off.current), []);
  /** The bird likes what it sees in the mirror. */
  const wow = (n: number, kind: 'spark' | 'heart' = 'spark') => { const g = glass.current, m = middle(g); burst(m, { n, speed: 470, size: kind === 'heart' ? 24 : 18, kind }); act(g?.querySelector('svg.rig'), 'poke', 700); plop(g, 1); void perform(g, kind === 'heart' ? 'dance' : 'spin'); };
  const all: { id: string; name: string; cost: number }[] = tab === 'hat' ? HATS : tab === 'eyes' ? GLASSES : tab === 'neck' ? NECKS : tab === 'body' ? BODIES : tab === 'bg' ? SCENES : tab === 'nest' ? NESTS : tab === 'board' ? BOARDS : PIECE_SETS;
  const key = (id: string) => `${tab}:${id}`, has = (id: string) => p.owned.includes(key(id)), own = (x: { id: string; cost: number }) => (giftByKey(key(x.id)) ? has(x.id) : !x.cost || has(x.id)); const wearing = tab === 'board' ? p.board : tab === 'pieces' ? p.pieces : p.outfit[tab as keyof Outfit] ?? 'none';
  /** What a world or a friend gives is not for sale: it is here once the child has it. The others wait, still wrapped. */
  const items = all.filter((x) => !giftByKey(key(x.id)) || has(x.id)), waits = GIFTS.filter((g) => g.key.startsWith(tab + ':') && !p.owned.includes(g.key));
  const wear = (id: string) => update((q) => { if (tab === 'board') q.board = id; else if (tab === 'pieces') q.pieces = id; else q.outfit = { ...q.outfit, [tab]: id }; });
  const choose = (x: { id: string; cost: number; name: string }) => { sfx('tap'); if (own(x)) { wear(x.id); setTry(null); } else setTry(x); if (wearing !== x.id) wow(8); };
  const buy = () => { if (!trying || p.gems < trying.cost) return; const id = trying.id; update((q) => { q.gems -= trying.cost; q.owned.push(key(id)); }); wear(id); setTry(null); sfx('lift'); setJoy(true); clearTimeout(off.current); off.current = window.setTimeout(() => setJoy(false), 3200);
    // The gems hop out of the purse into the mirror, one by one. With the last one it belongs to the child.
    const to = () => glass.current ?? document.querySelector('.mini-board'), from = middle(document.querySelector('.shop .purse a, .shop .purse')); if (!from || calm()) { sfx('win'); return; } plop(document.querySelector('.shop .purse'), 2);
    void fly('gem', Math.min(8, Math.ceil(trying.cost / 6)), from, () => middle(to()), (k, of) => { plop(to(), k / 2); feel('slide'); if (k < of) return; sfx('win'); feel('win'); mark(middle(to()), 84, true); wow(11, 'heart'); jump(to()?.querySelector('.rig, .fitting'), 24, 60, 2); burst(middle(to()), { kind: ['paper', 'feather'], n: 20, speed: 640 }); jump(document.querySelector('.items .on'), 10, 160); }, 60); };
  // The mirror makes room for the price and comes back, instead of jumping.
  const spot = useRef<number | null>(null); useLayoutEffect(() => { const e = glass.current; if (!e) { spot.current = null; return; } const x = e.offsetLeft, a = spot.current; spot.current = x; if (a !== null && Math.abs(a - x) > 2) glide(e, (k) => ({ translate: `${((a - x) * (1 - k)).toFixed(1)}px 0` }), { hz: 3, z: 0.6 }); });
  // Another shelf: its things hop onto it one after the other.
  const shelf = useRef<HTMLDivElement>(null), old = useRef<Tab>(tab); useLayoutEffect(() => { if (old.current === tab) return; old.current = tab; [...shelf.current!.children].slice(0, 15).forEach((e, i) => glide(e, (k) => ({ scale: String(+(0.72 + 0.28 * k).toFixed(3)), translate: `0 ${(22 * (1 - k)).toFixed(1)}px` }), { hz: 3.6, z: 0.48, delay: i * 20 })); }, [tab]);
  const show: Outfit = trying && !['board', 'pieces'].includes(tab) ? { ...p.outfit, [tab]: trying.id } : p.outfit; const bd = BOARDS.find((b) => b.id === (tab === 'board' && trying ? trying.id : p.board))!, ps = tab === 'pieces' && trying ? trying.id : p.pieces;
  return <main class="page shop"><Top title="Dress up" back="#/me" read><Purse p={p} /></Top>
    <div class="shop-top">{tab === 'board' || tab === 'pieces' ? <div class="mini-board" style={{ '--sq-l': bd.l, '--sq-d': bd.d, '--edge': bd.edge }}>{[12, 11, 10, 14, 6, 5, 2, 4].map((k, i) => <span key={`${bd.id}${ps}${i}`} class={(i + (i >> 2)) % 2 ? 'd' : 'l'} style={{ animationDelay: `${i * 0.035}s` }}><Piece p={k} set={ps} /></span>)}</div> : <div class="mirror" ref={glass}><Fitting outfit={show} nest={tab === 'nest'} mood={trying || joy ? 'cheer' : 'happy'} /></div>}
      {trying && <div class="buy"><b>{trying.name}</b>{p.gems >= trying.cost ? <Btn kind="gold" icon="gem" onClick={buy}>Buy for {trying.cost}</Btn> : <p>You need {trying.cost - p.gems} more gems. Solve puzzles to earn some!</p>}<Btn kind="plain" onClick={() => setTry(null)}>Not now</Btn></div>}</div>
    <div class="chips">{TABS.map(([t, n]) => <button type="button" aria-pressed={tab === t} key={t} class={tab === t ? 'on' : ''} onClick={() => { setTab(t); setTry(null); sfx('tap'); }}>{n}</button>)}</div>
    <div class="items" ref={shelf}>{items.map((x) => <button type="button" key={x.id} class={`${wearing === x.id ? 'on' : ''} ${trying?.id === x.id ? 'try' : ''}`} aria-pressed={wearing === x.id} onClick={() => choose(x)}>
      {tab === 'board' ? <span class="sw" style={{ background: `conic-gradient(${(x as (typeof BOARDS)[0]).d} 25%, ${(x as (typeof BOARDS)[0]).l} 0 50%, ${(x as (typeof BOARDS)[0]).d} 0 75%, ${(x as (typeof BOARDS)[0]).l} 0)` }} /> : tab === 'pieces' ? <span class="sw2"><Piece p={6} set={x.id} /><Piece p={10} set={x.id} /></span> : tab === 'nest' ? <Thing g={{ key: key(x.id) }} size={84} /> : <Bird outfit={{ ...p.outfit, [tab]: x.id }} size={84} />}
      <b>{x.name}</b><small>{wearing === x.id ? 'On' : own(x) ? 'Yours' : <><Icon n="gem" size={15} class="blue" /> {x.cost}</>}</small></button>)}</div>
    {waits.length > 0 && <section class="panel waits"><h2>Presents that wait for you</h2><p>You cannot buy these. A world gives one when all its lanterns shine. A friend gives one for four tokens.</p><div>{waits.map((g) => <Waiting key={g.key} g={g} />)}</div></section>}</main>;
}
const Waiting = ({ g }: { g: Gift }) => { const w = WORLDS[g.world ?? 0], b = g.friend ? botById(g.friend) : null; return <a href={b ? `#/friend/${b.id}` : '#/worlds'} onClick={() => sfx('tap')}>{b ? <Parcel paper={WRAP[b.id][0]} ribbon={WRAP[b.id][1]} size={48} /> : <Parcel paper={w.hills[1]} ribbon="#ffcf4a" size={48} />}<span>{b ? b.name : worldOf(g)}</span></a>; };
export function Badges() {
  const p = useMe();
  return <main class="page"><Top title="My badges" back="#/me"><span class="count">{Object.keys(p.badges).length} / {BADGES.length}</span></Top><ul class="badges">{BADGES.map((b) => { const got = p.badges[b.id], v = Math.min(b.have(p), b.need); return <li key={b.id} class={`${got ? 'got' : ''} ${got && Date.now() - got < 6e5 ? 'fresh-one' : ''}`} style={{ '--c': b.color }}><Medal icon={b.icon} color={got ? b.color : '#b9c2d0'} plain={!got} /><b>{b.name}</b><small>{b.how}</small>{!got && b.need > 1 && <Bar v={v} max={b.need} color={b.color} label={b.name} />}</li>; })}</ul></main>;
}

// ---- grown-ups ----
export function Grownups() {
  const [ok, setOk] = useState(false), s = useStore(), back = s.active ? '#/me' : '#/';
  return ok ? <Corner back={back} /> : <main class="page"><Top title="Grown-ups" back={back} /><GrownUpGate onOpen={() => setOk(true)} /></main>;
}
/** What a child did in the last seven days, in a few words. */
function lately(p: Profile) {
  const d = new Date(); let sec = 0, lessons = 0, puzzles = 0, games = 0;
  for (let i = 0; i < 7; i++) { const x = dayOf(p, today(d)); sec += x.sec; lessons += x.lessons; puzzles += x.puzzles; games += x.games; d.setDate(d.getDate() - 1); }
  const n = (k: number, w: string) => (k ? [`${k} ${w}${k > 1 ? 's' : ''}`] : []);
  return { mins: Math.round(sec / 60), what: [...n(lessons, 'lesson'), ...n(puzzles, 'puzzle'), ...n(games, 'game')].join(', ') };
}
/** One child among the others. Tapping it opens the report and the settings below. */
function Child({ p, on, pick }: { p: Profile; on: boolean; pick: () => void }) {
  const w = lately(p), st = streak(p), now = Math.round(dayOf(p).sec / 60);
  return <button type="button" class={`child ${on ? 'on' : ''}`} aria-pressed={on} onClick={pick}><Bird outfit={p.outfit} size={64} /><span><b>{p.name}</b><small>Nest level {level(p.stars).level}{st > 1 ? `, ${st} days in a row` : ''}</small><small>Today {now} min{p.limit ? ` of ${p.limit}` : ''}{secondsLeft(p) <= 0 ? ', time is up' : ''}</small><small>This week {w.mins} min{w.what && `: ${w.what}`}</small></span></button>;
}
function Corner({ back }: { back: string }) {
  const s = useStore(); const [id, setId] = useState(s.active ?? s.profiles[0]?.id), p = s.profiles.find((x) => x.id === id) ?? s.profiles[0]; const [del, setDel] = useState(false), [msg, setMsg] = useState(''), [imp, setImp] = useState<string | null>(null), [add, setAdd] = useState(false); const { offline } = useInstall(); const file = useRef<HTMLInputElement>(null);
  const save = async () => { const how = await saveBackup(); setMsg(how === 'saved' ? 'Backup saved to your downloads.' : how === 'shared' ? 'Backup saved.' : ''); };
  const load = async (e: Event) => { const f = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = ''; if (!f) return; const t = await f.text(); try { const r = JSON.parse(t); if (r.v !== 1 || !r.profiles?.length) throw 0; setImp(t); } catch { setMsg('That file is not a Little Rookery backup.'); } };
  if (add) return <NewPlayer onDone={() => setAdd(false)} />;
  return <main class="page"><Top title="Grown-ups" back={back} />
    <section class="children" aria-label="Your children">{s.profiles.map((x) => <Child key={x.id} p={x} on={x.id === p?.id} pick={() => setId(x.id)} />)}{s.profiles.length < MOST && <button type="button" class="child new" onClick={() => setAdd(true)}><span class="addbird"><Icon n="plus" size={34} /></span><span><b>Add a child</b><small>With their own bird, lessons and settings</small></span></button>}</section>
    {p ? <><Report key={p.id} p={p} />
      <section class="panel"><h2>Settings for {p.name}</h2>
        <label class="field">Name<input value={p.name} maxLength={14} onChange={(e) => { const v = (e.target as HTMLInputElement).value.trim(); if (v) updateSave(() => { p.name = v; }); }} /></label>
        <label class="field">Lessons open from the start<select value={p.startRank} onChange={(e) => updateSave(() => { p.startRank = +(e.target as HTMLSelectElement).value; })}>{RANKS.map((r, i) => <option key={r.id} value={i}>{i ? `Up to ${r.name}: ${r.about.toLowerCase()}` : `${r.name}: ${r.about.toLowerCase()}`}</option>)}</select></label>
        <label class="field">Play time each day<select value={p.limit} onChange={(e) => updateSave((q) => { p.limit = +(e.target as HTMLSelectElement).value; for (const k in q.extra) if (k.startsWith(p.id)) delete q.extra[k]; })}>{[...new Set([0, 15, 20, 30, 45, 60, 90, p.limit])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m ? `${m} minutes` : 'No limit'}</option>)}</select></label>
        <Switches p={p} />
        <Btn kind="danger" icon="trash" onClick={() => setDel(true)}>Delete {p.name}</Btn></section></> : <p>No children yet.</p>}
    <section class="panel"><h2>Backup</h2><p>Progress is stored only on this device. Clearing the browser's data removes it, so save a copy now and then. You can also use the copy to move to another device.</p>{isIos() && !standalone() && <p><b>On an iPhone or iPad:</b> Safari clears a page that nobody has opened for a week, and the progress with it. Add Little Rookery to the Home Screen, where it is safe. That app starts empty, so save a backup here first and open it there.</p>}
      <div class="row"><Btn kind="soft" icon="down" onClick={save}>Save a backup</Btn><Btn kind="soft" onClick={() => file.current?.click()}>Open a backup</Btn><input ref={file} type="file" accept="application/json,.json" hidden onChange={load} /></div>{msg && <p class="note" role="status">{msg}</p>}</section>
    <section class="panel"><h2>About</h2><p>Little Rookery has no ads, no accounts, no chat and no tracking. {offline ? 'This device has the whole app, so it works without internet.' : 'After the first visit it works without internet.'}</p><p>Puzzles come from the Lichess puzzle database, which is in the public domain. Fonts: Andika and Grandstander, under the SIL Open Font License. Everything else was made for this app.</p></section>
    {del && p && <Sheet label="Delete a child" onClose={() => setDel(false)}><h2>Delete {p.name}?</h2><p>All of {p.name}'s progress will be gone. This cannot be undone.</p><div class="row center"><Btn onClick={() => setDel(false)}>Keep</Btn><Btn kind="danger" onClick={() => { updateSave((q) => { q.profiles = q.profiles.filter((x) => x.id !== p.id); if (q.active === p.id) q.active = null; }); setDel(false); setId(undefined as unknown as string); }}>Delete</Btn></div></Sheet>}
    {imp && <Sheet label="Open a backup" onClose={() => setImp(null)}><h2>Open this backup?</h2><p>It replaces every child on this device with the children in the file.</p><div class="row center"><Btn onClick={() => setImp(null)}>Cancel</Btn><Btn kind="danger" onClick={() => { try { importSave(imp); setMsg('Backup opened.'); } catch { setMsg('That file could not be opened.'); } setImp(null); }}>Replace</Btn></div></Sheet>}
  </main>;
}
