// Who is playing: every child has a bird, a nest and settings of its own. Here they are chosen and added.
import { render } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Btn, Pip, Top } from '../ui/common';
import { Icon } from '../ui/icons';
import { NestEgg } from '../ui/small';
import { Bird, Critter, BODIES } from '../ui/critters';
import { EggPic } from '../ui/hatching';
import { Twigs } from '../ui/nest';
import { calm, run } from '../anim/loop';
import { burst, mid } from '../anim/particles';
import { glide, pose } from '../anim/keys';
import { lookAt, perform } from '../anim/actor';
import { cascade, feel, hit, jump, mark } from '../anim/joy';
import { Backdrop } from '../content/worlds';
import { choose, getSave, keepStorage, level, MOST, newProfile, streak, updateSave, useStore, type Outfit, type Profile } from '../state/store';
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
/** All children on this device: their birds sit in their nests and wait. They look at a finger that comes near, and one of them hops now and then. */
function Players({ now, onPick }: { /** Who is playing at the moment. */ now?: string; onPick: (p: Profile) => void }) {
  const s = useStore(), [gone, setGone] = useState(''), row = useRef<HTMLDivElement>(null);
  const pick = (p: Profile, e: Event) => { if (gone) return; setGone(p.id); sfx('good'); const el = e.currentTarget as Element, bird = el.querySelector('.sitter'); burst(mid(bird), { n: 10, speed: 400 }); row.current?.querySelectorAll('.sitter').forEach((x, i) => { if (x !== bird) { lookAt(x, bird, 1200); jump(x, 12, 180 + i * 90); void perform(x, 'wave'); } }); flyHome(bird, p.outfit); setTimeout(() => onPick(p), calm() ? 0 : 420); };
  useEffect(() => {
    if (calm()) return; const all = () => [...(row.current?.querySelectorAll<HTMLElement>('.sitter') ?? [])]; let frame = 0, at = { x: 0, y: 0 };
    const see = () => { frame = 0; for (const e of all()) { const m = mid(e)!, d = m ? Math.hypot(m.x - at.x, m.y - at.y) : 999, near = d < 150; if (near !== e.classList.contains('near')) { e.classList.toggle('near', near); if (near) void perform(e, 'tilt'); } if (d < 420) lookAt(e, at, 1600); } };
    const f = (e: PointerEvent) => { at = { x: e.clientX, y: e.clientY }; frame ||= requestAnimationFrame(see); }; document.addEventListener('pointermove', f, { passive: true }); document.addEventListener('pointerdown', f, { passive: true });
    let last = -1; const t = setInterval(() => { const L = all().filter((e) => !e.classList.contains('near')); if (!L.length || document.hidden) return; let i = Math.floor(Math.random() * L.length); if (i === last) i = (i + 1) % L.length; last = i; jump(L[i], 13); void perform(L[i], 'habit'); }, 2600);
    return () => { cancelAnimationFrame(frame); clearInterval(t); document.removeEventListener('pointermove', f); document.removeEventListener('pointerdown', f); };
  }, []);
  return <div class="who" ref={row}>{s.profiles.map((p) => { const st = streak(p), lv = level(p.stars).level; return <button type="button" key={p.id} class={`${p.id === now ? 'now' : ''} ${gone === p.id ? 'chosen' : ''}`} aria-current={p.id === now ? 'true' : undefined} onClick={(e) => pick(p, e)}><span class="roost"><Twigs lining={p.outfit.nest} /><span class="sitter"><Bird outfit={p.outfit} round={false} size="100%" mood={gone === p.id ? 'cheer' : 'happy'} /></span><Twigs front level={Math.min(6, lv)} lining={p.outfit.nest} /></span><b>{p.name}</b><small>{p.id === now ? 'Playing now' : `Nest level ${lv}${st > 1 ? `, ${st} days` : ''}`}</small></button>; })}
    {s.profiles.length < MOST && <button type="button" class="add" onClick={() => { sfx('tap'); go('/new'); }}><span class="roost"><Twigs /><span class="sitter plus"><Icon n="plus" size={40} /></span><Twigs front /></span><b>Add a child</b></button>}</div>;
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
const Shell = ({ top }: { top?: boolean }) => <svg viewBox="0 0 100 112" class={top ? 'shell-top' : 'shell-cup'} aria-hidden="true"><g fill="#fff3d9" stroke="#22304a" stroke-width="3" stroke-linejoin="round">{top ? <path d="M14 56C16 34 30 6 50 6s34 28 36 50l-9 6-8-7-9 8-8-8-9 8-9-8-9 7z" /> : <><path d="M14 60l11 4 9-8 9 8 9-8 8 8 9-8 8 7 9-5q0 1 0 4a36 38 0 0 1-72 0z" /><g stroke="none"><circle cx="36" cy="80" r="7" fill="#3aa17e" /><circle cx="62" cy="76" r="5" fill="#f5a524" /><circle cx="55" cy="90" r="4" fill="#9a62c7" /></g></>}</g></svg>;
/** Somebody new. The bird is still in its egg; the first answer lets it out, a colour paints it, every letter of the name makes it hop, and in the end it flies to its nest. */
export function NewPlayer({ first, onDone }: { first?: boolean; onDone: () => void }) {
  const [step, setStep] = useState(first ? 0 : 1), [name, setName] = useState(''), [body, setBody] = useState('indigo'), [voice, setVoice] = useState(false), [lit, setLit] = useState(-1), [out, setOut] = useState(calm), nest = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), edge = useRef<HTMLSpanElement>(null), born = useRef(false);
  const [air, setAir] = useState(!calm()); useEffect(() => { const t = setTimeout(() => setAir(false), 950); return () => clearTimeout(t); }, []);
  const know = `Nice to meet you, ${name.trim()}! How much chess do you know?`, ask = () => sayList(know, LEVELS.map(([t]) => t), setLit);
  const bird = { body, hat: 'none', eyes: 'none', neck: 'scarf-red', bg: 'sky' };
  // A new question: the card takes a breath, and what is on it comes in order. At the end the bird sits on its edge.
  const was = useRef(step); useLayoutEffect(() => { if (was.current === step || calm()) return; was.current = step; const el = card.current!; glide(el, (k) => ({ scale: `${(1 + 0.045 * (1 - k)).toFixed(4)} ${(1 - 0.07 * (1 - k)).toFixed(4)}` }), { hz: 3, z: 0.4, early: false }); cascade(el.querySelector('form') ?? el); if (step === 2 || (step === 3 && !canSpeak)) glide(edge.current, (k) => ({ translate: `0 ${(110 * (1 - k)).toFixed(1)}px`, scale: `1 ${(1 + 0.12 * (1 - k)).toFixed(3)}` }), { hz: 2.7, z: 0.42, delay: 120 }); if (step === 3) { jump(edge.current, 20, 260, 2); void perform(edge.current, 'cheer'); } }, [step]);
  useEffect(() => { if (step !== 1 || out || calm()) return; const t = setInterval(() => { const e = nest.current?.querySelector('.eggpic'); pose(e, [0, -8, 9, -6, 4, 0].map((r) => ({ rotate: `${r}deg` })), 520, { easing: 'ease-in-out' }); }, 1700); return () => clearInterval(t); }, [step, out]);
  /** What the bird does when something was answered. The first time it comes out. */
  const answer = (what: 'letter' | 'paint', color?: string) => {
    const el = nest.current, m = mid(el), b = () => el?.querySelector('.hatchling'); if (calm()) { setOut(true); return; }
    if (!born.current) { born.current = true; setOut(true); sfx('crack'); feel('win'); burst(m, { kind: 'shard', n: 12, speed: 560, fan: 220 }); mark(m, 58, true); return; }
    if (what === 'letter') { jump(b(), 12, 0, 1, 380); feel('slide'); return; }
    // Into the pot and out again, in the new colour.
    pose(b(), [{ translate: '0 0', scale: '1 1', easing: 'ease-in' }, { translate: '0 46px', scale: '1.14 .55', offset: 0.22, easing: 'cubic-bezier(.1, .7, .4, 1)' }, { translate: '0 -34px', scale: '.92 1.12', offset: 0.5, easing: 'cubic-bezier(.6, 0, .9, .5)' }, { translate: '0 5px', scale: '1.12 .87', offset: 0.74, easing: 'ease-out' }, { translate: '0 0', scale: '1 1' }], 640);
    glide(el?.querySelector('.shell-cup'), (k) => ({ scale: `${1 + 0.12 * (1 - k)} ${1 - 0.16 * (1 - k)}` }), { hz: 4, z: 0.28, early: false, delay: 130 }); setTimeout(() => { burst(mid(el, 0.5, 0.62), { kind: ['bubble', 'petal', 'dust'], n: 16, speed: 430, dir: -90, fan: 150, colors: color ? [color, color, '#ffffff'] : undefined }); feel('pop'); void perform(b(), 'spin'); }, 140);
  };
  useLayoutEffect(() => { if (!out || step !== 1 || calm()) return; const q = (c: string) => nest.current?.querySelector(c); pose(q('.hatchling'), [{ translate: '0 6px', scale: '.5 .42', easing: 'cubic-bezier(.1, .7, .4, 1)' }, { translate: '0 -48px', scale: '.9 1.14', offset: 0.4, easing: 'cubic-bezier(.6, 0, .9, .5)' }, { translate: '0 6px', scale: '1.14 .84', offset: 0.7, easing: 'ease-out' }, { translate: '0 0', scale: '1 1' }], 820); pose(q('.shell-top'), [{ transform: 'none', easing: 'cubic-bezier(.1, .7, .5, 1)' }, { transform: 'translate(44px, -50px) rotate(70deg)', offset: 0.45, easing: 'cubic-bezier(.6, 0, .9, .6)' }, { transform: 'translate(74px, 60px) rotate(150deg)', opacity: 1, offset: 0.8 }, { transform: 'translate(82px, 110px) rotate(190deg)', opacity: 0 }], 760, { fill: 'forwards' }); }, [out]);
  const make = (rank: number) => { const p = newProfile(name.trim(), body, rank, voice), min = getSave().profiles.map((x) => x.limit); if (min.length && min.every(Boolean)) p.limit = Math.min(...min); flyHome(edge.current, p.outfit); location.hash = first && !rank ? '/lesson/board' : '/'; updateSave((s) => { s.profiles.push(p); }); choose(p.id); void keepStorage(); sfx('win'); onDone(); };
  return (
    <main class="welcome"><Backdrop w={0} class="scene-bg" lit={1} />
      <div class="welcome-box">{step === 0 && <div class="peekers" aria-hidden="true">{['frog', 'fox', 'owl', 'puppy'].map((x) => <span key={x}><Critter kind={x} size="100%" bare /></span>)}</div>}{step > 1 && <span class="onedge" aria-hidden="true"><span ref={edge}><Bird outfit={bird} round={false} size="100%" mood="cheer" /></span></span>}<div ref={card} class="welcome-card">
        {step === 0 && <><span class="lands"><Bird outfit={bird} round={false} size={170} mood={air ? 'happy' : 'cheer'} move={air ? 'fly' : undefined} /></span><h1>Little Rookery</h1><p>Learn chess with a nest full of friends.</p><Btn big kind="gold" onClick={() => setStep(1)}>Let's play</Btn>{first && <Btn kind="plain" href="#/grownups">I have a backup</Btn>}</>}
        {step === 1 && <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { sfx('tap'); setStep(canSpeak ? 2 : 3); } }}><div ref={nest} class="making">{out ? <><span class="hatchling"><Bird outfit={bird} round={false} size="100%" mood={name.trim() ? 'cheer' : 'happy'} /></span>{!calm() && <Shell top />}<Shell /></> : <EggPic n={0} />}</div><h2>What is your name?</h2><input class="name" value={name} maxLength={14} autocomplete="off" autocapitalize="words" aria-label="Your name" placeholder="A nickname is fine" ref={(el) => { if (el && !name) el.focus(); }} onInput={(e) => { setName((e.target as HTMLInputElement).value); answer('letter'); }} /><h3>Pick your colour</h3><div class="swatches">{BODIES.filter((b) => !b.cost).map((b) => <button type="button" key={b.id} aria-label={b.name} aria-pressed={body === b.id} class={body === b.id ? 'on' : ''} style={{ background: b.f }} onClick={() => { sfx('tap'); answer('paint', b.f); setTimeout(() => setBody(b.id), born.current && !calm() && out ? 130 : 0); }} />)}</div><button class={`btn gold big ${name.trim() ? '' : 'off'}`} disabled={!name.trim()}><span>Next</span></button>{!first && <Btn kind="plain" onClick={onDone}>Cancel</Btn>}</form>}
        {step === 3 && <><Pip text={know} speak={false} onSpeak={ask} /><div class="options">{LEVELS.map(([t, r], k) => <button type="button" key={r} class={`option pic ${lit === k ? 'hear' : ''}`} onClick={() => make(r)}><NestEgg i={r} size={44} />{t}</button>)}</div></>}
        {step === 2 && <><Pip text="Shall I read things out loud for you?" speak={false} />{canSpeak ? <div class="options"><button type="button" class="option pic" onClick={() => { setVoice(true); setStep(3); ask(); }}><Icon n="sound" size={34} />Yes, read to me</button><button type="button" class="option pic" onClick={() => { setStep(3); sfx('tap'); }}><Icon n="learn" size={34} />No, I can read</button></div> : null}{canSpeak && <Btn kind="plain" icon="sound" onClick={() => say('Hello! I am Pip. Let us play chess!')}>Hear Pip's voice</Btn>}</>}
      </div></div>
    </main>
  );
}
