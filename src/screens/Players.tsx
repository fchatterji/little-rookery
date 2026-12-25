// Who is playing: every child has a bird, a nest and settings of its own. Here they are chosen and added.
import { render } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Btn, Toggle, Top } from '../ui/common';
import { Icon } from '../ui/icons';
import { NestEgg } from '../ui/small';
import { Bird, BODIES } from '../ui/critters';
import { Cradle, paintFrom } from '../ui/brood';
import { Crown, Family, Hanging, Trunk } from '../ui/roosts';
import { useTalk } from '../ui/motion';
import { calm, run } from '../anim/loop';
import { burst, mid } from '../anim/particles';
import { glide } from '../anim/keys';
import { perform } from '../anim/actor';
import { cascade, feel, hit, jump } from '../anim/joy';
import { Backdrop } from '../content/worlds';
import { choose, getSave, keepStorage, MOST, newProfile, updateSave, useStore, type Outfit, type Profile } from '../state/store';
import { canSpeak, sayList, sfx } from '../core/sound';
import '../styles/players.css';

/** Who has been said hello to. The bird flies in again when another child takes over. */
export const greeted = new Set<string>();
const go = (h: string) => { location.hash = h; };

/** A sum that a small child cannot do. */
export function GrownUpGate({ onOpen, why = 'For grown-ups only' }: { onOpen: () => void; why?: string }) {
  const [v, setV] = useState(''), [bad, setBad] = useState(false), q = useMemo(() => [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)], [bad]);
  return <form class="gate" onSubmit={(e) => { e.preventDefault(); if (+v === q[0] * q[1]) { sfx('good'); onOpen(); } else { setBad(!bad); setV(''); sfx('oops'); } }}><Icon n="lock" size={44} /><h2>{why}</h2><label class="field">What is {q[0]} × {q[1]}?<input inputMode="numeric" autocomplete="off" value={v} onInput={(e) => setV((e.target as HTMLInputElement).value.replace(/\D/g, ''))} /></label><button class="btn main big"><span>Open</span></button></form>;
}

/** The bird leaves its place and flies to its nest at home, right through the change of the page. Where there is no nest it flies up and away. */
function flyHome(from: Element | null | undefined, outfit: Outfit) {
  const r = from?.getBoundingClientRect(); if (calm() || !r?.width) return; const box = document.createElement('div'); box.className = 'flier'; box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; box.setAttribute('aria-hidden', 'true'); document.body.append(box); render(<Bird outfit={outfit} round={false} size="100%" mood="cheer" move="fly" />, box); (from as HTMLElement).style.visibility = 'hidden';
  const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2; let t = 0, to: HTMLElement | null = null, t1 = 0, there = false, P = { x: 0, y: 0 }, Q = P, tail = 0; const here = () => { to = document.querySelector<HTMLElement>('.pages > .pg:not(.pg-old) .nest-bird'); if (to) { to.style.animation = 'none'; to.style.opacity = '0'; } there = true; }; addEventListener('page-here', here, { once: true });
  const put = (sx = 1, sy = 1, turn = 0) => { box.style.transform = `translate(${P.x.toFixed(1)}px,${P.y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`; }, over = () => { removeEventListener('page-here', here); render(null, box); box.remove(); if (to) to.style.opacity = ''; };
  run((dt) => {
    t += dt; if (t > tail) { tail = t + 0.09; if (t > 0.25) burst(mid(box), { kind: 'feather', n: 1, speed: 60, size: 15 }); }
    if (!t1) { // It draws itself together, leaps out of the nest and hovers until the page has changed.
      const k = Math.min(1, t / 0.13), up = Math.max(0, t - 0.13), h = 1 - Math.exp(-7 * up); P = { x: 0, y: 7 * k * (1 - h) - 86 * h + Math.sin(up * 9) * 5 * h }; put(1 + 0.12 * k * (1 - h), 1 - 0.18 * k * (1 - h) + 0.1 * h * Math.exp(-6 * up), 0); if (there && t > 0.34) { t1 = t; Q = P; } if (up > 1.8) { over(); return false; } return true;
    }
    const q = Math.min(1, (t - t1) / 0.86), e = q * q * (3 - 2 * q), g = to ? to.getBoundingClientRect() : { left: innerWidth * 0.9, top: -260, width: r.width, height: r.height }, X = g.left + g.width / 2 - x0, Y = g.top + g.height / 2 - y0, s = 1 + (g.width / r.width - 1) * e, bow = Math.sin(q * Math.PI) * -Math.min(150, 60 + Math.abs(X) * 0.3); P = { x: Q.x + (X - Q.x) * e, y: Q.y + (Y - Q.y) * e + bow }; put(s, s, Math.max(-16, Math.min(16, (X - Q.x) * 0.06)) * Math.sin(q * Math.PI));
    if (q < 1) return true; over(); if (to) { const n = to.parentElement; jump(to, 0, 0, 1, 420); hit(n?.querySelectorAll('.nest-front, .nest-back') ?? [], 10); burst(mid(to, 0.5, 0.85), { kind: ['feather', 'leaf'], n: 9, speed: 260, fan: 220 }); feel('drop'); sfx('put'); perform(to, 'land'); } return false;
  });
}
/** The button at the top of the home screen. It shows who is playing, and lets another child take over. */
export const PlayerChip = ({ p }: { p: Profile }) => <a class="player-chip" href="#/who" aria-label={`${p.name} is playing. Change player`} onClick={() => sfx('tap')}><Bird outfit={p.outfit} size={46} /><span>Players</span></a>;
/** The first page when more than one child plays here, and the page behind the button. */
export function Who({ asked }: { /** The child came here with the button. */ asked?: boolean }) {
  const s = useStore(); if (!s.profiles.length) return <NewPlayer first onDone={() => {}} />;
  // When the app is opened, whoever was playing goes on where the page was. Another child starts at home.
  const pick = (p: Profile) => { const same = p.id === s.active; if (!same) greeted.delete(p.id); if (asked || !same) go('/'); choose(p.id); };
  return <main class="welcome in-tree"><Backdrop w={0} class="scene-bg" lit={1} /><Trunk /><Hanging><h1>Who is playing?</h1></Hanging>
    <Family list={s.profiles} now={asked ? s.active ?? undefined : undefined} more={s.profiles.length < MOST} onPick={(p, bird) => { flyHome(bird, p.outfit); setTimeout(() => pick(p), calm() ? 0 : 430); }} onAdd={() => { setTimeout(() => go('/new'), calm() ? 0 : 190); }} />
    <div class="row center t-foot">{asked && s.active && <Btn kind="soft" href="#/" icon="back">Back</Btn>}<Btn kind="soft" icon="gear" href="#/grownups">{asked ? 'Settings for each child' : 'Grown-ups'}</Btn></div></main>;
}
/** One more child. When somebody has a time limit, a grown-up has to do it, or the limit would be easy to dodge. */
export function Newcomer() {
  const s = useStore(), [ok, setOk] = useState(() => !s.profiles.some((p) => p.limit)), back = () => go('/'), full = s.profiles.length >= MOST;
  if (full) return <main class="page finish"><h1>The tree is full</h1><p>{MOST} children can play on one device. A grown-up can make room in the grown-ups' corner.</p><Btn href="#/">Fly home</Btn></main>;
  return ok ? <NewPlayer onDone={back} /> : <main class="page"><Top title="Add a child" back="#/" /><GrownUpGate why="Please ask a grown-up" onOpen={() => setOk(true)} /></main>;
}

const LEVELS = [['I am new to chess', 0], ['I know how the pieces move', 1], ['I can checkmate', 2], ['I know forks and pins', 3]] as const;
/** Somebody new. There is an egg in the nest, and somebody is in it: it gets the colour of the child, hears every letter of the name, and hatches when the name is there. In the end the bird flies to its own nest. */
export function NewPlayer({ first, onDone }: { first?: boolean; onDone: () => void }) {
  const free = BODIES.filter((b) => !b.cost && !b.gift), [step, setStep] = useState(first ? 0 : 1), [name, setName] = useState(''), [voice, setVoice] = useState(false), [lit, setLit] = useState(-1), [guests, setGuests] = useState<0 | 1 | undefined>(first ? 1 : undefined), page = useRef<HTMLElement>(null), card = useRef<HTMLDivElement>(null);
  // Nobody has to look like a brother or a sister.
  const [body, setBody] = useState(() => (free.find((b) => !getSave().profiles.some((p) => p.outfit.body === b.id)) ?? free[0]).id);
  const know = `Nice to meet you, ${name.trim()}! How much chess do you know?`, ask = () => sayList(know, LEVELS.map(([t]) => t), setLit), hello = useTalk(step === 2 ? know : '');
  const outfit = { body, hat: 'none', eyes: 'none', neck: 'scarf-red', bg: 'sky' }, ok = !!name.trim();
  const was = useRef(step); useLayoutEffect(() => { if (was.current === step || calm()) return; was.current = step; const el = card.current!; glide(el, (k) => ({ translate: `0 ${(46 * (1 - k)).toFixed(1)}px`, scale: `${(1 - 0.03 * (1 - k)).toFixed(4)} ${(1 + 0.05 * (1 - k)).toFixed(4)}` }), { hz: 3, z: 0.5 }); cascade(el.querySelector('form') ?? el); }, [step]);
  const start = () => { setStep(1); setGuests(0); setTimeout(() => setGuests(undefined), calm() ? 0 : 1050); };
  const make = (rank: number) => { const p = newProfile(name.trim(), body, rank, voice), min = getSave().profiles.map((x) => x.limit); if (min.length && min.every(Boolean)) p.limit = Math.min(...min); flyHome(page.current?.querySelector('.hatchling'), p.outfit); location.hash = first && !rank ? '/lesson/board' : '/'; updateSave((s) => { s.profiles.push(p); }); choose(p.id); void keepStorage(); sfx('win'); onDone(); };
  return <main class={`welcome newborn s${step}`} ref={page}><Backdrop w={0} class="scene-bg" lit={1} /><Crown />
    {step === 0 && <Hanging><h1>Little Rookery</h1></Hanging>}
    <Cradle outfit={outfit} name={name} out={step === 2} says={know} guests={guests} />
    <div class="ask" ref={card}>
      {step === 0 && <><p>Learn chess with a nest full of friends.</p><Btn big kind="gold" onClick={start}>Let's play</Btn>{first && <Btn kind="plain" href="#/grownups">I have a backup</Btn>}</>}
      {step === 1 && <form onSubmit={(e) => { e.preventDefault(); if (ok) { (document.activeElement as HTMLElement | null)?.blur(); sfx('tap'); setStep(2); } }}><h2>What is your name?</h2><input class="name" value={name} maxLength={14} autocomplete="off" autocapitalize="words" enterkeyhint="next" aria-label="Your name" placeholder="A nickname is fine" ref={focusHere} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
        <h3>Pick your colour</h3><div class="swatches">{free.map((b) => <button type="button" key={b.id} aria-label={b.name} aria-pressed={body === b.id} class={body === b.id ? 'on' : ''} style={{ '--c': b.f }} onClick={(e) => { sfx('tap'); if (b.id === body) return; paintFrom(e.currentTarget as Element, page.current, b.id); setTimeout(() => setBody(b.id), calm() ? 0 : 330); }} />)}</div>
        <div class="row center">{!first && <Btn kind="plain" onClick={onDone}>Cancel</Btn>}<button class={`btn gold big ${ok ? 'go-on' : 'off'}`} disabled={!ok}><span>Next</span></button></div></form>}
      {step === 2 && <><div class="bubble up"><p aria-live="polite">{know}</p>{canSpeak && <button type="button" class={`speak ${hello ? 'on' : ''}`} aria-label="Read aloud" onClick={ask}><Icon n="sound" size={20} /></button>}</div><div class="options">{LEVELS.map(([t, r], k) => <button type="button" key={r} class={`option pic ${lit === k ? 'hear' : ''}`} onClick={() => make(r)}><NestEgg i={r} size={42} />{t}</button>)}</div>{canSpeak && <Toggle on={voice} set={(v) => { setVoice(v); if (v) ask(); }}><b>Read things out loud for me</b></Toggle>}</>}
    </div></main>;
}
/** With a mouse there is a real keyboard, so writing can start at once. On a phone the keys would cover the egg before anybody has seen it. */
const focusHere = (el: HTMLInputElement | null) => { if (el && !el.dataset.f && matchMedia('(hover: hover) and (pointer: fine)').matches) { el.dataset.f = '1'; el.focus({ preventScroll: true }); } };
