// Who is playing: every child has a bird, a nest and settings of its own. Here they are chosen and added.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Btn, Pip, Top } from '../ui/common';
import { Icon } from '../ui/icons';
import { NestEgg } from '../ui/small';
import { Bird, Critter, BODIES } from '../ui/critters';
import { act, burst, calm, middle } from '../ui/motion';
import { Backdrop } from '../content/worlds';
import { choose, getSave, keepStorage, level, MOST, newProfile, streak, updateSave, useStore, type Profile } from '../state/store';
import { canSpeak, say, sayList, sfx } from '../core/sound';
import '../styles/players.css';

/** Who has been said hello to. The bird flies in again when another child takes over. */
export const greeted = new Set<string>();
const go = (h: string) => { location.hash = h; };

/** A sum that a small child cannot do. */
export function GrownUpGate({ onOpen, why = 'For grown-ups only' }: { onOpen: () => void; why?: string }) {
  const [v, setV] = useState(''), [bad, setBad] = useState(false), q = useMemo(() => [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)], [bad]);
  return <form class="gate" onSubmit={(e) => { e.preventDefault(); if (+v === q[0] * q[1]) { sfx('good'); onOpen(); } else { setBad(!bad); setV(''); sfx('oops'); } }}><Icon n="lock" size={44} /><h2>{why}</h2><label class="field">What is {q[0]} × {q[1]}?<input inputMode="numeric" autocomplete="off" value={v} onInput={(e) => setV((e.target as HTMLInputElement).value.replace(/\D/g, ''))} /></label><button class="btn main big"><span>Open</span></button></form>;
}

/** All children on this device, each with the own bird. */
function Players({ now, onPick }: { /** Who is playing at the moment. */ now?: string; onPick: (p: Profile) => void }) {
  const s = useStore(), [gone, setGone] = useState('');
  const pick = (p: Profile, e: Event) => { if (gone) return; setGone(p.id); sfx('good'); const el = e.currentTarget as Element; act(el.querySelector('svg.rig'), 'poke', 700); burst(middle(el.querySelector('svg')), { n: 12, r: 96, size: 18 }); setTimeout(() => onPick(p), calm() ? 0 : 420); };
  return <div class="who">{s.profiles.map((p) => { const st = streak(p); return <button type="button" key={p.id} class={`${p.id === now ? 'now' : ''} ${gone === p.id ? 'chosen' : ''}`} aria-current={p.id === now ? 'true' : undefined} onClick={(e) => pick(p, e)}><Bird outfit={p.outfit} size={112} mood={gone === p.id ? 'cheer' : 'happy'} /><b>{p.name}</b><small>{p.id === now ? 'Playing now' : `Nest level ${level(p.stars).level}${st > 1 ? `, ${st} days` : ''}`}</small></button>; })}
    {s.profiles.length < MOST && <button type="button" class="add" onClick={() => { sfx('tap'); go('/new'); }}><span class="addbird"><Icon n="plus" size={48} /></span><b>Add a child</b></button>}</div>;
}
/** The button at the top of the home screen. It shows who is playing, and lets another child take over. */
export const PlayerChip = ({ p }: { p: Profile }) => <a class="player-chip" href="#/who" aria-label={`${p.name} is playing. Change player`} onClick={() => sfx('tap')}><Bird outfit={p.outfit} size={46} /><span>Players</span></a>;
/** The first page when more than one child plays here, and the page behind the button. */
export function Who({ asked }: { /** The child came here with the button. */ asked?: boolean }) {
  const s = useStore(); if (!s.profiles.length) return <NewPlayer first onDone={() => {}} />;
  // When the app is opened, whoever was playing goes on where the page was. Another child starts at home.
  const pick = (p: Profile) => { const same = p.id === s.active; if (!same) greeted.delete(p.id); if (asked || !same) go('/'); choose(p.id); };
  return <main class="welcome"><Backdrop w={0} class="scene-bg" lit={1} /><div class="welcome-card wide"><h1>Who is playing?</h1><Players now={asked ? s.active ?? undefined : undefined} onPick={pick} /><div class="row center">{asked && s.active && <Btn kind="soft" href="#/">Back</Btn>}<Btn kind="plain" icon="gear" href="#/grownups">{asked ? 'Settings for each child' : 'Grown-ups'}</Btn></div></div></main>;
}
/** One more child. When somebody has a time limit, a grown-up has to do it, or the limit would be easy to dodge. */
export function Newcomer() {
  const s = useStore(), [ok, setOk] = useState(() => !s.profiles.some((p) => p.limit)), back = () => go('/'), full = s.profiles.length >= MOST;
  if (full) return <main class="page finish"><h1>The tree is full</h1><p>{MOST} children can play on one device. A grown-up can make room in the grown-ups' corner.</p><Btn href="#/">Fly home</Btn></main>;
  return ok ? <NewPlayer onDone={back} /> : <main class="page"><Top title="Add a child" back="#/" /><GrownUpGate why="Please ask a grown-up" onOpen={() => setOk(true)} /></main>;
}

const LEVELS = [['I am new to chess', 0], ['I know how the pieces move', 1], ['I can checkmate', 2], ['I know forks and pins', 3]] as const;
export function NewPlayer({ first, onDone }: { first?: boolean; onDone: () => void }) {
  const [step, setStep] = useState(first ? 0 : 1), [name, setName] = useState(''), [body, setBody] = useState('indigo'), [voice, setVoice] = useState(false), [lit, setLit] = useState(-1), nest = useRef<HTMLDivElement>(null);
  const [air, setAir] = useState(!calm()); useEffect(() => { const t = setTimeout(() => setAir(false), 950); return () => clearTimeout(t); }, []);
  const know = `Nice to meet you, ${name.trim()}! How much chess do you know?`, ask = () => sayList(know, LEVELS.map(([t]) => t), setLit);
  const bird = { body, hat: 'none', eyes: 'none', neck: 'scarf-red', bg: 'sky' };
  const make = (rank: number) => { const p = newProfile(name.trim(), body, rank, voice), min = getSave().profiles.map((x) => x.limit); if (min.length && min.every(Boolean)) p.limit = Math.min(...min); location.hash = first && !rank ? '/lesson/board' : '/'; updateSave((s) => { s.profiles.push(p); }); choose(p.id); void keepStorage(); sfx('win'); onDone(); };
  return (
    <main class="welcome"><Backdrop w={0} class="scene-bg" lit={1} />
      <div class="welcome-box">{step === 0 && <div class="peekers" aria-hidden="true">{['frog', 'fox', 'owl', 'puppy'].map((x) => <span key={x}><Critter kind={x} size="100%" bare /></span>)}</div>}<div class="welcome-card">
        {step === 0 && <><span class="lands"><Bird outfit={bird} round={false} size={170} mood={air ? 'happy' : 'cheer'} move={air ? 'fly' : undefined} /></span><h1>Little Rookery</h1><p>Learn chess with a nest full of friends.</p><Btn big kind="gold" onClick={() => setStep(1)}>Let's play</Btn>{first && <Btn kind="plain" href="#/grownups">I have a backup</Btn>}</>}
        {step === 1 && <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { sfx('tap'); setStep(canSpeak ? 2 : 3); } }}><div ref={nest}><Bird outfit={bird} size={140} mood={name.trim() ? 'cheer' : 'happy'} /></div><h2>What is your name?</h2><input class="name" value={name} maxLength={14} autocomplete="off" autocapitalize="words" aria-label="Your name" placeholder="A nickname is fine" ref={(el) => { if (el && !name) el.focus(); }} onInput={(e) => setName((e.target as HTMLInputElement).value)} /><h3>Pick your colour</h3><div class="swatches">{BODIES.filter((b) => !b.cost).map((b) => <button type="button" key={b.id} aria-label={b.name} aria-pressed={body === b.id} class={body === b.id ? 'on' : ''} style={{ background: b.f }} onClick={() => { setBody(b.id); sfx('tap'); burst(middle(nest.current), { n: 10, r: 92, size: 18 }); act(nest.current?.querySelector('svg'), 'poke', 700); }} />)}</div><button class={`btn gold big ${name.trim() ? '' : 'off'}`} disabled={!name.trim()}><span>Next</span></button>{!first && <Btn kind="plain" onClick={onDone}>Cancel</Btn>}</form>}
        {step === 3 && <><Pip text={know} speak={false} onSpeak={ask} /><div class="options">{LEVELS.map(([t, r], k) => <button type="button" key={r} class={`option pic ${lit === k ? 'hear' : ''}`} onClick={() => make(r)}><NestEgg i={r} size={44} />{t}</button>)}</div></>}
        {step === 2 && <><Pip text="Shall I read things out loud for you?" speak={false} />{canSpeak ? <div class="options"><button type="button" class="option pic" onClick={() => { setVoice(true); setStep(3); ask(); }}><Icon n="sound" size={34} />Yes, read to me</button><button type="button" class="option pic" onClick={() => { setStep(3); sfx('tap'); }}><Icon n="learn" size={34} />No, I can read</button></div> : null}{canSpeak && <Btn kind="plain" icon="sound" onClick={() => say('Hello! I am Pip. Let us play chess!')}>Hear Pip's voice</Btn>}</>}
      </div></div>
    </main>
  );
}
