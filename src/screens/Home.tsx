import { useState } from 'preact/hooks';
import { Btn, Bar, Sheet, Confetti, Pip, Say, ReadPage } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, Critter, BODIES } from '../ui/critters';
import { WORLDS, Backdrop, Spot } from '../content/worlds';
import { RANKS } from '../content/lessons';
import { NestEgg } from './Learn';
import { Card } from './Puzzles';
import { nextLesson, nextTest, currentWorld, suggested, pawnsFirst, playLink, eggReady } from '../core/pace';
import { useMe, useStore, update, updateSave, getSave, newProfile, keepStorage, streak, level, GOALS, goalCount, goalsDone, today, type Profile } from '../state/store';
import { botById as BOT } from '../content/bots';
import { sfx, canSpeak, say, sayList } from '../core/sound';
import { canInstall, install, useInstall, isIos, standalone } from '../pwa';

export function Purse({ p }: { p: Profile }) { return <span class="purse"><span title="Stars" aria-label={`${p.stars} stars`}><Icon n="star" size={20} class="gold" />{p.stars}</span><a href="#/shop" aria-label={`${p.gems} gems. Open the shop`}><Icon n="gem" size={20} class="blue" />{p.gems}</a></span>; }

const greeted = new Set<string>();
export function Home() {
  const p = useMe(), s = useStore(), l = nextLesson(p), t = nextTest(p), w = currentWorld(p), b = suggested(p), pawns = pawnsFirst(p), lv = level(p.stars), st = streak(p), dn = goalsDone(p), ready = eggReady(p), done = p.egg === today(); const [egg, setEgg] = useState(0); useInstall(); const [ios, setIos] = useState(false);
  const h = new Date().getHours(); const hello = h < 12 ? 'Good morning' : h < 18 ? 'Hello' : 'Good evening';
  const hatch = () => { const g = 8 + Math.floor(Math.random() * 13); sfx('crack'); update((q) => { if (q.egg === today()) return; q.egg = today(); q.gems += g; }); setEgg(g); };
  const visit = Object.keys(p.lessons).length + p.solved + p.games.length;
  const [hi] = useState(() => { if (greeted.has(p.id)) return ''; greeted.add(p.id); return `${hello}, ${p.name}! ${ready ? 'Your egg is ready to hatch!' : done ? 'What shall we play?' : l ? (visit ? `Your next lesson is: ${l.name}. It is the red one.` : 'Tap the big red card to start your first lesson.') : t >= 0 ? `You are ready for the ${RANKS[t].name} test. It is the red one.` : 'What shall we play today?'}`; });
  return (
    <main class="page home">{hi && <Say text={hi} />}
      <section class="nest">
        <a class="nest-bird" href="#/me" aria-label="My bird"><Bird outfit={p.outfit} size="100%" mood={dn === 3 ? 'cheer' : 'happy'} /></a>
        <div class="nest-info"><h1>{hello}, {p.name}!</h1><div class="lvl"><b>Nest level {lv.level}</b><Bar v={lv.have} max={lv.need} color="var(--gold)" label="Nest level progress" /></div><div class="facts">{st > 0 && <span><Icon n="fire" size={20} class="red" /> {st} day{st > 1 ? 's' : ''}</span>}<Purse p={p} /><ReadPage /></div></div>
      </section>
      <div class="home-grid">
        {l ? <a class="go learn" href={`#/lesson/${l.id}`} onClick={() => sfx('tap')}><NestEgg i={l.rank} size={74} /><span><small>{visit ? 'Next lesson' : 'Start here'}</small><b>{l.name}</b><i>{l.about}</i></span></a>
          : t >= 0 ? <a class="go learn" href={`#/test/${RANKS[t].id}`} onClick={() => sfx('tap')}><NestEgg i={t} size={74} /><span><small>You are ready</small><b>{RANKS[t].name} test</b><i>Show what you know</i></span></a>
          : <a class="go learn" href="#/learn"><NestEgg i={5} size={74} /><span><small>Lessons</small><b>You know it all!</b><i>Play your favourites again</i></span></a>}
        <a class="go world" href={`#/world/${w}`} onClick={() => sfx('tap')}><Backdrop w={w} class="hero-bg" lit={p.worlds[w] / 30} /><Spot w={w} i={Math.min(5, Math.floor(p.worlds[w] / 5))} lit size={86} /><span><small>Lantern Journey</small><b>{WORLDS[w].name}</b><i>{Math.floor(p.worlds[w] / 5)} of 6 lanterns lit</i></span></a>
        <a class="go bot" href={p.current ? '#/game' : `#${playLink(p)}`} onClick={() => sfx('tap')}><Critter kind={(p.current ? BOT(p.current.bot) : b).animal} size={86} /><span><small>{p.current ? 'Carry on playing' : pawns ? 'Pawn race' : 'Play a game'}</small><b>{(p.current ? BOT(p.current.bot) : b).name}</b><i>{p.current ? `Move ${Math.floor(p.current.moves.length / 2) + 1}` : pawns ? 'A small game with only pawns' : b.blurb}</i></span></a>
      </div>
      <section class="today"><h2>Today</h2><ul>{GOALS.map((g) => { const n = goalCount(p, g.key), ok = n >= g.need; return <li key={g.key} class={ok ? 'ok' : ''}><a href={g.key === 'games' ? (p.current ? '#/game' : `#${playLink(p)}`) : g.to}><span class="tick">{ok && <Icon n="check" size={20} />}</span>{g.text}{g.need > 1 && <em>{Math.min(n, g.need)} / {g.need}</em>}</a></li>; })}</ul>
        <div class={`egg ${ready ? 'ready' : ''}`}><Egg /><p>{done ? 'Hatched! A new egg comes tomorrow. Play on or stop, both are fine.' : ready ? 'Your egg is ready!' : `Do ${2 - dn} more to hatch the egg`}</p>{ready && <Btn kind="gold" onClick={hatch}>Hatch it</Btn>}</div></section>
      <div class="cards"><Card to="#/daily" icon="star" c="#f5a524" t="Puzzle of the day" d={p.daily[today()] === undefined ? 'A fresh one every day' : 'Done for today'} done={p.daily[today()] !== undefined} /><Card to="#/race" icon="bolt" c="#ef6351" t="Puzzle race" d="Two minutes. Go!" /><Card to="#/badges" icon="crown" c="#7d4fb0" t="My badges" d={`${Object.keys(p.badges).length} earned`} /></div>
      {!standalone() && !s.installHint && (canInstall() || isIos()) && visit > 2 && <div class="install"><p><b>Keep Little Rookery on this device.</b> It opens like an app and works without internet.</p><div class="row">{canInstall() ? <Btn kind="soft" icon="down" onClick={() => { void install(); }}>Install</Btn> : <Btn kind="soft" onClick={() => setIos(true)}>Show me how</Btn>}<Btn kind="plain" onClick={() => updateSave((q) => { q.installHint = true; })}>Not now</Btn></div></div>}
      {ios && <Sheet label="Add to Home Screen" onClose={() => setIos(false)}><h2>Add to your Home Screen</h2><ol class="how"><li>Tap the Share button in Safari.</li><li>Choose "Add to Home Screen".</li><li>Tap Add. Done!</li></ol></Sheet>}
      {egg > 0 && <Sheet label="Your egg hatched" onClose={() => setEgg(0)}><Confetti /><Say text={`Crack! ${egg} gems!`} /><Egg open /><h2>{egg} gems!</h2><p>Spend them on hats, boards and pieces, or save them up.</p><div class="row center"><Btn href="#/shop" kind="gold">Go to the shop</Btn><Btn kind="soft" onClick={() => setEgg(0)}>Save them</Btn></div><p class="muted">This is a good place to stop for today.</p></Sheet>}
    </main>
  );
}
const Egg = ({ open }: { open?: boolean }) => <svg viewBox="0 0 100 100" width={open ? 150 : 84} height={open ? 150 : 84} class="eggpic" aria-hidden="true"><ellipse cx="50" cy="88" rx="40" ry="10" fill="#b98a4c" /><path d="M10 82q20 8 40 6t40-8M14 88q30 10 72 0" stroke="#8a5f2c" stroke-width="3" fill="none" />{open ? <><path d="M24 58q0 28 26 28t26-28l-9 7-8-8-9 8-9-8-8 8z" fill="#fff3d9" stroke="#22304a" stroke-width="2.500" stroke-linejoin="round" /><path d="M50 14l18 12-18 34-18-34z" fill="#58b7d8" stroke="#22304a" stroke-width="2.500" stroke-linejoin="round" /><path d="M32 26h36M44 26l6 34 6-34" stroke="#22304a" stroke-width="2" fill="none" /></> : <><path d="M50 14c17 0 27 24 27 43a27 27 0 0 1-54 0c0-19 10-43 27-43z" fill="#fff3d9" stroke="#22304a" stroke-width="2.500" /><circle cx="42" cy="42" r="5" fill="#ef6351" /><circle cx="60" cy="56" r="7" fill="#f5a524" /><circle cx="40" cy="66" r="6" fill="#3aa17e" /><circle cx="58" cy="32" r="4" fill="#3a86c8" /></>}</svg>;

const LEVELS = [['I am new to chess', 0], ['I know how the pieces move', 1], ['I can checkmate', 2], ['I know forks and pins', 3]] as const;
/** With a daily limit on, new players are added in the grown-ups' corner, or the limit would be easy to dodge. */
export function NewPlayer({ first, onDone }: { first?: boolean; onDone: () => void }) {
  const [step, setStep] = useState(first ? 0 : 1), [name, setName] = useState(''), [body, setBody] = useState('indigo'), [voice, setVoice] = useState(false), [lit, setLit] = useState(-1);
  const know = `Nice to meet you, ${name.trim()}! How much chess do you know?`, ask = () => sayList(know, LEVELS.map(([t]) => t), setLit);
  const bird = { body, hat: 'none', eyes: 'none', neck: 'scarf-red', bg: 'sky' };
  const make = (rank: number) => { const p = newProfile(name.trim(), body, rank, voice); updateSave((s) => { s.profiles.push(p); s.active = p.id; }); void keepStorage(); sfx('win'); location.hash = first && !rank ? '/lesson/board' : '/'; onDone(); };
  return (
    <main class="welcome"><Backdrop w={0} class="scene-bg" lit={1} />
      <div class="welcome-card">
        {step === 0 && <><Logo /><Bird outfit={bird} round={false} size={170} mood="cheer" /><h1>Little Rookery</h1><p>Learn chess with a nest full of friends.</p><Btn big kind="gold" onClick={() => setStep(1)}>Let's play</Btn></>}
        {step === 1 && <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { sfx('tap'); setStep(canSpeak ? 2 : 3); } }}><Bird outfit={bird} size={140} /><h2>What is your name?</h2><input class="name" value={name} maxLength={14} autocomplete="off" autocapitalize="words" aria-label="Your name" placeholder="A nickname is fine" ref={(el) => { if (el && !name) el.focus(); }} onInput={(e) => setName((e.target as HTMLInputElement).value)} /><h3>Pick your colour</h3><div class="swatches">{BODIES.filter((b) => !b.cost).map((b) => <button type="button" key={b.id} aria-label={b.name} aria-pressed={body === b.id} class={body === b.id ? 'on' : ''} style={{ background: b.f }} onClick={() => { setBody(b.id); sfx('tap'); }} />)}</div><button class={`btn gold big ${name.trim() ? '' : 'off'}`} disabled={!name.trim()}><span>Next</span></button>{!first && <Btn kind="plain" onClick={onDone}>Cancel</Btn>}</form>}
        {step === 3 && <><Pip text={know} speak={false} onSpeak={ask} /><div class="options">{LEVELS.map(([t, r], k) => <button type="button" key={r} class={`option pic ${lit === k ? 'hear' : ''}`} onClick={() => make(r)}><NestEgg i={r} size={44} />{t}</button>)}</div></>}
        {step === 2 && <><Pip text="Shall I read things out loud for you?" speak={false} />{canSpeak ? <div class="options"><button type="button" class="option pic" onClick={() => { setVoice(true); setStep(3); ask(); }}><Icon n="sound" size={34} />Yes, read to me</button><button type="button" class="option pic" onClick={() => { setStep(3); sfx('tap'); }}><Icon n="learn" size={34} />No, I can read</button></div> : null}{canSpeak && <Btn kind="plain" icon="sound" onClick={() => say('Hello! I am Pip. Let us play chess!')}>Hear Pip's voice</Btn>}</>}
      </div>
    </main>
  );
}
export const Logo = () => <svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#1f6f66" /><path d="M16 14h7v5h5v-5h8v5h5v-5h7v13q0 4-4 4H20q-4 0-4-4z" fill="#ffc93c" /><path d="M21 31h22l3 19H18z" fill="#fff3d9" /><circle cx="28" cy="39" r="2.600" fill="#22304a" /><circle cx="36" cy="39" r="2.600" fill="#22304a" /><path d="M28.500 43h7L32 48z" fill="#ef6351" /></svg>;
export function Who() {
  const s = useStore(); const [add, setAdd] = useState(false); if (add || !s.profiles.length) return <NewPlayer first={!s.profiles.length} onDone={() => setAdd(false)} />;
  return <main class="welcome"><Backdrop w={0} class="scene-bg" lit={1} /><div class="welcome-card wide"><h1>Who is playing?</h1><div class="who">{s.profiles.map((p) => <button type="button" key={p.id} onClick={() => { updateSave((q) => { q.active = p.id; }); sfx('good'); location.hash = '/'; }}><Bird outfit={p.outfit} size={120} /><b>{p.name}</b></button>)}{getSave().profiles.length < 8 && !s.limit && <button type="button" onClick={() => setAdd(true)}><span class="addbird"><Icon n="plus" size={48} /></span><b>New player</b></button>}</div><Btn kind="plain" icon="gear" href="#/grownups">Grown-ups</Btn></div></main>;
}
